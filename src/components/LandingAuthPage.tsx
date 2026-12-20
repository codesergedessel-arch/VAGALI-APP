import {
  AlertTriangle,
  ArrowDown,
  Check,
  ExternalLink,
  Globe,
  KeyRound,
  Lock,
} from 'lucide-react';
import { useState } from 'react';
import {
  APP_MODULES_SHOWCASE,
  AUTHOR_CSD_BIO,
  BOOK_PILLARS_ETHOS,
  BOOK_PILLARS_PROCESS,
  CSD_360_COMPARISON,
  CSD_METHOD_LOOP,
  VISION_360_PILLARS,
} from '../data/vagusContent';
import { AccessSession } from '../types/vagus';
import { isSessionActive } from '../utils/accessControl';

interface LandingAuthPageProps {
  existingSession: AccessSession | null;
  isAuthenticated?: boolean;
  onOpenCodeModal: () => void;
  onReturnToApp?: () => void;
}

const SERGE_PHOTO_PATH = '/assets/aistudio/SERGE_COACH_b6f27ed0.jpg';

const PROMO_KEY_METRICS = [
  {
    value: '< 60 s',
    label: 'Protocole Reset Rapide',
    detail: 'Réflexe au froid et soupir physiologique guidé',
  },
  {
    value: '30 jours',
    label: 'Plan d’action structuré',
    detail: '8 routines quotidiennes du réveil au coucher',
  },
  {
    value: '80 / 20',
    label: 'Physiologie du nerf vague',
    detail: 'Fibres afférentes ascendantes et frein cholinergique',
  },
  {
    value: 'PDF & CSV',
    label: 'Suivi VFC exploitable',
    detail: 'Courbe linéaire de récupération et bilans exportables',
  },
] as const;

