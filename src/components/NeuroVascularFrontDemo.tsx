import { CheckCircle2, Hand, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

type ContactMode = 'fingertips' | 'palm';

const INHALE_SEC = 4;
const EXHALE_SEC = 6;
const BREATH_CYCLE_SEC = INHALE_SEC + EXHALE_SEC;
const EMINENCE_FRONT_VIDEO_PATH = '/assets/aistudio/EMINENCE_FRONT_0e36f88f.mp4';

interface NeuroVascularFrontDemoProps {
  compact?: boolean;
  autoStart?: boolean;
}

export function NeuroVascularFrontDemo({
  compact = false,
  autoStart = false,
}: NeuroVascularFrontDemoProps) {
  const [durationSec, setDurationSec] = useState<60 | 90 | 120>(90);
  const [contactMode, setContactMode] = useState<ContactMode>('fingertips');
  const [running, setRunning] = useState<boolean>(autoStart);
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [done, setDone] = useState<boolean>(false);
  const [audioCue, setAudioCue] = useState<boolean>(false);

  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    if (!autoStart) return;
    const video = videoRef.current;
    if (!video) return;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }, [autoStart]);

  const playGentleTone = useCallback((freq: number, duration = 0.4) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    } catch {
      // Ignore audio restrictions
    }
  }, []);

  useEffect(() => {
    if (!running) {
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

      setElapsedSec((prev) => {
        const next = prev + dt;
        if (next >= durationSec) {
          setRunning(false);
          setDone(true);
          return durationSec;
        }
        return next;
      });

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [running, durationSec]);

  useEffect(() => {
    if (done && audioCue) {
      playGentleTone(660, 0.55);
    }
  }, [done, audioCue, playGentleTone]);

  const handleChangeDuration = (sec: 60 | 90 | 120) => {
    setRunning(false);
    setDone(false);
    setElapsedSec(0);
    setDurationSec(sec);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  const handleToggleRun = () => {
    if (done) {
      setDone(false);
      setElapsedSec(0);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
      }
    }
    const nextRunning = !running;
    if (nextRunning && audioCue) {
      playGentleTone(440, 0.25);
    }
    if (videoRef.current) {
      if (nextRunning) {
        void videoRef.current.play();
      } else {
        videoRef.current.pause();
      }
    }
    setRunning(nextRunning);
  };

  const handleReset = () => {
    setRunning(false);
    setDone(false);
    setElapsedSec(0);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  useEffect(() => {
    if (done && videoRef.current) {
      videoRef.current.pause();
    }
  }, [done]);

  const breathCyclePos = elapsedSec % BREATH_CYCLE_SEC;
  const isInhale = breathCyclePos < INHALE_SEC;

  const remainingSec = Math.max(0, Math.ceil(durationSec - elapsedSec));
  const progressPct = Math.min(100, Math.round((elapsedSec / durationSec) * 100));

  const instructions = [
    'Repérez les deux éminences frontales : bosses du front situées à mi-chemin entre les sourcils et la racine des cheveux, à la verticale des pupilles.',
    contactMode === 'fingertips'
      ? 'Posez très légèrement la pulpe de 2 ou 3 doigts sur chaque éminence : effleurez simplement la peau (« contact plume »), sans aucune pression ni massage.'
      : 'Posez la paume d’une main à plat en douceur sur l’ensemble du front couvrant les deux éminences, coude soutenu ou épaules relâchées.',
    'Relâchez la mâchoire et les trapèzes, fermez les yeux si vous êtes au calme et gardez le souffle fluide (4 s inspiration nasale / 6 s expiration lente).',
    'Maintenez ce contact immobile 60 à 120 secondes jusqu’à ressentir un relâchement des muscles frontaux ou un soupir spontané.',
  ];

  return (
    <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-4 sm:p-6 space-y-5">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
            <Hand className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>DÉMO VIRTUELLE INTERACTIVE · POINTS NEURO-VASCULAIRES FRONTAUX</span>
          </div>
          <h4 className="text-lg sm:text-xl font-semibold text-white mt-0.5">
            Toucher léger des éminences du front &amp; apaisement frontal
          </h4>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            role="group"
            aria-label="Durée guidée des points frontaux"
            className="inline-flex p-1 bg-[#0a1628] border border-slate-800 rounded-md gap-1"
          >
            {([60, 90, 120] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                disabled={running}
                onClick={() => handleChangeDuration(sec)}
                className={`px-3 py-2 min-h-[44px] text-xs font-mono rounded transition-colors whitespace-nowrap ${
                  durationSec === sec
                    ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                    : 'text-slate-300 hover:text-white disabled:opacity-50'
                }`}
              >
                {sec} s
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setAudioCue((a) => !a)}
            aria-pressed={audioCue}
            aria-label={audioCue ? 'Désactiver le signal sonore' : 'Activer le signal sonore'}
            className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs rounded-md border transition-colors whitespace-nowrap ${
              audioCue
                ? 'bg-[#0a1628] border-[#d4af37]/45 text-[#f0c850]'
                : 'bg-[#0a1628] border-slate-800 text-slate-400 hover:text-white'
            }`}
          >
            {audioCue ? (
              <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{audioCue ? 'Son actif' : 'Silencieux'}</span>
          </button>
        </div>
      </div>

      {/* Corps 2 colonnes : Vidéo de démonstration + Chronomètre & Instructions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne gauche : Vidéo éminences frontales */}
        <div className="lg:col-span-6 bg-[#0a1628] border border-slate-800 rounded-lg p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between text-[11px] font-mono">
            <span className="text-[#f0c850]">VIDÉO · ÉMINENCES FRONTALES</span>
            <span className="text-slate-400">
              {running ? (isInhale ? 'Inspiration 4s' : 'Expiration 6s') : 'Contact plume'}
            </span>
          </div>

          <div
            className={`relative w-full overflow-hidden rounded-md border border-slate-800 bg-black ${
              compact ? 'max-w-2xl mx-auto' : ''
            }`}
          >
            <video
              ref={videoRef}
              src={EMINENCE_FRONT_VIDEO_PATH}
              controls
              loop
              playsInline
              preload="auto"
              aria-label="Vidéo de démonstration du toucher léger des points neuro-vasculaires des éminences frontales"
              className="w-full aspect-video object-contain bg-black"
            />
          </div>

          {/* Variante de contact */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-400">Placement :</span>
            <div className="inline-flex flex-wrap p-1 bg-[#050d1a] border border-slate-800 rounded gap-1">
              <button
                type="button"
                onClick={() => setContactMode('fingertips')}
                aria-pressed={contactMode === 'fingertips'}
                className={`px-3 py-1.5 min-h-[40px] text-xs rounded transition-colors ${
                  contactMode === 'fingertips'
                    ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Bout des doigts
              </button>
              <button
                type="button"
                onClick={() => setContactMode('palm')}
                aria-pressed={contactMode === 'palm'}
                className={`px-3 py-1.5 min-h-[40px] text-xs rounded transition-colors ${
                  contactMode === 'palm'
                    ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Paume douce
              </button>
            </div>
          </div>
        </div>

        {/* Colonne droite : Minuteur & Repères tactiles */}
        <div className="lg:col-span-6 space-y-4">
          <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className={done ? 'text-emerald-400' : running ? 'text-[#f0c850]' : 'text-slate-300'}>
                {done
                  ? '● Séquence terminée — relâchez les mains doucement'
                  : running
                  ? isInhale
                    ? '● Inspirez par le nez (4 s)'
                    : '● Expirez lentement (6 s)'
                  : 'Prêt · Contact léger sans appuyer'}
              </span>
              <span className="text-white font-semibold tabular-nums">
                {String(remainingSec).padStart(2, '0')} s restantes
              </span>
            </div>

            <div className="w-full h-2 bg-[#050d1a] border border-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#d4af37] to-sky-400 transition-all duration-150"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleToggleRun}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                {running ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {done
                      ? 'Recommencer'
                      : elapsedSec > 0
                      ? 'Reprendre'
                      : 'Démarrer le minuteur guidé'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[44px] bg-[#050d1a] hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Zéro
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-mono text-[#d4af37]">PROTOCOLE DE CONTACT LÉGER</p>
            <ul className="space-y-2">
              {instructions.map((text) => (
                <li
                  key={text}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80 leading-relaxed">
            <strong className="text-slate-200">Lecture physiologique CSD40° : </strong>
            Le toucher léger des éminences frontales est une aide complémentaire sur la gestion du
            stress qui n’intervient pas directement dans la stimulation du nerf vague ; pratiqué en
            cumul avec les techniques directes (respiration lente, soupir physiologique, froid
            maîtrisé), il améliore sensiblement le relâchement et le résultat global.
          </p>
        </div>
      </div>
    </div>
  );
}
