import { AccessTier, UserProfile } from '../types/vagus';

export const CENTRAL_API_BASE_URL = 'https://csd-access-api.codesergedessel.workers.dev';
export const VAGALI_APP_ID = 'VAGALI';

export type CentralEntitlementSource =
  | 'vagali_individual_purchase'
  | 'csd_integral_subscription'
  | 'tester_60_days'
  | 'developer_permanent';

export interface CentralEntitlementResult {
  allowed: boolean;
  source?: CentralEntitlementSource;
  tier?: AccessTier;
  codeUsed?: string | null;
  activatedAt?: number;
  expiresAt?: number | null;
  reason?: string;
  httpStatus?: number;
  networkOrCorsError?: boolean;
  routeMissing?: boolean;
}

export interface CentralActivateResult {
  ok: boolean;
  entitlement?: CentralEntitlementResult;
  message?: string;
  error?: string;
  httpStatus?: number;
  networkOrCorsError?: boolean;
  routeMissing?: boolean;
}

export interface CentralAuthStatus {
  configured: boolean;
  provider: 'firebase-auth-and-cloudflare-d1';
  apiBaseUrl: string;
  appId: string;
}

function parseTimestamp(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    // Convertir un timestamp Unix en secondes si nécessaire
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
  return undefined;
}

function inferTierAndSource(payload: Record<string, unknown>): {
  tier: AccessTier;
  source: CentralEntitlementSource;
} {
  const candidates = [
    payload.source,
    payload.tier,
    payload.accessType,
    payload.access_type,
    payload.role,
    payload.type,
    payload.plan,
    payload.reason,
  ]
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.toLowerCase());

  const joined = candidates.join(' ');

  if (joined.includes('dev') || joined.includes('développ') || joined.includes('developp')) {
    return { tier: 'developer', source: 'developer_permanent' };
  }
  if (joined.includes('test') || joined.includes('60') || joined.includes('trial')) {
    return { tier: 'tester60', source: 'tester_60_days' };
  }
  if (joined.includes('integral') || joined.includes('intégral') || joined.includes('subscription') || joined.includes('abonnement')) {
    return { tier: 'client_entitlement', source: 'csd_integral_subscription' };
  }
  return { tier: 'client_entitlement', source: 'vagali_individual_purchase' };
}

function extractNestedObject(raw: Record<string, unknown>): Record<string, unknown> {
  if (raw.access && typeof raw.access === 'object' && !Array.isArray(raw.access)) {
    return { ...raw, ...(raw.access as Record<string, unknown>) };
  }
  if (raw.entitlement && typeof raw.entitlement === 'object' && !Array.isArray(raw.entitlement)) {
    return { ...raw, ...(raw.entitlement as Record<string, unknown>) };
  }
  if (raw.data && typeof raw.data === 'object' && !Array.isArray(raw.data)) {
    return { ...raw, ...(raw.data as Record<string, unknown>) };
  }
  return raw;
}

/**
 * Parseur strictement fermé par défaut (fail-closed) :
 * l'accès n'est accordé que si l'API centrale renvoie explicitement un booléen d'autorisation.
 */
function parseEntitlementPayload(
  raw: Record<string, unknown>,
  httpStatus: number
): CentralEntitlementResult {
  const merged = extractNestedObject(raw);
  const explicitAllow =
    merged.allowed === true ||
    merged.hasAccess === true ||
    merged.has_access === true ||
    merged.active === true ||
    merged.authorized === true ||
    (typeof merged.access === 'boolean' && merged.access === true) ||
    merged.status === 'active' ||
    merged.status === 'allowed';

  const expiresRaw = merged.expiresAt ?? merged.expires_at ?? merged.expirationDate ?? null;
  const expiresAt = expiresRaw === null || expiresRaw === '' ? null : parseTimestamp(expiresRaw) ?? null;
  const activatedAt =
    parseTimestamp(merged.activatedAt ?? merged.activated_at ?? merged.firstActivatedAt ?? merged.first_activated_at) ??
    Date.now();

  if (!explicitAllow) {
    const reasonText =
      (typeof merged.reason === 'string' && merged.reason) ||
      (typeof merged.message === 'string' && merged.message) ||
      (typeof merged.error === 'string' && merged.error) ||
      'Aucun droit VAGALI actif n’est associé à ce compte Code Serge Dessel.';
    return {
      allowed: false,
      reason: reasonText,
      httpStatus,
    };
  }

  // Vérifier une éventuelle date d'expiration déjà passée renvoyée par le serveur
  if (expiresAt !== null && Date.now() >= expiresAt) {
    return {
      allowed: false,
      expiresAt,
      reason: 'La période d’accès associée à ce compte est expirée.',
      httpStatus,
    };
  }

  const { tier, source } = inferTierAndSource(merged);
  const rawCode = merged.codeUsed ?? merged.code_used ?? merged.code;
  const codeUsed = typeof rawCode === 'string' && rawCode.trim() ? rawCode.trim() : null;

  return {
    allowed: true,
    source,
    tier,
    codeUsed,
    activatedAt,
    expiresAt,
    httpStatus,
  };
}

