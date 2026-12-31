package tn.arene.reputation.entities;

/** Regle unique du podium d'un challenge : rang -> type d'evenement et points. */
public record Placement(ReputationEventType type, int points) {

    static final int FIRST = 100;
    static final int SECOND = 50;
    static final int THIRD = 30;

    /** Seuls les rangs 1, 2 et 3 existent : tout autre rang est un message invalide. */
    public static Placement ofRank(int rank) {
        return switch (rank) {
            case 1 -> new Placement(ReputationEventType.CHALLENGE_WON, FIRST);
            case 2 -> new Placement(ReputationEventType.CHALLENGE_PODIUM, SECOND);
            case 3 -> new Placement(ReputationEventType.CHALLENGE_PODIUM, THIRD);
            default -> throw new IllegalArgumentException("Rang invalide : " + rank);
        };
    }
}
