import { User } from 'firebase/auth';
import { Cloud, CloudOff, Home, KeyRound, Lock, LogOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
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
  UserProfile,
  VfcEntry,
} from './types/vagus';
import { centralAuthBridge } from './services/centralAuthBridge';
import {
  getCurrentFirebaseIdToken,
  isFirebaseConfigured,
  signOutFromFirebase,
  subscribeToFirebaseAuth,
} from './services/firebaseClient';
import {
  SyncQueueKind,
  SyncStatus,
  createSyncCoordinator,
  markPendingChanges,
  prepareLogoutIsolation,
  pullAndMergeUserData,
  pushUserDataChanges,
} from './services/userDataSync';
import {
  formatRemainingTime,
  getTierDisplayLabel,
  isFullAppTier,
  isModuleAllowedForTier,
  isSessionActive,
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
  userProfile: null,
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
    const parsed = JSON.parse(raw) as Partial<PersistedAppState> & {
      accessSession?: {
        tier?: string;
        codeUsed?: string;
        activatedAt?: number;
        user?: UserProfile;
      } | null;
    };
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

    const legacyProfile = parsed.userProfile ?? parsed.accessSession?.user ?? null;
    const validProfile =
      legacyProfile &&
      typeof legacyProfile.lastName === 'string' &&
      typeof legacyProfile.firstName === 'string' &&
      typeof legacyProfile.email === 'string'
        ? legacyProfile
        : null;

    return {
      activeModule: parsed.activeModule || 'urgence',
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
      userProfile: validProfile,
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
  // Authentification Firebase + droits vérifiés auprès de l'API centrale (jamais dans localStorage)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [accessSession, setAccessSession] = useState<AccessSession | null>(null);
  const [entitlementMessage, setEntitlementMessage] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [showHomePage, setShowHomePage] = useState(false);

  const stateRef = useRef(state);
  stateRef.current = state;
  const skipNextPushRef = useRef(false);
  const syncedUidRef = useRef<string | null>(null);
  const needsRefreshRef = useRef(false);
  const pendingSignupProfileRef = useRef<{ uid: string; profile: UserProfile } | null>(null);
  const activeUserRef = useRef<User | null>(null);
  activeUserRef.current = firebaseUser;
  const coordinatorRef = useRef<ReturnType<typeof createSyncCoordinator> | null>(null);
  if (!coordinatorRef.current) {
    coordinatorRef.current = createSyncCoordinator();
  }
  const runQueuedSyncRef = useRef<(kind: SyncQueueKind) => void>(() => {});

  // Cache local permanent (données utilisateur uniquement — aucun droit d'accès)
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota/storage errors in restricted contexts
    }
  }, [state]);

  const applyPendingProfileIfReady = useCallback((uid: string) => {
    const pending = pendingSignupProfileRef.current;
    if (!pending || pending.uid !== uid) return;
    pendingSignupProfileRef.current = null;
    const current = stateRef.current.userProfile;
    const merged: UserProfile = {
      lastName: current?.lastName || pending.profile.lastName,
      firstName: current?.firstName || pending.profile.firstName,
      age: current?.age ?? pending.profile.age,
      email: pending.profile.email || current?.email || '',
    };
    if (
      !current ||
      current.lastName !== merged.lastName ||
      current.firstName !== merged.firstName ||
      current.age !== merged.age ||
      current.email !== merged.email
    ) {
      coordinatorRef.current?.noteLocalMutation();
      setState((prev) => ({ ...prev, userProfile: merged }));
    }
  }, []);

  const runInitialDataSync = useCallback(
    async (user: User) => {
      const coordinator = coordinatorRef.current!;
      await coordinator.runExclusive(
        'pull',
        async () => {
          const startSeq = coordinator.getMutationSeq();
          setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
          const idToken = await user.getIdToken();
          if (!idToken) return;

          const result = await pullAndMergeUserData(
            idToken,
            user.uid,
            stateRef.current,
            DEFAULT_STATE,
            { hasNewerLocalChanges: () => coordinator.getMutationSeq() !== startSeq }
          );

          // Vérifier que le compte Firebase actif n'a pas changé pendant l'appel réseau
          if (activeUserRef.current?.uid !== user.uid) return;

          setSyncStatus(result.status);
          needsRefreshRef.current = Boolean(result.needsRefresh);

          const isStale = coordinator.getMutationSeq() !== startSeq;
          if (!isStale && result.mergedState && result.mergedState !== stateRef.current) {
            skipNextPushRef.current = true;
            const mergedBusinessState = result.mergedState;
            setState((prev) => ({
              ...mergedBusinessState,
              activeModule: prev.activeModule,
            }));
          }

          if (result.initialReadSucceeded) {
            syncedUidRef.current = user.uid;
            applyPendingProfileIfReady(user.uid);
          } else {
            // Interdire tout PUT tant que GET /data/state n'a pas réussi
            syncedUidRef.current = null;
          }
        },
        (next) => runQueuedSyncRef.current(next)
      );
    },
    [applyPendingProfileIfReady]
  );

  const runPushSync = useCallback(
    async (user: User) => {
      // Bloque tout PUT avant une lecture initiale GET réussie
      if (syncedUidRef.current !== user.uid) return;
      if (needsRefreshRef.current) {
        await runInitialDataSync(user);
        return;
      }

      const coordinator = coordinatorRef.current!;
      await coordinator.runExclusive(
        'push',
        async () => {
          if (syncedUidRef.current !== user.uid) return;
          if (needsRefreshRef.current) {
            coordinator.queue('pull');
            return;
          }

          const startSeq = coordinator.getMutationSeq();
          const snapshot = stateRef.current;
          setSyncStatus(navigator.onLine ? 'syncing' : 'offline');
          const idToken = await getCurrentFirebaseIdToken(false);
          if (!idToken) return;

          const pushed = await pushUserDataChanges(idToken, user.uid, snapshot, undefined, {
            hasNewerLocalChanges: () => coordinator.getMutationSeq() !== startSeq,
          });

          if (activeUserRef.current?.uid !== user.uid) return;

          setSyncStatus(pushed.status);
          if (pushed.needsRefresh) {
            needsRefreshRef.current = true;
            // Si une modification est déjà en attente ou si une nouvelle lecture est requise,
            // relancer un GET avant toute écriture ultérieure.
            if (coordinator.getMutationSeq() !== startSeq) {
              coordinator.queue('pull');
            }
          }

          const isStale = coordinator.getMutationSeq() !== startSeq;
          if (!isStale && pushed.mergedState && pushed.mergedState !== stateRef.current) {
            skipNextPushRef.current = true;
            const mergedBusinessState = pushed.mergedState;
            setState((prev) => ({
              ...mergedBusinessState,
              activeModule: prev.activeModule,
            }));
          }
        },
        (next) => runQueuedSyncRef.current(next)
      );
    },
    [runInitialDataSync]
  );

  useEffect(() => {
    runQueuedSyncRef.current = (kind: SyncQueueKind) => {
      const user = activeUserRef.current;
      if (!user) return;
      if (kind === 'pull' || needsRefreshRef.current || syncedUidRef.current !== user.uid) {
        void runInitialDataSync(user);
      } else {
        void runPushSync(user);
      }
    };
  }, [runInitialDataSync, runPushSync]);

  const verifyUserWithCentralApi = useCallback(
    async (user: User, forceRefresh = false) => {
      const idToken = await user.getIdToken(forceRefresh);
      const entitlement = await centralAuthBridge.verifyClientEntitlement(idToken);
      if (activeUserRef.current?.uid !== user.uid) return;

      if (!entitlement.allowed || !entitlement.tier) {
        setAccessSession(null);
        setEntitlementMessage(entitlement.reason || 'Aucun droit VAGALI actif sur ce compte.');
        setShowHomePage(false);
        syncedUidRef.current = null;
        return;
      }

      const mapped = centralAuthBridge.mapToUserProfile({
        email: user.email || '',
        displayName: user.displayName,
      });
      // Ne jamais réutiliser le profil d'un autre compte non vérifié
      const existingSameAccount =
        syncedUidRef.current === user.uid ? stateRef.current.userProfile : null;
      const mergedProfile: UserProfile = {
        lastName: existingSameAccount?.lastName || mapped.lastName || '',
        firstName: existingSameAccount?.firstName || mapped.firstName || '',
        age: existingSameAccount?.age,
        email: user.email || existingSameAccount?.email || '',
      };

      setEntitlementMessage(null);
      setAccessSession({
        user: mergedProfile,
        uid: user.uid,
        tier: entitlement.tier,
        source: entitlement.source,
        codeUsed: entitlement.codeUsed ?? null,
        activatedAt: entitlement.activatedAt ?? Date.now(),
        expiresAt: entitlement.expiresAt ?? null,
      });

      if (syncedUidRef.current !== user.uid) {
        void runInitialDataSync(user);
      }
    },
    [runInitialDataSync]
  );

  // Observer Firebase Authentication (compte commun aux 3 applications Code Serge Dessel)
  useEffect(() => {
    if (!isFirebaseConfigured()) {
      setFirebaseUser(null);
      setAccessSession(null);
      return;
    }

    return subscribeToFirebaseAuth((user) => {
      const prevUid = activeUserRef.current?.uid ?? null;
      activeUserRef.current = user;
      setFirebaseUser(user);

      if (!user) {
        setAccessSession(null);
        setEntitlementMessage(null);
        setSyncStatus('idle');
        syncedUidRef.current = null;
        needsRefreshRef.current = false;
        pendingSignupProfileRef.current = null;
        setShowHomePage(false);
        return;
      }

      if (prevUid && prevUid !== user.uid) {
        // Sauvegarder d'abord les éventuelles données non synchronisées du compte précédent
        prepareLogoutIsolation(prevUid, stateRef.current);
        // Isolation immédiate lors d'un basculement direct vers un autre compte
        syncedUidRef.current = null;
        needsRefreshRef.current = false;
        pendingSignupProfileRef.current = null;
        coordinatorRef.current?.resetMutationSeq();
        skipNextPushRef.current = true;
        setState(DEFAULT_STATE);
      }

      void verifyUserWithCentralApi(user, false);
    });
  }, [verifyUserWithCentralApi]);

  const hasActiveAccess = Boolean(firebaseUser) && isSessionActive(accessSession);
  const activeTier = hasActiveAccess ? accessSession?.tier ?? null : null;
  const hasFullAccess = isFullAppTier(activeTier);
  const isShowingLanding = !hasActiveAccess || showHomePage;

  // Revérification périodique des droits auprès de l'API centrale
  useEffect(() => {
    if (!firebaseUser || !hasActiveAccess) return;
    const intervalId = window.setInterval(() => {
      void verifyUserWithCentralApi(firebaseUser, false);
    }, 5 * 60 * 1000);
    const onFocus = () => {
      void verifyUserWithCentralApi(firebaseUser, false);
    };
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [firebaseUser, hasActiveAccess, verifyUserWithCentralApi]);

  // Synchronisation automatique (avec debounce) lors de chaque modification de données
  useEffect(() => {
    if (!firebaseUser || !hasActiveAccess) return;
    if (syncedUidRef.current !== firebaseUser.uid) return;
    if (skipNextPushRef.current) {
      skipNextPushRef.current = false;
      return;
    }

    // Incrémenter immédiatement le compteur de mutations et marquer pendingChanges=true
    coordinatorRef.current?.noteLocalMutation();
    markPendingChanges(firebaseUser.uid);

    const timeoutId = window.setTimeout(() => {
      void runPushSync(firebaseUser);
    }, 1200);

    return () => window.clearTimeout(timeoutId);
  }, [
    state.selectedDay,
    state.planProgress,
    state.planDailyRatings,
    state.dailyWellnessEntries,
    state.vfcEntries,
    state.diveDurationSec,
    state.sighCyclesTarget,
    state.userProfile,
    firebaseUser,
    hasActiveAccess,
    runPushSync,
  ]);

  // À la reconnexion réseau : synchronisation complète (lecture, fusion et écriture sous verrou unique)
  useEffect(() => {
    const onOnline = () => {
      if (!firebaseUser || !hasActiveAccess) return;
      void runInitialDataSync(firebaseUser);
    };
    const onOffline = () => {
      if (hasActiveAccess) setSyncStatus('offline');
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [firebaseUser, hasActiveAccess, runInitialDataSync]);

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

  const handleActivateSession = (nextSession: AccessSession) => {
    setShowHomePage(false);
    setEntitlementMessage(null);
    setAccessSession(nextSession);

    const activeUid = nextSession.uid ?? firebaseUser?.uid ?? null;
    if (activeUid && syncedUidRef.current === activeUid) {
      setState((prev) => ({
        ...prev,
        userProfile: nextSession.user,
        activeModule: prev.activeModule === 'csd360' ? 'urgence' : prev.activeModule,
      }));
    } else if (activeUid) {
      // Différer l'application du profil jusqu'après la lecture GET initiale pour ne jamais
      // polluer la sauvegarde d'un compte précédent.
      pendingSignupProfileRef.current = { uid: activeUid, profile: nextSession.user };
      if (firebaseUser) {
        void runInitialDataSync(firebaseUser);
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    setState((prev) => ({ ...prev, userProfile: profile }));
    setAccessSession((prev) => (prev ? { ...prev, user: profile } : prev));
  };

  const handleLogout = async () => {
    const currentUid = activeUserRef.current?.uid ?? firebaseUser?.uid ?? null;
    // Sauvegarder uniquement les éventuelles modifications non synchronisées avant d'isoler la session
    prepareLogoutIsolation(currentUid, stateRef.current);
    setShowHomePage(false);
    setAccessSession(null);
    setEntitlementMessage(null);
    setSyncStatus('idle');
    syncedUidRef.current = null;
    needsRefreshRef.current = false;
    pendingSignupProfileRef.current = null;
    coordinatorRef.current?.resetMutationSeq();
    skipNextPushRef.current = true;
    setState(DEFAULT_STATE);
    await signOutFromFirebase();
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
            existingSession={accessSession}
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
              {accessSession && (
                <div className="bg-[#0a1628] border border-[#d4af37]/30 rounded-lg p-4 sm:px-5 sm:py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div className="space-y-1 text-xs sm:text-sm min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <span className="font-semibold text-white">
                        {accessSession.user.firstName} {accessSession.user.lastName}
                      </span>
                      {typeof accessSession.user.age === 'number' && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-300">
                            {accessSession.user.age} ans
                          </span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-slate-400 break-all">
                        {accessSession.user.email}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono">
                      <span className="text-[#f0c850] font-semibold">
                        {getTierDisplayLabel(accessSession.tier)}
                      </span>
                      {accessSession.codeUsed && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="text-slate-300">
                            Code : {accessSession.codeUsed}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span className="text-emerald-400 tabular-nums">
                        {formatRemainingTime(accessSession.expiresAt)}
                      </span>
                      {syncStatus !== 'idle' && (
                        <>
                          <span aria-hidden="true" className="text-slate-600">·</span>
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            {syncStatus === 'offline' ? (
                              <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>
                              {syncStatus === 'syncing'
                                ? 'Synchronisation…'
                                : syncStatus === 'synced'
                                ? 'Synchronisé'
                                : syncStatus === 'offline'
                                ? 'Hors ligne (cache local)'
                                : 'Sync en attente'}
                            </span>
                          </span>
                        </>
                      )}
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
                      Compte &amp; Accès
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleLogout()}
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
                          ACCÈS RESTREINT · CODE TESTEUR OU DÉVELOPPEUR REQUIS
                        </p>
                        <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-white">
                          Ce module nécessite une connexion valide
                        </h3>
                        <p className="text-sm text-slate-300 leading-relaxed">
                          Veuillez vous connecter avec un code testeur actif (60 jours) ou un code
                          développeur permanent vérifié côté serveur pour accéder à l’ensemble des
                          modules VAGALI CSD40°.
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
                        userProfile={accessSession?.user ?? state.userProfile}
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
                        accessTier={accessSession?.tier ?? null}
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
        firebaseUser={firebaseUser}
        session={accessSession}
        defaultProfile={state.userProfile}
        entitlementMessage={entitlementMessage}
        onActivateSession={handleActivateSession}
        onUpdateProfile={handleUpdateProfile}
        onLogout={handleLogout}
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
