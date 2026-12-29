/**
 * Landing page — design: Frontend/docs/Canva-design/landing.html.
 * Marketing layout only; the sticky nav and footer come from MarketingLayout.
 * Real data drives the ticket (featured challenge + prizes) and the stats row.
 */

import { useEffect, useRef } from "react";
import { Link as RouterLink } from "react-router-dom";
import {
  ArrowRightIcon,
  BuildingOffice2Icon,
  CheckBadgeIcon,
  CodeBracketIcon,
  ClipboardDocumentListIcon,
  ShieldCheckIcon,
  SparklesIcon,
  TrophyIcon,
  UserGroupIcon,
} from "@heroicons/react/24/outline";
import {
  challengesApi,
  type Challenge,
  type Prize,
} from "../../api-clients/ms1-challenges";
import { useAsyncData } from "../../app/view-state";
import { formatCurrency } from "../../app/ui";

/* ------------------------------------------------------------ helpers */

function prizeTotal(prizes: Prize[] | null): string {
  if (!prizes || prizes.length === 0) return "Prime à annoncer";
  const currency = prizes[0]?.currency ?? "EUR";
  return formatCurrency(prizes.reduce((sum, prize) => sum + (prize.amount ?? 0), 0), currency);
}

function daysUntil(deadline: string | undefined): string {
  if (!deadline) return "J−—";
  const days = Math.ceil((new Date(deadline).getTime() - Date.now()) / 86_400_000);
  if (Number.isNaN(days) || days < 0) return "Clôturé";
  if (days === 0) return "J−0";
  return `J−${days}`;
}

/* --------------------------------------------------- scroll reveal hook */

function useReveal<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const targets = root.querySelectorAll<HTMLElement>(".reveal");
    if (targets.length === 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      targets.forEach((el) => el.classList.add("in"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            root.querySelector(".track")?.classList.add("in");
          }
        }
      },
      { threshold: 0.15 },
    );
    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return ref;
}

/* ---------------------------------------------------------------- data */

function useLandingData() {
  return useAsyncData(async () => {
    const page = await challengesApi.list({ status: "PUBLISHED", size: 100, page: 0 });
    const open = page.content.filter(
      (challenge) => challenge.status === "PUBLISHED" || challenge.status === "IN_PROGRESS",
    );
    const featured = open[0] ?? page.content[0] ?? null;
    const prizes = featured?.id ? await challengesApi.prizes(featured.id).catch(() => null) : null;
    return {
      challenge: featured as Challenge | null,
      prizes: prizes as Prize[] | null,
      openCount: open.length,
    };
  }, []);
}

/* ----------------------------------------------------------- the ticket */

function HeroTicket({
  challenge,
  prizes,
}: {
  challenge: Challenge | null;
  prizes: Prize[] | null;
}) {
  const prize = prizeTotal(prizes);
  const category = challenge?.tags?.[0] ?? "Back-end";

  const body = (
    <>
      <div className="ticket-top">
        <span className="chip chip-open">Ouvert</span>
        <span className="chip chip-cat">{category}</span>
      </div>
      <h3>{challenge?.title ?? "API de facturation multi-devises"}</h3>
      <p className="small">
        {challenge?.description ??
          "Convertir, arrondir et exporter les factures selon les taux du jour, avec un historique consultable."}
      </p>
      <ul className="checks">
        <li>
          <span className="ok">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="m2.5 6.5 2.2 2.2L9.5 3.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          Tests d'acceptation exécutés
        </li>
        <li>
          <span className="ok">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="m2.5 6.5 2.2 2.2L9.5 3.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          Commit figé et tracé
        </li>
        <li>
          <span className="ok">
            <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
              <path d="m2.5 6.5 2.2 2.2L9.5 3.5" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          Jury humain pour la qualité
        </li>
      </ul>
      <div className="prize">
        <div>
          <div className="prize-label">Prime</div>
          <div className="prize-value">{prize}</div>
        </div>
        <span className="prize-badge">
          {challenge?.deadline ? daysUntil(challenge.deadline) : "Clôture dans 9 jours"}
        </span>
      </div>
    </>
  );

  if (challenge?.id) {
    return (
      <RouterLink className="ticket ticket-link" to={`/challenges/${challenge.id}`} aria-label={`Voir le défi ${challenge.title ?? ""}`}>
        {body}
        <span className="ticket-cta">
          Voir le défi <ArrowRightIcon width={14} height={14} aria-hidden="true" />
        </span>
      </RouterLink>
    );
  }

  return <div className="ticket" role="presentation">{body}</div>;
}

