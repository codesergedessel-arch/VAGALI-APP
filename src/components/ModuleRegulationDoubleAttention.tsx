import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  HeartHandshake,
  Mic,
  PauseCircle,
  Play,
  RotateCcw,
  ShieldCheck,
  Wind,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

type RegulationStep = 1 | 2 | 3 | 4 | 5;
type VagalProtocolId = 'respiration' | 'oculaire' | 'laryngee';
type ExecPhase = 'active' | 'transition' | 'finished';

interface SessionLog {
  id: string;
  protocol: VagalProtocolId | 'ancrage-pur';
  scoreBefore: number;
  scoreAfter: number;
  timestamp: string;
}

const PROTOCOLS: {
  id: VagalProtocolId;
  title: string;
  rhythmBadge: string;
  description: string;
  mechanism: string;
  icon: typeof Wind;
}[] = [
  {
    id: 'respiration',
    title: 'Respiration vagale à expiration prolongée',
    rhythmBadge: '4 s inspiration · 6 s expiration',
    description:
      'Guide visuel fluide invitant à inspirer calmement par le nez pendant 4 secondes puis à expirer lentement pendant 6 secondes avec animation d’expansion et de contraction douce.',
    mechanism:
      'L’allongement expiratoire maximise l’arythmie sinusale respiratoire et déclenche la libération d’acétylcholine freinant le rythme cardiaque.',
    icon: Wind,
  },
  {
    id: 'oculaire',
    title: 'Mouvement oculaire et relâchement cervical doux',
    rhythmBadge: '30 s droite · 30 s gauche',
    description:
      'Sans tourner la tête, déplacez lentement le regard à l’extrême droite pendant 30 s (en suivant le repère visuel calme), puis à l’extrême gauche pendant 30 s, jusqu’à ressentir un soupir ou un bâillement réflexe.',
    mechanism:
      'Mobilise la synergie oculo-cervicale (sous-occipitaux, nerfs crâniens oculomoteurs et branche vagale ventrale) pour relâcher la vigilance défensive.',
    icon: Eye,
  },
  {
    id: 'laryngee',
    title: 'Vibration laryngée (Fredonnement / « Voix grave »)',
    rhythmBadge: '4 s inspiration · 6 s fredonnement',
    description:
      'Inspirez calmement pendant 4 secondes puis expirez pendant 6 secondes en émettant un fredonnement doux et grave (bouche fermée, vibration ressentie dans la gorge et le sternum).',
    mechanism:
      'La phonation douce sollicite mécaniquement les branches laryngées et pharyngées du nerf vague tout en stabilisant une expiration lente.',
    icon: Mic,
  },
];

const INHALE_SEC = 4;
const EXHALE_SEC = 6;
const BREATH_CYCLE = INHALE_SEC + EXHALE_SEC;
const TRANSITION_SEC = 10;

function getAlertDescriptor(score: number): { label: string; toneClass: string } {
  if (score <= 3) return { label: 'Calme profond · état parasympathique', toneClass: 'text-[#a3c4a8]' };
  if (score <= 5) return { label: 'Vigilance modérée', toneClass: 'text-[#ede6d6]' };
  if (score <= 6) return { label: 'Tension installée', toneClass: 'text-amber-300' };
  return { label: 'Alerte élevée · activation sympathique', toneClass: 'text-rose-300' };
}

