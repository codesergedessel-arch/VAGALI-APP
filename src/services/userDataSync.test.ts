import assert from 'node:assert/strict';
import type { ModuleId, PersistedAppState } from '../types/vagus';
import {
  createSyncCoordinator,
  extractRemoteSnapshot,
  markPendingChanges,
  mergePersistedStates,
  prepareLogoutIsolation,
  pullAndMergeUserData,
  pushUserDataChanges,
  readAccountBackup,
  readSyncMeta,
} from './userDataSync';
import { formatCentralApiError } from './centralAuthBridge';

const storage = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = {
  localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
  },
};

function setOnline(online: boolean): void {
  Object.defineProperty(globalThis, 'navigator', {
    value: { onLine: online },
    configurable: true,
  });
}

function resetEnv(): void {
  storage.clear();
  setOnline(true);
}

const EMPTY: PersistedAppState = {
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

const SAMPLE_A: PersistedAppState = {
  ...EMPTY,
  selectedDay: 7,
  vfcEntries: [
    {
      id: 'vfc-a-1',
      weekNumber: 1,
      date: '2026-12-01',
      restingVfcMs: 58,
      stressLevel: 4,
      sleepQuality: 8,
    },
  ],
  userProfile: { lastName: 'Dupont', firstName: 'Alice', age: 44, email: 'alice@example.com' },
};

const SAMPLE_B: PersistedAppState = {
  ...EMPTY,
  selectedDay: 3,
  vfcEntries: [
    {
      id: 'vfc-b-1',
      weekNumber: 1,
      date: '2026-12-02',
      restingVfcMs: 62,
      stressLevel: 3,
      sleepQuality: 9,
    },
  ],
  userProfile: { lastName: 'Martin', firstName: 'Bob', age: 49, email: 'bob@example.com' },
};

async function runTests(): Promise<void> {
  // Test 1: extractRemoteSnapshot ne fabrique jamais revision: 0 quand absente
  assert.deepEqual(extractRemoteSnapshot({ app: 'VAGALI', state: null, revision: 0 }), {
    state: null,
    revision: 0,
    updatedAt: null,
  });
  assert.deepEqual(extractRemoteSnapshot({ app: 'VAGALI', state: null }), {
    state: null,
    revision: null,
    updatedAt: null,
  });
  assert.deepEqual(extractRemoteSnapshot({ data: { state: null, revision: 0 } }), {
    state: null,
    revision: 0,
    updatedAt: null,
  });

  // Test 2: diagnostic EMAIL_NOT_VERIFIED traduit clairement
  const emailMsg = formatCentralApiError(
    401,
    { error: 'Authentication failed', diagnostic: 'EMAIL_NOT_VERIFIED' },
    'fallback'
  );
  assert.ok(emailMsg.includes('e-mail') && emailMsg.includes('vérifiée'));

  // Test 3: GET initial avec state: null, revision: 0 => succès, aucun PUT inutile
  resetEnv();
  const calls: { method: string; url: string; body?: Record<string, unknown> }[] = [];
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method: init?.method || 'GET', url: String(url), body });
    return new Response(JSON.stringify({ app: 'VAGALI', state: null, revision: 0 }), {
      status: 200,
    });
  }) as typeof fetch;

  const r1 = await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  assert.equal(r1.ok, true);
  assert.equal(r1.initialReadSucceeded, true);
  assert.equal(r1.revision, 0);
  assert.equal(calls.length, 1);
  assert.equal(readSyncMeta().revision, 0);

  // Test 4: GET initial SANS revision => bloqué (initialReadSucceeded=false, needsRefresh=true)
  resetEnv();
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ app: 'VAGALI', state: null }), { status: 200 })) as typeof fetch;
  const rNoRev = await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  assert.equal(rNoRev.ok, false);
  assert.equal(rNoRev.initialReadSucceeded, false);
  assert.equal(rNoRev.needsRefresh, true);
  assert.equal(readSyncMeta().revision, null);

  // Test 5: PUT refusé si revision est null (jamais de expectedRevision: 0 silencieux)
  calls.length = 0;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ method: init?.method || 'GET', url: String(url) });
    return new Response(JSON.stringify({ ok: true, revision: 1 }), { status: 200 });
  }) as typeof fetch;
  const rBlockedPut = await pushUserDataChanges('tokA', 'uidA', SAMPLE_A);
  assert.equal(rBlockedPut.ok, false);
  assert.equal(rBlockedPut.needsRefresh, true);
  assert.equal(calls.length, 0); // Aucun appel HTTP envoyé !

  // Test 6: PUT 2xx sans revision => revision=null, needsRefresh=true, prochaine écriture bloquée jusqu'au GET
  resetEnv();
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if ((init?.method || 'GET') === 'GET') {
      return new Response(JSON.stringify({ state: SAMPLE_A, revision: 2 }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200 });
  }) as typeof fetch;
  await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  assert.equal(readSyncMeta().revision, 2);
  markPendingChanges('uidA');
  const rPutNoRev = await pushUserDataChanges('tokA', 'uidA', SAMPLE_A);
  assert.equal(rPutNoRev.ok, true);
  assert.equal(rPutNoRev.needsRefresh, true);
  assert.equal(readSyncMeta().revision, null);
  calls.length = 0;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ method: init?.method || 'GET', url: String(url) });
    return new Response(JSON.stringify({ ok: true, revision: 3 }), { status: 200 });
  }) as typeof fetch;
  const rNextBlocked = await pushUserDataChanges('tokA', 'uidA', SAMPLE_A);
  assert.equal(rNextBlocked.needsRefresh, true);
  assert.equal(calls.length, 0);

  // Test 7: Modification #2 pendant un PUT #1 2xx => pendingChanges reste true et revision est sauvée
  resetEnv();
  let seq = 1;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if ((init?.method || 'GET') === 'GET') {
      return new Response(JSON.stringify({ state: EMPTY, revision: 4 }), { status: 200 });
    }
    // Simuler une modification locale #2 intervenant pendant le PUT #1
    seq = 2;
    return new Response(JSON.stringify({ ok: true, revision: 5 }), { status: 200 });
  }) as typeof fetch;
  await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  markPendingChanges('uidA');
  const rStaleOk = await pushUserDataChanges('tokA', 'uidA', SAMPLE_A, undefined, {
    hasNewerLocalChanges: () => seq !== 1,
  });
  assert.equal(rStaleOk.ok, true);
  assert.equal(rStaleOk.staleResult, true);
  assert.equal(readSyncMeta().revision, 5);
  assert.equal(readSyncMeta().pendingChanges, true);

  // Test 8: Modification #2 pendant un conflit 409 => mergedState obsolète NON retourné, pendingChanges=true
  resetEnv();
  seq = 1;
  let putHits = 0;
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if ((init?.method || 'GET') === 'PUT') {
      putHits += 1;
      return new Response(JSON.stringify({ error: 'conflict' }), { status: 409 });
    }
    if (putHits === 1) {
      // Simule la modif locale #2 pendant le GET post-409
      seq = 2;
      return new Response(JSON.stringify({ state: SAMPLE_B, revision: 9 }), { status: 200 });
    }
    return new Response(JSON.stringify({ state: EMPTY, revision: 1 }), { status: 200 });
  }) as typeof fetch;
  await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  markPendingChanges('uidA');
  const rConflictStale = await pushUserDataChanges('tokA', 'uidA', SAMPLE_A, undefined, {
    hasNewerLocalChanges: () => seq !== 1,
  });
  assert.equal(rConflictStale.ok, false);
  assert.equal(rConflictStale.conflict, true);
  assert.equal(rConflictStale.staleResult, true);
  assert.equal(rConflictStale.mergedState, undefined);
  assert.equal(readSyncMeta().revision, 9);
  assert.equal(readSyncMeta().pendingChanges, true);
  assert.equal(putHits, 1); // Pas de PUT obsolète qui écraserait la modif #2

  // Test 9: Conflit 409 normal => GET -> fusion -> un seul PUT retry avec revision fraîche
  resetEnv();
  putHits = 0;
  calls.length = 0;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const method = init?.method || 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, url: String(url), body });
    if (method === 'GET' && putHits === 0) {
      return new Response(JSON.stringify({ state: EMPTY, revision: 1 }), { status: 200 });
    }
    if (method === 'PUT') {
      putHits += 1;
      if (putHits === 1) {
        return new Response(JSON.stringify({ error: 'conflict' }), { status: 409 });
      }
      assert.equal(body.expectedRevision, 3);
      return new Response(JSON.stringify({ ok: true, revision: 4 }), { status: 200 });
    }
    return new Response(JSON.stringify({ state: SAMPLE_B, revision: 3 }), { status: 200 });
  }) as typeof fetch;
  await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  calls.length = 0;
  const rConflictOk = await pushUserDataChanges('tokA', 'uidA', SAMPLE_A);
  assert.equal(rConflictOk.ok, true);
  assert.equal(rConflictOk.revision, 4);
  assert.equal(readSyncMeta().revision, 4);
  assert.equal(readSyncMeta().pendingChanges, false);
  assert.deepEqual(
    calls.map((c) => `${c.method} ${new URL(c.url).pathname}`),
    ['PUT /data/state', 'GET /data/state', 'PUT /data/state']
  );

  // Test 10: Verrou unique SyncCoordinator contre les courses (initial + online + debounce avant getIdToken)
  const coord = createSyncCoordinator();
  let active = 0;
  let maxActive = 0;
  const sequence: string[] = [];
  const queuedKinds: string[] = [];
  const runTask = (name: string) => async () => {
    active += 1;
    maxActive = Math.max(maxActive, active);
    sequence.push(`start:${name}`);
    await new Promise((r) => setTimeout(r, 15));
    sequence.push(`end:${name}`);
    active -= 1;
  };
  const onQueued = (kind: 'pull' | 'push') => {
    queuedKinds.push(kind);
  };
  const p1 = coord.runExclusive('push', runTask('push1'), onQueued);
  const p2 = coord.runExclusive('push', runTask('push2'), onQueued);
  const p3 = coord.runExclusive('pull', runTask('onlinePull'), onQueued);
  const [ran1, ran2, ran3] = await Promise.all([p1, p2, p3]);
  assert.equal(ran1, true);
  assert.equal(ran2, false);
  assert.equal(ran3, false);
  assert.equal(maxActive, 1);
  // 'pull' (online) a priorité sur 'push' dans la file unique
  assert.deepEqual(queuedKinds, ['pull']);
  assert.deepEqual(sequence, ['start:push1', 'end:push1']);

  // Test 11: Déconnexion d'un compte DÉJÀ synchronisé => aucun backup créé (évite de ressusciter une suppression)
  resetEnv();
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ state: SAMPLE_A, revision: 6 }), { status: 200 })) as typeof fetch;
  await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  assert.equal(readSyncMeta().pendingChanges, false);
  prepareLogoutIsolation('uidA', SAMPLE_A);
  assert.equal(readAccountBackup('uidA'), null);
  assert.equal(readSyncMeta().lastSyncedUid, null);

  // Test 12: Compte A non synchronisé -> bascule vers Compte B avec GET en erreur -> isolation stricte
  resetEnv();
  globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
    if ((init?.method || 'GET') === 'GET') {
      return new Response(JSON.stringify({ state: EMPTY, revision: 2 }), { status: 200 });
    }
    return new Response(JSON.stringify({ error: 'down' }), { status: 500 });
  }) as typeof fetch;
  await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  markPendingChanges('uidA');
  await pushUserDataChanges('tokA', 'uidA', SAMPLE_A);
  assert.equal(readSyncMeta().pendingChanges, true);

  // Maintenant B se connecte alors que GET échoue (500)
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: 'unavailable' }), { status: 503 })) as typeof fetch;
  const rSwitchFail = await pullAndMergeUserData('tokB', 'uidB', SAMPLE_A, EMPTY);
  assert.equal(rSwitchFail.ok, false);
  assert.equal(rSwitchFail.initialReadSucceeded, false);
  assert.equal(rSwitchFail.accountSwitched, true);
  // B ne voit JAMAIS les données de A !
  assert.equal(rSwitchFail.mergedState?.vfcEntries.length, 0);
  assert.equal(rSwitchFail.mergedState?.userProfile, null);
  // Les données non synchronisées de A sont sauvegardées sous uidA uniquement
  assert.equal(readAccountBackup('uidA')?.vfcEntries?.length, 1);
  assert.equal(readAccountBackup('uidB'), null);

  // Quand A revient et que GET réussit, sa sauvegarde est restaurée et envoyée
  calls.length = 0;
  globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
    const method = init?.method || 'GET';
    const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
    calls.push({ method, url: String(url), body });
    if (method === 'GET') {
      return new Response(JSON.stringify({ state: EMPTY, revision: 2 }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true, revision: 3 }), { status: 200 });
  }) as typeof fetch;
  const rAReturns = await pullAndMergeUserData('tokA', 'uidA', EMPTY, EMPTY);
  assert.equal(rAReturns.ok, true);
  assert.equal(rAReturns.initialReadSucceeded, true);
  assert.equal(rAReturns.mergedState?.vfcEntries.length, 1);
  assert.equal(rAReturns.revision, 3);
  assert.equal(readAccountBackup('uidA'), null);
  assert.equal(readSyncMeta().pendingChanges, false);

  // Test 13: Tous les 7 modules restent strictement locaux dans mergePersistedStates face à remote.activeModule='urgence'
  const ALL_MODULES: ModuleId[] = [
    'urgence',
    'plan30',
    'vfc',
    'preuves',
    'debunk',
    'regulation',
    'csd360',
  ];
  for (const mod of ALL_MODULES) {
    const localWithModule: PersistedAppState = { ...EMPTY, activeModule: mod };
    const { merged, localHasAdditions } = mergePersistedStates(localWithModule, {
      ...EMPTY,
      activeModule: 'urgence',
      vfcEntries: SAMPLE_B.vfcEntries,
    });
    assert.equal(merged.activeModule, mod, `activeModule local '${mod}' ne doit pas être écrasé`);
    assert.equal(
      localHasAdditions,
      false,
      `le seul changement d'activeModule ('${mod}') ne doit pas déclencher d'écriture distante`
    );
    assert.equal(merged.vfcEntries.length, 1, 'les données métier VFC doivent rester fusionnées');
  }

  // Test 14: GET initial, conflit 409 et relecture online conservent chaque module et excluent activeModule du PUT
  for (const mod of ALL_MODULES) {
    resetEnv();
    const localState: PersistedAppState = {
      ...SAMPLE_A,
      activeModule: mod,
      planProgress: { 1: { respiration: true } },
      dailyWellnessEntries: [
        { id: 'dw-1', date: '2026-12-03', sleepQuality: 8, stressLevel: 3 },
      ],
      planDailyRatings: { 1: { sleepQuality: 8, stressLevel: 3 } },
      diveDurationSec: 20,
      sighCyclesTarget: 5,
    };
    const putBodies: Record<string, unknown>[] = [];
    let putCount = 0;

    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      const method = init?.method || 'GET';
      if (method === 'PUT') {
        putCount += 1;
        const parsed = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
        putBodies.push(parsed);
        if (putCount === 1) {
          return new Response(JSON.stringify({ error: 'conflict' }), { status: 409 });
        }
        return new Response(JSON.stringify({ ok: true, revision: 12 }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          app: 'VAGALI',
          state: { activeModule: 'urgence', vfcEntries: SAMPLE_B.vfcEntries },
          revision: putCount === 0 ? 10 : 11,
        }),
        { status: 200 }
      );
    }) as typeof fetch;

    const pulled = await pullAndMergeUserData('tokA', 'uidA', localState, EMPTY);
    assert.equal(pulled.ok, true);
    assert.equal(pulled.mergedState?.activeModule, mod);
    assert.equal(putBodies.length, 2, 'le conflit 409 doit effectuer exactement un retry PUT');

    // Vérifier qu'activeModule est exclu du payload PUT alors que toutes les données métier y figurent
    for (const body of putBodies) {
      const sentState = body.state as Record<string, unknown>;
      assert.equal('activeModule' in sentState, false, 'activeModule ne doit pas être envoyé au serveur');
      assert.equal(sentState.selectedDay, SAMPLE_A.selectedDay);
      assert.equal(sentState.diveDurationSec, 20);
      assert.equal(sentState.sighCyclesTarget, 5);
      assert.ok(Array.isArray(sentState.vfcEntries) && sentState.vfcEntries.length === 1);
      assert.ok(
        Array.isArray(sentState.dailyWellnessEntries) && sentState.dailyWellnessEntries.length === 1
      );
      assert.deepEqual(sentState.planProgress, { 1: { respiration: true } });
      assert.deepEqual(sentState.planDailyRatings, { 1: { sleepQuality: 8, stressLevel: 3 } });
      assert.deepEqual(sentState.userProfile, SAMPLE_A.userProfile);
    }

    // Simuler un événement online qui relit remote.activeModule='urgence'
    const onlinePull = await pullAndMergeUserData('tokA', 'uidA', localState, EMPTY);
    assert.equal(onlinePull.mergedState?.activeModule, mod);
  }

  // Test 15: extractRemoteSnapshot ne classe pas un objet contenant uniquement activeModule comme état métier
  assert.deepEqual(extractRemoteSnapshot({ activeModule: 'urgence', revision: 1 }), {
    state: null,
    revision: 1,
    updatedAt: null,
  });

  console.log('ALL_15_SYNC_AUDIT_TESTS_PASSED');
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
