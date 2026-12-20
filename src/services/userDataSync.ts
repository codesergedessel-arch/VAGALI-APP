import {
  DailyWellnessEntry,
  PersistedAppState,
  PlanDailyRatingsMap,
  PlanProgressMap,
  VfcEntry,
} from '../types/vagus';
import {
  CENTRAL_API_BASE_URL,
  VAGALI_APP_ID,
  formatCentralApiError,
} from './centralAuthBridge';

const SYNC_META_STORAGE_KEY = 'vagali_csd40_sync_meta_v1';
const UNSYNCED_BACKUP_PREFIX = 'vagali_csd40_unsynced_backup_v1_';

const PERSISTED_STATE_KEYS: ReadonlyArray<keyof PersistedAppState> = [
  'selectedDay',
  'planProgress',
  'planDailyRatings',
  'dailyWellnessEntries',
  'vfcEntries',
  'diveDurationSec',
  'sighCyclesTarget',
  'userProfile',
];

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface SyncMeta {
  lastSyncedAt: number | null;
  lastSyncedUid: string | null;
  revision: number | null;
  pendingChanges: boolean;
  lastError: string | null;
}

export interface SyncResult {
  ok: boolean;
  status: SyncStatus;
  mergedState?: PersistedAppState;
  revision?: number | null;
  lastSyncedAt?: number;
  error?: string;
  routeMissing?: boolean;
  conflict?: boolean;
  accountSwitched?: boolean;
  initialReadSucceeded?: boolean;
  needsRefresh?: boolean;
  staleResult?: boolean;
}

export interface SyncOptions {
  /** Retourne true si une modification locale plus récente est survenue depuis le début de l'opération. */
  hasNewerLocalChanges?: () => boolean;
}

interface RemoteSnapshot {
  state: Partial<PersistedAppState> | null;
  revision: number | null;
  updatedAt: number | null;
}

interface FetchStateOutcome {
  ok: boolean;
  snapshot?: RemoteSnapshot;
  httpStatus?: number;
  routeMissing?: boolean;
  networkError?: boolean;
  error?: string;
}

interface PutStateOutcome {
  ok: boolean;
  revision?: number | null;
  httpStatus?: number;
  conflict?: boolean;
  routeMissing?: boolean;
  networkError?: boolean;
  error?: string;
}

export type SyncQueueKind = 'pull' | 'push';

/**
 * Verrou asynchrone unique partagé par la synchronisation initiale,
 * l'événement online et le debounce d'écriture PUT.
 * Acquiert le verrou de façon synchrone (avant tout await getIdToken).
 */