export function LandingAuthPage({
  existingSession,
  isAuthenticated = false,
  onOpenCodeModal,
  onReturnToApp,
}: LandingAuthPageProps) {
  const [authorPhotoError, setAuthorPhotoError] = useState(false);
  const isExpiredSession = existingSession !== null && !isSessionActive(existingSession);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div id="top" className="bg-[#050d1a]">
      {/* 1. DÉBUT DE PAGE : Présentation principale + Bouton Code d'accès */}
      <section
        id="presentation-app"
        aria-labelledby="landing-hero-title"
        className="border-b border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Colonne principale : Proposition de valeur & Bouton Code d'accès d'ouverture */}
            <div className="lg:col-span-7 space-y-6">
              <p className="text-xs sm:text-sm font-mono tracking-wider text-[#d4af37]">
                VAGALI CSD40° · CODE SERGE DESSEL® — LIVRE 5
              </p>

              <h1
                id="landing-hero-title"
                className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] text-white [text-wrap:balance]"
              >
                Le Nerf Vague
                <span className="block text-2xl sm:text-3xl lg:text-[2.1rem] font-medium text-[#f0c850] mt-2">
                  Le chef d’orchestre de votre santé globale
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-slate-300 leading-relaxed max-w-2xl">
                Application pratique de neurobiologie issue du Livre 5 de Serge Dessel : protocoles
                de freinage nerveux en moins de 60 secondes, programme quotidien sur 30 jours,
                suivi hebdomadaire de la variabilité de fréquence cardiaque (VFC) et tri rigoureux
                entre science et idées reçues.
              </p>

              {/* Piliers éditoriaux sans pilules */}
              <div className="pt-1 space-y-2 text-xs sm:text-sm text-slate-300">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-[#d4af37] font-medium">Méthode :</span>
                  {BOOK_PILLARS_PROCESS.map((pillar, i) => (
                    <span key={pillar} className="inline-flex items-center gap-2.5">
                      <span>{pillar}</span>
                      {i < BOOK_PILLARS_PROCESS.length - 1 && (
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-[#d4af37] font-medium">Exigence :</span>
                  {BOOK_PILLARS_ETHOS.map((ethos, i) => (
                    <span key={ethos} className="inline-flex items-center gap-2.5">
                      <span>{ethos}</span>
                      {i < BOOK_PILLARS_ETHOS.length - 1 && (
                        <span aria-hidden="true" className="text-slate-600">
                          ·
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Bouton Code d'accès en début de page */}
              <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                {isAuthenticated && onReturnToApp ? (
                  <>
                    <button
                      type="button"
                      onClick={onReturnToApp}
                      className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                    >
                      <span>Accéder à mon espace</span>
                    </button>

                    <button
                      type="button"
                      onClick={onOpenCodeModal}
                      className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] bg-[#0a1628] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-sm font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Code d’accès</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenCodeModal}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                  >
                    <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Code d’accès</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => scrollToSection('philosophie-code')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] bg-[#0a1628] hover:bg-[#0f2038] text-slate-100 border border-slate-700 hover:border-[#d4af37]/40 text-sm font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                >
                  <span>Découvrir la philosophie du Code</span>
                  <ArrowDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </div>

              {isExpiredSession && (
                <p className="text-xs sm:text-sm text-amber-300">
                  Votre session précédente est arrivée à expiration. Cliquez sur « Code d’accès »
                  pour vous reconnecter avec votre code personnel.
                </p>
              )}
            </div>

            {/* Colonne droite : Cadre éditorial "Comment accéder à votre espace" (lecture seule) */}
            <div className="lg:col-span-5 bg-[#0a1628] border border-[#d4af37]/30 rounded-lg p-6 sm:p-8 space-y-5">
              <div className="space-y-1.5 pb-4 border-b border-slate-800">
                <p className="text-xs font-mono text-[#d4af37]">ESPACE MEMBRE PROTÉGÉ</p>
                <h2 className="font-editorial text-2xl font-semibold text-white">
                  Tout l’espace applicatif s’ouvre après connexion
                </h2>
              </div>

              <ol className="divide-y divide-slate-800/80 text-sm">
                <li className="pb-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-[#f0c850] tabular-nums mt-0.5 shrink-0">
                    01.
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">Compte Code Serge Dessel®</p>
                    <p className="text-xs sm:text-sm text-slate-400">
                      Connectez-vous ou créez votre compte e-mail / mot de passe commun à VAGALI,
                      AXISFIT40+ et ChiroNutrition.
                    </p>
                  </div>
                </li>
                <li className="pt-4 flex items-start gap-3">
                  <span className="font-mono text-xs font-semibold text-[#f0c850] tabular-nums mt-0.5 shrink-0">
                    02.
                  </span>
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">Vérification centrale des droits</p>
                    <p className="text-xs sm:text-sm text-slate-400">
                      Achat individuel VAGALI, abonnement intégral, code testeur (60 jours) ou code
                      développeur permanent vérifiés par l’API centrale.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>

          {/* Bandeau métriques en pleine largeur sous le Hero */}
          <div className="mt-10 pt-8 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PROMO_KEY_METRICS.map((item) => (
              <div key={item.value} className="space-y-1">
                <p className="font-mono text-2xl font-semibold text-[#f0c850] tabular-nums">
                  {item.value}
                </p>
                <p className="text-sm font-semibold text-white">{item.label}</p>
                <p className="text-xs text-slate-400 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. PRÉSENTATION DES 6 MODULES DE L'APPLICATION (Lecture seule — Aucun accès fonctionnel) */}
      <section
        id="modules-apercu"
        aria-labelledby="modules-showcase-heading"
        className="border-b border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#d4af37]">
              ARCHITECTURE DE L’APPLICATION · APERÇU EN LECTURE SEULE
            </p>
            <h2
              id="modules-showcase-heading"
              className="font-editorial text-3xl sm:text-4xl font-semibold text-white [text-wrap:balance]"
            >
              Six modules complémentaires accessibles après connexion par code
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              De la gestion d’un pic de stress aigu jusqu’au suivi chiffré de votre variabilité
              cardiaque, toutes les fonctionnalités s’activent dès la validation de votre code.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {APP_MODULES_SHOWCASE.map((mod, idx) => {
              const isWide = idx === 0 || idx === 2;
              return (
                <article
                  key={mod.moduleId}
                  className={`bg-[#0a1628] border border-slate-800 rounded-lg p-6 flex flex-col justify-between gap-5 ${
                    isWide ? 'lg:col-span-2' : 'lg:col-span-1'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-[#d4af37]">
                        0{idx + 1}. {mod.code}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-slate-400">
                        <Lock className="w-3.5 h-3.5 text-[#d4af37]" aria-hidden="true" />
                        <span>Réservé aux membres connectés par code</span>
                      </span>
                    </div>

                    <h3 className="font-editorial text-2xl font-semibold text-white">
                      {mod.title}
                    </h3>

                    <p className="text-sm text-slate-300 leading-relaxed">{mod.benefit}</p>
                  </div>

                  <ul className="pt-4 border-t border-slate-800/80 space-y-2 text-xs sm:text-sm text-slate-300">
                    {mod.highlights.map((highlight) => (
                      <li key={highlight} className="flex items-start gap-2.5">
                        <Check
                          className="w-4 h-4 text-[#f0c850] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. LA PHILOSOPHIE DU CODE SERGE DESSEL® (CSD40°) */}
      <section
        id="philosophie-code"
        aria-labelledby="philosophy-heading"
        className="border-b border-slate-800/80"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-12">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#d4af37]">
              CODE SERGE DESSEL® (CSD40°) · APPROCHE GLOBALE 360°
            </p>
            <h2
              id="philosophy-heading"
              className="font-editorial text-3xl sm:text-4xl font-semibold text-white [text-wrap:balance]"
            >
              La philosophie du Code : aligner le système nerveux, le corps et le mental après 40 ans
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              {AUTHOR_CSD_BIO.headline}. Une démarche disciplinée qui remplace les solutions
              miracles par un pilotage personnel simple, mesurable et durable.
            </p>
          </div>

          {/* Portrait auteur + Boucle en 6 étapes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            <div className="lg:col-span-6 bg-[#0a1628] border border-[#d4af37]/30 rounded-lg p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-800">
                <div className="w-24 h-28 rounded-md overflow-hidden border border-[#d4af37]/35 bg-[#050d1a] shrink-0">
                  {!authorPhotoError ? (
                    <img
                      src={SERGE_PHOTO_PATH}
                      alt="Serge Dessel, créateur du Code Serge Dessel (CSD40°)"
                      referrerPolicy="no-referrer"
                      onError={() => setAuthorPhotoError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs font-mono text-[#f0c850]">
                      CSD40°
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#d4af37]">FONDATEUR & AUTEUR</p>
                  <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                    {AUTHOR_CSD_BIO.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">{AUTHOR_CSD_BIO.role}</p>
                </div>
              </div>

              <blockquote className="font-editorial text-xl sm:text-2xl text-[#f0c850] leading-snug">
                {AUTHOR_CSD_BIO.manifestoQuote}
              </blockquote>

              <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
                {AUTHOR_CSD_BIO.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>

              <ul className="space-y-2 text-xs sm:text-sm text-slate-300 pt-3 border-t border-slate-800/80">
                {AUTHOR_CSD_BIO.athleticPalmares.slice(0, 3).map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
                <li className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{AUTHOR_CSD_BIO.therapistCompetencies[0]}</span>
                </li>
              </ul>

              <div className="pt-1">
                <a
                  href="https://codesergedessel.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-xs sm:text-sm font-medium rounded-md transition-colors"
                >
                  <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Site officiel : codesergedessel.com</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Les 6 étapes + les 6 axes 360° */}
            <div className="lg:col-span-6 space-y-6">
              <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-5">
                <div className="space-y-1 pb-4 border-b border-slate-800">
                  <p className="text-xs font-mono text-[#d4af37]">BOUCLE DE MAÎTRISE CSD40°</p>
                  <h3 className="font-editorial text-2xl font-semibold text-white">
                    Comprendre · Évaluer · Décider · Agir · Mesurer · Adapter
                  </h3>
                </div>

                <ol className="divide-y divide-slate-800/80">
                  {CSD_METHOD_LOOP.map((item) => (
                    <li
                      key={item.step}
                      className="py-3 first:pt-0 last:pb-0 flex items-start gap-4"
                    >
                      <span className="font-mono text-sm font-semibold text-[#f0c850] tabular-nums shrink-0 mt-0.5">
                        {item.step}.
                      </span>
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-white">{item.title}</p>
                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {item.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-4">
                <p className="text-xs font-mono text-[#d4af37]">
                  LES 6 AXES DE LA GESTION GLOBALE 360°
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                  {VISION_360_PILLARS.map((pillar) => (
                    <div key={pillar.id} className="space-y-1">
                      <p className="text-xs font-mono text-[#f0c850]">{pillar.code}</p>
                      <p className="text-sm font-semibold text-white">{pillar.title}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">{pillar.summary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tableau comparatif Approche fragmentée vs Philosophie 360° */}
          <div className="bg-[#0a1628] border border-slate-800 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800">
              <h3 className="font-editorial text-2xl font-semibold text-white">
                Pourquoi la méthode 360° remplace les recettes isolées
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-xs font-mono text-slate-400">
                    <th className="px-6 py-3.5 font-medium">Dimension</th>
                    <th className="px-6 py-3.5 font-medium">Approche fragmentée</th>
                    <th className="px-6 py-3.5 font-medium text-[#f0c850]">
                      Philosophie Code Serge Dessel® 360°
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-xs sm:text-sm">
                  {CSD_360_COMPARISON.map((row) => (
                    <tr key={row.dimension}>
                      <td className="px-6 py-4 font-semibold text-white align-top">
                        {row.dimension}
                      </td>
                      <td className="px-6 py-4 text-slate-400 align-top leading-relaxed">
                        {row.fragmented}
                      </td>
                      <td className="px-6 py-4 text-slate-200 align-top leading-relaxed">
                        {row.approach360}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 4. FIN DE PAGE : Avertissement médical + Bouton Code d'accès */}
      <section id="avertissement" aria-labelledby="closing-cta-heading">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8">
          <div
            role="note"
            aria-label="Avertissement médical"
            className="p-5 sm:p-6 bg-[#0a1628] border border-[#d4af37]/30 rounded-lg"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#f0c850] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                <p className="font-semibold text-white">
                  Avertissement médical et périmètre scientifique
                </p>
                <p>
                  Cette application est un outil d’éducation à la santé et de vulgarisation
                  scientifique fondé sur l’ouvrage « Code Serge Dessel® — Livre 5 : Le Nerf Vague ».
                  Elle ne remplace en aucun cas un diagnostic, un avis ni un traitement médical.
                  Consultez un médecin avant toute pratique (en particulier exposition au froid ou
                  apnée) en cas de pathologie chronique, cardiovasculaire (troubles du rythme, HTA,
                  coronaropathie) ou psychiatrique.
                </p>
              </div>
            </div>
          </div>

          {/* Bloc final avec bouton Code d'accès en fin de page */}
          <div className="bg-[#0a1628] border border-[#d4af37]/40 rounded-lg p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <p className="text-xs font-mono text-[#d4af37]">
                ACCÈS CLIENT &amp; ACCÈS TESTEUR · OUVERTURE IMMÉDIATE
              </p>
              <h2
                id="closing-cta-heading"
                className="font-editorial text-2xl sm:text-3xl font-semibold text-white [text-wrap:balance]"
              >
                Connectez-vous avec votre code d’accès pour ouvrir l’application
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Saisissez vos informations d’identification et votre code personnel pour débloquer
                l’ensemble des protocoles, le plan 30 jours et le suivi VFC.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
              {isAuthenticated && onReturnToApp ? (
                <>
                  <button
                    type="button"
                    onClick={onReturnToApp}
                    className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 min-h-[48px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                  >
                    <span>Accéder à mon espace</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCodeModal}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3.5 min-h-[48px] bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                  >
                    <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Code d’accès</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={onOpenCodeModal}
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 min-h-[48px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                >
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Code d’accès</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
