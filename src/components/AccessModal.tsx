import { User } from 'firebase/auth';
import { KeyRound, Loader2, LogOut, Mail, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { centralAuthBridge } from '../services/centralAuthBridge';
import {
  FIREBASE_PROJECT_ID,
  getCurrentFirebaseIdToken,
  getFirebaseAuthErrorMessage,
  getMissingFirebaseEnvVars,
  isFirebaseConfigured,
  resetFirebasePassword,
  signInWithFirebase,
  signOutFromFirebase,
  signUpWithFirebase,
} from '../services/firebaseClient';
import { AccessSession, UserProfile } from '../types/vagus';
import {
  formatRemainingTime,
  getTierDisplayLabel,
  isSessionActive,
} from '../utils/accessControl';

interface AccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  firebaseUser: User | null;
  session: AccessSession | null;
  defaultProfile?: UserProfile | null;
  entitlementMessage?: string | null;
  onActivateSession: (session: AccessSession) => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onLogout: () => Promise<void>;
}

type AuthMode = 'login' | 'signup' | 'reset';

export function AccessModal({
  isOpen,
  onClose,
  firebaseUser,
  session,
  defaultProfile,
  entitlementMessage,
  onActivateSession,
  onUpdateProfile,
  onLogout,
}: AccessModalProps) {
  const configured = isFirebaseConfigured();
  const missingVars = getMissingFirebaseEnvVars();
  const hasActiveSession = isSessionActive(session);

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [age, setAge] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    if (firebaseUser) {
      const ownedProfile =
        session && session.uid === firebaseUser.uid ? session.user : defaultProfile;
      setEmail(firebaseUser.email || '');
      setLastName(ownedProfile?.lastName || '');
      setFirstName(ownedProfile?.firstName || '');
      setAge(typeof ownedProfile?.age === 'number' ? String(ownedProfile.age) : '');
    } else {
      // Ne jamais pré-remplir le formulaire de connexion/inscription avec le profil d'un autre compte
      setEmail('');
      setLastName('');
      setFirstName('');
      setAge('');
    }
    setPassword('');
    setCodeInput('');
    setIsBusy(false);
    setFeedback(
      entitlementMessage && firebaseUser && !hasActiveSession
        ? { type: 'error', text: entitlementMessage }
        : null
    );
  }, [isOpen, firebaseUser, session, defaultProfile, entitlementMessage, hasActiveSession]);

  if (!isOpen) return null;

  const handleClose = () => {
    if (isBusy) return;
    setPassword('');
    setCodeInput('');
    setFeedback(null);
    onClose();
  };

  const buildProfile = (emailFallback: string): UserProfile => {
    const parsedAge = Number.parseInt(age.trim(), 10);
    const canReuseDefault = Boolean(firebaseUser && session?.uid === firebaseUser.uid);
    return {
      lastName: lastName.trim() || (canReuseDefault ? defaultProfile?.lastName || '' : ''),
      firstName: firstName.trim() || (canReuseDefault ? defaultProfile?.firstName || '' : ''),
      age:
        Number.isInteger(parsedAge) && parsedAge >= 12 && parsedAge <= 120
          ? parsedAge
          : canReuseDefault
          ? defaultProfile?.age
          : undefined,
      email: emailFallback.trim(),
    };
  };

  const verifyCentralEntitlement = async (user: User, profileOverride?: UserProfile) => {
    const idToken = await user.getIdToken(true);
    const result = await centralAuthBridge.verifyClientEntitlement(idToken);
    if (!result.allowed || !result.tier) {
      setFeedback({
        type: 'error',
        text:
          result.reason ||
          'Aucun droit VAGALI actif n’est associé à ce compte. Vous pouvez activer un code testeur ou développeur ci-dessous.',
      });
      return;
    }

    const mapped = centralAuthBridge.mapToUserProfile({
      email: user.email || '',
      displayName: user.displayName,
    });
    const baseProfile = profileOverride ?? buildProfile(user.email || '');
    const mergedProfile: UserProfile = {
      lastName: baseProfile.lastName || mapped.lastName || '',
      firstName: baseProfile.firstName || mapped.firstName || '',
      age: baseProfile.age,
      email: user.email || baseProfile.email || '',
    };

    onActivateSession({
      user: mergedProfile,
      uid: user.uid,
      tier: result.tier,
      source: result.source,
      codeUsed: result.codeUsed ?? null,
      activatedAt: result.activatedAt ?? Date.now(),
      expiresAt: result.expiresAt ?? null,
    });
    setPassword('');
    setCodeInput('');
    setFeedback(null);
    onClose();
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isBusy) return;

    const cleanEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFeedback({ type: 'error', text: 'Veuillez saisir une adresse e-mail valide.' });
      return;
    }

    if (mode === 'reset') {
      setIsBusy(true);
      setFeedback(null);
      try {
        await resetFirebasePassword(cleanEmail);
        setFeedback({
          type: 'success',
          text: 'Si un compte existe pour cette adresse, un e-mail de réinitialisation du mot de passe vient d’être envoyé.',
        });
      } catch (err) {
        setFeedback({ type: 'error', text: getFirebaseAuthErrorMessage(err) });
      } finally {
        setIsBusy(false);
      }
      return;
    }

    if (password.length < 6) {
      setFeedback({
        type: 'error',
        text: 'Veuillez saisir un mot de passe d’au moins 6 caractères.',
      });
      return;
    }

    if (mode === 'signup' && (!firstName.trim() || !lastName.trim())) {
      setFeedback({
        type: 'error',
        text: 'Veuillez renseigner votre nom et prénom pour créer votre compte.',
      });
      return;
    }

    setIsBusy(true);
    setFeedback(null);
    try {
      const profile = buildProfile(cleanEmail);
      const user =
        mode === 'signup'
          ? await signUpWithFirebase(
              cleanEmail,
              password,
              `${profile.firstName} ${profile.lastName}`.trim()
            )
          : await signInWithFirebase(cleanEmail, password);

      const signupProfile = mode === 'signup' ? profile : undefined;
      await verifyCentralEntitlement(user, signupProfile);
    } catch (err) {
      setFeedback({ type: 'error', text: getFirebaseAuthErrorMessage(err) });
    } finally {
      setIsBusy(false);
    }
  };

  const handleActivateCode = async (e: FormEvent) => {
    e.preventDefault();
    if (isBusy || !firebaseUser) return;

    if (!codeInput.trim()) {
      setFeedback({
        type: 'error',
        text: 'Veuillez saisir un code testeur ou développeur.',
      });
      return;
    }

    setIsBusy(true);
    setFeedback(null);
    try {
      const idToken = await getCurrentFirebaseIdToken(true);
      if (!idToken) {
        setFeedback({
          type: 'error',
          text: 'Session Firebase expirée. Veuillez vous reconnecter.',
        });
        return;
      }

      const res = await centralAuthBridge.activateAccessCode(idToken, codeInput);
      if (!res.ok || !res.entitlement?.allowed || !res.entitlement.tier) {
        setFeedback({
          type: 'error',
          text: res.error || 'Code refusé ou déjà attribué à un autre compte.',
        });
        return;
      }

      const profile = buildProfile(firebaseUser.email || '');
      onActivateSession({
        user: profile,
        uid: firebaseUser.uid,
        tier: res.entitlement.tier,
        source: res.entitlement.source,
        codeUsed: res.entitlement.codeUsed ?? null,
        activatedAt: res.entitlement.activatedAt ?? Date.now(),
        expiresAt: res.entitlement.expiresAt ?? null,
      });
      setCodeInput('');
      setFeedback(null);
      onClose();
    } finally {
      setIsBusy(false);
    }
  };

  const handleRecheckRights = async () => {
    if (isBusy || !firebaseUser) return;
    setIsBusy(true);
    setFeedback(null);
    try {
      await verifyCentralEntitlement(firebaseUser);
    } finally {
      setIsBusy(false);
    }
  };

  const handleSaveProfile = (e: FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    const updated = buildProfile(firebaseUser.email || email);
    onUpdateProfile(updated);
    setFeedback({
      type: 'success',
      text: 'Profil enregistré pour vos exports PDF et synchronisé avec votre compte.',
    });
  };

  const handleSignOutClick = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await onLogout().catch(() => signOutFromFirebase());
      setPassword('');
      setCodeInput('');
      setFeedback(null);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Connexion Code Serge Dessel — VAGALI CSD40°"
      className="fixed inset-0 z-50 bg-[#050d1a]/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl bg-[#0a1628] border border-[#d4af37]/40 rounded-lg shadow-2xl overflow-hidden my-auto">
        {/* En-tête modal */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-5 h-5 text-[#f0c850] shrink-0" aria-hidden="true" />
            <h3 className="text-base sm:text-lg font-semibold text-white">
              Compte Code Serge Dessel® · VAGALI CSD40°
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Fermer la fenêtre"
            className="p-2 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white rounded-md shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-5 max-h-[85vh] overflow-y-auto">
          {!configured ? (
            <div className="space-y-3 text-sm text-slate-300">
              <p className="font-semibold text-[#f0c850]">
                Configuration Firebase Web manquante ({FIREBASE_PROJECT_ID})
              </p>
              <p className="text-xs sm:text-sm leading-relaxed">
                L’authentification centrale utilise le projet Firebase commun{' '}
                <strong className="text-white">{FIREBASE_PROJECT_ID}</strong>. Renseignez les
                variables publiques suivantes dans l’environnement de build (aucune clé secrète) :
              </p>
              <ul className="space-y-1 text-xs font-mono text-amber-300 bg-[#050d1a] border border-slate-800 rounded-md p-3">
                {missingVars.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
              <p className="text-xs text-slate-400">
                Aucun accès n’est accordé localement tant que Firebase Authentication et l’API
                centrale ne sont pas disponibles.
              </p>
            </div>
          ) : !firebaseUser ? (
            <>
              {/* Onglets Connexion / Créer un compte / Mot de passe oublié */}
              <div
                role="tablist"
                aria-label="Mode d'authentification"
                className="flex items-center gap-1 p-1 bg-[#050d1a] border border-slate-800 rounded-md"
              >
                {(
                  [
                    { id: 'login', label: 'Connexion' },
                    { id: 'signup', label: 'Créer un compte' },
                    { id: 'reset', label: 'Mot de passe oublié' },
                  ] as const
                ).map((tab) => {
                  const active = mode === tab.id;
                  return (
                    <button
                      key={tab.id}
                      role="tab"
                      type="button"
                      aria-selected={active}
                      onClick={() => {
                        setMode(tab.id);
                        setFeedback(null);
                      }}
                      className={`flex-1 px-2.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded transition-colors ${
                        active
                          ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">
                Utilisez le même compte e-mail / mot de passe que pour les deux autres applications
                Code Serge Dessel® (AXISFIT40+ et ChiroNutrition).
              </p>

              <form onSubmit={handleAuthSubmit} noValidate className="space-y-4">
                {mode === 'signup' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="modal-nom" className="block text-xs text-slate-300 mb-1">
                        Nom *
                      </label>
                      <input
                        id="modal-nom"
                        type="text"
                        autoComplete="family-name"
                        required
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="ex. Dessel"
                        className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-prenom" className="block text-xs text-slate-300 mb-1">
                        Prénom *
                      </label>
                      <input
                        id="modal-prenom"
                        type="text"
                        autoComplete="given-name"
                        required
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="ex. Serge"
                        className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-age" className="block text-xs text-slate-300 mb-1">
                        Âge
                      </label>
                      <input
                        id="modal-age"
                        type="number"
                        inputMode="numeric"
                        min={12}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        placeholder="ex. 45"
                        className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="modal-email" className="block text-xs text-slate-300 mb-1">
                    Adresse e-mail *
                  </label>
                  <input
                    id="modal-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="vous@exemple.com"
                    className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
                  />
                </div>

                {mode !== 'reset' && (
                  <div>
                    <label htmlFor="modal-password" className="block text-xs text-slate-300 mb-1">
                      Mot de passe *
                    </label>
                    <input
                      id="modal-password"
                      type="password"
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white focus:border-[#d4af37] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] disabled:opacity-60 text-[#050d1a] text-sm font-semibold rounded-md transition-colors"
                >
                  {isBusy ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : mode === 'reset' ? (
                    <Mail className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>
                    {isBusy
                      ? 'Traitement…'
                      : mode === 'login'
                      ? 'Se connecter'
                      : mode === 'signup'
                      ? 'Créer mon compte'
                      : 'Envoyer le lien de réinitialisation'}
                  </span>
                </button>
              </form>
            </>
          ) : (
            <div className="space-y-5">
              {/* Compte Firebase connecté */}
              <div className="bg-[#050d1a] border border-slate-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="space-y-0.5 min-w-0">
                  <p className="font-semibold text-white break-all">{firebaseUser.email}</p>
                  {session && hasActiveSession ? (
                    <p className="text-[#f0c850] font-mono">
                      {getTierDisplayLabel(session.tier)}
                      {session.codeUsed ? ` · Code : ${session.codeUsed}` : ''}
                    </p>
                  ) : (
                    <p className="text-amber-300 font-mono">
                      Compte authentifié · Aucun droit VAGALI actif détecté
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {session && hasActiveSession && (
                    <span className="font-mono text-emerald-400 tabular-nums">
                      {formatRemainingTime(session.expiresAt)}
                    </span>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSignOutClick()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] text-xs text-slate-300 hover:text-white bg-[#0a1628] border border-slate-700 rounded-md"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Déconnexion</span>
                  </button>
                </div>
              </div>

              {/* Activation d'un code testeur ou développeur lié au compte Firebase */}
              {!hasActiveSession && (
                <form onSubmit={handleActivateCode} noValidate className="space-y-3">
                  <div>
                    <label
                      htmlFor="modal-code-input"
                      className="block text-xs text-slate-300 mb-1.5"
                    >
                      Code d’accès (testeur / développeur)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <input
                        id="modal-code-input"
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        value={codeInput}
                        disabled={isBusy}
                        onChange={(e) => setCodeInput(e.target.value)}
                        className="flex-1 px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm font-mono uppercase text-white focus:border-[#d4af37] focus:outline-none disabled:opacity-60"
                      />
                      <button
                        type="submit"
                        disabled={isBusy}
                        className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] disabled:opacity-60 text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
                      >
                        {isBusy && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                        <span>Activer le code</span>
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 mt-1.5">
                      Le code est vérifié par l’API centrale et lié définitivement à votre compte
                      Firebase. Les achats individuels et abonnements intégraux sont vérifiés
                      automatiquement.
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleRecheckRights()}
                    className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] bg-[#050d1a] hover:bg-[#0f2038] text-slate-200 border border-slate-700 text-xs font-medium rounded-md transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Revérifier mes droits</span>
                  </button>
                </form>
              )}

              {/* Édition profil indicatif (exports PDF & personnalisation) */}
              {hasActiveSession && (
                <form onSubmit={handleSaveProfile} className="space-y-3 pt-2 border-t border-slate-800">
                  <p className="text-xs font-mono text-[#d4af37]">
                    INFORMATIONS DE PROFIL (EXPORTS PDF)
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label htmlFor="modal-nom-edit" className="block text-xs text-slate-300 mb-1">
                        Nom
                      </label>
                      <input
                        id="modal-nom-edit"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-prenom-edit" className="block text-xs text-slate-300 mb-1">
                        Prénom
                      </label>
                      <input
                        id="modal-prenom-edit"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white focus:border-[#d4af37] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="modal-age-edit" className="block text-xs text-slate-300 mb-1">
                        Âge
                      </label>
                      <input
                        id="modal-age-edit"
                        type="number"
                        min={12}
                        max={120}
                        value={age}
                        onChange={(e) => setAge(e.target.value)}
                        className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white focus:border-[#d4af37] focus:outline-none tabular-nums"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      className="px-4 py-2 min-h-[40px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-xs font-semibold rounded-md transition-colors"
                    >
                      Enregistrer le profil
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRecheckRights()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] bg-[#050d1a] hover:bg-[#0f2038] text-slate-200 border border-slate-700 text-xs font-medium rounded-md transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Revérifier mes droits</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {feedback && (
            <p
              role={feedback.type === 'error' ? 'alert' : 'status'}
              className={`text-xs sm:text-sm ${
                feedback.type === 'error' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {feedback.text}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