export function createSyncCoordinator() {
  let locked = false;
  let queuedKind: SyncQueueKind | null = null;
  let mutationSeq = 0;

  return {
    isLocked(): boolean {
      return locked;
    },
    getMutationSeq(): number {
      return mutationSeq;
    },
    noteLocalMutation(): number {
      mutationSeq += 1;
      return mutationSeq;
    },
    resetMutationSeq(): void {
      mutationSeq = 0;
    },
    queue(kind: SyncQueueKind): void {
      if (queuedKind === 'pull') return;
      queuedKind = kind;
    },
    consumeQueued(): SyncQueueKind | null {
      const next = queuedKind;
      queuedKind = null;
      return next;
    },
    async runExclusive(
      kind: SyncQueueKind,
      task: () => Promise<void>,
      onQueued: (next: SyncQueueKind) => void
    ): Promise<boolean> {
      if (locked) {
        this.queue(kind);
        return false;
      }
      locked = true;
      try {
        await task();
      } finally {
        locked = false;
        const next = this.consumeQueued();
        if (next) {
          onQueued(next);
        }
      }
      return true;
    },
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function parseRevision(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) {
    return value;
  }
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value);
    if (Number.isInteger(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  return null;
}

function parseTimestamp(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    return value < 1_000_000_000_000 ? value * 1000 : value;
  }
  if (typeof value === 'string' && value.trim()) {
    const asNumber = Number(value);
    if (Number.isFinite(asNumber) && asNumber > 0) {
      return asNumber < 1_000_000_000_000 ? asNumber * 1000 : asNumber;
    }
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function hasAnyPersistedStateKey(obj: Record<string, unknown>): boolean {
  return PERSISTED_STATE_KEYS.some((key) => key in obj);
}

function emptyMeta(): SyncMeta {
  return {
    lastSyncedAt: null,
    lastSyncedUid: null,
    revision: null,
    pendingChanges: false,
    lastError: null,
  };
}

export function readSyncMeta(): SyncMeta {
  if (typeof window === 'undefined') {
    return emptyMeta();
  }
  try {
    const raw = window.localStorage.getItem(SYNC_META_STORAGE_KEY);
    if (!raw) {
      return emptyMeta();
    }
    const parsed = JSON.parse(raw) as Partial<SyncMeta>;
    return {
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
      lastSyncedUid: typeof parsed.lastSyncedUid === 'string' ? parsed.lastSyncedUid : null,
      revision: parseRevision(parsed.revision),
      pendingChanges: Boolean(parsed.pendingChanges),
      lastError: typeof parsed.lastError === 'string' ? parsed.lastError : null,
    };
  } catch {
    return emptyMeta();
  }
}

export function writeSyncMeta(meta: SyncMeta): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYNC_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignorer les erreurs de quota local
  }
}

/**
 * Marque immédiatement la présence de modifications locales en attente de synchronisation
 * pour le compte courant (sans jamais contaminer un autre compte Firebase).
 */
export function markPendingChanges(uid: string): void {
  if (!uid) return;
  const meta = readSyncMeta();
  if (meta.lastSyncedUid && meta.lastSyncedUid !== uid) {
    return;
  }
  writeSyncMeta({
    ...meta,
    lastSyncedUid: meta.lastSyncedUid ?? uid,
    pendingChanges: true,
  });
}

function saveAccountBackup(uid: string, state: PersistedAppState): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.setItem(`${UNSYNCED_BACKUP_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // Ignorer les erreurs de quota local
  }
}

export function readAccountBackup(uid: string): Partial<PersistedAppState> | null {
  if (typeof window === 'undefined' || !uid) return null;
  try {
    const raw = window.localStorage.getItem(`${UNSYNCED_BACKUP_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isPlainObject(parsed) ? (parsed as Partial<PersistedAppState>) : null;
  } catch {
    return null;
  }
}

function clearAccountBackup(uid: string): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    window.localStorage.removeItem(`${UNSYNCED_BACKUP_PREFIX}${uid}`);
  } catch {
    // Ignorer les erreurs de stockage
  }
}

export function hasLocalUserData(state: PersistedAppState): boolean {
  return (
    Object.keys(state.planProgress).length > 0 ||
    Object.keys(state.planDailyRatings).length > 0 ||
    state.dailyWellnessEntries.length > 0 ||
    state.vfcEntries.length > 0 ||
    state.userProfile !== null
  );
}

/**
 * Prépare la déconnexion d'un compte Firebase :
 * - ne sauvegarde que les données réellement non synchronisées (pendingChanges === true) ;
 * - réinitialise les métadonnées actives pour isoler totalement le compte suivant.
 */
export function prepareLogoutIsolation(uid: string | null, currentState: PersistedAppState): void {
  const meta = readSyncMeta();
  const ownerUid = meta.lastSyncedUid ?? uid;
  const ownsState = !meta.lastSyncedUid || !uid || meta.lastSyncedUid === uid;

  if (ownerUid && ownsState && meta.pendingChanges && hasLocalUserData(currentState)) {
    saveAccountBackup(ownerUid, currentState);
  }
  writeSyncMeta(emptyMeta());
}

/**
 * Extrait l'état distant, la révision et l'horodatage serveur sans inventer de révision :
 * `revision` vaut `0` uniquement si le Worker l'a explicitement renvoyée, sinon `null`.
 */
