import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  LockOpen,
  Sparkles,
  Stethoscope,
  Target,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import {
  APP_MODULES_SHOWCASE,
  AUTHOR_CSD_BIO,
  BOOK_PILLARS_ETHOS,
  CSD_360_COMPARISON,
  CSD_METHOD_LOOP,
  VISION_360_PILLARS,
} from '../data/vagusContent';
import { AccessTier, ModuleId } from '../types/vagus';
import { isFullAppTier, isModuleAllowedForTier } from '../utils/accessControl';

interface ModuleCodeSergeDesselProps {
  isAuthenticated: boolean;
  accessTier?: AccessTier | null;
  checkoutUrl: string;
  onSelectModule: (module: ModuleId) => void;
  onGoToAccessGate: () => void;
  onOpenCodeModal: () => void;
}

const SERGE_PHOTO_PATH = '/assets/aistudio/SERGE_COACH_b6f27ed0.jpg';

export function ModuleCodeSergeDessel({
  isAuthenticated,
  accessTier,
  checkoutUrl,
  onSelectModule,
  onGoToAccessGate,
  onOpenCodeModal,
}: ModuleCodeSergeDesselProps) {
  const [activePillarId, setActivePillarId] = useState<string>(VISION_360_PILLARS[0].id);
  const [photoError, setPhotoError] = useState(false);

  const hasFullAccess = isFullAppTier(accessTier);

  const activePillar =
    VISION_360_PILLARS.find((p) => p.id === activePillarId) || VISION_360_PILLARS[0];

  const handleOpenModuleOrGate = (mod: ModuleId) => {
    if (isAuthenticated && isModuleAllowedForTier(mod, accessTier)) {
      onSelectModule(mod);
      const el = document.getElementById('module-workspace');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (isAuthenticated) {
      onOpenCodeModal();
    } else {
      onGoToAccessGate();
    }
  };

  return (
    <div className="space-y-10">
      {/* En-tête éditorial — Accès gratuit ouvert à tous */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-slate-800">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="text-[#d4af37]">
              CODE SERGE DESSEL® (CSD40°) · PHILOSOPHIE 360° & AUTEUR
            </span>
            <span className="inline-flex items-center gap-1.5 text-emerald-400">
              <LockOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Accès gratuit ouvert</span>
            </span>
          </div>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white [text-wrap:balance]">
            La philosophie de gestion globale de la personne — Style 360°
          </h2>
          <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
            Découvrez gratuitement l’architecture complète du Code Serge Dessel® et la démarche de
            son auteur : une méthode structurée pour les femmes et les hommes de plus de 40 ans
            qui veulent reprendre durablement le contrôle de leur condition physique et mentale.
          </p>
          <div className="pt-1">
            <a
              href="https://codesergedessel.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] rounded-md bg-[#0a1628] hover:bg-[#0f2038] border border-[#d4af37]/40 text-xs sm:text-sm font-medium text-[#f0c850] transition-colors"
            >
              <Globe className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Site officiel : codesergedessel.com</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono text-[#f0c850] shrink-0">
          {BOOK_PILLARS_ETHOS.map((item, idx) => (
            <span key={item} className="inline-flex items-center gap-2.5">
              <span>{item}</span>
              {idx < BOOK_PILLARS_ETHOS.length - 1 && (
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
              )}
            </span>
          ))}
        </div>
      </div>

      {/* 1. Portrait éditorial développé de l'auteur : Serge Dessel */}
      <section
        aria-labelledby="author-heading"
        className="bg-[#0a1628] border border-[#d4af37]/35 rounded-lg p-6 sm:p-8 space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Colonne gauche : Identité, manifeste & parcours */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-4 sm:gap-5">
              {!photoError ? (
                <img
                  src={SERGE_PHOTO_PATH}
                  alt="Portrait de Serge Dessel, créateur du Code Serge Dessel® (CSD40°)"
                  onError={() => setPhotoError(true)}
                  className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg object-cover object-top border border-[#d4af37]/50 shadow-md shrink-0"
                />
              ) : (
                <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-lg bg-[#050d1a] border border-[#d4af37]/45 flex items-center justify-center text-[#f0c850] shrink-0">
                  <UserCheck className="w-8 h-8" aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="text-xs font-mono text-[#d4af37] uppercase tracking-wider">
                  L’AUTEUR & CRÉATEUR DU SYSTÈME
                </p>
                <h3
                  id="author-heading"
                  className="font-editorial text-2xl sm:text-3xl font-semibold text-white mt-0.5"
                >
                  {AUTHOR_CSD_BIO.name}
                </h3>
                <p className="text-xs font-mono text-slate-400 mt-0.5">{AUTHOR_CSD_BIO.role}</p>
                <a
                  href="https://codesergedessel.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-mono text-[#f0c850] hover:underline mt-1.5 py-1"
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>codesergedessel.com</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>

            <p className="text-base sm:text-lg font-medium text-[#f0c850] leading-snug">
              {AUTHOR_CSD_BIO.headline}
            </p>

            <blockquote className="p-4 bg-[#050d1a] border border-[#d4af37]/30 rounded-md font-editorial text-lg sm:text-xl italic text-slate-100 leading-relaxed">
              {AUTHOR_CSD_BIO.manifestoQuote}
            </blockquote>

            <div className="space-y-3 text-sm text-slate-300 leading-relaxed">
              {AUTHOR_CSD_BIO.paragraphs.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3">

              {hasFullAccess ? (
                <button
                  type="button"
                  onClick={() => handleOpenModuleOrGate('plan30')}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-xs sm:text-sm font-medium rounded-md transition-colors text-center sm:whitespace-nowrap"
                >
                  <span>Ouvrir le Plan 30 Jours</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : isAuthenticated ? (
                <button
                  type="button"
                  onClick={onOpenCodeModal}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-xs sm:text-sm font-medium rounded-md transition-colors text-center sm:whitespace-nowrap"
                >
                  <span>Débloquer l’app complète (Code d’accès)</span>
                  <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onGoToAccessGate}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-xs sm:text-sm font-medium rounded-md transition-colors text-center sm:whitespace-nowrap"
                >
                  <span>Essayer le Reset Rapide (48h gratuit)</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              )}

              <a
                href="https://codesergedessel.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-slate-200 hover:text-white border border-slate-700 text-xs sm:text-sm font-medium rounded-md transition-colors text-center sm:whitespace-nowrap"
              >
                <Globe className="w-4 h-4 text-[#f0c850] shrink-0" aria-hidden="true" />
                <span>Visiter codesergedessel.com</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Colonne droite : Encadré Palmarès & Compétences + 4 Engagements CSD40° */}
          <div className="lg:col-span-5 space-y-5">
            {/* Petit encadré rapide : Palmarès Athlète & Thérapeute Multidisciplinaire */}
            <div className="bg-[#050d1a] border border-[#d4af37]/40 rounded-lg p-5 space-y-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-[#f0c850]">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>PALMARÈS & EXPÉRIENCE D’ATHLÈTE</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  {AUTHOR_CSD_BIO.athleticPalmares.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-[#d4af37] mt-0.5">
                        ▸
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <Stethoscope className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>THÉRAPEUTE MULTIDISCIPLINAIRE</span>
                </div>
                <ul className="space-y-1.5 text-xs text-slate-300 leading-relaxed">
                  {AUTHOR_CSD_BIO.therapistCompetencies.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span aria-hidden="true" className="text-emerald-400 mt-0.5">
                        ▸
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Les 4 engagements CSD40° */}
            <div className="space-y-3 bg-[#050d1a] border border-slate-800 rounded-lg p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37] pb-3 border-b border-slate-800">
                <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>LES 4 ENGAGEMENTS CSD40°</span>
              </div>

              <div className="divide-y divide-slate-800/80">
                {AUTHOR_CSD_BIO.commitments.map((item) => (
                  <div key={item.label} className="py-3 first:pt-1 last:pb-1 space-y-1">
                    <p className="text-xs font-mono text-[#f0c850] uppercase tracking-wide">
                      {item.label}
                    </p>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.value}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Comparatif : Pourquoi la Vision 360° change tout après 40 ans */}
      <section
        aria-labelledby="comparison-360-heading"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-5"
      >
        <div className="pb-4 border-b border-slate-800">
          <p className="text-xs font-mono text-[#d4af37]">POURQUOI PASSER À L’APPROCHE 360°</p>
          <h3 id="comparison-360-heading" className="text-xl font-semibold text-white mt-1">
            Sortir des solutions isolées pour reprendre la maîtrise globale après 40 ans
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CSD_360_COMPARISON.map((row) => (
            <div
              key={row.dimension}
              className="bg-[#050d1a] border border-slate-800 rounded-md p-4 sm:p-5 space-y-3"
            >
              <h4 className="text-sm font-semibold text-[#f0c850]">{row.dimension}</h4>
              <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
                <p className="text-slate-400">
                  <strong className="text-slate-300">Approche fragmentée : </strong>
                  {row.fragmented}
                </p>
                <p className="text-emerald-200 pt-2 border-t border-slate-800/80">
                  <strong className="text-emerald-400">Style 360° CSD40° : </strong>
                  {row.approach360}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Architecture 360° interactive : les 6 axes interconnectés */}
      <section
        aria-labelledby="vision-360-heading"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
              <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>ARCHITECTURE SYSTÉMIQUE</span>
            </div>
            <h3 id="vision-360-heading" className="text-xl font-semibold text-white mt-1">
              Les 6 axes de la gestion de la personne à 360°
            </h3>
          </div>
          <p className="text-xs text-slate-400">
            Explorez chaque pilier pour comprendre son rôle concret dans votre quotidien.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sélecteur des 6 axes */}
          <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2.5">
            {VISION_360_PILLARS.map((pillar) => {
              const isSelected = pillar.id === activePillar.id;
              return (
                <button
                  key={pillar.id}
                  type="button"
                  onClick={() => setActivePillarId(pillar.id)}
                  aria-pressed={isSelected}
                  className={`p-3.5 rounded-md border text-left transition-colors focus-visible:outline-2 focus-visible:outline-[#f0c850] ${
                    isSelected
                      ? 'bg-[#d4af37]/15 border-[#f0c850]'
                      : 'bg-[#050d1a] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-[#d4af37]">{pillar.code}</span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isSelected ? 'bg-[#f0c850]' : 'bg-slate-700'
                      }`}
                      aria-hidden="true"
                    />
                  </div>
                  <p className="text-sm font-semibold text-white mt-1">{pillar.title}</p>
                </button>
              );
            })}
          </div>

          {/* Détail de l'axe sélectionné + Boussole 360° */}
          <div className="lg:col-span-7 bg-[#050d1a] border border-slate-800 rounded-lg p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-800">
              <div>
                <p className="text-xs font-mono text-[#f0c850]">{activePillar.code} · VISION 360°</p>
                <h4 className="font-editorial text-2xl font-semibold text-white mt-0.5">
                  {activePillar.title}
                </h4>
              </div>

              <svg
                viewBox="0 0 100 100"
                className="w-20 h-20 shrink-0 hidden sm:block"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  fill="none"
                  stroke="#1e293b"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                <circle cx="50" cy="50" r="24" fill="#0a1628" stroke="#d4af37" strokeWidth="1.2" />
                <text
                  x="50"
                  y="48"
                  textAnchor="middle"
                  fill="#f0c850"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                >
                  360°
                </text>
                <text
                  x="50"
                  y="60"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="7"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  CSD40°
                </text>
                {VISION_360_PILLARS.map((pillar, idx) => {
                  const angle = (idx * 60 - 90) * (Math.PI / 180);
                  const x = 50 + 42 * Math.cos(angle);
                  const y = 50 + 42 * Math.sin(angle);
                  const selected = pillar.id === activePillar.id;
                  return (
                    <circle
                      key={pillar.id}
                      cx={x}
                      cy={y}
                      r={selected ? 5.5 : 3.5}
                      fill={selected ? '#f0c850' : '#475569'}
                    />
                  );
                })}
              </svg>
            </div>

            <div className="space-y-4 text-sm leading-relaxed">
              <div className="space-y-1">
                <p className="text-xs font-mono text-slate-400 uppercase">Principe systémique</p>
                <p className="text-slate-200">{activePillar.summary}</p>
              </div>

              <div className="p-4 bg-[#0a1628] border border-[#d4af37]/25 rounded-md space-y-1">
                <p className="text-xs font-mono text-[#f0c850]">
                  PRIORITÉ APRÈS 40 ANS (APPROCHE CSD40°)
                </p>
                <p className="text-slate-300 text-xs sm:text-sm leading-relaxed">
                  {activePillar.after40Focus}
                </p>
              </div>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => handleOpenModuleOrGate(activePillar.applicationLink)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0a1628] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-xs font-medium rounded-md transition-colors text-center sm:whitespace-nowrap"
              >
                <span>
                  {isAuthenticated && isModuleAllowedForTier(activePillar.applicationLink, accessTier)
                    ? activePillar.applicationLabel
                    : `Débloquer cet outil (${activePillar.applicationLabel})`}
                </span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. La boucle opérationnelle en 6 étapes */}
      <section
        aria-labelledby="method-loop-heading"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-5"
      >
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
            <Layers className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>MÉTHODOLOGIE OPÉRATIONNELLE</span>
          </div>
          <h3 id="method-loop-heading" className="text-xl font-semibold text-white mt-1">
            La boucle d’amélioration continue du Code Serge Dessel®
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Six étapes progressives pour transformer la compréhension biologique en résultats mesurables.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {CSD_METHOD_LOOP.map((item) => (
            <div
              key={item.step}
              className="p-4 bg-[#050d1a] border border-slate-800 rounded-md space-y-2"
            >
              <span className="block text-xs font-mono text-[#d4af37]">ÉTAPE {item.step}</span>
              <h4 className="text-base font-semibold text-white">{item.title}</h4>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Vitrine des 5 modules pratiques inclus dans l'application + Conversion achat */}
      <section
        aria-labelledby="app-showcase-heading"
        className="bg-[#0a1628] border border-[#d4af37]/35 rounded-lg p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-5 border-b border-slate-800">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
              <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>PASSER DU LIVRE À LA PRATIQUE QUOTIDIENNE</span>
            </div>
            <h3 id="app-showcase-heading" className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
              Ce que vous obtenez dans l’application complète VAGALI CSD40°
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              Chaque principe du Code Serge Dessel® est traduit en outil guidé, mesurable et prêt à
              l’emploi sur ordinateur ou mobile.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {APP_MODULES_SHOWCASE.map((mod) => (
            <div
              key={mod.code}
              className="bg-[#050d1a] border border-slate-800 rounded-md p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <span className="text-[11px] font-mono text-[#d4af37]">{mod.code}</span>
                <h4 className="text-base font-semibold text-white">{mod.title}</h4>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{mod.benefit}</p>
                <ul className="space-y-1.5 pt-2 border-t border-slate-800/80 text-xs text-slate-400">
                  {mod.highlights.map((hl) => (
                    <li key={hl} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{hl}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {isAuthenticated && isModuleAllowedForTier(mod.moduleId, accessTier) && (
                <button
                  type="button"
                  onClick={() => handleOpenModuleOrGate(mod.moduleId)}
                  className="text-left py-2 min-h-[44px] text-xs font-medium text-[#f0c850] hover:underline inline-flex items-center gap-1.5"
                >
                  <span>Ouvrir ce module</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>

      </section>
    </div>
  );
}
