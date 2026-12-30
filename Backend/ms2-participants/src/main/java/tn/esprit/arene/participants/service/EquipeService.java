package tn.esprit.arene.participants.service;

import tn.esprit.arene.participants.dto.EquipeRequest;
import tn.esprit.arene.participants.entity.Equipe;
import tn.esprit.arene.participants.entity.RoleEquipe;
import tn.esprit.arene.participants.entity.StatutCompte;
import tn.esprit.arene.participants.entity.Utilisateur;
import tn.esprit.arene.participants.exception.BusinessException;
import tn.esprit.arene.participants.exception.ResourceNotFoundException;
import tn.esprit.arene.participants.repository.CandidatureRepository;
import tn.esprit.arene.participants.repository.EquipeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@Transactional
public class EquipeService {

    private final EquipeRepository equipes;
    private final CandidatureRepository candidatures;
    private final UtilisateurService utilisateurs;

    public EquipeService(EquipeRepository equipes, CandidatureRepository candidatures,
                         UtilisateurService utilisateurs) {
        this.equipes = equipes;
        this.candidatures = candidatures;
        this.utilisateurs = utilisateurs;
    }

    public Equipe creer(EquipeRequest req) {
        if (equipes.existsByNomIgnoreCase(req.nom())) {
            throw new BusinessException("Le nom d'équipe est déjà pris : " + req.nom());
        }
        Utilisateur chef = actif(req.chefId());
        Equipe e = new Equipe();
        e.setNom(req.nom());
        e.setDescription(req.description());
        if (req.tailleMax() != null) e.setTailleMax(req.tailleMax());
        e.setChef(chef);
        e.ajouterMembre(chef, RoleEquipe.CHEF);
        return equipes.save(e);
    }

    @Transactional(readOnly = true)
    public List<Equipe> lister() {
        return equipes.findAll();
    }

    @Transactional(readOnly = true)
    public Equipe trouver(UUID id) {
        return equipes.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Équipe introuvable : " + id));
    }

    public Equipe ajouterMembre(UUID equipeId, UUID userId) {
        Equipe e = trouver(equipeId);
        Utilisateur u = actif(userId);
        if (e.contient(userId)) throw new BusinessException("Déjà membre de l'équipe");
        if (e.estComplete()) throw new BusinessException("L'équipe est complète");
        if (!u.isDisponible()) throw new BusinessException("Cet utilisateur n'est pas disponible");
        e.ajouterMembre(u, RoleEquipe.MEMBRE);
        return e;
    }

    public void retirerMembre(UUID equipeId, UUID userId) {
        Equipe e = trouver(equipeId);
        if (e.getChef().getId().equals(userId)) {
            throw new BusinessException("Le chef ne peut pas quitter son équipe");
        }
        if (!e.getMembres().removeIf(m -> m.getUtilisateur().getId().equals(userId))) {
            throw new ResourceNotFoundException("Cet utilisateur n'est pas membre de l'équipe");
        }
    }

    public void supprimer(UUID id) {
        Equipe e = trouver(id);
        if (candidatures.existsByEquipeId(id)) {
            throw new BusinessException("Impossible : l'équipe a des candidatures");
        }
        equipes.delete(e);
    }

    private Utilisateur actif(UUID id) {
        Utilisateur u = utilisateurs.trouver(id);
        if (u.getStatut() == StatutCompte.SUSPENDU) throw new BusinessException("Compte suspendu");
        return u;
    }
}
