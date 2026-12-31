package tn.esprit.arene.participants.service;

import java.util.*;
import java.util.stream.Collectors;

public final class SkillMatcher {
    private SkillMatcher() {}

    /** Tags that also appear in the skills (case-insensitive). */
    public static List<String> common(Collection<String> skills, Collection<String> tags) {
        if (skills == null || tags == null) return List.of();
        Set<String> s = skills.stream().map(x -> x.trim().toLowerCase()).collect(Collectors.toSet());
        return tags.stream().filter(t -> s.contains(t.trim().toLowerCase())).toList();
    }
}