import { AccessSession, AccessTier, ModuleId, UserProfile } from '../types/vagus';

export const TESTER_60_CODES = [
  'SDAFREE1',
  'SDAFREE2',
  'SDAFREE3',
  'SDAFREE4',
  'SDAFREE5',
] as const;

export const CLIENT_LIFETIME_CODES = ['DESSEL-NV47', 'CSD-LNV26', 'CDS-LNV26'] as const;

export const HOURS_48_MS = 48 * 60 * 60 * 1000;
export const DAYS_60_MS = 60 * 24 * 60 * 60 * 1000;
export const DEFAULT_CHECKOUT_URL = 'https://systeme.io';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function computeChecksum(prefix: string, body: string): string {
  const input = `${prefix}-${body}-CSD40`;
  let acc = 17;
  for (let i = 0; i < input.length; i++) {
    acc = (acc * 31 + input.charCodeAt(i) * (i + 3)) % 1296;
  }
  const c1 = ALPHABET[acc % ALPHABET.length];
  const c2 = ALPHABET[Math.floor(acc / ALPHABET.length) % ALPHABET.length];
  return `${c1}${c2}`;
}

export function normalizeAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function generateAccessCode(tier: 'trial48' | 'lifetime'): string {
  const prefix = tier === 'trial48' ? 'VAG48' : 'VAGFULL';
  let body = '';
  for (let i = 0; i < 4; i++) {
    body += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  const cc = computeChecksum(prefix, body);
  return `${prefix}-${body}-${cc}`;
}

const TESTER_ACTIVATION_STORAGE_KEY = 'vagali_csd40_tester_activations_v1';
const TRIAL48_ACTIVATION_STORAGE_KEY = 'vagali_csd40_trial48_v1';

export function getTrialFirstActivation(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(TRIAL48_ACTIVATION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getOrRecordTrialFirstActivation(timestamp = Date.now()): number {
  const existing = getTrialFirstActivation();
  if (existing !== null) return existing;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TRIAL48_ACTIVATION_STORAGE_KEY, String(timestamp));
    } catch {
      // Ignore quota/storage errors
    }
  }
  return timestamp;
}

export function isTrialWindowExpired(now = Date.now()): boolean {
  const first = getTrialFirstActivation();
  if (first === null) return false;
  return now >= first + HOURS_48_MS;
}

