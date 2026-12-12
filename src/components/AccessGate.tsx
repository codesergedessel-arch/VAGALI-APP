import { ArrowRight, Lock } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { AccessSession, UserProfile } from '../types/vagus';
import {
  buildAccessSession,
  generateAccessCode,
  isSessionActive,
  isTrialWindowExpired,
  validateAccessCode,
} from '../utils/accessControl';

interface AccessGateProps {
  existingSession: AccessSession | null;
  onActivateSession: (session: AccessSession) => void;
}

export function AccessGate({
  existingSession,
  onActivateSession,
}: AccessGateProps) {
  const [lastName, setLastName] = useState(existingSession?.user.lastName || '');
  const [firstName, setFirstName] = useState(existingSession?.user.firstName || '');
  const [age, setAge] = useState(
    typeof existingSession?.user.age === 'number' ? String(existingSession.user.age) : ''
  );
  const [email, setEmail] = useState(existingSession?.user.email || '');
  const [accessCode, setAccessCode] = useState('');
  const [error, setError] = useState('');

  const isExpired =
    (existingSession !== null && !isSessionActive(existingSession)) || isTrialWindowExpired();

  const validateBaseProfile = (): UserProfile | null => {
    const cleanLast = lastName.trim();
    const cleanFirst = firstName.trim();
    const parsedAge = Number.parseInt(age.trim(), 10);
    const cleanEmail = email.trim();

    if (!cleanLast || !cleanFirst) {
      setError('Veuillez renseigner votre nom et votre prénom.');
      return null;
    }
    if (!Number.isInteger(parsedAge) || parsedAge < 12 || parsedAge > 120) {
      setError('Veuillez saisir un âge valide (entre 12 et 120 ans).');
      return null;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Veuillez saisir une adresse email valide.');
      return null;
    }

    return {
      lastName: cleanLast,
      firstName: cleanFirst,
      age: parsedAge,
      email: cleanEmail,
    };
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const user = validateBaseProfile();
    if (!user) return;

    if (!accessCode.trim()) {
      setError(
        'Veuillez saisir votre code d’accès pour accéder à l’application complète.'
      );
      return;
    }

    const check = validateAccessCode(accessCode);
    if (!check.valid || !check.tier || !check.normalizedCode) {
      setError(
        check.error ||
          'Code d’accès invalide ou inconnu. Veuillez vérifier le code reçu après votre commande.'
      );
      return;
    }

    setError('');
    onActivateSession(buildAccessSession(user, check.tier, check.normalizedCode));
  };

  const handleStartTrial48h = () => {
    const user = validateBaseProfile();
    if (!user) return;

    if (isExpired) {
      setError(
        'Votre période d’essai gratuit de 48 heures est arrivée à échéance. Veuillez saisir le code d’accès distribué après votre commande.'
      );
      return;
    }

    setError('');
    const autoTrialCode = generateAccessCode('trial48');
    onActivateSession(buildAccessSession(user, 'trial48', autoTrialCode));
  };

  return (
    <div
      aria-label="Formulaire de connexion et d’identification à VAGALI CSD40°"
      className="w-full h-full bg-[#0a1628] border border-[#d4af37]/35 rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-6"
    >
      <div className="space-y-2 pb-5 border-b border-slate-800">
        <p className="text-xs font-mono text-[#d4af37]">
          {isExpired
            ? 'ESSAI 48H EXPIRÉ · CONNEXION PAR CODE REQUISE'
            : 'PORTAIL DE CONNEXION · ACCÈS MEMBRE'}
        </p>
        <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-white [text-wrap:balance]">
          {isExpired
            ? 'Saisissez votre code d’accès pour continuer'
            : 'Connectez-vous à votre espace VAGALI'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          {isExpired
            ? 'Votre essai de 48 h est arrivé à terme. Renseignez votre profil et votre code d’accès personnel pour ouvrir l’application complète.'
            : 'Renseignez votre identité et votre code d’accès (client ou testeur) pour débloquer l’ensemble des fonctionnalités de l’application.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-5">
              <label htmlFor="id-nom" className="block text-xs font-medium text-slate-300 mb-1.5">
                Nom *
              </label>
              <input
                id="id-nom"
                type="text"
                autoComplete="family-name"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder="ex. Dessel"
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-4">
              <label htmlFor="id-prenom" className="block text-xs font-medium text-slate-300 mb-1.5">
                Prénom *
              </label>
              <input
                id="id-prenom"
                type="text"
                autoComplete="given-name"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder="ex. Serge"
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label htmlFor="id-age" className="block text-xs font-medium text-slate-300 mb-1.5">
                Âge *
              </label>
              <input
                id="id-age"
                type="number"
                inputMode="numeric"
                min={12}
                max={120}
                required
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="ex. 45"
                className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div>
            <label htmlFor="id-email" className="block text-xs font-medium text-slate-300 mb-1.5">
              Adresse Email *
            </label>
            <input
              id="id-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="id-code" className="block text-xs font-medium text-slate-300 mb-1.5">
              Code d’accès / Code testeur *
            </label>
            <input
              id="id-code"
              type="text"
              autoComplete="off"
              spellCheck={false}
              required
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm font-mono uppercase text-white focus:border-[#d4af37] focus:outline-none"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Code acheteur (accès définitif) ou code testeur (60 jours à compter de la 1ère connexion).
            </p>
          </div>

          {error && (
            <p role="alert" className="text-xs sm:text-sm text-rose-400">
              {error}
            </p>
          )}
        </div>

        <div className="pt-2 space-y-3">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Se connecter à l’application complète</span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          {!isExpired && (
            <button
              type="button"
              onClick={handleStartTrial48h}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#050d1a] hover:bg-[#0f2038] text-slate-200 hover:text-white border border-slate-700 text-xs sm:text-sm font-medium rounded-md transition-colors text-center sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f0c850]"
            >
              <span>Essai gratuit 48h · Reset Rapide uniquement</span>
            </button>
          )}

        </div>
      </form>
    </div>
  );
}