export function extractRemoteSnapshot(raw: unknown): RemoteSnapshot {
  if (!isPlainObject(raw)) {
    return { state: null, revision: null, updatedAt: null };
  }

  const dataObj = isPlainObject(raw.data) ? raw.data : null;

  const revision =
    parseRevision(raw.revision ?? raw.rev ?? raw.version) ??
    (dataObj ? parseRevision(dataObj.revision ?? dataObj.rev ?? dataObj.version) : null);

  const updatedAt =
    parseTimestamp(raw.updatedAt ?? raw.updated_at) ??
    (dataObj ? parseTimestamp(dataObj.updatedAt ?? dataObj.updated_at) : null);

  // Cas explicite : champ "state" présent à la racine (ex. { app, state: null, revision: 0 })
  if ('state' in raw) {
    if (raw.state === null || raw.state === undefined) {
      return { state: null, revision, updatedAt };
    }
    if (isPlainObject(raw.state)) {
      return {
        state: raw.state as Partial<PersistedAppState>,
        revision,
        updatedAt,
      };
    }
    return { state: null, revision, updatedAt };
  }

  // Cas imbriqué dans "data"
  if (dataObj) {
    if ('state' in dataObj) {
      if (dataObj.state === null || dataObj.state === undefined) {
        return { state: null, revision, updatedAt };
      }
      if (isPlainObject(dataObj.state)) {
        return {
          state: dataObj.state as Partial<PersistedAppState>,
          revision,
          updatedAt,
        };
      }
      return { state: null, revision, updatedAt };
    }
    if (isPlainObject(dataObj.VAGALI)) {
      return {
        state: dataObj.VAGALI as Partial<PersistedAppState>,
        revision,
        updatedAt,
      };
    }
    if (hasAnyPersistedStateKey(dataObj)) {
      return {
        state: dataObj as Partial<PersistedAppState>,
        revision,
        updatedAt,
      };
    }
    return { state: null, revision, updatedAt };
  }

  if (hasAnyPersistedStateKey(raw)) {
    return {
      state: raw as Partial<PersistedAppState>,
      revision,
      updatedAt,
    };
  }

  return { state: null, revision, updatedAt };
}

/**
 * Fusion non destructive entre l'état local (existant / hors ligne) et l'état distant :
 * aucune donnée locale ou distante n'est supprimée lors de la migration ou d'un conflit.
 */
