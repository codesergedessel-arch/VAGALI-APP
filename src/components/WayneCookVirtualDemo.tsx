import { CheckCircle2, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

const WAYNE_COOK_VIDEO_PATH = '/assets/aistudio/posture_wayne_cook_2_jambes_34f6c357.mp4';

interface VideoChapter {
  id: 'intro' | 'droite' | 'gauche' | 'fin';
  label: string;
  timeSec: number;
  timeLabel: string;
  phaseLabel: string;
  instructions: string[];
}

const VIDEO_CHAPTERS: VideoChapter[] = [
  {
    id: 'intro',
    label: 'Installation',
    timeSec: 0,
    timeLabel: '0:00',
    phaseLabel: 'INSTALLATION · PRÉPARATION',
    instructions: [
      'Asseyez-vous le dos droit, épaules basses et détendues.',
      'Posez la cheville droite sur le genou gauche.',
      'Placez la main gauche devant la cheville droite et la main droite sur l’avant du pied droit.',
      'Respirez à votre aise pendant 6 secondes avant le premier cycle.',
    ],
  },
  {
    id: 'droite',
    label: 'Jambe droite (3 cycles)',
    timeSec: 6,
    timeLabel: '0:06',
    phaseLabel: 'PHASE 1 · JAMBE DROITE (3 RESPIRATIONS 4s/6s)',
    instructions: [
      'Inspirez calmement par le nez pendant 4 secondes (ventre → côtes → haut de la poitrine).',
      'Expirez lentement par la bouche pendant 6 secondes, lèvres souples, en relâchant les épaules.',
      'Enchaînez 3 respirations complètes guidées sur le rythme visuel de la vidéo.',
    ],
  },
  {
    id: 'gauche',
    label: 'Jambe gauche (3 cycles)',
    timeSec: 36,
    timeLabel: '0:36',
    phaseLabel: 'PHASE 2 · JAMBE GAUCHE (3 RESPIRATIONS 4s/6s)',
    instructions: [
      'Décroisez doucement et posez la cheville gauche sur le genou droit.',
      'Placez la main droite devant la cheville gauche et la main gauche sur l’avant du pied gauche.',
      'Répétez 3 cycles lents (4 s d’inspiration nasale / 6 s d’expiration relâchée).',
    ],
  },
  {
    id: 'fin',
    label: 'Retour au calme',
    timeSec: 70,
    timeLabel: '1:10',
    phaseLabel: 'POUR FINIR · ANCRAGE AU SOL',
    instructions: [
      'Décroisez doucement les jambes et posez les deux pieds bien à plat au sol.',
      'Laissez la respiration redevenir naturelle sans forcer la posture ni le souffle.',
      'Interrompez immédiatement en cas de vertige ou d’inconfort articulaire.',
    ],
  },
];

function getActiveChapter(currentTime: number): VideoChapter {
  if (currentTime >= 70) return VIDEO_CHAPTERS[3];
  if (currentTime >= 36) return VIDEO_CHAPTERS[2];
  if (currentTime >= 6) return VIDEO_CHAPTERS[1];
  return VIDEO_CHAPTERS[0];
}

function formatTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

interface WayneCookVirtualDemoProps {
  compact?: boolean;
  autoStart?: boolean;
}

export function WayneCookVirtualDemo({
  compact = false,
  autoStart = false,
}: WayneCookVirtualDemoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(75);
  const [ended, setEnded] = useState(false);

  useEffect(() => {
    if (!autoStart) return;
    const video = videoRef.current;
    if (!video) return;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Si le navigateur bloque la lecture auto avec son, on retente en muet pour lancer le visuel
        video.muted = true;
        video.play().catch(() => {});
      });
    }
  }, [autoStart]);

  const activeChapter = getActiveChapter(currentTime);
  const progressPct = duration > 0 ? Math.min(100, Math.round((currentTime / duration) * 100)) : 0;

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (ended) {
      video.currentTime = 0;
      setEnded(false);
    }
    if (video.paused) {
      void video.play();
    } else {
      video.pause();
    }
  };

  const handleSeekToChapter = (timeSec: number) => {
    const video = videoRef.current;
    if (!video) return;
    setEnded(false);
    video.currentTime = timeSec;
    setCurrentTime(timeSec);
    void video.play();
  };

  const handleReset = () => {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    video.currentTime = 0;
    setCurrentTime(0);
    setIsPlaying(false);
    setEnded(false);
  };

  return (
    <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-4 sm:p-6 space-y-5">
      {/* En-tête de la vidéo guidée */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-4 border-b border-slate-800/80">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
            <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>VIDÉO GUIDÉE · TECHNIQUE DE WAYNE COOK</span>
          </div>
          <h4 className="text-lg sm:text-xl font-semibold text-white mt-0.5">
            Posture croisée de centrage (Jambe droite puis jambe gauche)
          </h4>
        </div>

        <div
          role="group"
          aria-label="Séquences de la vidéo Wayne Cook"
          className="flex flex-wrap items-center gap-1.5 bg-[#0a1628] border border-slate-800 rounded-md p-1"
        >
          {VIDEO_CHAPTERS.map((chapter) => {
            const isCurrent = activeChapter.id === chapter.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => handleSeekToChapter(chapter.timeSec)}
                aria-pressed={isCurrent}
                className={`px-3 py-2 min-h-[44px] text-xs font-medium rounded transition-colors sm:whitespace-nowrap ${
                  isCurrent
                    ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {chapter.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Corps 2 colonnes : Lecteur vidéo + Contrôles & repères posturaux */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Colonne gauche : Vidéo intégrée */}
        <div className="lg:col-span-7 bg-[#0a1628] border border-slate-800 rounded-lg p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="text-[#f0c850]">{activeChapter.phaseLabel}</span>
            <span className="text-slate-400 tabular-nums shrink-0">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          <div
            className={`relative w-full overflow-hidden rounded-md border border-slate-800 bg-black ${
              compact ? 'max-w-2xl mx-auto' : ''
            }`}
          >
            <video
              ref={videoRef}
              src={WAYNE_COOK_VIDEO_PATH}
              controls
              playsInline
              preload="auto"
              aria-label="Vidéo explicative de la posture de Wayne Cook avec guidage respiratoire jambe droite puis jambe gauche"
              onLoadedMetadata={(e) => {
                const dur = e.currentTarget.duration;
                if (Number.isFinite(dur) && dur > 0) {
                  setDuration(dur);
                }
              }}
              onTimeUpdate={(e) => {
                setCurrentTime(e.currentTarget.currentTime);
              }}
              onPlay={() => {
                setIsPlaying(true);
                setEnded(false);
              }}
              onPause={() => {
                setIsPlaying(false);
              }}
              onEnded={() => {
                setIsPlaying(false);
                setEnded(true);
              }}
              className="w-full aspect-video object-contain bg-black"
            />
          </div>
        </div>

        {/* Colonne droite : Pilotage rapide & Checklist posturale synchronisée */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span
                className={
                  ended ? 'text-emerald-400' : isPlaying ? 'text-[#f0c850]' : 'text-slate-300'
                }
              >
                {ended
                  ? '● Séquence terminée'
                  : isPlaying
                  ? '● Lecture guidée en cours'
                  : 'Prêt pour le guidage vidéo'}
              </span>
              <span className="text-white font-semibold tabular-nums">{progressPct} %</span>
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
                onClick={handleTogglePlay}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap"
              >
                {isPlaying ? (
                  <>
                    <Pause className="w-4 h-4" aria-hidden="true" />
                    Pause vidéo
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4" aria-hidden="true" />
                    {ended
                      ? 'Revoir la vidéo'
                      : currentTime > 0
                      ? 'Reprendre la vidéo'
                      : 'Lancer la vidéo guidée'}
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
            <p className="text-xs font-mono text-[#d4af37]">
              REPÈRES DE LA SÉQUENCE · {activeChapter.timeLabel}
            </p>
            <ul className="space-y-2">
              {activeChapter.instructions.map((stepText) => (
                <li
                  key={stepText}
                  className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-300 leading-relaxed"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-[#d4af37] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{stepText}</span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-slate-400 pt-2 border-t border-slate-800/80 leading-relaxed">
            <strong className="text-slate-200">Lecture physiologique CSD40° : </strong>
            La position de Wayne Cook est intégrée comme aide complémentaire sur la gestion du
            stress et n’intervient pas directement dans la stimulation du nerf vague ; proposée en
            cumul avec les techniques directes (soupir physiologique, immersion faciale froide,
            expiration prolongée), elle améliore sensiblement le résultat global d’apaisement.
          </p>
        </div>
      </div>
    </div>
  );
}
