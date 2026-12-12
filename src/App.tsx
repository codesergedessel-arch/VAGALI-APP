import { Home, KeyRound, Lock, LogOut } from 'lucide-react';
import { useEffect, useState } from 'react';
import { AccessModal } from './components/AccessModal';
import { HeroOverview } from './components/HeroOverview';
import { LandingAuthPage } from './components/LandingAuthPage';
import { ModuleCodeSergeDessel } from './components/ModuleCodeSergeDessel';
import { ModuleDebunking } from './components/ModuleDebunking';
import { ModulePlan30Jours } from './components/ModulePlan30Jours';
import { ModulePreuvesAnatomie } from './components/ModulePreuvesAnatomie';
import { ModuleRegulationDoubleAttention } from './components/ModuleRegulationDoubleAttention';
import { ModuleSuiviVfc } from './components/ModuleSuiviVfc';
import { ModuleUrgence } from './components/ModuleUrgence';
import { TopBar } from './components/TopBar';
import {
  ROUTINE_ITEMS,
  SAMPLE_DAILY_WELLNESS,
  SAMPLE_VFC_ENTRIES,
  buildSamplePlanDailyRatings,
  buildSamplePlanProgress,
} from './data/vagusContent';
import {
  AccessSession,
  DailyWellnessEntry,
  ModuleId,
  PersistedAppState,
  PlanDayRating,
  VfcEntry,
} from './types/vagus';
import {
  DEFAULT_CHECKOUT_URL,
  HOURS_48_MS,
  formatRemainingTime,
  getOrRecordTesterFirstActivation,
  getOrRecordTrialFirstActivation,
  getTierDisplayLabel,
  isFullAppTier,
  isModuleAllowedForTier,
  isSessionActive,
  isTrialTier,
} from './utils/accessControl';

const STORAGE_KEY = 'vagali_csd40_nerf_vague_v1';
const DIVE_DEFAULT_MIGRATION_KEY = 'vagali_csd40_dive15_migrated_v1';
const ID_FORM_DEFAULT_MIGRATION_KEY = 'vagali_csd40_id_form_default_v1';
const LANDING_HOME_MIGRATION_KEY = 'vagali_csd40_landing_home_v1';

const DEFAULT_STATE: PersistedAppState = {
  activeModule: 'urgence',
  selectedDay: 1,
  planProgress: {},
  planDailyRatings: {},
  dailyWellnessEntries: [],
  vfcEntries: [],
  diveDurationSec: 15,
  sighCyclesTarget: 4,
  accessSession: null,
  checkoutUrl: DEFAULT_CHECKOUT_URL,
  generatedCodesHistory: [],
};

