En s'appuyant sur les étapes suivantes, sécuriser votre application :

    Ajouter conteneur Keycloak (avec docker-compose) en spécifiant l'ordre de son lancement
    Configurer le realm (via dashboard ou via script)
    Démarrer le conteneur et vérifier que tout fonctionne
    configurer les microservices pour intégrer keycloak (application.properties + pom)
    ajouter les classes des configurations dans vos microservices
    Convertir les roles keycloak en roles spring
    propager le jeton dans les appels asynchrones
    configurer le claim iss
    Obtenir un jeton et tester les droits