import { AccessSession, AccessTier, ModuleId } from '../types/vagus';

export const DAYS_60_MS = 60 * 24 * 60 * 60 * 1000;

export function normalizeAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isFullAppTier(tier?: AccessTier | null): boolean {
  return tier === 'tester60' || tier === 'developer' || tier === 'client_entitlement';
}

export function isModuleAllowedForTier(_moduleId: ModuleId, tier?: AccessTier | null): boolean {
  return isFullAppTier(tier);
}

export function isSessionActive(session: AccessSession | null): boolean {
  if (!session) return false;
  if (!isFullAppTier(session.tier)) return false;
  if (session.expiresAt === null) return true;
  return Date.now() < session.expiresAt;
}

export function formatRemainingTime(expiresAt: number | null): string {
  if (expiresAt === null) return 'Illimité (accès actif)';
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
    case 'tester60':
      return 'Accès Testeur 60 jours (App complète)';
    case 'developer':
      return 'Accès Développeur permanent (App complète)';
    case 'client_entitlement':
      return 'Accès Client (VAGALI / Intégral Code Serge Dessel®)';
  }
}
