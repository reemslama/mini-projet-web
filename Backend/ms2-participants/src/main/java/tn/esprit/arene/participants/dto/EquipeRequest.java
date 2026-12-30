package tn.esprit.arene.participants.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record EquipeRequest(@NotBlank String nom, String description,
                            @Min(2) @Max(10) Integer tailleMax, @NotNull UUID chefId) {}