export function mergePersistedStates(
  local: PersistedAppState,
  remote: Partial<PersistedAppState>
): { merged: PersistedAppState; localHasAdditions: boolean } {
  let localHasAdditions = false;

  // 1. Plan 30 jours : union des tâches cochées
  const mergedPlan: PlanProgressMap = {};
  const remotePlan =
    remote.planProgress && typeof remote.planProgress === 'object' ? remote.planProgress : {};
  const allDays = new Set<number>([
    ...Object.keys(remotePlan).map(Number),
    ...Object.keys(local.planProgress).map(Number),
  ]);
  for (const day of allDays) {
    if (!Number.isFinite(day) || day < 1 || day > 30) continue;
    const rDay = remotePlan[day] || {};
    const lDay = local.planProgress[day] || {};
    const mergedDay: Record<string, boolean> = { ...rDay };
    for (const [taskId, checked] of Object.entries(lDay)) {
      if (checked && !rDay[taskId]) {
        mergedDay[taskId] = true;
        localHasAdditions = true;
      } else if (mergedDay[taskId] === undefined) {
        mergedDay[taskId] = Boolean(checked);
      }
    }
    mergedPlan[day] = mergedDay;
  }

  // 2. Notes quotidiennes du plan 30 jours
  const mergedRatings: PlanDailyRatingsMap = {};
  const remoteRatings =
    remote.planDailyRatings && typeof remote.planDailyRatings === 'object'
      ? remote.planDailyRatings
      : {};
  const ratingDays = new Set<number>([
    ...Object.keys(remoteRatings).map(Number),
    ...Object.keys(local.planDailyRatings).map(Number),
  ]);
  for (const day of ratingDays) {
    if (!Number.isFinite(day) || day < 1 || day > 30) continue;
    const r = remoteRatings[day] || {};
    const l = local.planDailyRatings[day] || {};
    if (
      (l.sleepQuality !== undefined && r.sleepQuality === undefined) ||
      (l.stressLevel !== undefined && r.stressLevel === undefined)
    ) {
      localHasAdditions = true;
    }
    mergedRatings[day] = {
      sleepQuality: r.sleepQuality ?? l.sleepQuality,
      stressLevel: r.stressLevel ?? l.stressLevel,
    };
  }

  // 3. Relevés quotidiens (par date)
  const wellnessByDate = new Map<string, DailyWellnessEntry>();
  if (Array.isArray(remote.dailyWellnessEntries)) {
    for (const entry of remote.dailyWellnessEntries) {
      if (entry && typeof entry.date === 'string') {
        wellnessByDate.set(entry.date, entry);
      }
    }
  }
  for (const entry of local.dailyWellnessEntries) {
    if (!entry || typeof entry.date !== 'string') continue;
    if (!wellnessByDate.has(entry.date)) {
      wellnessByDate.set(entry.date, entry);
      localHasAdditions = true;
    }
  }
  const mergedWellness = Array.from(wellnessByDate.values()).sort((a, b) =>
    a.date.localeCompare(b.date)
  );

  // 4. Relevés hebdomadaires VFC (par numéro de semaine)
  const vfcByWeek = new Map<number, VfcEntry>();
  if (Array.isArray(remote.vfcEntries)) {
    for (const entry of remote.vfcEntries) {
      if (entry && typeof entry.weekNumber === 'number') {
        vfcByWeek.set(entry.weekNumber, entry);
      }
    }
  }
  for (const entry of local.vfcEntries) {
    if (!entry || typeof entry.weekNumber !== 'number') continue;
    if (!vfcByWeek.has(entry.weekNumber)) {
      vfcByWeek.set(entry.weekNumber, entry);
      localHasAdditions = true;
    }
  }
  const mergedVfc = Array.from(vfcByWeek.values()).sort((a, b) => a.weekNumber - b.weekNumber);

  // 5. Profil indicatif (non destructif)
  const remoteProfile =
    remote.userProfile && typeof remote.userProfile === 'object' ? remote.userProfile : null;
  const mergedProfile = remoteProfile
    ? {
        lastName: remoteProfile.lastName || local.userProfile?.lastName || '',
        firstName: remoteProfile.firstName || local.userProfile?.firstName || '',
        age: remoteProfile.age ?? local.userProfile?.age,
        email: remoteProfile.email || local.userProfile?.email || '',
      }
    : local.userProfile;
  if (!remoteProfile && local.userProfile) {
    localHasAdditions = true;
  }

  return {
    merged: {
      // Préférence de navigation strictement locale : ne jamais écraser par une valeur distante
      activeModule: local.activeModule || 'urgence',
      selectedDay:
        typeof remote.selectedDay === 'number' && remote.selectedDay >= 1 && remote.selectedDay <= 30
          ? remote.selectedDay
          : local.selectedDay,
      planProgress: mergedPlan,
      planDailyRatings: mergedRatings,
      dailyWellnessEntries: mergedWellness,
      vfcEntries: mergedVfc,
      diveDurationSec:
        typeof remote.diveDurationSec === 'number' ? remote.diveDurationSec : local.diveDurationSec,
      sighCyclesTarget:
        typeof remote.sighCyclesTarget === 'number'
          ? remote.sighCyclesTarget
          : local.sighCyclesTarget,
      userProfile: mergedProfile,
    },
    localHasAdditions,
  };
}

