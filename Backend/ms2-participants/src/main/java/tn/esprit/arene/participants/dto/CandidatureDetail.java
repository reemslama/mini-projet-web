package tn.esprit.arene.participants.dto;

import tn.esprit.arene.participants.client.ChallengeDto;
import tn.esprit.arene.participants.entity.Candidature;

public record CandidatureDetail(Candidature candidature, ChallengeDto challenge) {}