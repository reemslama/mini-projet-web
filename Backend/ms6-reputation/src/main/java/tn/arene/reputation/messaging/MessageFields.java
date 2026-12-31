package tn.arene.reputation.messaging;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.UUID;

/** Lecture des champs obligatoires d'un message : un champ absent ou invalide leve une exception. */
public final class MessageFields {

    private MessageFields() {
    }

    public static UUID requiredUuid(JsonNode json, String field) {
        String value = json.path(field).asText(null);
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Champ obligatoire absent : " + field);
        }
        return UUID.fromString(value);
    }

    public static double requiredNumber(JsonNode json, String field) {
        JsonNode value = json.path(field);
        if (!value.isNumber()) {
            throw new IllegalArgumentException("Champ numérique absent ou invalide : " + field);
        }
        return value.asDouble();
    }

    public static int requiredInt(JsonNode json, String field) {
        JsonNode value = json.path(field);
        if (!value.isInt()) {
            throw new IllegalArgumentException("Nombre entier absent ou invalide : " + field);
        }
        return value.asInt();
    }
}
