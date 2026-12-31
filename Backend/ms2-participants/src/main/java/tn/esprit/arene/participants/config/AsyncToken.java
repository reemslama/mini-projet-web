package tn.esprit.arene.participants.config;

/** Jeton recu dans l'en-tete d'un message RabbitMQ, valable le temps de son traitement. */
public final class AsyncToken {
    private static final ThreadLocal<String> HEADER = new ThreadLocal<>();
    private AsyncToken() {}
    public static void set(String authorization) { HEADER.set(authorization); }
    public static String get() { return HEADER.get(); }
    public static void clear() { HEADER.remove(); }
}