export function ModuleRegulationDoubleAttention() {
  const [step, setStep] = useState<RegulationStep>(1);
  const [tensionSource, setTensionSource] = useState<string>('');
  const [scoreBefore, setScoreBefore] = useState<number>(6);
  const [scoreAfter, setScoreAfter] = useState<number>(4);
  const [selectedProtocol, setSelectedProtocol] = useState<VagalProtocolId>('respiration');
  const [durationSec, setDurationSec] = useState<45 | 60>(60);

  // Mode Ancrage Pur (respiration lente seule, sans aucune évocation du problème)
  const [pureGroundingMode, setPureGroundingMode] = useState<boolean>(false);
  const [calmPauseOverlay, setCalmPauseOverlay] = useState<boolean>(false);
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);
  const [sessionLogs, setSessionLogs] = useState<SessionLog[]>([]);

  // États d'exécution étape 4
  const [execPhase, setExecPhase] = useState<ExecPhase>('active');
  const [execRunning, setExecRunning] = useState<boolean>(false);
  const [activeElapsed, setActiveElapsed] = useState<number>(0);
  const [transitionElapsed, setTransitionElapsed] = useState<number>(0);

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);

  // Animation temps réel du minuteur d'exercice et de transition 10 s
  useEffect(() => {
    const isRunning = (step === 4 && execRunning && execPhase !== 'finished') || calmPauseOverlay;
    if (!isRunning) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTickRef.current = null;
      return;
    }

    const tick = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const dt = (now - lastTickRef.current) / 1000;
      lastTickRef.current = now;

      if (step === 4 && execRunning) {
        if (execPhase === 'active') {
          setActiveElapsed((prev) => {
            const next = prev + dt;
            if (next >= durationSec) {
              if (pureGroundingMode) {
                setExecPhase('finished');
                setExecRunning(false);
              } else {
                setExecPhase('transition');
                setTransitionElapsed(0);
              }
              return durationSec;
            }
            return next;
          });
        } else if (execPhase === 'transition') {
          setTransitionElapsed((prev) => {
            const next = prev + dt;
            if (next >= TRANSITION_SEC) {
              setExecPhase('finished');
              setExecRunning(false);
              return TRANSITION_SEC;
            }
            return next;
          });
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [step, execRunning, execPhase, durationSec, pureGroundingMode, calmPauseOverlay]);

  const startExerciseCycle = (customDuration?: 45 | 60, isPureGrounding = false) => {
    const dur = customDuration ?? durationSec;
    setDurationSec(dur);
    setPureGroundingMode(isPureGrounding);
    if (isPureGrounding) {
      setSelectedProtocol('respiration');
    }
    setCalmPauseOverlay(false);
    setSessionCompleted(false);
    setExecPhase('active');
    setActiveElapsed(0);
    setTransitionElapsed(0);
    setExecRunning(true);
    setStep(4);
  };

  const handlePauseReturnToCalm = () => {
    setExecRunning(false);
    setCalmPauseOverlay((prev) => !prev);
  };

  const handleSelectProtocol = (id: VagalProtocolId) => {
    setSelectedProtocol(id);
    if (id === 'oculaire') {
      setDurationSec(60); // 30s droite + 30s gauche
    }
  };

  const handleFinishAndRecord = () => {
    setSessionLogs((prev) => [
      {
        id: `reg-${Date.now()}`,
        protocol: pureGroundingMode ? 'ancrage-pur' : selectedProtocol,
        scoreBefore,
        scoreAfter,
        timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
      },
      ...prev.slice(0, 4),
    ]);
    setSessionCompleted(true);
  };

  const handleResetAll = () => {
    setExecRunning(false);
    setCalmPauseOverlay(false);
    setPureGroundingMode(false);
    setSessionCompleted(false);
    setExecPhase('active');
    setActiveElapsed(0);
    setTransitionElapsed(0);
    setStep(1);
  };

  // Calculs animation respiratoire (4 s inspiration / 6 s expiration)
  const breathElapsed = activeElapsed % BREATH_CYCLE;
  const isInhale = breathElapsed < INHALE_SEC;
  const breathScale = isInhale
    ? 0.48 + (breathElapsed / INHALE_SEC) * 0.52
    : 1.0 - ((breathElapsed - INHALE_SEC) / EXHALE_SEC) * 0.52;
  const breathPhaseRemaining = isInhale
    ? Math.ceil(INHALE_SEC - breathElapsed)
    : Math.ceil(BREATH_CYCLE - breathElapsed);

  // Calculs repère oculaire (0 -> 50% droite, 50% -> 100% gauche)
  const halfDuration = durationSec / 2;
  const isRightGaze = activeElapsed < halfDuration;
  const gazeTransitionProgress = (() => {
    // Transition douce de 2.5s au début, au milieu et à la fin
    if (activeElapsed < 2) return 0.5 + (activeElapsed / 2) * 0.42; // centre -> droite (0.92)
    if (isRightGaze) return 0.92;
    const sinceMid = activeElapsed - halfDuration;
    if (sinceMid < 2.5) return 0.92 - (sinceMid / 2.5) * 0.84; // droite -> gauche (0.08)
    return 0.08;
  })();

  const activeRemainingSec = Math.max(0, Math.ceil(durationSec - activeElapsed));
  const transitionRemainingSec = Math.max(0, Math.ceil(TRANSITION_SEC - transitionElapsed));
  const activeProgressPct = Math.min(100, Math.round((activeElapsed / durationSec) * 100));

  const beforeMeta = getAlertDescriptor(scoreBefore);
  const afterMeta = getAlertDescriptor(scoreAfter);
  const scoreDelta = scoreAfter - scoreBefore;
  const needsPureGrounding = scoreAfter >= 7 || scoreAfter > scoreBefore;
  const canSuggestSecondCycle = !needsPureGrounding && scoreAfter > 3 && scoreAfter < scoreBefore;

  const activeProtocolMeta = PROTOCOLS.find((p) => p.id === selectedProtocol) || PROTOCOLS[0];

  return (
    <div className="space-y-8">
      {/* En-tête minimaliste organique (bleu nuit doux, vert sauge, beige clair) + Bouton permanent Pause / Revenir au calme */}
      <div className="bg-[#081321] border border-[#84a98c]/30 rounded-lg p-6 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono tracking-wider text-[#84a98c]">
              MODULE 06 · RÉGULATION AUTONOME &amp; DOUBLE ATTENTION VAGALE
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#ede6d6] [text-wrap:balance]">
              Mise à Distance Cognitive &amp; Stimulation Parasympathique
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Associez l’évaluation de votre niveau d’alerte interne, la double attention (garder
              brièvement une tension en arrière-plan sans l’analyser) et un levier vagal ciblé pour
              faciliter la bascule vers le calme parasympathique.
            </p>
          </div>

          {/* Bouton permanent : Pause / Revenir au calme */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePauseReturnToCalm}
              aria-pressed={calmPauseOverlay}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold rounded-md border transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#ede6d6] ${
                calmPauseOverlay
                  ? 'bg-[#84a98c] text-[#050d1a] border-[#a3c4a8]'
                  : 'bg-[#0c1b2e] hover:bg-[#13263d] text-[#ede6d6] border-[#84a98c]/45'
              }`}
            >
              <PauseCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{calmPauseOverlay ? 'Fermer l’espace calme' : 'Pause / Revenir au calme'}</span>
            </button>
          </div>
        </div>

        {/* Panneau apaisant immédiat si Pause / Revenir au calme activé */}
        {calmPauseOverlay && (
          <div
            role="region"
            aria-label="Espace de retour au calme immédiat"
            className="bg-[#0c1b2e] border border-[#84a98c]/45 rounded-lg p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-xs font-mono text-[#a3c4a8]">MODE RETOUR AU CALME IMMÉDIAT</p>
                <h3 className="text-lg font-semibold text-[#ede6d6]">
                  Interrompez toute réflexion et revenez simplement au souffle
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  Décroisez les jambes, posez les épaules loin des oreilles, desserrez la mâchoire
                  et laissez l’expiration s’allonger naturellement sans chercher de performance.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => startExerciseCycle(45, true)}
                  className="px-4 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-xs font-semibold rounded-md transition-colors sm:whitespace-nowrap"
                >
                  Passer en Ancrage pur (45 s)
                </button>
                <button
                  type="button"
                  onClick={() => setCalmPauseOverlay(false)}
                  className="px-3.5 py-2.5 min-h-[44px] bg-[#081321] border border-slate-700 text-slate-200 text-xs rounded-md transition-colors whitespace-nowrap"
                >
                  Reprendre l’étape {step}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Barre de progression séquentielle (5 étapes) */}
        <div
          aria-label="Progression en 5 étapes"
          className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-800/80"
        >
          {(
            [
              { num: 1, title: 'Cadrage' },
              { num: 2, title: 'Score avant' },
              { num: 3, title: 'Levier vagal' },
              { num: 4, title: 'Exécution' },
              { num: 5, title: 'Réévaluation' },
            ] as const
          ).map((item) => {
            const isCurrent = step === item.num;
            const isPast = step > item.num;
            return (
              <button
                key={item.num}
                type="button"
                onClick={() => {
                  if (item.num <= step && item.num !== 4) {
                    setExecRunning(false);
                    setStep(item.num);
                  }
                }}
                disabled={item.num > step || (step === 4 && execRunning && item.num !== 4)}
                className={`px-3 py-2.5 rounded-md border text-left transition-colors ${
                  isCurrent
                    ? 'bg-[#84a98c]/20 border-[#84a98c] text-[#ede6d6]'
                    : isPast
                    ? 'bg-[#0c1b2e] border-[#84a98c]/35 text-[#a3c4a8] hover:border-[#84a98c]/60'
                    : 'bg-[#050d1a]/60 border-slate-800 text-slate-500 cursor-default'
                }`}
              >
                <span className="block text-[10px] font-mono">ÉTAPE 0{item.num}</span>
                <span className="block text-xs font-medium mt-0.5 truncate">{item.title}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ÉTAPE 1 : CADRAGE & INTENTION */}
      {step === 1 && (
        <section
          aria-label="Étape 1 : Cadrage et intention"
          className="bg-[#081321] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#84a98c]">ÉTAPE 01 · CADRAGE &amp; INTENTION</p>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#ede6d6]">
              Identifier une source de tension du quotidien (stress léger à modéré)
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Pensez brièvement à une contrariété actuelle du quotidien (réunion exigeante, charge
              mentale, imprévu mineur) que vous allez simplement garder en arrière-plan pendant
              l’exercice physiologique, sans chercher à la résoudre ni à la ressasser.
            </p>
          </div>

          {/* Encart de cadrage exact */}
          <div
            role="note"
            aria-label="Cadre de l'exercice de régulation"
            className="bg-[#0c1b2e] border border-[#84a98c]/35 rounded-lg p-5 flex items-start gap-3"
          >
            <ShieldCheck className="w-5 h-5 text-[#a3c4a8] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-[#ede6d6] leading-relaxed">
              Cet exercice vise à apaiser le système nerveux via des réflexes physiologiques
              naturels. Il s’agit d’un outil de bien-être et de régulation quotidienne, qui ne
              remplace pas un suivi médical ou psychothérapeutique en cas de traumatisme ou
              d’anxiété sévère.
            </p>
          </div>

          <div className="space-y-2 max-w-2xl">
            <label htmlFor="reg-tension-source" className="block text-xs font-medium text-[#ede6d6]">
              Intitulé bref de la tension (optionnel — reste strictement local et non analysé)
            </label>
            <input
              id="reg-tension-source"
              type="text"
              value={tensionSource}
              onChange={(e) => setTensionSource(e.target.value)}
              placeholder="ex. Dossier urgent à rendre, fatigue de fin de journée..."
              className="w-full px-4 py-2.5 min-h-[42px] bg-[#050d1a] border border-slate-700 rounded-md text-sm text-[#ede6d6] placeholder:text-slate-500 focus:border-[#84a98c] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <p className="text-xs text-slate-400">
              Durée complète estimée : 2 à 3 minutes dans un endroit calme.
            </p>
            <button
              type="button"
              onClick={() => {
                setPureGroundingMode(false);
                setSessionCompleted(false);
                setStep(2);
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-sm font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap"
            >
              <span>Passer à la mesure initiale (1–10)</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 2 : MESURE INITIALE DU NIVEAU D'ALERTE (1 À 10) */}
      {step === 2 && (
        <section
          aria-label="Étape 2 : Mesure initiale du niveau d'alerte"
          className="bg-[#081321] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#84a98c]">
              ÉTAPE 02 · MESURE INITIALE DU NIVEAU D’ALERTE
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#ede6d6]">
              Quel est votre niveau de tension corporelle en ce moment ?
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Observez vos épaules, votre rythme respiratoire et votre mâchoire pendant 3 secondes,
              puis placez le curseur entre <strong>1</strong> (calme profond / état parasympathique)
              et <strong>10</strong> (alerte maximale / tension sympathique).
            </p>
          </div>

          <div className="bg-[#0c1b2e] border border-slate-800 rounded-lg p-5 sm:p-6 space-y-5 max-w-3xl">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <span className="text-xs font-mono text-slate-400">SCORE AVANT EXERCICE</span>
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-mono font-bold tabular-nums text-[#ede6d6]">
                  {scoreBefore} <span className="text-base font-normal text-slate-400">/ 10</span>
                </span>
                <span className={`text-xs font-medium ${beforeMeta.toneClass}`}>
                  · {beforeMeta.label}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <input
                type="range"
                min={1}
                max={10}
                value={scoreBefore}
                onChange={(e) => setScoreBefore(Number(e.target.value))}
                aria-label="Curseur niveau d'alerte avant exercice de 1 à 10"
                className="w-full accent-[#84a98c] cursor-pointer"
              />

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setScoreBefore(num)}
                    aria-pressed={scoreBefore === num}
                    className={`min-h-[44px] rounded border text-xs sm:text-sm font-mono tabular-nums font-semibold transition-colors ${
                      scoreBefore === num
                        ? 'bg-[#84a98c] text-[#050d1a] border-[#a3c4a8]'
                        : 'bg-[#081321] text-slate-300 border-slate-800 hover:border-[#84a98c]/50'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap justify-between gap-2 text-[11px] font-mono text-slate-400">
                <span>1 · Calme profond (parasympathique)</span>
                <span>10 · Alerte maximale (sympathique)</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 sm:gap-4 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-4 py-2.5 min-h-[44px] bg-[#0c1b2e] border border-slate-700 text-slate-200 text-xs sm:text-sm rounded-md hover:border-slate-500 transition-colors text-center"
            >
              Retour au cadrage
            </button>

            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-sm font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap"
            >
              <span>Valider Score avant ({scoreBefore}/10) &amp; choisir le levier</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 3 : CHOIX DU PROTOCOLE DE STIMULATION VAGALE SIMULTANÉE */}
      {step === 3 && (
        <section
          aria-label="Étape 3 : Choix du protocole de stimulation vagale"
          className="bg-[#081321] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs font-mono text-[#84a98c]">
                ÉTAPE 03 · CHOIX DU LEVIER VAGAL SIMULTANÉ
              </p>
              <h3 className="text-xl sm:text-2xl font-semibold text-[#ede6d6]">
                Sélectionnez un protocole physiologique pour occuper l’attention
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Chaque exercice mobilise votre mémoire de travail et vos repères corporels tout en
                sollicitant le frein parasympathique.
              </p>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-1.5">Durée de la série :</p>
              <div className="inline-flex p-1 bg-[#0c1b2e] border border-slate-800 rounded-md gap-1">
                {([45, 60] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSec(sec)}
                    className={`px-3.5 py-2 min-h-[44px] text-xs font-mono rounded transition-colors whitespace-nowrap ${
                      durationSec === sec
                        ? 'bg-[#84a98c] text-[#050d1a] font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {sec} s
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {PROTOCOLS.map((proto, idx) => {
              const Icon = proto.icon;
              const isSelected = selectedProtocol === proto.id;
              return (
                <button
                  key={proto.id}
                  type="button"
                  onClick={() => handleSelectProtocol(proto.id)}
                  aria-pressed={isSelected}
                  className={`p-4 sm:p-5 rounded-lg border text-left flex flex-col justify-between gap-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#ede6d6] ${
                    isSelected
                      ? 'bg-[#0c1b2e] border-[#84a98c] ring-1 ring-[#84a98c]/50'
                      : 'bg-[#050d1a] border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                      <span className="inline-flex items-center gap-1.5 text-[#a3c4a8]">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>OPTION 0{idx + 1}</span>
                      </span>
                      <span className="text-[#ede6d6]/80">{proto.rhythmBadge}</span>
                    </div>

                    <h4 className="text-base font-semibold text-[#ede6d6] leading-snug">
                      {proto.title}
                    </h4>

                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {proto.description}
                    </p>
                  </div>

                  <p className="text-xs text-slate-400 pt-3 border-t border-slate-800/80 leading-relaxed">
                    <strong className="text-[#a3c4a8]">Mécanisme : </strong>
                    {proto.mechanism}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3 sm:gap-4 pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="px-4 py-2.5 min-h-[44px] bg-[#0c1b2e] border border-slate-700 text-slate-200 text-xs sm:text-sm rounded-md hover:border-slate-500 transition-colors text-center"
            >
              Modifier le Score avant ({scoreBefore}/10)
            </button>

            <button
              type="button"
              onClick={() => startExerciseCycle(durationSec, false)}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-sm font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap"
            >
              <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Démarrer la série guidée ({durationSec} s)</span>
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 4 : EXÉCUTION GUIDÉE (45-60s) + TRANSITION FIN DE CYCLE (10s) */}
      {step === 4 && (
        <section
          aria-label="Étape 4 : Exécution guidée et transition de fin de cycle"
          className="bg-[#081321] border border-[#84a98c]/35 rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
            <div>
              <p className="text-xs font-mono text-[#84a98c]">
                {pureGroundingMode
                  ? 'MODE ANCRAGE PUR · RESPIRATION LENTE SEULE'
                  : `ÉTAPE 04 · ${activeProtocolMeta.title.toUpperCase()}`}
              </p>
              <h3 className="text-xl font-semibold text-[#ede6d6] mt-0.5">
                {execPhase === 'active'
                  ? 'Exécution silencieuse guidée'
                  : execPhase === 'transition'
                  ? 'Transition de fin de cycle (10 s)'
                  : 'Cycle terminé'}
              </h3>
            </div>

            <div className="text-xs font-mono tabular-nums bg-[#0c1b2e] border border-slate-800 rounded-md px-4 py-2 text-[#ede6d6] shrink-0">
              {execPhase === 'active'
                ? `Temps restant : ${activeRemainingSec} s / ${durationSec} s`
                : execPhase === 'transition'
                ? `Transition calme : ${transitionRemainingSec} s / ${TRANSITION_SEC} s`
                : 'Prêt pour la réévaluation'}
            </div>
          </div>

          {/* Consigne active ou Transition 10s */}
          {execPhase === 'active' ? (
            <div className="bg-[#0c1b2e] border border-[#84a98c]/30 rounded-lg p-4 sm:p-5 space-y-2">
              <p className="text-xs font-mono text-[#a3c4a8]">
                {pureGroundingMode ? 'CONSIGNE ANCRAGE PUR' : 'CONSIGNE DE DOUBLE ATTENTION'}
              </p>
              <p className="text-sm text-[#ede6d6] leading-relaxed">
                {pureGroundingMode
                  ? 'Portez votre attention uniquement sur le va-et-vient du souffle et le relâchement des épaules, sans aucune évocation de problème ou de souci.'
                  : 'Gardez simplement la situation stressante en arrière-plan de votre esprit, sans l’analyser, tout en portant votre attention principale sur les sensations physiques de l’exercice.'}
              </p>
              {!pureGroundingMode && tensionSource.trim() && (
                <p className="text-xs text-slate-400 font-mono">
                  Arrière-plan : {tensionSource.trim()}
                </p>
              )}
            </div>
          ) : (
            <div className="bg-[#0c1b2e] border border-[#84a98c]/50 rounded-lg p-5 sm:p-6 space-y-2">
              <p className="text-xs font-mono text-[#a3c4a8]">
                TRANSITION DE FIN DE CYCLE ({transitionRemainingSec} s)
              </p>
              <p className="text-sm sm:text-base text-[#ede6d6] leading-relaxed">
                Laissez la situation s’éloigner. Prenez une inspiration naturelle, relâchez les
                épaules et la mâchoire, et observez les signes d’apaisement corporel (chaleur,
                soupir, ralentissement cardiaque).
              </p>
            </div>
          )}

          {/* Zone d'animation visuelle synchronisée selon le protocole */}
          <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-6 sm:p-8 flex flex-col items-center justify-center gap-6">
            {execPhase === 'active' && selectedProtocol === 'oculaire' && !pureGroundingMode ? (
              /* Visualiseur mouvement oculaire droite (30s) -> gauche (30s) */
              <div className="w-full max-w-2xl space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400">
                  <span className={!isRightGaze ? 'text-[#a3c4a8] font-semibold' : ''}>
                    ← Extrême gauche ({Math.round(halfDuration)} s)
                  </span>
                  <span className="text-[#ede6d6]">Tête immobile · Seuls les yeux bougent</span>
                  <span className={isRightGaze ? 'text-[#a3c4a8] font-semibold' : ''}>
                    Extrême droite ({Math.round(halfDuration)} s) →
                  </span>
                </div>

                <div className="relative h-24 bg-[#081321] border border-slate-800 rounded-lg flex items-center px-6 overflow-hidden">
                  <div className="w-full h-px bg-slate-700/80" />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#84a98c]/25 border-2 border-[#a3c4a8] flex items-center justify-center transition-none"
                    style={{ left: `${Math.round(gazeTransitionProgress * 100)}%` }}
                  >
                    <div className="w-3.5 h-3.5 rounded-full bg-[#ede6d6]" />
                  </div>
                </div>

                <p className="text-center text-sm text-[#ede6d6] font-medium">
                  {isRightGaze
                    ? 'Regard doux maintenu vers l’extrême droite — attendez un soupir ou bâillement spontané'
                    : 'Déplacez lentement le regard vers l’extrême gauche — tête droite et mâchoire relâchée'}
                </p>
              </div>
            ) : (
              /* Visualiseur organique respiration 4s / 6s ou fredonnement laryngé 4s / 6s */
              <div className="flex flex-col items-center gap-4">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <svg viewBox="0 0 200 200" className="w-full h-full" aria-hidden="true">
                    <circle
                      cx="100"
                      cy="100"
                      r="86"
                      fill="none"
                      stroke="rgba(132, 169, 140, 0.2)"
                      strokeWidth="2"
                      strokeDasharray="4 4"
                    />
                    {selectedProtocol === 'laryngee' && !isInhale && execPhase === 'active' && (
                      <circle
                        cx="100"
                        cy="100"
                        r={68 + Math.sin(activeElapsed * 14) * 5}
                        fill="none"
                        stroke="rgba(237, 230, 214, 0.35)"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx="100"
                      cy="100"
                      r={execPhase === 'active' ? 78 * breathScale : 54}
                      fill={
                        isInhale
                          ? 'rgba(132, 169, 140, 0.24)'
                          : 'rgba(237, 230, 214, 0.14)'
                      }
                      stroke={isInhale ? '#84a98c' : '#ede6d6'}
                      strokeWidth="2.5"
                    />
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                    <span className="text-xs font-mono tracking-wider text-[#a3c4a8]">
                      {execPhase !== 'active'
                        ? 'RELÂCHEMENT'
                        : isInhale
                        ? 'INSPIREZ (4 s)'
                        : selectedProtocol === 'laryngee' && !pureGroundingMode
                        ? 'FREDONNEZ (6 s)'
                        : 'EXPIREZ (6 s)'}
                    </span>
                    <span className="text-2xl font-mono font-bold tabular-nums text-[#ede6d6] mt-1">
                      {execPhase === 'active'
                        ? `${breathPhaseRemaining} s`
                        : execPhase === 'transition'
                        ? `${transitionRemainingSec} s`
                        : '0 s'}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-300 text-center max-w-md">
                  {execPhase !== 'active'
                    ? 'Laissez votre respiration reprendre son rythme spontané.'
                    : isInhale
                    ? 'Inspiration nasale calme et silencieuse pendant 4 secondes.'
                    : selectedProtocol === 'laryngee' && !pureGroundingMode
                    ? 'Expirez 6 secondes en émettant un « Mmmm » doux et grave (vibration ressentie dans la gorge).'
                    : 'Expiration fluide et lente pendant 6 secondes sans forcer.'}
                </p>
              </div>
            )}

            {/* Barre de progression série */}
            <div className="w-full max-w-lg space-y-1.5">
              <div className="w-full h-2 bg-[#0c1b2e] border border-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#84a98c] transition-all duration-150"
                  style={{
                    width: `${
                      execPhase === 'active'
                        ? activeProgressPct
                        : 100
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              {execPhase !== 'finished' && (
                <button
                  type="button"
                  onClick={() => setExecRunning((r) => !r)}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors"
                >
                  {execRunning ? 'Mettre en pause' : 'Reprendre le guide'}
                </button>
              )}

              <button
                type="button"
                onClick={() => startExerciseCycle(durationSec, pureGroundingMode)}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 min-h-[44px] bg-[#0c1b2e] border border-slate-700 text-slate-200 text-xs sm:text-sm rounded-md hover:border-slate-500 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Recommencer le cycle
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setExecRunning(false);
                setScoreAfter(scoreBefore);
                setStep(5);
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#ede6d6] hover:bg-white text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors text-center sm:whitespace-nowrap"
            >
              <span>Passer à la réévaluation (Étape 5)</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* ÉTAPE 5 : RÉÉVALUATION & AJUSTEMENT */}
      {step === 5 && (
        <section
          aria-label="Étape 5 : Réévaluation et ajustement"
          className="bg-[#081321] border border-slate-800 rounded-lg p-6 sm:p-8 space-y-6"
        >
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#84a98c]">
              ÉTAPE 05 · RÉÉVALUATION &amp; ORIENTATION ADAPTÉE
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-[#ede6d6]">
              Réévaluez votre niveau de tension après l’exercice (1 à 10)
            </h3>
          </div>

          {/* Sélecteur Score après + Comparatif Avant -> Après */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 bg-[#0c1b2e] border border-slate-800 rounded-lg p-5 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-xs font-mono text-slate-400">SCORE APRÈS EXERCICE</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-mono font-bold tabular-nums text-[#ede6d6]">
                    {scoreAfter} <span className="text-sm font-normal text-slate-400">/ 10</span>
                  </span>
                  <span className={`text-xs font-medium ${afterMeta.toneClass}`}>
                    · {afterMeta.label}
                  </span>
                </div>
              </div>

              <input
                type="range"
                min={1}
                max={10}
                value={scoreAfter}
                onChange={(e) => setScoreAfter(Number(e.target.value))}
                aria-label="Curseur niveau d'alerte après exercice de 1 à 10"
                className="w-full accent-[#84a98c] cursor-pointer"
              />

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setScoreAfter(num)}
                    aria-pressed={scoreAfter === num}
                    className={`min-h-[44px] rounded border text-xs sm:text-sm font-mono tabular-nums font-semibold transition-colors ${
                      scoreAfter === num
                        ? 'bg-[#84a98c] text-[#050d1a] border-[#a3c4a8]'
                        : 'bg-[#081321] text-slate-300 border-slate-800 hover:border-[#84a98c]/50'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Tableau comparatif Avant -> Après */}
            <div className="lg:col-span-5 bg-[#0c1b2e] border border-[#84a98c]/35 rounded-lg p-5 space-y-3">
              <p className="text-xs font-mono text-[#a3c4a8]">ÉVOLUTION OBSERVÉE</p>
              <div className="text-2xl sm:text-3xl font-mono font-bold tabular-nums text-[#ede6d6]">
                Avant : {scoreBefore}/10 <span className="text-[#84a98c]">→</span> Après :{' '}
                {scoreAfter}/10
              </div>
              <p className="text-xs sm:text-sm text-slate-300">
                {scoreDelta < 0
                  ? `Baisse ressentie de ${Math.abs(scoreDelta)} point${Math.abs(scoreDelta) > 1 ? 's' : ''} vers l’apaisement.`
                  : scoreDelta === 0
                  ? 'Tension stable par rapport à la mesure initiale.'
                  : `Hausse de +${scoreDelta} point${scoreDelta > 1 ? 's' : ''} : priorité à l’apaisement pur sans évocation mentale.`}
              </p>
            </div>
          </div>

          {/* Logique conditionnelle de suite */}
          {needsPureGrounding ? (
            <div
              role="region"
              aria-label="Recommandation mode Ancrage pur"
              className="bg-[#0c1b2e] border border-amber-500/40 rounded-lg p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1.5">
                  <p className="text-xs font-mono text-amber-300">
                    BASCULE AUTOMATIQUE · MODE « ANCRAGE PUR » RECOMMANDÉ
                  </p>
                  <h4 className="text-base sm:text-lg font-semibold text-[#ede6d6]">
                    Votre niveau d’alerte reste élevé (≥ 7) ou a augmenté : passons en respiration seule
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
                    Pour éviter toute surcharge émotionnelle, la situation stressante est retirée de
                    l’exercice. Le mode « Ancrage pur » vous guide uniquement sur une respiration lente
                    (4 s inspiration / 6 s expiration) afin de sécuriser le retour au calme.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => startExerciseCycle(45, true)}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors"
                >
                  <HeartHandshake className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Démarrer le mode Ancrage pur (45 s · sans évocation)</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinishAndRecord}
                  className="px-4 py-2.5 min-h-[44px] bg-[#081321] border border-slate-700 text-slate-200 text-xs sm:text-sm rounded-md hover:border-slate-500 transition-colors"
                >
                  Terminer la session et revenir au calme
                </button>
              </div>
            </div>
          ) : canSuggestSecondCycle ? (
            <div className="bg-[#0c1b2e] border border-[#84a98c]/35 rounded-lg p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-[#a3c4a8]">PROGRESSION FAVORABLE</p>
                <h4 className="text-base sm:text-lg font-semibold text-[#ede6d6]">
                  La tension a diminué (encore &gt; 3/10) : souhaitez-vous consolider l’apaisement ?
                </h4>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setScoreBefore(scoreAfter);
                    startExerciseCycle(45, pureGroundingMode);
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors"
                >
                  <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
                  Faire un second cycle vagal (45 s)
                </button>
                <button
                  type="button"
                  onClick={handleFinishAndRecord}
                  className="px-4 py-2.5 min-h-[44px] bg-[#081321] border border-slate-700 text-[#ede6d6] text-xs sm:text-sm rounded-md hover:border-slate-500 transition-colors"
                >
                  Terminer la session
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-[#0c1b2e] border border-[#84a98c]/45 rounded-lg p-5 sm:p-6 space-y-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#a3c4a8] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <p className="text-xs font-mono text-[#a3c4a8]">RÉGULATION ACCOMPLIE</p>
                  <h4 className="text-base sm:text-lg font-semibold text-[#ede6d6]">
                    État de calme installé (Score après : {scoreAfter}/10)
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Prenez quelques secondes pour mémoriser cette sensation d’épaules basses et de
                    respiration posée avant de reprendre votre activité.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleFinishAndRecord}
                  className="px-5 py-2.5 min-h-[44px] bg-[#84a98c] hover:bg-[#a3c4a8] text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors"
                >
                  Terminer la session
                </button>
                <button
                  type="button"
                  onClick={handleResetAll}
                  className="px-4 py-2.5 min-h-[44px] bg-[#081321] border border-slate-700 text-slate-200 text-xs sm:text-sm rounded-md hover:border-slate-500 transition-colors"
                >
                  Nouvelle session
                </button>
              </div>
            </div>
          )}

          {sessionCompleted && (
            <div className="bg-[#050d1a] border border-[#84a98c]/40 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-[#a3c4a8]">
                Session enregistrée ({scoreBefore}/10 → {scoreAfter}/10). Vous pouvez relancer un
                nouveau parcours à tout moment.
              </p>
              <button
                type="button"
                onClick={handleResetAll}
                className="px-3.5 py-2 min-h-[44px] text-xs font-semibold bg-[#84a98c] text-[#050d1a] rounded-md"
              >
                Démarrer une nouvelle session
              </button>
            </div>
          )}

          {sessionLogs.length > 0 && (
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <p className="text-xs font-mono text-slate-400">HISTORIQUE RÉCENT DE CETTE SESSION</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {sessionLogs.map((log) => (
                  <div
                    key={log.id}
                    className="bg-[#050d1a] border border-slate-800 rounded-md px-3.5 py-2.5 text-xs flex items-center justify-between gap-2"
                  >
                    <span className="text-slate-300 font-mono">{log.timestamp}</span>
                    <span className="text-[#a3c4a8] font-mono tabular-nums font-semibold">
                      {log.scoreBefore}/10 → {log.scoreAfter}/10
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