function loadInitialState(): PersistedAppState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(DIVE_DEFAULT_MIGRATION_KEY, '1');
      window.localStorage.setItem(ID_FORM_DEFAULT_MIGRATION_KEY, '1');
      window.localStorage.setItem(LANDING_HOME_MIGRATION_KEY, '1');
      return DEFAULT_STATE;
    }
    const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
    const hasMigratedDiveDefault =
      window.localStorage.getItem(DIVE_DEFAULT_MIGRATION_KEY) === '1';
    if (!hasMigratedDiveDefault) {
      window.localStorage.setItem(DIVE_DEFAULT_MIGRATION_KEY, '1');
    }
    const hasMigratedIdFormDefault =
      window.localStorage.getItem(ID_FORM_DEFAULT_MIGRATION_KEY) === '1';
    if (!hasMigratedIdFormDefault) {
      window.localStorage.setItem(ID_FORM_DEFAULT_MIGRATION_KEY, '1');
    }
    const hasMigratedLandingHome =
      window.localStorage.getItem(LANDING_HOME_MIGRATION_KEY) === '1';
    if (!hasMigratedLandingHome) {
      window.localStorage.setItem(LANDING_HOME_MIGRATION_KEY, '1');
    }
    let loadedSession = parsed.accessSession || null;
    if (loadedSession && loadedSession.tier === 'tester60') {
      getOrRecordTesterFirstActivation(loadedSession.codeUsed, loadedSession.activatedAt);
    }
    if (loadedSession && isTrialTier(loadedSession.tier)) {
      const firstTrial = getOrRecordTrialFirstActivation(loadedSession.activatedAt);
      loadedSession = {
        ...loadedSession,
        tier: 'trial48',
        activatedAt: firstTrial,
        expiresAt: firstTrial + HOURS_48_MS,
      };
    }
    if (!hasMigratedLandingHome) {
      loadedSession = null;
    }
    const resolvedModule: ModuleId =
      !hasMigratedIdFormDefault && !isSessionActive(loadedSession)
        ? 'urgence'
        : parsed.activeModule || 'urgence';
    return {
      activeModule: resolvedModule,
      selectedDay:
        typeof parsed.selectedDay === 'number' && parsed.selectedDay >= 1 && parsed.selectedDay <= 30
          ? parsed.selectedDay
          : 1,
      planProgress:
        parsed.planProgress && typeof parsed.planProgress === 'object' ? parsed.planProgress : {},
      planDailyRatings:
        parsed.planDailyRatings && typeof parsed.planDailyRatings === 'object'
          ? parsed.planDailyRatings
          : {},
      dailyWellnessEntries: Array.isArray(parsed.dailyWellnessEntries)
        ? parsed.dailyWellnessEntries
        : [],
      vfcEntries: Array.isArray(parsed.vfcEntries) ? parsed.vfcEntries : [],
      diveDurationSec:
        hasMigratedDiveDefault && typeof parsed.diveDurationSec === 'number'
          ? parsed.diveDurationSec
          : 15,
      sighCyclesTarget:
        typeof parsed.sighCyclesTarget === 'number' ? parsed.sighCyclesTarget : 4,
      accessSession: loadedSession,
      checkoutUrl:
        typeof parsed.checkoutUrl === 'string' && parsed.checkoutUrl.trim()
          ? parsed.checkoutUrl
          : DEFAULT_CHECKOUT_URL,
      generatedCodesHistory: Array.isArray(parsed.generatedCodesHistory)
        ? parsed.generatedCodesHistory
        : [],
    };
  } catch {
    return DEFAULT_STATE;
  }
}

const MODULE_TABS: { id: ModuleId; shortLabel: string }[] = [
  { id: 'urgence', shortLabel: '01. Reset Rapide (< 60s)' },
  { id: 'plan30', shortLabel: '02. Plan 30 Jours' },
  { id: 'vfc', shortLabel: '03. Suivi VFC' },
  { id: 'preuves', shortLabel: '04. Preuves & Anatomie' },
  { id: 'debunk', shortLabel: '05. Débunking & Sécurité' },
  { id: 'regulation', shortLabel: '06. Régulation & Double Attention' },
  { id: 'csd360', shortLabel: '07. Code Serge Dessel® 360' },
];

