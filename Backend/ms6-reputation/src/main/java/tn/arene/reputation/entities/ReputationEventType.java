package tn.arene.reputation.entities;

/** Types d'evenements recus de MS4 (winner.declared, evaluation.completed) et de MS1 (challengePrizesQueue). */
public enum ReputationEventType {
    /** 1re place d'un challenge. */
    CHALLENGE_WON(Placement.FIRST),
    /** 2e ou 3e place : sans poids fourni, on compte la 3e place. */
    CHALLENGE_PODIUM(Placement.THIRD),
    SUBMISSION_PASSED(20),
    SUBMISSION_REJECTED(0);

    /** Poids par defaut si l'evenement n'en fournit pas. */
    private final int defaultWeight;

    ReputationEventType(int defaultWeight) {
        this.defaultWeight = defaultWeight;
    }

    public int getDefaultWeight() {
        return defaultWeight;
    }

    /** Vrai pour une place sur le podium (1re, 2e ou 3e). */
    public boolean isPlacement() {
        return this == CHALLENGE_WON || this == CHALLENGE_PODIUM;
    }
}
