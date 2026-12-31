package tn.esprit.arene.participants.config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import tn.esprit.arene.participants.entity.*;
import tn.esprit.arene.participants.repository.CandidatureRepository;
import tn.esprit.arene.participants.repository.EquipeRepository;
import tn.esprit.arene.participants.repository.UtilisateurRepository;

import java.util.List;
import java.util.UUID;

/**
 * Données de démonstration chargées au démarrage (base vide uniquement).
 * Permet de tester tout de suite GET /api/users, /api/teams, /api/applications.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    /** Défis fictifs (en vrai, ids viennent de MS1 · Challenges). */
    public static final UUID AMIRA_ID = UUID.fromString("22222222-2222-2222-2222-222222222222");
    public static final UUID YOUSSEF_ID = UUID.fromString("22222222-2222-2222-2222-333333333333");
    public static final UUID LINA_ID = UUID.fromString("22222222-2222-2222-2222-444444444444");
    public static final UUID KARIM_ID = UUID.fromString("22222222-2222-2222-2222-555555555555");
    public static final UUID SARAH_ID = UUID.fromString("22222222-2222-2222-2222-666666666666");
    public static final UUID MEHDI_ID = UUID.fromString("22222222-2222-2222-2222-777777777777");
    public static final UUID DEFI_DEMO = UUID.fromString("11111111-1111-1111-1111-111111111111");
    public static final UUID DEFI_BILLING = UUID.fromString("11111111-1111-1111-1111-222222222222");
    public static final UUID DEFI_AI = UUID.fromString("11111111-1111-1111-1111-333333333333");

    private final UtilisateurRepository utilisateurRepository;
    private final EquipeRepository equipeRepository;
    private final CandidatureRepository candidatureRepository;

    public DataInitializer(UtilisateurRepository utilisateurRepository,
                           EquipeRepository equipeRepository,
                           CandidatureRepository candidatureRepository) {
        this.utilisateurRepository = utilisateurRepository;
        this.equipeRepository = equipeRepository;
        this.candidatureRepository = candidatureRepository;
    }

    private Utilisateur newUtilisateur(UUID id, String prenom, String nom, String email, String pseudo,
                                       String github, String pays, String ville, Niveau niveau,
                                       List<String> competences) {
        Utilisateur u = new Utilisateur(prenom, nom, email, pseudo, github, pays, ville, niveau, competences);
        u.setId(id);
        return u;
    }

    @Override
    @Transactional
    public void run(String... args) {
        if (utilisateurRepository.count() > 0) {
            return;
        }
        Utilisateur amira = newUtilisateur(AMIRA_ID, "Amira", "Ben Salah", "amira.bensalah@arene.tn",
                "amira_dev", "amira-bs", "Tunisie", "Tunis", Niveau.SENIOR, List.of("Java", "Spring Boot", "Docker"));
        amira = utilisateurRepository.save(amira);
        Utilisateur youssef = newUtilisateur(YOUSSEF_ID, "Youssef", "Trabelsi", "youssef.trabelsi@arene.tn",
                "yous_codes", "ytrabelsi", "Tunisie", "Sfax", Niveau.INTERMEDIAIRE, List.of("Angular", "TypeScript"));
        youssef = utilisateurRepository.save(youssef);
        Utilisateur lina = newUtilisateur(LINA_ID, "Lina", "Haddad", "lina.haddad@arene.tn",
                "lina_h", "linahaddad", "Tunisie", "Sousse", Niveau.JUNIOR, List.of("Python", "FastAPI"));
        lina = utilisateurRepository.save(lina);
        Utilisateur karim = newUtilisateur(KARIM_ID, "Karim", "Mejri", "karim.mejri@arene.tn",
                "karim_ops", "karimmejri", "Tunisie", "Tunis", Niveau.SENIOR, List.of("Go", "Kubernetes", "DevOps"));
        karim = utilisateurRepository.save(karim);
        Utilisateur sarah = newUtilisateur(SARAH_ID, "Sarah", "Gharbi", "sarah.gharbi@arene.tn",
                "sarah_sec", "sarahgharbi", "Tunisie", "Nabeul", Niveau.INTERMEDIAIRE, List.of("Java", "Security", "PostgreSQL"));
        sarah = utilisateurRepository.save(sarah);
        Utilisateur mehdi = newUtilisateur(MEHDI_ID, "Mehdi", "Kacem", "mehdi.kacem@arene.tn",
                "mehdi_ui", "mehdikacem", "Tunisie", "Monastir", Niveau.JUNIOR, List.of("React", "Figma", "CSS"));
        mehdi = utilisateurRepository.save(mehdi);

        Equipe equipe = new Equipe();
        equipe.setNom("Les Bâtisseurs");
        equipe.setDescription("Équipe full-stack spécialisée en microservices");
        equipe.setTailleMax(4);
        equipe.setChef(amira);
        equipe.ajouterMembre(amira, RoleEquipe.CHEF);
        equipe.ajouterMembre(youssef, RoleEquipe.MEMBRE);
        equipe = equipeRepository.save(equipe);

        Equipe cloud = new Equipe();
        cloud.setNom("Cloud Ninjas");
        cloud.setDescription("Équipe DevOps & cloud native, obsédée par la fiabilité");
        cloud.setTailleMax(4);
        cloud.setChef(karim);
        cloud.ajouterMembre(karim, RoleEquipe.CHEF);
        cloud.ajouterMembre(sarah, RoleEquipe.MEMBRE);
        cloud.ajouterMembre(mehdi, RoleEquipe.MEMBRE);
        cloud = equipeRepository.save(cloud);

        Candidature solo = new Candidature();
        solo.setChallengeId(DEFI_DEMO);
        solo.setType(TypeCandidature.SOLO);
        solo.setDeposant(lina);
        solo.setMotivation("Je veux un premier projet réel pour mon portfolio.");
        candidatureRepository.save(solo);

        Candidature enEquipe = new Candidature();
        enEquipe.setChallengeId(DEFI_DEMO);
        enEquipe.setType(TypeCandidature.EQUIPE);
        enEquipe.setDeposant(amira);
        enEquipe.setEquipe(equipe);
        enEquipe.setMotivation("Notre équipe maîtrise déjà Spring Cloud et Angular.");
        enEquipe.setStatut(StatutCandidature.VALIDEE);
        candidatureRepository.save(enEquipe);

        Candidature sarahSolo = new Candidature();
        sarahSolo.setChallengeId(DEFI_BILLING);
        sarahSolo.setType(TypeCandidature.SOLO);
        sarahSolo.setDeposant(sarah);
        sarahSolo.setMotivation("Expérience en systèmes de paiement et sécurité applicative.");
        sarahSolo.setStatut(StatutCandidature.VALIDEE);
        candidatureRepository.save(sarahSolo);

        Candidature cloudBilling = new Candidature();
        cloudBilling.setChallengeId(DEFI_BILLING);
        cloudBilling.setType(TypeCandidature.EQUIPE);
        cloudBilling.setDeposant(karim);
        cloudBilling.setEquipe(cloud);
        cloudBilling.setMotivation("On veut construire une facturation fiable, observable et déployable.");
        candidatureRepository.save(cloudBilling);

        Candidature youssefAi = new Candidature();
        youssefAi.setChallengeId(DEFI_AI);
        youssefAi.setType(TypeCandidature.SOLO);
        youssefAi.setDeposant(youssef);
        youssefAi.setMotivation("Intéressé par les outils dev et l'analyse de code.");
        candidatureRepository.save(youssefAi);
    }
}
