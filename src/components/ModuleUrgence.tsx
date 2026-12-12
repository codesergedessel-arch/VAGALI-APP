import {
  AlertCircle,
  Pause,
  Play,
  RotateCcw,
  Snowflake,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { NeuroVascularFrontDemo } from './NeuroVascularFrontDemo';
import { WayneCookVirtualDemo } from './WayneCookVirtualDemo';

interface ModuleUrgenceProps {
  diveDurationSec: number;
  sighCyclesTarget: number;
  onChangeDiveDuration: (sec: number) => void;
  onChangeSighCycles: (cycles: number) => void;
}

type SighPhase = 'idle' | 'inhale1' | 'inhale2' | 'exhale' | 'done';
type SighAudioMode = 'off' | 'tones' | 'voice';
type SighPace = 'short' | 'adjusted' | 'deep';

const SIGH_PACE_PRESETS: Record<
  SighPace,
  { label: string; inhale1: number; inhale2: number; exhale: number }
> = {
  short: { label: 'Doux (9 s)', inhale1: 2.5, inhale2: 1.0, exhale: 5.5 },
  adjusted: { label: 'Ajusté (11,5 s)', inhale1: 3.4, inhale2: 1.1, exhale: 7.0 },
  deep: { label: 'Profond (13,2 s)', inhale1: 4.0, inhale2: 1.2, exhale: 8.0 },
};

export function ModuleUrgence({
  diveDurationSec,
  sighCyclesTarget,
  onChangeDiveDuration,
  onChangeSighCycles,
}: ModuleUrgenceProps) {
  // Étape 1 : Minuteur Réflexe d'immersion + signal sonore de fin
  const [diveRemaining, setDiveRemaining] = useState<number>(diveDurationSec);
  const [diveRunning, setDiveRunning] = useState<boolean>(false);
  const [diveDone, setDiveDone] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const ensureAudioContext = useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playDiveEndChime = useCallback(() => {
    const ctx = ensureAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [528, 660, 792]; // Accord harmonique clair et apaisant
    notes.forEach((freq, idx) => {
      const startTime = now + idx * 0.18;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.exponentialRampToValueAtTime(0.22, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.65);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + 0.68);
    });
  }, [ensureAudioContext]);

  useEffect(() => {
    setDiveRunning(false);
    setDiveRemaining(diveDurationSec);
    setDiveDone(false);
  }, [diveDurationSec]);

  useEffect(() => {
    if (!diveRunning) return;
    const interval = window.setInterval(() => {
      setDiveRemaining((prev) => {
        if (prev <= 1) {
          setDiveRunning(false);
          setDiveDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [diveRunning]);

  useEffect(() => {
    if (diveDone && soundEnabled) {
      playDiveEndChime();
    }
  }, [diveDone, soundEnabled, playDiveEndChime]);

  const handleToggleDive = () => {
    if (soundEnabled) {
      ensureAudioContext();
    }
    if (diveDone) {
      setDiveRemaining(diveDurationSec);
      setDiveDone(false);
    }
    setDiveRunning((r) => !r);
  };

  const handleDiveReset = () => {
    setDiveRunning(false);
    setDiveDone(false);
    setDiveRemaining(diveDurationSec);
  };

  // Étape 2 : Soupir physiologique guidé + assistance sonore/vocale
  const [sighPace, setSighPace] = useState<SighPace>('short');
  const [sighRunning, setSighRunning] = useState<boolean>(false);
  const [sighCycle, setSighCycle] = useState<number>(1);
  const [sighPhase, setSighPhase] = useState<SighPhase>('idle');
  const [phaseElapsed, setPhaseElapsed] = useState<number>(0);
  const [sighAudioMode, setSighAudioMode] = useState<SighAudioMode>('off');

  const activeDurations = SIGH_PACE_PRESETS[sighPace];

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const lastCueKeyRef = useRef<string>('');

  const playSighTone = useCallback(
    (phase: SighPhase) => {
      const ctx = ensureAudioContext();
      if (!ctx) return;

      const now = ctx.currentTime;
      const playTone = (freq: number, startOffset: number, duration: number, peak = 0.16) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.0001, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(peak, now + startOffset + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration + 0.03);
      };

      if (phase === 'inhale1') {
        playTone(392, 0, 0.28);
        playTone(440, 0.16, 0.35);
      } else if (phase === 'inhale2') {
        playTone(587.33, 0, 0.25, 0.18);
      } else if (phase === 'exhale') {
        playTone(440, 0, 0.35);
        playTone(329.63, 0.22, 0.65);
      } else if (phase === 'done') {
        playDiveEndChime();
      }
    },
    [ensureAudioContext, playDiveEndChime]
  );

  const speakSighCue = useCallback(
    (phase: SighPhase) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        playSighTone(phase);
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const text =
          phase === 'inhale1'
            ? 'Inspirez par le nez'
            : phase === 'inhale2'
            ? 'Encore'
            : phase === 'exhale'
            ? 'Expirez lentement par la bouche'
            : phase === 'done'
            ? 'Séquence terminée'
            : '';
        if (!text) return;

        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'fr-FR';
        utterance.rate = phase === 'inhale2' ? 1.15 : 0.98;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
      } catch {
        playSighTone(phase);
      }
    },
    [playSighTone]
  );

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    if (sighAudioMode === 'off') return;
    if (!sighRunning && sighPhase !== 'done') return;

    const cueKey = `${sighCycle}-${sighPhase}`;
    if (lastCueKeyRef.current === cueKey) return;
    lastCueKeyRef.current = cueKey;

    if (sighAudioMode === 'tones') {
      playSighTone(sighPhase);
    } else if (sighAudioMode === 'voice') {
      speakSighCue(sighPhase);
    }
  }, [sighAudioMode, sighRunning, sighPhase, sighCycle, playSighTone, speakSighCue]);

  useEffect(() => {
    if (!sighRunning) {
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

      setPhaseElapsed((prev) => {
        const currentPhaseDuration =
          sighPhase === 'inhale1'
            ? activeDurations.inhale1
            : sighPhase === 'inhale2'
            ? activeDurations.inhale2
            : activeDurations.exhale;

        const next = prev + dt;
        if (next >= currentPhaseDuration) {
          if (sighPhase === 'inhale1') {
            setSighPhase('inhale2');
            return 0;
          }
          if (sighPhase === 'inhale2') {
            setSighPhase('exhale');
            return 0;
          }
          if (sighPhase === 'exhale') {
            if (sighCycle >= sighCyclesTarget) {
              setSighRunning(false);
              setSighPhase('done');
              return 0;
            }
            setSighCycle((c) => c + 1);
            setSighPhase('inhale1');
            return 0;
          }
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [sighRunning, sighPhase, sighCycle, sighCyclesTarget, activeDurations]);

  const startSigh = () => {
    if (sighAudioMode === 'tones') {
      ensureAudioContext();
    }
    if (sighPhase === 'idle' || sighPhase === 'done') {
      lastCueKeyRef.current = '';
      setSighCycle(1);
      setSighPhase('inhale1');
      setPhaseElapsed(0);
    }
    setSighRunning(true);
  };

  const pauseSigh = () => {
    setSighRunning(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const resetSigh = () => {
    setSighRunning(false);
    lastCueKeyRef.current = '';
    setSighCycle(1);
    setSighPhase('idle');
    setPhaseElapsed(0);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  // Calcul du facteur d'expansion respiratoire (0.42 -> 1.0)
  const getExpansionScale = () => {
    if (sighPhase === 'idle' || sighPhase === 'done') return 0.42;
    if (sighPhase === 'inhale1') {
      const p = Math.min(1, phaseElapsed / activeDurations.inhale1);
      return 0.42 + p * 0.38; // 0.42 -> 0.80
    }
    if (sighPhase === 'inhale2') {
      const p = Math.min(1, phaseElapsed / activeDurations.inhale2);
      return 0.80 + p * 0.20; // 0.80 -> 1.00
    }
    // exhale
    const p = Math.min(1, phaseElapsed / activeDurations.exhale);
    return 1.0 - p * 0.58; // 1.00 -> 0.42
  };

  const expansionScale = getExpansionScale();

  const phaseInstruction = (() => {
    switch (sighPhase) {
      case 'idle':
        return 'Prêt : double inspiration nasale puis longue expiration buccale';
      case 'inhale1':
        return '1. Inspiration nasale profonde';
      case 'inhale2':
        return '2. Seconde petite inspiration nasale (complément)';
      case 'exhale':
        return '3. Expiration très longue par la bouche (comme dans une paille)';
      case 'done':
        return 'Séquence terminée — observez le ralentissement cardiaque';
    }
  })();

  const currentPhaseMax =
    sighPhase === 'inhale1'
      ? activeDurations.inhale1
      : sighPhase === 'inhale2'
      ? activeDurations.inhale2
      : sighPhase === 'exhale'
      ? activeDurations.exhale
      : 1;

  const phaseRemainingText =
    sighPhase === 'idle' || sighPhase === 'done'
      ? '—'
      : `${Math.max(0, currentPhaseMax - phaseElapsed).toFixed(1)} s`;

  // Géométrie du graphique circulaire animé (3 arcs calibrés sur le rythme ajusté)
  const totalCycleDuration =
    activeDurations.inhale1 + activeDurations.inhale2 + activeDurations.exhale;
  const cycleElapsed =
    sighPhase === 'idle'
      ? 0
      : sighPhase === 'done'
      ? totalCycleDuration
      : sighPhase === 'inhale1'
      ? phaseElapsed
      : sighPhase === 'inhale2'
      ? activeDurations.inhale1 + phaseElapsed
      : activeDurations.inhale1 + activeDurations.inhale2 + phaseElapsed;

  const gaugeRadius = 82;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const arcGap = 3.5;

  const lenInhale1 = (activeDurations.inhale1 / totalCycleDuration) * gaugeCirc;
  const lenInhale2 = (activeDurations.inhale2 / totalCycleDuration) * gaugeCirc;
  const lenExhale = (activeDurations.exhale / totalCycleDuration) * gaugeCirc;

  const fillInhale1 = Math.min(lenInhale1, (cycleElapsed / totalCycleDuration) * gaugeCirc);
  const fillInhale2 = Math.max(
    0,
    Math.min(lenInhale2, (cycleElapsed / totalCycleDuration) * gaugeCirc - lenInhale1)
  );
  const fillExhale = Math.max(
    0,
    Math.min(lenExhale, (cycleElapsed / totalCycleDuration) * gaugeCirc - lenInhale1 - lenInhale2)
  );

  const cycleProgressRatio = Math.min(1, Math.max(0, cycleElapsed / totalCycleDuration));
  const cursorAngleRad = -Math.PI / 2 + cycleProgressRatio * Math.PI * 2;
  const cursorX = 100 + gaugeRadius * Math.cos(cursorAngleRad);
  const cursorY = 100 + gaugeRadius * Math.sin(cursorAngleRad);

  const diveProgressPct = Math.round(((diveDurationSec - diveRemaining) / diveDurationSec) * 100);

  return (
    <div className="space-y-8">
      {/* En-tête de section */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-mono text-[#d4af37]">
            MODULE 01 · INTERVENTION AIGUË (&lt; 60 SECONDES)
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
            Protocole Reset Rapide : « Froid + Soupir »
          </h2>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-3xl">
            Face à un pic de stress aigu ou une montée d’angoisse, enchaînez deux réflexes
            physiologiques documentés pour déclencher le frein parasympathique cardiaque sans
            chercher de « bouton reset » magique.
          </p>
        </div>

        <div className="text-xs font-mono text-slate-300 bg-[#0a1628] border border-slate-800 rounded-md px-4 py-2.5 shrink-0">
          Durée totale estimée : <span className="text-[#f0c850] font-semibold">45 à 60 s</span>
        </div>
      </div>

      {/* Grille 2 colonnes : Étape 1 (Froid) & Étape 2 (Soupir) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
        {/* ÉTAPE 1 : RÉFLEXE D'IMMERSION */}
        <article className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-[#f0c850]">
                <Snowflake className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-mono tracking-wide">
                  ÉTAPE 1 · RÉFLEXE D’IMMERSION
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">15 à 30 s</span>
            </div>

            <h3 className="text-xl font-semibold text-white">
              Froid facial (Mammalian Dive Reflex)
            </h3>

            <p className="text-sm text-slate-300 leading-relaxed">
              Immergez le visage dans un bol d’eau froide ou appliquez une poche/compresse froide
              sur le <strong>contour des yeux et les pommettes</strong> tout en retenant
              confortablement votre respiration. La stimulation du nerf trijumeau (V) envoie un
              signal direct au tronc cérébral provoquant une <strong>bradycardie réflexe</strong>{' '}
              médiée par le nerf vague.
            </p>

            {/* Sélecteur de durée + Signal sonore de fin */}
            <div className="pt-1 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400 mb-2">
                  Durée cible d’exposition (15 s par défaut) :
                </p>
                <div className="inline-flex flex-wrap p-1 bg-[#050d1a] border border-slate-800 rounded-md gap-1">
                  {[15, 20, 30].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={diveRunning}
                      onClick={() => onChangeDiveDuration(sec)}
                      className={`px-3.5 py-2 min-h-[44px] text-xs font-mono rounded transition-colors whitespace-nowrap ${
                        diveDurationSec === sec
                          ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                          : 'text-slate-300 hover:text-white disabled:opacity-50'
                      }`}
                    >
                      {sec} s
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSoundEnabled((s) => !s)}
                  aria-pressed={soundEnabled}
                  className={`inline-flex items-center gap-2 px-3 py-2 min-h-[44px] text-xs rounded-md border transition-colors sm:whitespace-nowrap ${
                    soundEnabled
                      ? 'bg-[#050d1a] border-[#d4af37]/40 text-[#f0c850]'
                      : 'bg-[#050d1a] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {soundEnabled ? (
                    <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>Signal sonore : {soundEnabled ? 'Activé' : 'Silencieux'}</span>
                </button>

                <button
                  type="button"
                  onClick={playDiveEndChime}
                  disabled={!soundEnabled}
                  className="px-3.5 py-2 min-h-[44px] text-xs text-slate-300 hover:text-white bg-[#050d1a] border border-slate-800 rounded-md transition-colors whitespace-nowrap disabled:opacity-40"
                >
                  Tester
                </button>
              </div>
            </div>
          </div>

          {/* Horloge & Barre de progression */}
          <div className="bg-[#050d1a] border border-slate-800/90 rounded-lg p-5 space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-400">Décompte d’apnée froide</span>
              <span
                className={`text-xs font-mono ${
                  diveDone ? 'text-emerald-400' : diveRunning ? 'text-[#f0c850]' : 'text-slate-400'
                }`}
              >
                {diveDone ? '● Terminé — passez à l’étape 2' : diveRunning ? '● En cours' : 'Prêt'}
              </span>
            </div>

            <div className="text-5xl font-mono font-semibold tabular-nums text-white tracking-tight">
              {String(diveRemaining).padStart(2, '0')}
              <span className="text-lg text-slate-400 ml-1.5">s</span>
            </div>

            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#d4af37] transition-all duration-300"
                style={{ width: `${diveProgressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleToggleDive}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                {diveRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {diveDone ? 'Recommencer' : 'Démarrer le minuteur'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDiveReset}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0a1628] hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium rounded-md transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Réinitialiser
              </button>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-xs text-slate-400 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              Précaution : ne forcez jamais l’apnée. Évitez l’immersion faciale glacée sans avis
              médical en cas de trouble du rythme cardiaque ou de pathologie cardiovasculaire.
            </span>
          </div>
        </article>

        {/* ÉTAPE 2 : SOUPIR PHYSIOLOGIQUE */}
        <article className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-[#f0c850]">
                <Wind className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span className="text-xs font-mono tracking-wide">
                  ÉTAPE 2 · SOUPIR PHYSIOLOGIQUE
                </span>
              </div>
              <span className="text-xs font-mono text-slate-400">3 à 5 cycles</span>
            </div>

            <h3 className="text-xl font-semibold text-white">
              Double inspiration nasale + longue expiration buccale
            </h3>

            <p className="text-sm text-slate-300 leading-relaxed">
              Enchaînez <strong>2 inspirations rapides par le nez</strong> (une ample puis un court
              complément pour ré-ouvrir les alvéoles pulmonaires) suivies d’une{' '}
              <strong>expiration très longue et lente par la bouche</strong>, comme si vous
              souffliez dans une paille.
            </p>

            {/* Sélecteur nombre de cycles, rythme ajusté & assistance sonore/vocale */}
            <div className="pt-1 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400 mb-2">Nombre de cycles guidés :</p>
                  <div className="inline-flex flex-wrap p-1 bg-[#050d1a] border border-slate-800 rounded-md gap-1">
                    {[3, 4, 5].map((c) => (
                      <button
                        key={c}
                        type="button"
                        disabled={sighRunning}
                        onClick={() => onChangeSighCycles(c)}
                        className={`px-3.5 py-2 min-h-[44px] text-xs font-mono rounded transition-colors whitespace-nowrap ${
                          sighCyclesTarget === c
                            ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                            : 'text-slate-300 hover:text-white disabled:opacity-50'
                        }`}
                      >
                        {c} cycles
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="text-xs text-slate-400 mb-2">Assistance sonore / vocale :</p>
                  <div className="inline-flex flex-wrap p-1 bg-[#050d1a] border border-slate-800 rounded-md gap-1">
                    {(
                      [
                        { id: 'off', label: 'Silencieux' },
                        { id: 'tones', label: 'Sonore' },
                        { id: 'voice', label: 'Vocal' },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => {
                          setSighAudioMode(mode.id);
                          if (mode.id === 'tones') {
                            ensureAudioContext();
                            playSighTone('inhale1');
                          } else if (mode.id === 'voice') {
                            speakSighCue('inhale1');
                          } else if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                            window.speechSynthesis.cancel();
                          }
                        }}
                        className={`px-3 py-2 min-h-[44px] text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          sighAudioMode === mode.id
                            ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <p className="text-xs text-slate-400 mb-2">
                  Rythme respiratoire ajusté (Doux 9 s par défaut) :
                </p>
                <div className="inline-flex flex-wrap p-1 bg-[#050d1a] border border-slate-800 rounded-md gap-1">
                  {(['short', 'adjusted', 'deep'] as SighPace[]).map((paceKey) => (
                    <button
                      key={paceKey}
                      type="button"
                      disabled={sighRunning}
                      onClick={() => {
                        setSighPace(paceKey);
                        setSighPhase('idle');
                        setPhaseElapsed(0);
                      }}
                      className={`px-3 py-2 min-h-[44px] text-xs font-mono rounded transition-colors whitespace-nowrap ${
                        sighPace === paceKey
                          ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                          : 'text-slate-300 hover:text-white disabled:opacity-50'
                      }`}
                    >
                      {SIGH_PACE_PRESETS[paceKey].label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Guide visuel interactif avec graphique circulaire animé */}
          <div className="bg-[#050d1a] border border-slate-800/90 rounded-lg p-5 space-y-5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-400">
                Cycle :{' '}
                <strong className="text-white tabular-nums">
                  {sighPhase === 'done' ? sighCyclesTarget : sighCycle} / {sighCyclesTarget}
                </strong>
              </span>
              <span className="text-[#f0c850] tabular-nums">Phase : {phaseRemainingText}</span>
            </div>

            {/* Graphique circulaire animé 3 arcs (Inspiration 1 · Inspiration 2 · Expiration) */}
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-44 h-44 sm:w-48 sm:h-48 flex items-center justify-center shrink-0">
                <svg
                  viewBox="0 0 200 200"
                  className="w-full h-full"
                  role="img"
                  aria-label={`Graphique circulaire du soupir physiologique : Inspiration 1 (${activeDurations.inhale1}s), Inspiration 2 (${activeDurations.inhale2}s), Expiration (${activeDurations.exhale}s)`}
                >
                  {/* Pistes de fond proportionnelles aux durées ajustées */}
                  <g transform="rotate(-90 100 100)">
                    {/* Arc fond Inspiration 1 */}
                    <circle
                      cx="100"
                      cy="100"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(212, 175, 55, 0.2)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.max(0, lenInhale1 - arcGap)} ${gaugeCirc}`}
                      strokeDashoffset={0}
                    />
                    {/* Arc fond Inspiration 2 */}
                    <circle
                      cx="100"
                      cy="100"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(240, 200, 80, 0.22)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.max(0, lenInhale2 - arcGap)} ${gaugeCirc}`}
                      strokeDashoffset={-lenInhale1}
                    />
                    {/* Arc fond Expiration */}
                    <circle
                      cx="100"
                      cy="100"
                      r={gaugeRadius}
                      fill="none"
                      stroke="rgba(56, 189, 248, 0.2)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      strokeDasharray={`${Math.max(0, lenExhale - arcGap)} ${gaugeCirc}`}
                      strokeDashoffset={-(lenInhale1 + lenInhale2)}
                    />

                    {/* Arcs actifs animés selon l'avancement dans le cycle */}
                    {fillInhale1 > 0 && (
                      <circle
                        cx="100"
                        cy="100"
                        r={gaugeRadius}
                        fill="none"
                        stroke="#d4af37"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${Math.max(0, Math.min(fillInhale1, lenInhale1 - arcGap))} ${gaugeCirc}`}
                        strokeDashoffset={0}
                      />
                    )}
                    {fillInhale2 > 0 && (
                      <circle
                        cx="100"
                        cy="100"
                        r={gaugeRadius}
                        fill="none"
                        stroke="#fde047"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${Math.max(0, Math.min(fillInhale2, lenInhale2 - arcGap))} ${gaugeCirc}`}
                        strokeDashoffset={-lenInhale1}
                      />
                    )}
                    {fillExhale > 0 && (
                      <circle
                        cx="100"
                        cy="100"
                        r={gaugeRadius}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={`${Math.max(0, Math.min(fillExhale, lenExhale - arcGap))} ${gaugeCirc}`}
                        strokeDashoffset={-(lenInhale1 + lenInhale2)}
                      />
                    )}
                  </g>

                  {/* Cercle intérieur d'expansion pulmonaire */}
                  <circle
                    cx="100"
                    cy="100"
                    r="62"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.14)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle
                    cx="100"
                    cy="100"
                    r={56 * expansionScale}
                    fill={
                      sighPhase === 'exhale'
                        ? 'rgba(56, 189, 248, 0.16)'
                        : 'rgba(212, 175, 55, 0.16)'
                    }
                    stroke={sighPhase === 'exhale' ? '#38bdf8' : '#d4af37'}
                    strokeWidth="2"
                  />

                  {/* Curseur circulaire mobile indiquant la position exacte */}
                  {(sighRunning || sighPhase === 'done') && (
                    <circle
                      cx={cursorX}
                      cy={cursorY}
                      r="6"
                      fill={sighPhase === 'exhale' ? '#38bdf8' : '#f0c850'}
                      stroke="#050d1a"
                      strokeWidth="2"
                    />
                  )}
                </svg>

                {/* Lecture centrale */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                  <span
                    className={`text-[11px] font-mono font-semibold tracking-wider ${
                      sighPhase === 'exhale'
                        ? 'text-sky-400'
                        : sighPhase === 'done'
                        ? 'text-emerald-400'
                        : 'text-[#f0c850]'
                    }`}
                  >
                    {sighPhase === 'inhale1'
                      ? 'INSPIRATION 1'
                      : sighPhase === 'inhale2'
                      ? 'INSPIRATION 2'
                      : sighPhase === 'exhale'
                      ? 'EXPIRATION'
                      : sighPhase === 'done'
                      ? 'TERMINÉ'
                      : 'PRÊT'}
                  </span>
                  <span className="text-xl font-mono font-bold tabular-nums text-white mt-0.5">
                    {sighPhase === 'idle'
                      ? `${totalCycleDuration.toFixed(1).replace('.', ',')}s`
                      : sighPhase === 'done'
                      ? '0,0 s'
                      : phaseRemainingText}
                  </span>
                </div>
              </div>

              <div className="flex-1 space-y-3 text-center sm:text-left w-full">
                <p className="text-sm font-semibold text-white min-h-[42px] flex items-center justify-center sm:justify-start">
                  {phaseInstruction}
                </p>

                {/* Légende et indicateur des 3 phases du graphique circulaire */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs font-mono">
                  <div
                    className={`px-2.5 py-2 rounded border transition-colors ${
                      sighPhase === 'inhale1'
                        ? 'border-[#d4af37] bg-[#d4af37]/15 text-[#f0c850]'
                        : 'border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="block text-[11px] text-[#d4af37]">1. INSP. NEZ</span>
                    <strong className="tabular-nums">
                      {activeDurations.inhale1.toFixed(1).replace('.', ',')} s
                    </strong>
                  </div>
                  <div
                    className={`px-2.5 py-2 rounded border transition-colors ${
                      sighPhase === 'inhale2'
                        ? 'border-[#fde047] bg-[#f0c850]/15 text-[#fde047]'
                        : 'border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="block text-[11px] text-[#f0c850]">2. NEZ +</span>
                    <strong className="tabular-nums">
                      {activeDurations.inhale2.toFixed(1).replace('.', ',')} s
                    </strong>
                  </div>
                  <div
                    className={`px-2.5 py-2 rounded border transition-colors ${
                      sighPhase === 'exhale'
                        ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                        : 'border-slate-800 text-slate-300'
                    }`}
                  >
                    <span className="block text-[11px] text-sky-400">3. EXPIR. LENTE</span>
                    <strong className="tabular-nums">
                      {activeDurations.exhale.toFixed(1).replace('.', ',')} s
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={sighRunning ? pauseSigh : startSigh}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                {sighRunning ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    Mettre en pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {sighPhase === 'done' ? 'Refaire une séquence' : 'Démarrer le guide'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetSigh}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#0a1628] hover:bg-slate-800 text-slate-200 border border-slate-700 text-sm font-medium rounded-md transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Réinitialiser
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Astuce physiologique : l’expiration prolongée abaisse la pression intrathoracique et
            accentue la décélération cardiaque parasympathique dès le premier cycle.
          </p>
        </article>
      </div>

      {/* Précision neurobiologique : Techniques complémentaires en cumul */}
      <div
        role="note"
        aria-label="Statut complémentaire de la posture de Wayne Cook et des éminences frontales"
        className="bg-[#050d1a] border border-[#d4af37]/40 rounded-lg p-5 sm:p-6 space-y-2"
      >
        <p className="text-xs font-mono text-[#f0c850]">
          PRÉCISION NEUROBIOLOGIQUE · AIDES COMPLÉMENTAIRES EN CUMUL
        </p>
        <h3 className="text-base sm:text-lg font-semibold text-white">
          Techniques complémentaires de gestion du stress (sans stimulation vagale directe)
        </h3>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-4xl">
          La <strong>position de Wayne Cook</strong> et le{' '}
          <strong>toucher léger des points neuro-vasculaires des éminences frontales</strong> sont
          intégrés à l’application pour apporter une aide complémentaire sur la gestion du stress,
          mais{' '}
          <strong className="text-slate-100">
            elles n’interviennent pas directement dans la stimulation du nerf vague
          </strong>
          . En revanche, le fait de les proposer{' '}
          <strong className="text-[#f0c850]">
            en cumul avec les techniques directes
          </strong>{' '}
          (immersion faciale froide, soupir physiologique, expiration prolongée) améliore
          sensiblement le résultat global d’apaisement.
        </p>
      </div>

      {/* Technique complémentaire : Technique de Wayne Cook avec démo vidéo */}
      <section
        aria-label="Technique de Wayne Cook avec démonstration vidéo"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#d4af37]">
              AIDE COMPLÉMENTAIRE · GESTION DU STRESS (À CUMULER AVEC LES LEVIERS DIRECTS)
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-white mt-0.5">
              Technique de Wayne Cook (Posture croisée en 2 phases)
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
              Aide complémentaire sur la gestion du stress (sans stimulation directe du nerf vague) :
              proposée en cumul avec les techniques directes, elle améliore sensiblement le retour
              au calme. Suivez la vidéo guidée étape par étape.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 shrink-0">Vidéo guidée : 1 min 15 s</span>
        </div>

        <WayneCookVirtualDemo />
      </section>

      {/* Technique complémentaire : Points neuro-vasculaires des éminences du front */}
      <section
        aria-label="Toucher léger des points neuro-vasculaires des éminences du front"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-6 sm:p-7 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <p className="text-xs font-mono text-[#d4af37]">
              AIDE COMPLÉMENTAIRE · APAISEMENT FRONTAL (À CUMULER AVEC LES LEVIERS DIRECTS)
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-white mt-0.5">
              Toucher léger des points neuro-vasculaires des éminences du front
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-3xl">
              Aide complémentaire sur la gestion du stress (n’intervient pas directement dans la
              stimulation du nerf vague) : associée en cumul aux techniques directes, elle améliore
              sensiblement le relâchement global.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 shrink-0">Durée guidée : 60 à 120 s</span>
        </div>

        <NeuroVascularFrontDemo />
      </section>

      {/* Distinction fondamentale : État vs Trait */}
      <div className="bg-[#0a1628] border border-[#d4af37]/25 rounded-lg p-6 sm:p-7">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#d4af37]">DISTINCTION NEUROBIOLOGIQUE · ÉTAT</p>
            <h3 className="text-lg font-semibold text-white">
              Effet d’État (temporaire : 30 min à 2 h)
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              Le protocole « Froid + Soupir » agit sur l’<strong>état autonome immédiat</strong>. Il
              freine l’emballement sympathique pendant 30 minutes à 2 heures, vous permettant de
              retrouver de la lucidité. Ce n’est ni une guérison miraculeuse ni un remodelage
              permanent en une séance.
            </p>
          </div>

          <div className="space-y-2 md:border-l md:border-slate-800 md:pl-8">
            <p className="text-xs font-mono text-emerald-400">DISTINCTION NEUROBIOLOGIQUE · TRAIT</p>
            <h3 className="text-lg font-semibold text-white">
              Effet de Trait (durable par neuroplasticité)
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              La modification durable du tonus basal et de la <strong>flexibilité vagale</strong>{' '}
              (le « Trait ») s’obtient par la répétition quotidienne modérée sur plusieurs semaines
              (Plan 30 Jours et suivi sur 8+ semaines), consolidant les circuits du noyau ambigu.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