async function fetchRemoteStateSnapshot(firebaseIdToken: string): Promise<FetchStateOutcome> {
  try {
    const response = await fetch(
      `${CENTRAL_API_BASE_URL}/data/state?app=${encodeURIComponent(VAGALI_APP_ID)}`,
      {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${firebaseIdToken}`,
          Accept: 'application/json',
        },
      }
    );

    if (response.status === 404 || response.status === 405) {
      return {
        ok: false,
        httpStatus: response.status,
        routeMissing: true,
        error: `La route GET /data/state a retourné ${response.status} sur l’API centrale.`,
      };
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      return {
        ok: false,
        httpStatus: response.status,
        error: formatCentralApiError(
          response.status,
          body,
          `Impossible de récupérer l’état synchronisé (${response.status}).`
        ),
      };
    }

    const raw = await response.json().catch(() => null);
    return {
      ok: true,
      httpStatus: response.status,
      snapshot: extractRemoteSnapshot(raw),
    };
  } catch {
    return {
      ok: false,
      networkError: true,
      error: 'API centrale inaccessible (réseau ou CORS) — cache local conservé.',
    };
  }
}

async function executePutState(
  firebaseIdToken: string,
  state: PersistedAppState,
  expectedRevision: number
): Promise<PutStateOutcome> {
  try {
    // Exclure activeModule (préférence de navigation locale) des données métier synchronisées
    const { activeModule: _localNavigationOnly, ...syncableState } = state;
    const response = await fetch(`${CENTRAL_API_BASE_URL}/data/state`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${firebaseIdToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        app: VAGALI_APP_ID,
        state: syncableState,
        expectedRevision,
      }),
    });

    if (response.status === 404 || response.status === 405) {
      return {
        ok: false,
        httpStatus: response.status,
        routeMissing: true,
        error: `La route PUT /data/state a retourné ${response.status} sur l’API centrale.`,
      };
    }

    if (response.status === 409) {
      const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      const fromBody =
        (typeof body.error === 'string' && body.error) ||
        (typeof body.message === 'string' && body.message);
      return {
        ok: false,
        httpStatus: 409,
        conflict: true,
        error:
          fromBody ||
          'Conflit de version (409) : des modifications ont été enregistrées sur un autre appareil.',
      };
    }

    if (!response.ok) {
      const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      return {
        ok: false,
        httpStatus: response.status,
        error: formatCentralApiError(
          response.status,
          body,
          `Erreur de synchronisation (${response.status}).`
        ),
      };
    }

    const raw = await response.json().catch(() => null);
    const parsed = extractRemoteSnapshot(raw);
    return {
      ok: true,
      httpStatus: response.status,
      revision: parsed.revision,
    };
  } catch {
    return {
      ok: false,
      networkError: true,
      error: 'Synchronisation impossible (hors ligne ou CORS). Données conservées en cache local.',
    };
  }
}

/**
 * Enregistre l'état courant via PUT /data/state avec `{ app, state, expectedRevision }`.
 * - Refuse d'écrire sans révision serveur valide (jamais de repli silencieux à 0).
 * - Protège toute modification survenue pendant le PUT grâce à `hasNewerLocalChanges`.
 * - Sur conflit 409 : relit GET /data/state, fusionne sans perte, puis effectue une seule
 *   nouvelle tentative si GET a renvoyé une révision valide.
 */
export async function pushUserDataChanges(
  firebaseIdToken: string,
  uid: string,
  state: PersistedAppState,
  expectedRevisionOverride?: number | null,
  options?: SyncOptions
): Promise<SyncResult> {
  const meta = readSyncMeta();
  const isStale = () => Boolean(options?.hasNewerLocalChanges?.());

  // Protection stricte contre tout transfert accidentel entre deux comptes Firebase
  if (meta.lastSyncedUid && meta.lastSyncedUid !== uid) {
    return {
      ok: false,
      status: 'error',
      error:
        'Changement de compte détecté : synchronisation suspendue jusqu’à la relecture de l’état du compte actif.',
    };
  }

  const effectiveRevision =
    typeof expectedRevisionOverride === 'number' ? expectedRevisionOverride : meta.revision;

  // Ne jamais inventer expectedRevision: 0 lorsque la révision serveur est inconnue
  if (effectiveRevision === null) {
    const msg =
      'Révision serveur inconnue — une nouvelle lecture GET /data/state est requise avant toute écriture.';
    writeSyncMeta({
      ...meta,
      lastSyncedUid: meta.lastSyncedUid ?? uid,
      revision: null,
      pendingChanges: true,
      lastError: msg,
    });
    return {
      ok: false,
      status: 'error',
      revision: null,
      needsRefresh: true,
      error: msg,
    };
  }

  if (!navigator.onLine) {
    writeSyncMeta({
      ...meta,
      lastSyncedUid: meta.lastSyncedUid ?? uid,
      revision: meta.revision,
      pendingChanges: true,
      lastError: 'Hors connexion — modifications conservées localement.',
    });
    return {
      ok: false,
      status: 'offline',
      revision: meta.revision,
      error: 'Hors connexion — modifications conservées localement.',
    };
  }

  const attempt = await executePutState(firebaseIdToken, state, effectiveRevision);

  if (attempt.ok) {
    const now = Date.now();
    const stale = isStale();
    const nextRevision: number | null =
      typeof attempt.revision === 'number' ? attempt.revision : null;
    const missingRevision = nextRevision === null;
    const nextPending = stale;

    writeSyncMeta({
      lastSyncedAt: now,
      lastSyncedUid: uid,
      revision: nextRevision,
      pendingChanges: nextPending,
      lastError: missingRevision
        ? 'Révision absente de la réponse PUT : prochaine écriture précédée d’un GET.'
        : null,
    });

    if (!stale && !missingRevision) {
      clearAccountBackup(uid);
    }

    return {
      ok: true,
      status: 'synced',
      revision: nextRevision,
      lastSyncedAt: now,
      needsRefresh: missingRevision,
      staleResult: stale,
    };
  }

  // Résolution unique et bornée d'un conflit HTTP 409
  if (attempt.conflict) {
    const remoteRes = await fetchRemoteStateSnapshot(firebaseIdToken);
    if (!remoteRes.ok || !remoteRes.snapshot || remoteRes.snapshot.revision === null) {
      const msg =
        remoteRes.error ||
        'Conflit de version (409) : impossible d’obtenir une révision serveur valide. Données conservées localement.';
      writeSyncMeta({
        ...meta,
        lastSyncedUid: uid,
        revision: null,
        pendingChanges: true,
        lastError: msg,
      });
      return {
        ok: false,
        status: remoteRes.networkError ? 'offline' : 'error',
        mergedState: isStale() ? undefined : state,
        revision: null,
        conflict: true,
        needsRefresh: true,
        staleResult: isStale(),
        error: msg,
      };
    }

    const freshRevision = remoteRes.snapshot.revision;
    const merged = remoteRes.snapshot.state
      ? mergePersistedStates(state, remoteRes.snapshot.state).merged
      : state;

    // Si une modification locale plus récente est survenue pendant le GET, ne pas écraser
    // avec un ancien snapshot : enregistrer la révision fraîche et laisser le tour suivant pousser.
    if (isStale()) {
      const msg = 'Conflit résolu en attente de la modification locale plus récente.';
      writeSyncMeta({
        ...meta,
        lastSyncedUid: uid,
        revision: freshRevision,
        pendingChanges: true,
        lastError: msg,
      });
      return {
        ok: false,
        status: 'syncing',
        revision: freshRevision,
        conflict: true,
        staleResult: true,
        error: msg,
      };
    }

    const retry = await executePutState(firebaseIdToken, merged, freshRevision);
    const staleAfterRetry = isStale();

    if (retry.ok) {
      const now = Date.now();
      const nextRevision: number | null =
        typeof retry.revision === 'number' ? retry.revision : null;
      const missingRevision = nextRevision === null;
      writeSyncMeta({
        lastSyncedAt: now,
        lastSyncedUid: uid,
        revision: nextRevision,
        pendingChanges: staleAfterRetry,
        lastError: missingRevision
          ? 'Révision absente de la réponse PUT : prochaine écriture précédée d’un GET.'
          : null,
      });
      if (!staleAfterRetry && !missingRevision) {
        clearAccountBackup(uid);
      }
      return {
        ok: true,
        status: 'synced',
        mergedState: staleAfterRetry ? undefined : merged,
        revision: nextRevision,
        lastSyncedAt: now,
        needsRefresh: missingRevision,
        staleResult: staleAfterRetry,
      };
    }

    const msg = retry.conflict
      ? 'Conflit persistant après nouvelle tentative. Vos données locales sont conservées et restent en attente de synchronisation.'
      : retry.error || 'Échec de la nouvelle tentative après conflit.';
    writeSyncMeta({
      ...meta,
      lastSyncedUid: uid,
      revision: freshRevision,
      pendingChanges: true,
      lastError: msg,
    });
    return {
      ok: false,
      status: retry.networkError ? 'offline' : 'error',
      mergedState: staleAfterRetry ? undefined : merged,
      revision: freshRevision,
      conflict: Boolean(retry.conflict),
      routeMissing: retry.routeMissing,
      staleResult: staleAfterRetry,
      error: msg,
    };
  }

  const fallbackMsg = attempt.error || 'Erreur de synchronisation.';
  writeSyncMeta({
    ...meta,
    lastSyncedUid: meta.lastSyncedUid ?? uid,
    pendingChanges: true,
    lastError: fallbackMsg,
  });
  return {
    ok: false,
    status: attempt.networkError ? 'offline' : 'error',
    routeMissing: attempt.routeMissing,
    revision: meta.revision,
    staleResult: isStale(),
    error: fallbackMsg,
  };
}

/**
 * Récupère l'état serveur via GET /data/state?app=VAGALI :
 * - refuse de valider la lecture initiale si GET échoue ou omet une `revision` valide ;
 * - isole immédiatement les données d'un ancien compte (et ne sauvegarde que les données
 *   réellement non synchronisées) ;
 * - ne restaure jamais les données d'un autre UID ;
 * - protège les modifications locales survenues pendant l'appel grâce à `hasNewerLocalChanges`.
 */
export async function pullAndMergeUserData(
  firebaseIdToken: string,
  uid: string,
  localState: PersistedAppState,
  emptyBaseState: PersistedAppState,
  options?: SyncOptions
): Promise<SyncResult> {
  const isStale = () => Boolean(options?.hasNewerLocalChanges?.());
  const meta = readSyncMeta();
  const isDifferentAccount = Boolean(meta.lastSyncedUid && meta.lastSyncedUid !== uid);

  const isolatePreviousAccountIfNeeded = () => {
    if (!isDifferentAccount) return;
    // Ne sauvegarder QUE les données réellement non synchronisées de l'ancien compte
    if (meta.lastSyncedUid && meta.pendingChanges && hasLocalUserData(localState)) {
      saveAccountBackup(meta.lastSyncedUid, localState);
    }
  };

  if (!navigator.onLine) {
    if (isDifferentAccount) {
      isolatePreviousAccountIfNeeded();
      const backupForUid = readAccountBackup(uid);
      const isolated = backupForUid
        ? mergePersistedStates(emptyBaseState, backupForUid).merged
        : emptyBaseState;
      return {
        ok: false,
        status: 'offline',
        mergedState: isolated,
        accountSwitched: true,
        initialReadSucceeded: false,
        error: 'Hors connexion — compte isolé, aucune écriture distante avant lecture réussie.',
      };
    }

    // Même compte ou premier compte : préserver les données locales sans autoriser de PUT
    if (hasLocalUserData(localState) && (meta.pendingChanges || !meta.lastSyncedUid)) {
      saveAccountBackup(uid, localState);
      writeSyncMeta({
        ...meta,
        lastSyncedUid: meta.lastSyncedUid ?? uid,
        pendingChanges: true,
        lastError: 'Hors connexion — données sauvegardées en attente de lecture distante.',
      });
    }
    return {
      ok: false,
      status: 'offline',
      mergedState: localState,
      initialReadSucceeded: false,
      error: 'Hors connexion — cache local conservé en attente de lecture distante.',
    };
  }

  const remoteRes = await fetchRemoteStateSnapshot(firebaseIdToken);
  if (!remoteRes.ok || !remoteRes.snapshot || remoteRes.snapshot.revision === null) {
    const errorMsg =
      remoteRes.error ||
      'Révision serveur absente ou invalide dans la réponse GET /data/state — écriture bloquée.';

    if (isDifferentAccount) {
      isolatePreviousAccountIfNeeded();
      const backupForUid = readAccountBackup(uid);
      const isolated = backupForUid
        ? mergePersistedStates(emptyBaseState, backupForUid).merged
        : emptyBaseState;
      // Ne pas écraser lastSyncedUid tant que le nouveau compte n'a pas lu le serveur,
      // tout en affichant strictement les données isolées du nouveau compte.
      return {
        ok: false,
        status: remoteRes.networkError ? 'offline' : 'error',
        mergedState: isolated,
        accountSwitched: true,
        initialReadSucceeded: false,
        needsRefresh: true,
        routeMissing: remoteRes.routeMissing,
        error: errorMsg,
      };
    }

    // Conserver une sauvegarde isolée uniquement si les données ne sont pas déjà synchronisées
    const hasUnsynced = meta.pendingChanges || (!meta.lastSyncedUid && hasLocalUserData(localState));
    if (hasUnsynced && hasLocalUserData(localState)) {
      saveAccountBackup(uid, localState);
    }
    writeSyncMeta({
      ...meta,
      lastSyncedUid: meta.lastSyncedUid ?? uid,
      revision: null,
      pendingChanges: hasUnsynced,
      lastError: errorMsg,
    });
    return {
      ok: false,
      status: remoteRes.networkError ? 'offline' : 'error',
      mergedState: localState,
      initialReadSucceeded: false,
      needsRefresh: true,
      routeMissing: remoteRes.routeMissing,
      error: errorMsg,
    };
  }

  const remoteState = remoteRes.snapshot.state;
  const remoteRevision = remoteRes.snapshot.revision;

  // Isolation stricte inter-comptes
  const backupForUid = readAccountBackup(uid);
  let effectiveLocal: PersistedAppState;

  if (isDifferentAccount) {
    isolatePreviousAccountIfNeeded();
    effectiveLocal = backupForUid
      ? mergePersistedStates(emptyBaseState, backupForUid).merged
      : emptyBaseState;
  } else if (backupForUid) {
    effectiveLocal = mergePersistedStates(localState, backupForUid).merged;
  } else {
    effectiveLocal = localState;
  }

  let merged: PersistedAppState;
  let localHasAdditions: boolean;

  if (remoteState === null) {
    // Nouvel utilisateur (state: null, revision explicite ex. 0)
    merged = effectiveLocal;
    localHasAdditions = hasLocalUserData(effectiveLocal);
  } else {
    const mergeResult = mergePersistedStates(effectiveLocal, remoteState);
    merged = mergeResult.merged;
    localHasAdditions = mergeResult.localHasAdditions;
  }

  const sameUidPending = !isDifferentAccount && meta.pendingChanges;
  const hasRecoveredBackup = Boolean(backupForUid);
  const shouldPush = localHasAdditions || sameUidPending || hasRecoveredBackup;

  // Lecture initiale réussie : enregistrer l'UID actif et la révision confirmée par GET
  writeSyncMeta({
    lastSyncedAt: isDifferentAccount ? null : meta.lastSyncedAt,
    lastSyncedUid: uid,
    revision: remoteRevision,
    pendingChanges: shouldPush || isStale(),
    lastError: null,
  });

  if (isStale()) {
    return {
      ok: true,
      status: 'syncing',
      revision: remoteRevision,
      accountSwitched: isDifferentAccount,
      initialReadSucceeded: true,
      staleResult: true,
    };
  }

  if (shouldPush) {
    const pushed = await pushUserDataChanges(firebaseIdToken, uid, merged, remoteRevision, options);
    return {
      ok: pushed.ok,
      status: pushed.status,
      mergedState: pushed.staleResult ? undefined : pushed.mergedState ?? merged,
      revision: pushed.revision ?? remoteRevision,
      lastSyncedAt: pushed.lastSyncedAt,
      error: pushed.error,
      routeMissing: pushed.routeMissing,
      conflict: pushed.conflict,
      accountSwitched: isDifferentAccount,
      initialReadSucceeded: true,
      needsRefresh: pushed.needsRefresh,
      staleResult: pushed.staleResult,
    };
  }

  const now = Date.now();
  writeSyncMeta({
    lastSyncedAt: now,
    lastSyncedUid: uid,
    revision: remoteRevision,
    pendingChanges: isStale(),
    lastError: null,
  });
  if (!isStale()) {
    clearAccountBackup(uid);
  }

  return {
    ok: true,
    status: 'synced',
    mergedState: merged,
    revision: remoteRevision,
    lastSyncedAt: now,
    accountSwitched: isDifferentAccount,
    initialReadSucceeded: true,
    staleResult: isStale(),
  };
}
