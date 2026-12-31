# Contrats d'API — Arène

Contrats OpenAPI 3.0.3 **gelés en S4** pour les six microservices, étendus en S5 par **MS7 ·
Espace Entreprise & Modération** (ADR-010). Chaque membre peut développer son service
indépendamment (avec des mocks) avant l'intégration S5–S9.

| Fichier | Service | Port |
|---|---|---|
| `ms1-challenges.openapi.yaml` | MS1 · Challenges | 8081 |
| `ms2-participants.openapi.yaml` | MS2 · Participants | 8082 |
| `ms3-submissions.openapi.yaml` | MS3 · Soumissions | 8083 |
| `ms4-evaluation.openapi.yaml` | MS4 · Évaluation | 8084 |
| `ms5-verification.openapi.yaml` | MS5 · Vérification (avancé) | 8085 |
| `ms6-reputation.openapi.yaml` | MS6 · Réputation | 8086 |
| [`docs/MS7-spec.md`](../docs/MS7-spec.md) (contrat en annexe A) | MS7 · Espace Entreprise & Modération | 8088 |

État actuel (2026-12-30) : les contrats suivent l'implémentation courante. MS5 contient les **2 endpoints de similarité** ; MS1/MS2/MS3/MS4/MS6 contiennent leurs endpoints CRUD/évaluation tels qu'implémentés ; MS7 reste décrit uniquement dans `docs/MS7-spec.md` (non implémenté). `contracts/` et `docs/contracts/` doivent rester identiques (vérification CI `diff`).

Conventions transverses : base path `/api`, JSON, authentification `Authorization: Bearer <JWT>`
(Keycloak), enveloppe d'erreur `ErrorResponse`, pagination `Page<T>`. Voir
`docs/Document-technique.md` § 7.3, la [spécification MS7](../docs/MS7-spec.md) et le deck
(`docs/Presentation/`).

Le catalogue d'événements RabbitMQ et le `docker-compose.yml` sont dans le document source
`Arène-contrats-et-deploiement.md` (hors dépôt).