/* ---------------------------------------------------------------- hero */

function Hero() {
  const state = useLandingData();
  const data = state.status === "ready" ? state.data : null;
  const loading = state.status === "loading";

  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <div className="eyebrow">Hackathons et défis logiciels</div>
          <h1>
            Des défis logiciels <span className="hl">vérifiés</span>, récompensés sur résultat
          </h1>
          <p className="lead">
            Arène relie les entreprises qui ont besoin d'un développement ponctuel aux builders
            qui veulent prouver leur talent sur de vrais projets. Chaque soumission est testée,
            puis jugée.
          </p>
          <div className="cta-row">
            <RouterLink className="btn btn-primary" to="/register?role=enterprise">
              Publier un défi <span className="arrow">→</span>
            </RouterLink>
            <RouterLink className="btn btn-secondary" to="/register?role=developer">
              Rejoindre comme builder
            </RouterLink>
          </div>
          <div className="hero-actions">
            <RouterLink className="hero-link" to="/challenges">
              Explorer les défis ouverts <ArrowRightIcon width={14} height={14} aria-hidden="true" />
            </RouterLink>
            <a className="hero-link" href="#mcp">
              Intégrer Arène MCP <ArrowRightIcon width={14} height={14} aria-hidden="true" />
            </a>
            <span className="hero-note">
              <i aria-hidden="true" />
              <span>Prime versée sur résultat vérifié, jamais sur promesse.</span>
            </span>
          </div>
          <dl className="hero-stats" aria-label="Repères">
            <div className="hero-stat">
              <dt>Défis ouverts</dt>
              <dd>{data ? String(data.openCount) : "—"}</dd>
            </div>
            <div className="hero-stat">
              <dt>Prime en vedette</dt>
              <dd>{data ? prizeTotal(data.prizes) : "—"}</dd>
            </div>
            <div className="hero-stat">
              <dt>Évaluation</dt>
              <dd>Tests + jury</dd>
            </div>
          </dl>
        </div>

        <div className="art" aria-hidden={false}>
          <span className="orb orb-a" aria-hidden="true" />
          <span className="orb orb-b" aria-hidden="true" />
          <span className="orb orb-c" aria-hidden="true" />
          <svg className="arc" viewBox="0 0 240 120" fill="none" aria-hidden="true">
            <path
              d="M10 110 C 60 20, 180 20, 230 110"
              stroke="#1b1b1b"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          {loading ? (
            <div className="ticket" role="status" aria-label="Chargement du défi">
              <div className="skel" style={{ height: 24, width: "60%" }} />
              <div className="skel" style={{ height: 14, marginTop: 12 }} />
              <div className="skel" style={{ height: 14, marginTop: 8 }} />
              <div className="skel" style={{ height: 48, marginTop: 24 }} />
            </div>
          ) : (
            <HeroTicket challenge={data?.challenge ?? null} prizes={data?.prizes ?? null} />
          )}
          <svg className="spark" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path
              d="M32 4l6 18 18 6-18 6-6 18-6-18-18-6 18-6z"
              fill="#ef5a3c"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- ticker */

const SKILLS = [
  "Python",
  "TypeScript",
  "Rust",
  "Go",
  "Angular",
  "Kotlin",
  "Next.js",
  "Swift",
  "Django",
  "Postgres",
  "React",
  "WebSocket",
];

function TickerGroup({ faded = false }: { faded?: boolean }) {
  return (
    <div className={`ticker-group ${faded ? "o" : ""}`}>
      {SKILLS.map((skill) => (
        <span className="skill" key={skill}>
          {skill}
          <i className="sep" />
        </span>
      ))}
    </div>
  );
}

function Ticker() {
  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        <TickerGroup />
        <TickerGroup faded />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ how it works */

const STEPS = [
  {
    icon: BuildingOffice2Icon,
    num: "01",
    title: "Publier",
    text: "L'entreprise dépose le cahier des charges, les tests d'acceptation et la prime.",
  },
  {
    icon: CodeBracketIcon,
    num: "02",
    title: "Construire",
    text: "Les développeurs travaillent sur le défi et soumettent leur dépôt GitHub.",
  },
  {
    icon: ShieldCheckIcon,
    num: "03",
    title: "Vérifier",
    text: "Un moteur exécute les tests automatiquement et publie le résultat.",
  },
  {
    icon: TrophyIcon,
    num: "04",
    title: "Désigner",
    text: "Le jury note la qualité du travail et désigne les gagnants.",
  },
];

function HowItWorks() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="block" id="how-it-works" ref={ref}>
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">Comment ça marche</div>
          <h2>De la commande au gagnant, en quatre étapes</h2>
          <p>
            Un cadre simple, pensé pour que chacun sache ce qui est attendu et comment le
            résultat sera jugé.
          </p>
        </div>
        <ol className="steps">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li className={`step reveal d${index + 1}`} key={step.title}>
                <div className="step-icon">
                  <Icon width={24} height={24} aria-hidden="true" />
                </div>
                <div className="step-n">{step.num}</div>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- for who */

const COMPANY_POINTS = [
  { title: "Paiement sur résultat", text: "La prime n'est versée que lorsque les tests d'acceptation passent." },
  { title: "Tests automatisés", text: "Chaque soumission est vérifiée de la même façon, sans délai d'attente." },
  { title: "Jury humain", text: "La lisibilité, l'architecture et la qualité se jugent à l'œil, pas seulement avec des tests." },
];

const DEV_POINTS = [
  { title: "Projets réels", text: "Des cahiers des charges concrets, évalués de façon transparente." },
  { title: "Réputation vérifiable", text: "Badges, score et classement qui témoignent du travail accompli." },
  { title: "Preuve figée", text: "Le commit soumis est enregistré : le travail reste traçable." },
];

function ForWho() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="block" id="for-who" ref={ref}>
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">Pour qui</div>
          <h2>Un bénéfice clair pour chaque côté</h2>
          <p>
            Les entreprises paient pour un résultat vérifié. Les développeurs gagnent des projets
            réels et une réputation qui se vérifie.
          </p>
        </div>

        <div className="value">
          <div className="value-col company">
            <span className="tag">Entreprise</span>
            <h3>Payer pour un résultat, pas une promesse</h3>
            <ul>
              {COMPANY_POINTS.map((point, index) => (
                <li key={point.title}>
                  <span className="n">{index + 1}</span>
                  <span>
                    <strong>{point.title}</strong>
                    <span>{point.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <RouterLink className="value-link" to="/register?role=enterprise">
              Créer un compte entreprise <ArrowRightIcon width={14} height={14} aria-hidden="true" />
            </RouterLink>
            <span className="glow" aria-hidden="true" />
          </div>

          <div className="value-col dev">
            <span className="tag">Développeur</span>
            <h3>Des projets réels, une réputation vérifiée</h3>
            <ul>
              {DEV_POINTS.map((point, index) => (
                <li key={point.title}>
                  <span className="n">{index + 1}</span>
                  <span>
                    <strong>{point.title}</strong>
                    <span>{point.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <RouterLink className="value-link value-link-dark" to="/register?role=developer">
              Créer un compte builder <ArrowRightIcon width={14} height={14} aria-hidden="true" />
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- verification */

const NODES = [
  { icon: ClipboardDocumentListIcon, title: "Dépôt", small: "Lien GitHub soumis" },
  { icon: ShieldCheckIcon, title: "Tests", small: "Acceptation exécutée" },
  { icon: UserGroupIcon, title: "Jury", small: "Qualité notée" },
  { icon: TrophyIcon, title: "Gagnants", small: "Classement publié" },
];

function Verification() {
  const ref = useReveal<HTMLElement>();
  return (
    <section className="dark block" id="verification" ref={ref}>
      <div className="wrap">
        <div className="section-head">
          <div className="eyebrow">Vérification</div>
          <h2>Un chemin court, du dépôt au classement</h2>
          <p>
            Deux contrôles complémentaires : la machine vérifie ce qui se teste, le jury juge le
            reste.
          </p>
        </div>
        <div className="track">
          <span className="track-fill" aria-hidden="true" />
          {NODES.map((node, index) => {
            const Icon = node.icon;
            return (
              <div className="node" key={node.title}>
                <div className="dot">
                  <Icon width={26} height={26} aria-hidden="true" />
                </div>
                <b>{node.title}</b>
                <small>{node.small}</small>
                {index === NODES.length - 1 ? (
                  <span className="live-dot" style={{ display: "none" }} />
                ) : null}
              </div>
            );
          })}
        </div>
        <div className="track-links">
          <RouterLink className="track-link" to="/how-it-works">
            Voir le fonctionnement détaillé <ArrowRightIcon width={14} height={14} aria-hidden="true" />
          </RouterLink>
          <RouterLink className="track-link" to="/leaderboard">
            Consulter le classement <ArrowRightIcon width={14} height={14} aria-hidden="true" />
          </RouterLink>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------------------- MCP */

function McpGuide() {
  return (
    <section className="block" id="mcp" aria-labelledby="mcp-title">
      <div className="wrap">
        <div className="sec-head">
          <div className="eyebrow">Pour les développeurs & agents IA</div>
          <h2 id="mcp-title">Connecte Arène à ton agent de code</h2>
          <p>
            Le serveur <strong>Arène MCP</strong> expose la plateforme à des agents compatibles MCP
            (Claude Code, Codex, OpenCode, Pi, Cursor…). Tes outils restent dans ton IDE, avec les
            mêmes règles d’accès que l’API.
          </p>
        </div>
        <div className="value-grid">
          <article className="card reveal">
            <div className="ic" aria-hidden="true">
              <CodeBracketIcon width={22} height={22} />
            </div>
            <h3>Ce que l’agent peut faire</h3>
            <p>
              Lister les défis, récupérer le contexte d’une soumission, consulter une vérification ou
              la réputation — et déclencher une vérification (selon les droits).
            </p>
          </article>
          <article className="card reveal">
            <div className="ic" aria-hidden="true">
              <ShieldCheckIcon width={22} height={22} />
            </div>
            <h3>Sécurisé par conception</h3>
            <p>
              Authentification Keycloak (JWT), propagation de ton identité, droits par rôle. Aucun
              jeton ne doit être collé dans un prompt ou commité.
            </p>
          </article>
          <article className="card reveal">
            <div className="ic" aria-hidden="true">
              <ClipboardDocumentListIcon width={22} height={22} />
            </div>
            <h3>Guide d’intégration</h3>
            <p>
              Configuration manuelle ou prompt d’installation prêt à l’emploi, par agent
              (Claude Code, Codex, OpenCode, Pi, autres).
            </p>
            <p className="mcp-links">
              <a className="hero-link" href="https://github.com/reemslama/mini-projet-web/tree/main/docs/mcp" target="_blank" rel="noreferrer">
                Ouvrir le guide MCP <ArrowRightIcon width={14} height={14} aria-hidden="true" />
              </a>
            </p>
          </article>
        </div>
        <p className="mcp-note">
          État : serveur MCP <strong>MS8</strong> en cours d’intégration — le guide indique les capacités prévues et ce qui est à vérifier sur une instance en cours d’exécution.
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ band */

function Band() {
  return (
    <section className="block" aria-label="Rejoindre">
      <div className="wrap">
        <div className="band">
          <span className="blob b1" aria-hidden="true" />
          <span className="blob b2" aria-hidden="true" />
          <div>
            <h2>Prêt à construire, ou à faire construire ?</h2>
            <p>Rejoignez la communauté Arène pour participer, ou publiez votre premier défi en quelques minutes.</p>
          </div>
          <div className="cta-row">
            <RouterLink className="btn btn-light" to="/register?role=enterprise">
              Publier un défi <span className="arrow">→</span>
            </RouterLink>
            <RouterLink className="btn btn-ghost band-ghost" to="/register?role=developer">
              Rejoindre la communauté
            </RouterLink>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- footer */

export function LandingPage() {
  return (
    <main>
      <Hero />
      <Ticker />
      <HowItWorks />
      <ForWho />
      <Verification />
      <McpGuide />
      <Band />
    </main>
  );
}