export function getTesterFirstActivationMap(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(TESTER_ACTIVATION_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, number> = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (typeof val === 'number' && Number.isFinite(val)) {
        clean[key] = val;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function getOrRecordTesterFirstActivation(
  normalizedCode: string,
  timestamp = Date.now()
): number {
  const map = getTesterFirstActivationMap();
  const existing = map[normalizedCode];
  if (typeof existing === 'number' && Number.isFinite(existing)) {
    return existing;
  }
  map[normalizedCode] = timestamp;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TESTER_ACTIVATION_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // Ignore quota/storage errors
    }
  }
  return timestamp;
}

export function isTrialTier(tier?: AccessTier | null): boolean {
  return tier === 'trial48' || tier === 'trial72';
}

export function isFullAppTier(tier?: AccessTier | null): boolean {
  return tier === 'lifetime' || tier === 'tester60';
}

export function isModuleAllowedForTier(moduleId: ModuleId, tier?: AccessTier | null): boolean {
  if (isFullAppTier(tier)) return true;
  if (isTrialTier(tier)) {
    return moduleId === 'urgence' || moduleId === 'csd360';
  }
  return moduleId === 'csd360';
}

export interface CodeValidationResult {
  valid: boolean;
  tier?: AccessTier;
  normalizedCode?: string;
  label?: string;
  error?: string;
}

export function validateAccessCode(rawCode: string): CodeValidationResult {
  const code = normalizeAccessCode(rawCode);
  if (!code) {
    return {
      valid: false,
      error:
        'Code d’accès invalide : aucun code saisi. Veuillez vérifier le code reçu après votre commande.',
    };
  }

  // 1. Codes des 5 testeurs (60 jours à compter de la 1ère connexion — App complète)
  if ((TESTER_60_CODES as readonly string[]).includes(code)) {
    const firstConnectedAt = getTesterFirstActivationMap()[code];
    if (
      typeof firstConnectedAt === 'number' &&
      Date.now() >= firstConnectedAt + DAYS_60_MS
    ) {
      return {
        valid: false,
        error:
          'Ce code testeur a expiré : la période de 60 jours à partir de la première connexion est écoulée.',
      };
    }

    return {
      valid: true,
      tier: 'tester60',
      normalizedCode: code,
      label: 'Accès Testeur complet · 60 jours à compter de la 1ère connexion',
    };
  }

  // 2. Code d'accès client (Accès complet définitif)
  if ((CLIENT_LIFETIME_CODES as readonly string[]).includes(code)) {
    return {
      valid: true,
      tier: 'lifetime',
      normalizedCode: code,
      label: 'Accès complet définitif',
    };
  }

  // 3. Codes générés Essai 48 heures Reset Rapide (VAG48-XXXX-CC ou legacy VAG72-XXXX-CC)
  const trialMatch = /^(VAG48|VAG72)-([A-Z0-9]{4})-([A-Z0-9]{2})$/.exec(code);
  if (trialMatch) {
    const [, prefix, body, cc] = trialMatch;
    if (computeChecksum(prefix, body) === cc) {
      if (isTrialWindowExpired()) {
        return {
          valid: false,
          error:
            'La période d’essai gratuit de 48 heures (Reset Rapide) est expirée. Saisissez un code acheteur pour accéder à l’application complète.',
        };
      }
      return {
        valid: true,
        tier: 'trial48',
        normalizedCode: code,
        label: 'Essai gratuit 48 heures · Reset Rapide uniquement',
      };
    }
  }

  // 4. Codes Accès complet définitif (VAGFULL-XXXX-CC)
  const fullMatch = /^VAGFULL-([A-Z0-9]{4})-([A-Z0-9]{2})$/.exec(code);
  if (fullMatch) {
    const [, body, cc] = fullMatch;
    if (computeChecksum('VAGFULL', body) === cc) {
      return {
        valid: true,
        tier: 'lifetime',
        normalizedCode: code,
        label: 'Accès complet définitif',
      };
    }
  }

  return {
    valid: false,
    error:
      'Code d’accès invalide ou inconnu. Veuillez vérifier le code reçu après votre commande.',
  };
}

export function buildAccessSession(
  user: UserProfile,
  tier: AccessTier,
  codeUsed: string
): AccessSession {
  const now = Date.now();
  if (tier === 'tester60') {
    const firstConnectedAt = getOrRecordTesterFirstActivation(codeUsed, now);
    return {
      user,
      tier,
      codeUsed,
      activatedAt: firstConnectedAt,
      expiresAt: firstConnectedAt + DAYS_60_MS,
    };
  }

  if (tier === 'lifetime') {
    return {
      user,
      tier,
      codeUsed,
      activatedAt: now,
      expiresAt: null,
    };
  }

  // Essai gratuit limité à 48h depuis la 1ère activation
  const firstTrialAt = getOrRecordTrialFirstActivation(now);
  return {
    user,
    tier: 'trial48',
    codeUsed,
    activatedAt: firstTrialAt,
    expiresAt: firstTrialAt + HOURS_48_MS,
  };
}

export function isSessionActive(session: AccessSession | null): boolean {
  if (!session) return false;
  if (session.expiresAt === null) return true;
  if (isTrialTier(session.tier)) {
    const cappedExpiry = Math.min(session.expiresAt, session.activatedAt + HOURS_48_MS);
    return Date.now() < cappedExpiry;
  }
  return Date.now() < session.expiresAt;
}

export function formatRemainingTime(expiresAt: number | null): string {
  if (expiresAt === null) return 'Illimité (accès définitif)';
  const diff = expiresAt - Date.now();
  if (diff <= 0) return 'Expiré';

  const totalMinutes = Math.floor(diff / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const mins = totalMinutes % 60;

  if (days >= 1) {
    return `${days} j ${hours} h restantes`;
  }
  return `${hours} h ${String(mins).padStart(2, '0')} min restantes`;
}

export function getTierDisplayLabel(tier: AccessTier): string {
  switch (tier) {
    case 'trial48':
    case 'trial72':
      return 'Essai gratuit 48h (Reset Rapide uniquement)';
    case 'tester60':
      return 'Accès Testeur 60 jours (App complète)';
    case 'lifetime':
      return 'Accès complet définitif';
  }
}
