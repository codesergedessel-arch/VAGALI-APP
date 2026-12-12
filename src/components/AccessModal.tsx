import { KeyRound, X } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { AccessSession, UserProfile } from '../types/vagus';
import {
  buildAccessSession,
  formatRemainingTime,
  getTierDisplayLabel,
  isSessionActive,
  validateAccessCode,
} from '../utils/accessControl';

interface AccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: AccessSession | null;
  onActivateSession: (session: AccessSession) => void;
}

export function AccessModal({
  isOpen,
  onClose,
  session,
  onActivateSession,
}: AccessModalProps) {
  const [codeInput, setCodeInput] = useState('');
  const [lastName, setLastName] = useState(session?.user.lastName || '');
  const [firstName, setFirstName] = useState(session?.user.firstName || '');
  const [age, setAge] = useState(
    typeof session?.user.age === 'number' ? String(session.user.age) : ''
  );
  const [email, setEmail] = useState(session?.user.email || '');
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  const hasActiveSession = isSessionActive(session);

  useEffect(() => {
    if (isOpen) {
      setLastName(session?.user.lastName || '');
      setFirstName(session?.user.firstName || '');
      setAge(typeof session?.user.age === 'number' ? String(session.user.age) : '');
      setEmail(session?.user.email || '');
      setCodeInput('');
      setFeedback(null);
    }
  }, [isOpen, session]);

  if (!isOpen) return null;

  const handleClose = () => {
    setCodeInput('');
    setFeedback(null);
    onClose();
  };

  const validateProfile = (): UserProfile | null => {
    const parsedAge = Number.parseInt(age.trim(), 10);

    if (!lastName.trim() || !firstName.trim()) {
      setFeedback({ type: 'error', text: 'Veuillez renseigner votre nom et prénom.' });
      return null;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 12 || parsedAge > 120) {
      setFeedback({
        type: 'error',
        text: 'Veuillez saisir un âge valide (entre 12 et 120 ans).',
      });
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFeedback({ type: 'error', text: 'Veuillez saisir une adresse email valide.' });
      return null;
    }

    return {
      lastName: lastName.trim(),
      firstName: firstName.trim(),
      age: parsedAge,
      email: email.trim(),
    };
  };

  const handleActivateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const user = validateProfile();
    if (!user) return;

    const check = validateAccessCode(codeInput);
    if (!check.valid || !check.tier || !check.normalizedCode) {
      setFeedback({
        type: 'error',
        text:
          check.error ||
          'Code d’accès invalide ou inconnu. Veuillez vérifier votre code client ou testeur.',
      });
      return;
    }

    const newSession = buildAccessSession(user, check.tier, check.normalizedCode);
    onActivateSession(newSession);
    setCodeInput('');
    setFeedback(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Connexion par code d'accès VAGALI CSD40°"
      className="fixed inset-0 z-50 bg-[#050d1a]/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-xl bg-[#0a1628] border border-[#d4af37]/40 rounded-lg shadow-2xl overflow-hidden my-auto">
        {/* En-tête modal */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <KeyRound className="w-5 h-5 text-[#f0c850] shrink-0" aria-hidden="true" />
            <h3 className="text-base sm:text-lg font-semibold text-white">
              Connexion · Code d’accès VAGALI CSD40°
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
          {session && hasActiveSession && (
            <div className="bg-[#050d1a] border border-slate-800 rounded-md p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-semibold text-white">
                  {session.user.firstName} {session.user.lastName}
                  {typeof session.user.age === 'number' ? ` · ${session.user.age} ans` : ''} (
                  {session.user.email})
                </p>
                <p className="text-[#f0c850] font-mono mt-0.5">
                  {getTierDisplayLabel(session.tier)} · Code : {session.codeUsed}
                </p>
              </div>
              <span className="font-mono text-slate-300 tabular-nums">
                {formatRemainingTime(session.expiresAt)}
              </span>
            </div>
          )}

          <form onSubmit={handleActivateSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                  Âge *
                </label>
                <input
                  id="modal-age"
                  type="number"
                  inputMode="numeric"
                  min={12}
                  max={120}
                  required
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  placeholder="ex. 45"
                  className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="modal-email" className="block text-xs text-slate-300 mb-1">
                  Email *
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
            </div>

            <div>
              <label htmlFor="modal-code-input" className="block text-xs text-slate-300 mb-1.5">
                Code d’accès / Code testeur *
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  id="modal-code-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value)}
                  className="flex-1 px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm font-mono uppercase text-white focus:border-[#d4af37] focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
                >
                  Activer le code
                </button>
              </div>
              <p className="text-xs text-slate-400 mt-1.5">
                Saisissez votre code client ou votre code testeur (valable 60 jours à compter de la 1ère connexion).
              </p>
            </div>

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
          </form>
        </div>
      </div>
    </div>
  );
}
