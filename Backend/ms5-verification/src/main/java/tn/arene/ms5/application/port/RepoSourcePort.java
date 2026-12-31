package tn.arene.ms5.application.port;

import java.util.List;

/** Lit le code source d'une soumission à un commit figé et le découpe en chunks déterministes. */
public interface RepoSourcePort {

	record Chunk(String chunkId, String sourcePath, String content, String contentSha256) {
	}

	List<Chunk> fetchChunks(String repoUrl, String commitSha, String branch);
}
