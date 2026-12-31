# MS2 : Docker + Keycloak

## Lancer (depuis Backend/ms2-participants)
1. Démarrer Docker Desktop. Arrêter les services locaux qui utilisent 8080, 8082, 8090, 8092, 8761.
2. Copier `.env.example` en `.env`, mettre ton user DockerHub.
3. `docker compose up -d --build`
4. `docker compose ps` puis `docker compose logs -f participants` (attendre "Started ParticipantsApplication").

## Tester (PowerShell)
    $t = (Invoke-RestMethod -Method Post http://localhost:8080/realms/arene/protocol/openid-connect/token -Body @{grant_type="password";client_id="arene-client";username="dev1";password="dev123"}).access_token
    $h = @{Authorization="Bearer $t"}
    curl.exe -i http://localhost:8090/ms2/api/users                      # 401
    Invoke-RestMethod http://localhost:8090/ms2/api/users -Headers $h    # 200

- DELETE /api/users/{id} : 403 avec dev1, autorisé avec admin1 / admin123.
- Swagger via Gateway : http://localhost:8090/swagger-ui.html, choisir "MS2", bouton Authorize, coller le jeton.
- Load balancing : appeler plusieurs fois /ms2/api/participants/hello (avec jeton) : ports 8082 et 8092 (Random).
- Eureka : http://localhost:8761 ; RabbitMQ Docker : http://localhost:15673

## DockerHub
    docker login
    docker compose push participants

## Notes
- MS1 et MS6 ne sont pas dans ce compose : à ajouter par l'équipe (réseau arene-net). Sans eux, S1, S2, S4 répondent 503 et le dashboard met des warnings.
- Mots de passe et secret du realm : démo uniquement.
