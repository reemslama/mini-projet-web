package tn.arene.ms5.adapter.integration;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.TimeUnit;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import tn.arene.ms5.application.port.RepoSourcePort;

/**
 * Clone shallow du dépôt au commit figé, puis extraction de chunks texte déterministes.
 * Limites strictes pour supporter de gros repos sans explosion mémoire/temps.
 */
@Component
public class GitRepoSourceAdapter implements RepoSourcePort {

	private static final Logger log = LoggerFactory.getLogger(GitRepoSourceAdapter.class);
	private static final Set<String> SKIP_DIRS = Set.of(
			".git", "node_modules", "vendor", "target", "build", "dist", ".idea", ".vscode", ".next", "__pycache__");
	private static final Set<String> ALLOWED_EXT = Set.of(
			".java", ".kt", ".py", ".js", ".ts", ".tsx", ".jsx", ".go", ".rs", ".c", ".cpp", ".h", ".cs",
			".php", ".rb", ".scala", ".sql", ".sh", ".yml", ".yaml", ".xml", ".json", ".md", ".html", ".css");

	private final int maxFiles;
	private final int maxFileBytes;
	private final int maxChunks;
	private final int chunkChars;
	private final long timeoutSeconds;

	public GitRepoSourceAdapter(
			@Value("${ms5.similarity.max-files:400}") int maxFiles,
			@Value("${ms5.similarity.max-file-bytes:262144}") int maxFileBytes,
			@Value("${ms5.similarity.max-chunks:800}") int maxChunks,
			@Value("${ms5.similarity.chunk-chars:2000}") int chunkChars,
			@Value("${ms5.similarity.git-timeout-seconds:60}") long timeoutSeconds) {
		this.maxFiles = maxFiles;
		this.maxFileBytes = maxFileBytes;
		this.maxChunks = maxChunks;
		this.chunkChars = chunkChars;
		this.timeoutSeconds = timeoutSeconds;
	}

	@Override
	public List<Chunk> fetchChunks(String repoUrl, String commitSha, String branch) {
		if (repoUrl == null || repoUrl.isBlank()) {
			throw new IllegalArgumentException("repoUrl est requis pour l'analyse de similarité");
		}
		Path dir = null;
		try {
			dir = Files.createTempDirectory("ms5-sim-");
			clone(repoUrl, branch, dir);
			checkout(commitSha, dir);
			return collectChunks(dir);
		} catch (RuntimeException e) {
			throw e;
		} catch (Exception e) {
			throw new IllegalStateException("Impossible de lire le dépôt " + repoUrl + "@" + commitSha, e);
		} finally {
			deleteQuietly(dir);
		}
	}

	private void clone(String repoUrl, String branch, Path dir) throws Exception {
		List<String> cmd = new ArrayList<>(List.of("git", "clone", "--depth", "1"));
		if (branch != null && !branch.isBlank()) {
			cmd.addAll(List.of("--branch", branch));
		}
		cmd.addAll(List.of(repoUrl, dir.toString()));
		run(cmd, null);
	}

	private void checkout(String commitSha, Path dir) throws Exception {
		if (commitSha == null || commitSha.isBlank()) return;
		// fetch the specific commit if shallow clone missed it, then checkout
		run(List.of("git", "fetch", "--depth", "1", "origin", commitSha), dir);
		run(List.of("git", "checkout", commitSha), dir);
	}

	private List<Chunk> collectChunks(Path root) throws IOException {
		List<Path> files = new ArrayList<>();
		Files.walkFileTree(root, new SimpleFileVisitor<>() {
			@Override
			public FileVisitResult preVisitDirectory(Path dir, BasicFileAttributes attrs) {
				String name = dir.getFileName() == null ? "" : dir.getFileName().toString();
				if (SKIP_DIRS.contains(name)) return FileVisitResult.SKIP_SUBTREE;
				return FileVisitResult.CONTINUE;
			}

			@Override
			public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
				if (files.size() >= maxFiles) return FileVisitResult.TERMINATE;
				if (isSourceFile(file) && attrs.size() <= maxFileBytes) {
					files.add(file);
				}
				return FileVisitResult.CONTINUE;
			}
		});
		files.sort(Comparator.comparing(root::relativize, Comparator.comparing(Path::toString)));

		List<Chunk> chunks = new ArrayList<>();
		for (Path file : files) {
			if (chunks.size() >= maxChunks) break;
			String rel = root.relativize(file).toString().replace('\\', '/');
			String content = Files.readString(file, StandardCharsets.UTF_8);
			String normalized = normalize(content);
			if (normalized.isBlank()) continue;
			// chunk by fixed char window for deterministic, bounded embedding
			for (int start = 0; start < normalized.length() && chunks.size() < maxChunks; start += chunkChars) {
				int end = Math.min(normalized.length(), start + chunkChars);
				String piece = normalized.substring(start, end);
				String sha = sha256(piece);
				String chunkId = rel + "#" + (start / chunkChars);
				chunks.add(new Chunk(chunkId, rel, piece, sha));
			}
		}
		log.info("repo {}: {} fichiers source, {} chunks", root.getFileName(), files.size(), chunks.size());
		return chunks;
	}

	private static boolean isSourceFile(Path file) {
		String name = file.getFileName().toString().toLowerCase(Locale.ROOT);
		int dot = name.lastIndexOf('.');
		return dot >= 0 && ALLOWED_EXT.contains(name.substring(dot));
	}

	private static String normalize(String s) {
		// normalize line endings + trim trailing spaces; keeps semantics mostly stable for near-identical detection
		return s.replace("\r\n", "\n").replace("\r", "\n")
				.replaceAll("[ \\t]+\\n", "\n").trim();
	}

	private void run(List<String> cmd, Path cwd) throws Exception {
		ProcessBuilder pb = new ProcessBuilder(cmd);
		if (cwd != null) pb.directory(cwd.toFile());
		pb.redirectErrorStream(true);
		Process p = pb.start();
		String out = new String(p.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
		boolean ok = p.waitFor(timeoutSeconds, TimeUnit.SECONDS);
		if (!ok) {
			p.destroyForcibly();
			throw new IllegalStateException("Commande git timeout: " + String.join(" ", cmd));
		}
		if (p.exitValue() != 0) {
			throw new IllegalStateException("Commande git échouée (" + p.exitValue() + "): " + out);
		}
	}

	private static void deleteQuietly(Path dir) {
		if (dir == null) return;
		try {
			if (!Files.exists(dir)) return;
			try (var walk = Files.walk(dir)) {
				walk.sorted(Comparator.reverseOrder()).forEach(p -> {
					try { Files.deleteIfExists(p); } catch (IOException ignored) { }
				});
			}
		} catch (IOException ignored) { }
	}

	private static String sha256(String s) {
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException e) {
			throw new IllegalStateException(e);
		}
	}
}