export default function App() {
  const [state, setState] = useState<PersistedAppState>(loadInitialState);
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [showHomePage, setShowHomePage] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota/storage errors in restricted contexts
    }
  }, [state]);

  const hasActiveAccess = isSessionActive(state.accessSession);
  const activeTier = hasActiveAccess ? state.accessSession?.tier ?? null : null;
  const hasFullAccess = isFullAppTier(activeTier);
  const isShowingLanding = !hasActiveAccess || showHomePage;

  const completedDaysCount = Object.values(state.planProgress).filter((dayMap) =>
    ROUTINE_ITEMS.some((item) => Boolean(dayMap[item.id]))
  ).length;

  const hasAnyData =
    completedDaysCount > 0 ||
    state.vfcEntries.length > 0 ||
    state.dailyWellnessEntries.length > 0 ||
    Object.keys(state.planDailyRatings).length > 0;

  const handleSelectModule = (activeModule: ModuleId) => {
    setShowHomePage(false);
    setState((prev) => ({ ...prev, activeModule }));
  };

  const handleLoadSample = () => {
    setState((prev) => ({
      ...prev,
      planProgress: buildSamplePlanProgress(),
      planDailyRatings: buildSamplePlanDailyRatings(),
      dailyWellnessEntries: SAMPLE_DAILY_WELLNESS,
      selectedDay: 14,
      vfcEntries: SAMPLE_VFC_ENTRIES,
    }));
  };

  const handleResetData = () => {
    setState((prev) => ({
      ...prev,
      selectedDay: 1,
      planProgress: {},
      planDailyRatings: {},
      dailyWellnessEntries: [],
      vfcEntries: [],
    }));
  };

  const handleToggleTask = (day: number, taskId: string) => {
    setState((prev) => {
      const currentDay = prev.planProgress[day] || {};
      const nextDay = { ...currentDay, [taskId]: !currentDay[taskId] };
      return {
        ...prev,
        planProgress: {
          ...prev.planProgress,
          [day]: nextDay,
        },
      };
    });
  };

  const handleToggleAllForDay = (day: number, checkAll: boolean) => {
    setState((prev) => {
      const nextDay: Record<string, boolean> = {};
      ROUTINE_ITEMS.forEach((item) => {
        nextDay[item.id] = checkAll;
      });
      return {
        ...prev,
        planProgress: {
          ...prev.planProgress,
          [day]: nextDay,
        },
      };
    });
  };

  const handleUpdateDayRating = (day: number, patch: Partial<PlanDayRating>) => {
    setState((prev) => ({
      ...prev,
      planDailyRatings: {
        ...prev.planDailyRatings,
        [day]: {
          ...(prev.planDailyRatings[day] || {}),
          ...patch,
        },
      },
    }));
  };

  const handleAddOrUpdateDailyWellness = (entry: DailyWellnessEntry) => {
    setState((prev) => {
      const filtered = prev.dailyWellnessEntries.filter((e) => e.date !== entry.date);
      return {
        ...prev,
        dailyWellnessEntries: [...filtered, entry].sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
  };

  const handleDeleteDailyWellness = (id: string) => {
    setState((prev) => ({
      ...prev,
      dailyWellnessEntries: prev.dailyWellnessEntries.filter((e) => e.id !== id),
    }));
  };

  const handleAddOrUpdateVfc = (entry: VfcEntry) => {
    setState((prev) => {
      const filtered = prev.vfcEntries.filter((e) => e.weekNumber !== entry.weekNumber);
      return {
        ...prev,
        vfcEntries: [...filtered, entry].sort((a, b) => a.weekNumber - b.weekNumber),
      };
    });
  };

  const handleDeleteVfc = (id: string) => {
    setState((prev) => ({
      ...prev,
      vfcEntries: prev.vfcEntries.filter((e) => e.id !== id),
    }));
  };

  const handleActivateSession = (accessSession: AccessSession) => {
    setShowHomePage(false);
    setState((prev) => ({
      ...prev,
      accessSession,
      activeModule: prev.activeModule === 'csd360' ? 'urgence' : prev.activeModule,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoToAccessGate = () => {
    setCodeModalOpen(true);
  };

  const handleGoHome = () => {
    if (hasActiveAccess) {
      setShowHomePage(true);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEnterWorkspace = () => {
    setShowHomePage(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#050d1a] text-slate-100">
      <TopBar
        isAuthenticated={hasActiveAccess}
        isShowingLanding={isShowingLanding}
        activeModule={state.activeModule}
        onSelectModule={handleSelectModule}
        onOpenCodeModal={() => setCodeModalOpen(true)}
        onGoHome={handleGoHome}
        onEnterWorkspace={handleEnterWorkspace}
      />

      <main className="flex-1">
        {isShowingLanding ? (
          <LandingAuthPage
            existingSession={state.accessSession}
            isAuthenticated={hasActiveAccess}
            onOpenCodeModal={() => setCodeModalOpen(true)}
            onReturnToApp={handleEnterWorkspace}
          />
        ) : (
          <>
            <HeroOverview
              isAuthenticated={hasActiveAccess}
              hasFullAccess={hasFullAccess}
              hasSampleOrData={hasAnyData}
              completedDaysCount={completedDaysCount}
              vfcCount={state.vfcEntries.length}
              onLoadSample={handleLoadSample}
              onResetData={handleResetData}
              onSelectModule={handleSelectModule}
              onOpenCodeModal={() => setCodeModalOpen(true)}
            />

            <div id="module-workspace">
              <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8">
              {/* Bandeau d'accès utilisateur actif */}
              {state.accessSession && (
                <div className="bg-[#0a1628] border border-[#d4af37]/30 rounded-lg p-4 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="space-y-1 text-xs sm:text-sm min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold text-white">
                        {state.accessSession.user.firstName} {state.accessSession.user.lastName}
                      </span>
                      {typeof state.accessSession.user.age === 'number' && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-300">
                            {state.accessSession.user.age} ans
                          </span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400 break-all">
                        {state.accessSession.user.email}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono">
                      <span className="text-[#f0c850] font-semibold">
                        {getTierDisplayLabel(state.accessSession.tier)}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-300">
                        Code : {state.accessSession.codeUsed}
                      </span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-emerald-400 tabular-nums">
                        {formatRemainingTime(state.accessSession.expiresAt)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={handleGoHome}
                      className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-slate-200 hover:text-white border border-slate-700 text-xs font-medium rounded-md transition-colors sm:whitespace-nowrap"
                    >
                      <Home className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Page d’accueil</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCodeModalOpen(true)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/40 text-xs font-medium rounded-md transition-colors sm:whitespace-nowrap"
                    >
                      <KeyRound className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      Identification &amp; Code
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setShowHomePage(false);
                        setState((prev) => ({ ...prev, accessSession: null }));
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      aria-label="Se déconnecter et revenir à la page d'accueil"
                      className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs text-slate-300 hover:text-white bg-[#050d1a] border border-slate-800 rounded-md transition-colors whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>Déconnexion</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Barre d'onglets fonctionnelle pour basculer entre les 7 modules */}
              <div
                role="tablist"
                aria-label="Modules de l'application VAGALI CSD40°"
                className="flex items-center gap-1.5 p-1.5 bg-[#0a1628] border border-slate-800 rounded-lg overflow-x-auto max-w-full"
              >
                {MODULE_TABS.map((tab) => {
                  const isActive = state.activeModule === tab.id;
                  const isAllowed = isModuleAllowedForTier(tab.id, activeTier);
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => handleSelectModule(tab.id)}
                      className={`inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                          : isAllowed
                          ? 'text-slate-300 hover:text-white hover:bg-[#0f2038]'
                          : 'text-slate-400 hover:text-white hover:bg-[#0f2038]/80'
                      }`}
                    >
                      {!isAllowed && (
                        <Lock
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-[#050d1a]' : 'text-[#d4af37]'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span>{tab.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Contenu du module actif */}
              <div role="tabpanel">
                {!isModuleAllowedForTier(state.activeModule, activeTier) ? (
                  <div className="bg-[#0a1628] border border-[#d4af37]/35 rounded-lg p-6 sm:p-8 space-y-5">
                    <div className="flex items-start gap-3">
                      <Lock className="w-6 h-6 text-[#f0c850] shrink-0 mt-0.5" aria-hidden="true" />
                      <div className="space-y-2 max-w-2xl">
                        <p className="text-xs font-mono text-[#d4af37]">
                          ACCÈS RESTREINT · CODE ACHETEUR OU TESTEUR REQUIS
                        </p>
                        <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                          Ce module est réservé à l’application complète
                        </h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          Votre essai gratuit de 48 heures permet d’utiliser librement le protocole{' '}
                          <strong className="text-white">Reset Rapide (&lt; 60 s)</strong>. Toutes
                          les autres fonctionnalités (Plan 30 Jours, Suivi VFC, Preuves &amp;
                          Anatomie, Débunking &amp; Sécurité, Régulation &amp; Double Attention)
                          sont accessibles uniquement après validation du code d’accès distribué aux
                          acheteurs.
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setCodeModalOpen(true)}
                        className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap"
                      >
                        <KeyRound className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>Saisir mon code d’accès</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSelectModule('urgence')}
                        className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium rounded-md transition-colors text-center sm:whitespace-nowrap"
                      >
                        <span>Revenir au Reset Rapide (48h gratuit)</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {state.activeModule === 'urgence' && (
                      <ModuleUrgence
                        diveDurationSec={state.diveDurationSec}
                        sighCyclesTarget={state.sighCyclesTarget}
                        onChangeDiveDuration={(diveDurationSec) =>
                          setState((prev) => ({ ...prev, diveDurationSec }))
                        }
                        onChangeSighCycles={(sighCyclesTarget) =>
                          setState((prev) => ({ ...prev, sighCyclesTarget }))
                        }
                      />
                    )}

                    {state.activeModule === 'plan30' && (
                      <ModulePlan30Jours
                        selectedDay={state.selectedDay}
                        planProgress={state.planProgress}
                        planDailyRatings={state.planDailyRatings}
                        onSelectDay={(selectedDay) => setState((prev) => ({ ...prev, selectedDay }))}
                        onToggleTask={handleToggleTask}
                        onToggleAllForDay={handleToggleAllForDay}
                        onUpdateDayRating={handleUpdateDayRating}
                      />
                    )}

                    {state.activeModule === 'vfc' && (
                      <ModuleSuiviVfc
                        entries={state.vfcEntries}
                        dailyEntries={state.dailyWellnessEntries}
                        userProfile={state.accessSession?.user ?? null}
                        onAddOrUpdateEntry={handleAddOrUpdateVfc}
                        onDeleteEntry={handleDeleteVfc}
                        onAddOrUpdateDailyEntry={handleAddOrUpdateDailyWellness}
                        onDeleteDailyEntry={handleDeleteDailyWellness}
                        onLoadSample={handleLoadSample}
                      />
                    )}

                    {state.activeModule === 'preuves' && <ModulePreuvesAnatomie />}

                    {state.activeModule === 'debunk' && <ModuleDebunking />}

                    {state.activeModule === 'regulation' && <ModuleRegulationDoubleAttention />}

                    {state.activeModule === 'csd360' && (
                      <ModuleCodeSergeDessel
                        isAuthenticated={hasActiveAccess}
                        accessTier={state.accessSession?.tier ?? null}
                        checkoutUrl={state.checkoutUrl}
                        onSelectModule={handleSelectModule}
                        onGoToAccessGate={handleGoToAccessGate}
                        onOpenCodeModal={() => setCodeModalOpen(true)}
                      />
                    )}
                  </>
                )}
              </div>
            </section>
            </div>
          </>
        )}
      </main>

      <AccessModal
        isOpen={codeModalOpen}
        onClose={() => setCodeModalOpen(false)}
        session={state.accessSession}
        onActivateSession={handleActivateSession}
      />

      <footer className="border-t border-slate-800/80 bg-[#050d1a]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-slate-400">
          <div className="space-y-1">
            <p className="font-semibold text-slate-200">
              VAGALI CSD40° — Inspiré exclusivement de « Code Serge Dessel® — Livre 5 : Le Nerf Vague »
            </p>
            <p>
              Comprendre · Évaluer · Décider · Agir · Mesurer · Adapter — Science · Rigueur · Pratique · Résultats
            </p>
          </div>
          <p className="text-slate-500 max-w-md sm:text-right">
            Outil d’éducation à la santé. Ne constitue ni un avis, ni un diagnostic, ni un
            traitement médical. Données enregistrées localement dans votre navigateur.
          </p>
        </div>
      </footer>
    </div>
  );
}