export function formatCentralApiError(
  status: number,
  body: Record<string, unknown>,
  fallback: string
): string {
  const diagnostic =
    typeof body.diagnostic === 'string' ? body.diagnostic.trim().toUpperCase() : '';
  const fromBody =
    (typeof body.error === 'string' && body.error) ||
    (typeof body.message === 'string' && body.message) ||
    (typeof body.reason === 'string' && body.reason);

  if (diagnostic === 'EMAIL_NOT_VERIFIED') {
    return 'Votre adresse e-mail doit être vérifiée avant d’accéder à l’API centrale. Consultez votre messagerie puis reconnectez-vous.';
  }
  if (
    status === 401 &&
    (!fromBody || fromBody.trim().toLowerCase() === 'authentication failed')
  ) {
    return 'L’API centrale a refusé le jeton Firebase (401 Authentication failed). Vérifiez la validation des tokens Firebase côté Worker ou reconnectez-vous.';
  }
  if (fromBody) return fromBody;
  if (status === 401) return 'Session Firebase invalide ou expirée. Veuillez vous reconnecter.';
  if (status === 403) return 'Accès refusé par l’API centrale.';
  if (status === 404) return 'Route API introuvable sur le serveur central.';
  if (status === 409) return 'Ce code est déjà lié définitivement à un autre compte Firebase.';
  if (status === 429) return 'Trop de tentatives. Veuillez patienter avant de réessayer.';
  return fallback;
}

export const centralAuthBridge = {
  getStatus(): CentralAuthStatus {
    return {
      configured: true,
      provider: 'firebase-auth-and-cloudflare-d1',
      apiBaseUrl: CENTRAL_API_BASE_URL,
      appId: VAGALI_APP_ID,
    };
  },

  /**
   * Vérifie les droits VAGALI auprès de GET /access/check?app=VAGALI
   * en transmettant obligatoirement le Firebase ID Token en Bearer.
   */
  async verifyClientEntitlement(firebaseIdToken: string): Promise<CentralEntitlementResult> {
    if (!firebaseIdToken) {
      return {
        allowed: false,
        reason: 'Jeton Firebase manquant. Veuillez vous connecter.',
      };
    }

    try {
      const response = await fetch(
        `${CENTRAL_API_BASE_URL}/access/check?app=${encodeURIComponent(VAGALI_APP_ID)}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${firebaseIdToken}`,
            Accept: 'application/json',
          },
        }
      );

      const raw = (await response.json().catch(() => ({}))) as Record<string, unknown>;

      if (response.status === 404) {
        return {
          allowed: false,
          httpStatus: 404,
          routeMissing: true,
          reason: 'La route /access/check?app=VAGALI n’est pas disponible sur l’API centrale.',
        };
      }

      if (!response.ok) {
        return {
          allowed: false,
          httpStatus: response.status,
          reason: formatCentralApiError(
            response.status,
            raw,
            'Impossible de vérifier vos droits VAGALI.'
          ),
        };
      }

      return parseEntitlementPayload(raw, response.status);
    } catch {
      return {
        allowed: false,
        networkOrCorsError: true,
        reason:
          'Impossible de joindre l’API centrale (réseau ou autorisation CORS manquante pour ce domaine).',
      };
    }
  },

  /**
   * Active un code testeur ou développeur via POST /access/activate
   * en liant le code au compte Firebase authentifié via le Bearer ID Token.
   */
  async activateAccessCode(
    firebaseIdToken: string,
    rawCode: string
  ): Promise<CentralActivateResult> {
    const code = rawCode.trim().toUpperCase().replace(/\s+/g, '');
    if (!firebaseIdToken) {
      return {
        ok: false,
        error: 'Veuillez d’abord vous connecter avec votre compte Firebase.',
      };
    }
    if (!code) {
      return {
        ok: false,
        error: 'Veuillez saisir un code testeur ou développeur.',
      };
    }

    try {
      const response = await fetch(`${CENTRAL_API_BASE_URL}/access/activate`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${firebaseIdToken}`,
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          code,
          app: VAGALI_APP_ID,
        }),
      });

      const raw = (await response.json().catch(() => ({}))) as Record<string, unknown>;

      if (response.status === 404) {
        return {
          ok: false,
          httpStatus: 404,
          routeMissing: true,
          error: 'La route /access/activate n’est pas disponible sur l’API centrale.',
        };
      }

      if (!response.ok) {
        return {
          ok: false,
          httpStatus: response.status,
          error: formatCentralApiError(
            response.status,
            raw,
            'Activation refusée par l’API centrale.'
          ),
        };
      }

      // Toujours confirmer les droits effectifs auprès de /access/check?app=VAGALI
      const verified = await centralAuthBridge.verifyClientEntitlement(firebaseIdToken);
      if (!verified.allowed) {
        return {
          ok: false,
          entitlement: verified,
          error:
            verified.reason ||
            'Le code a été soumis, mais l’API centrale ne confirme aucun droit actif pour VAGALI.',
        };
      }

      return {
        ok: true,
        entitlement: verified,
        message:
          typeof raw.message === 'string' && raw.message
            ? raw.message
            : 'Accès VAGALI activé et vérifié.',
      };
    } catch {
      return {
        ok: false,
        networkOrCorsError: true,
        error:
          'Impossible de joindre l’API centrale pour activer ce code (réseau ou CORS).',
      };
    }
  },

  mapToUserProfile(claims: { email: string; displayName?: string | null }): Partial<UserProfile> {
    const parts = (claims.displayName || '').trim().split(/\s+/).filter(Boolean);
    return {
      email: claims.email,
      firstName: parts[0] || undefined,
      lastName: parts.length > 1 ? parts.slice(1).join(' ') : undefined,
    };
  },
};
