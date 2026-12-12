import { AlertTriangle, Database, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { BOOK_PILLARS_ETHOS, BOOK_PILLARS_PROCESS } from '../data/vagusContent';
import { ModuleId } from '../types/vagus';

interface HeroOverviewProps {
  isAuthenticated: boolean;
  hasFullAccess: boolean;
  hasSampleOrData: boolean;
  completedDaysCount: number;
  vfcCount: number;
  onLoadSample: () => void;
  onResetData: () => void;
  onSelectModule: (module: ModuleId) => void;
  onOpenCodeModal: () => void;
}

const ANATOMY_IMAGE_PATH = '/src/assets/images/nerf_vague_anatomie_1795956038468.jpg';

export function HeroOverview({
  isAuthenticated,
  hasFullAccess,
  hasSampleOrData,
  completedDaysCount,
  vfcCount,
  onLoadSample,
  onResetData,
  onSelectModule,
  onOpenCodeModal,
}: HeroOverviewProps) {
  const [imageError, setImageError] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleStartModule = (mod: ModuleId) => {
    onSelectModule(mod);
    const el = document.getElementById('module-workspace');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="top" className="border-b border-slate-800/80 bg-[#050d1a]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
        {/* Grille principale Hero 2 colonnes équilibrées */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Colonne gauche : Identité éditoriale, piliers et avertissement médical */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs sm:text-sm font-mono tracking-wider text-[#d4af37]">
                VAGALI CSD40° · CODE SERGE DESSEL® — LIVRE 5
              </p>

              <h1 className="font-editorial text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] text-white [text-wrap:balance]">
                Le Nerf Vague
                <span className="block text-2xl sm:text-3xl lg:text-[2.1rem] font-medium text-[#f0c850] mt-2">
                  Le chef d’orchestre de votre santé globale
                </span>
              </h1>

              <p className="text-base sm:text-[17px] text-slate-300 max-w-2xl leading-relaxed">
                Plateforme pratique de neurobiologie appliquée : protocoles de régulation aiguë,
                entraînement quotidien sur 30 jours, suivi hebdomadaire de la variabilité cardiaque
                (VFC) et tri rigoureux entre preuves scientifiques et marketing bien-être.
              </p>

              {/* Piliers éditoriaux sans pilules */}
              <div className="pt-2 space-y-2 text-xs sm:text-sm text-slate-300">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="text-[#d4af37] font-medium">Méthode :</span>
                  {BOOK_PILLARS_PROCESS.map((pillar, i) => (
                    <span key={pillar} className="inline-flex items-center gap-2.5">
                      <span>{pillar}</span>
                      {i < BOOK_PILLARS_PROCESS.length - 1 && (
                        <span aria-hidden="true" className="text-slate-600">·</span>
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
                        <span aria-hidden="true" className="text-slate-600">·</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>

              {/* Actions primaires */}
              <div className="pt-3 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4">
                {isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartModule('urgence')}
                      className="px-5 py-3 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] font-semibold text-sm rounded-md transition-colors text-center sm:whitespace-nowrap sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                    >
                      Lancer le protocole Reset Rapide (&lt; 60 s)
                    </button>
                    {hasFullAccess ? (
                      <button
                        type="button"
                        onClick={() => handleStartModule('plan30')}
                        className="px-5 py-3 min-h-[44px] bg-[#0a1628] hover:bg-[#0f2038] text-slate-100 border border-[#d4af37]/35 font-medium text-sm rounded-md transition-colors text-center sm:whitespace-nowrap sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                      >
                        Ouvrir le plan 30 jours
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenCodeModal}
                        className="px-5 py-3 min-h-[44px] bg-[#0a1628] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 font-medium text-sm rounded-md transition-colors text-center sm:whitespace-nowrap sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                      >
                        Débloquer l’app complète (Code d’accès)
                      </button>
                    )}
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleStartModule('urgence')}
                      className="px-5 py-3 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] font-semibold text-sm rounded-md transition-colors text-center sm:whitespace-nowrap sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                    >
                      Commencer avec VAGALI
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartModule('csd360')}
                      className="px-5 py-3 min-h-[44px] bg-[#0a1628] hover:bg-[#0f2038] text-slate-100 border border-slate-700 hover:border-[#d4af37]/40 font-medium text-sm rounded-md transition-colors text-center sm:whitespace-nowrap sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                    >
                      Découvrir le Code Serge Dessel® (Gratuit)
                    </button>
                    <button
                      type="button"
                      onClick={onOpenCodeModal}
                      className="px-5 py-3 min-h-[44px] bg-[#0a1628] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 font-medium text-sm rounded-md transition-colors text-center sm:whitespace-nowrap sm:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
                    >
                      Code d’accès
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Avertissement médical visible */}
            <div
              role="note"
              aria-label="Avertissement médical"
              className="p-4 sm:p-5 bg-[#0a1628] border border-[#d4af37]/30 rounded-lg"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#f0c850] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-xs sm:text-sm text-slate-300 leading-relaxed">
                  <p className="font-semibold text-white">
                    Avertissement médical et périmètre scientifique
                  </p>
                  <p>
                    Cette application est un outil d’éducation à la santé et de vulgarisation scientifique
                    fondé sur l’ouvrage « Code Serge Dessel® — Livre 5 : Le Nerf Vague ». Elle ne remplace
                    en aucun cas un diagnostic, un avis ni un traitement médical. Consultez un médecin avant
                    toute pratique (en particulier exposition au froid ou apnée) en cas de pathologie
                    chronique, cardiovasculaire (troubles du rythme, HTA, coronaropathie) ou psychiatrique.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Colonne droite : Planche anatomique inspirée du livre */}
          <div className="lg:col-span-5 flex">
            <div className="relative w-full min-h-[260px] sm:min-h-[340px] lg:min-h-full bg-[#0a1628] border border-[#d4af37]/25 rounded-lg overflow-hidden flex flex-col">
              {!imageError ? (
                <img
                  src={ANATOMY_IMAGE_PATH}
                  alt="Illustration anatomique du 10e nerf crânien (nerf vague) reliant le tronc cérébral au larynx, au cœur, aux poumons et au système digestif"
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover lg:absolute lg:inset-0"
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-[#0a1628] to-[#050d1a]">
                  <svg
                    viewBox="0 0 120 180"
                    className="w-28 h-40 text-[#d4af37] mb-4"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle cx="60" cy="28" r="18" stroke="currentColor" strokeWidth="1.5" />
                    <path
                      d="M60 46 V152 M60 66 C42 74 36 90 42 104 M60 66 C78 74 84 90 78 104 M60 112 C45 122 44 138 60 148 M60 112 C75 122 76 138 60 148"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  <p className="font-editorial text-xl text-[#f0c850]">Nerf Crânien X (Vagus)</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Tronc cérébral · Cœur · Poumons · Axe intestin-cerveau
                  </p>
                </div>
              )}

              <div className="relative lg:mt-auto bg-gradient-to-t from-[#050d1a]/95 via-[#050d1a]/75 to-transparent p-5">
                <p className="text-xs font-mono text-[#f0c850]">
                  10e paire crânienne · Règle 80 / 20
                </p>
                <p className="text-sm text-slate-200 mt-1">
                  80 % de fibres afférentes (organes → cerveau) · 20 % efférentes (frein cholinergique).
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Barre utilitaire locale en pleine largeur sous le Hero (accessible uniquement avec l'app complète) */}
        {hasFullAccess && (
          <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-300">
            <span>
              Sauvegarde locale active :{' '}
              <strong className="font-mono tabular-nums text-white">{completedDaysCount}/30</strong> jours actifs
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-600">·</span>
            <span>
              Bilans VFC enregistrés :{' '}
              <strong className="font-mono tabular-nums text-white">{vfcCount}</strong> semaines
            </span>
            <span aria-hidden="true" className="hidden sm:inline text-slate-600">·</span>
            <span className="text-slate-400">
              Principe directeur : la flexibilité vagale prime sur la stimulation intense.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#0a1628] hover:bg-[#0f2038] border border-[#d4af37]/35 rounded-md transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#f0c850]"
            >
              <Database className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Charger un exemple de suivi
            </button>

            {hasSampleOrData && !confirmReset && (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-xs font-medium text-slate-300 hover:text-white bg-[#0a1628] border border-slate-800 rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#f0c850]"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Réinitialiser
              </button>
            )}

            {confirmReset && (
              <div className="inline-flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetData();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2 min-h-[44px] text-xs font-semibold text-white bg-rose-700 hover:bg-rose-600 rounded-md sm:whitespace-nowrap"
                >
                  Confirmer l’effacement
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 min-h-[44px] text-xs text-slate-300 hover:text-white border border-slate-700 rounded-md whitespace-nowrap"
                >
                  Annuler
                </button>
              </div>
            )}
          </div>
        </div>
        )}
      </div>
    </section>
  );
}
