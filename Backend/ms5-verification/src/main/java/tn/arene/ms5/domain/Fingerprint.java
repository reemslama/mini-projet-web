package tn.arene.ms5.domain;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

/** Empreinte SHA-256 déterministe, utilisée pour l'idempotence et les identifiants de chunks. */
public final class Fingerprint {

	private Fingerprint() {
	}

	public static String sha256(Object... parts) {
		StringBuilder canonical = new StringBuilder();
		for (Object part : parts) {
			canonical.append(part == null ? "" : part).append('\u001f');
		}
		try {
			byte[] digest = MessageDigest.getInstance("SHA-256")
					.digest(canonical.toString().getBytes(StandardCharsets.UTF_8));
			return HexFormat.of().formatHex(digest);
		} catch (NoSuchAlgorithmException exception) {
			throw new IllegalStateException("SHA-256 indisponible", exception);
		}
	}
}
