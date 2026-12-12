import { Calendar, Check, LayoutGrid, Moon, Pause, Play, RotateCcw, Sun, Sunset } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ROUTINE_ITEMS } from '../data/vagusContent';
import { PlanDailyRatingsMap, PlanDayRating, PlanProgressMap, RoutinePeriod } from '../types/vagus';
import { DailyScaleInput } from './DailyScaleInput';

interface ModulePlan30JoursProps {
  selectedDay: number;
  planProgress: PlanProgressMap;
  planDailyRatings: PlanDailyRatingsMap;
  onSelectDay: (day: number) => void;
  onToggleTask: (day: number, taskId: string) => void;
  onToggleAllForDay: (day: number, checkAll: boolean) => void;
  onUpdateDayRating: (day: number, patch: Partial<PlanDayRating>) => void;
}

const PERIOD_META: Record<
  RoutinePeriod,
  { title: string; subtitle: string; icon: typeof Sun }
> = {
  matin: {
    title: 'Matin — Activer et équilibrer',
    subtitle: 'Ancrage circadien, axe intestin-cerveau et froid modéré contrôlé',
    icon: Sun,
  },
  journee: {
    title: 'Journée — Gérer le stress en temps réel',
    subtitle: 'Régulation ponctuelle sans quitter votre activité',
    icon: Sunset,
  },
  soir: {
    title: 'Soir — Préparer la récupération',
    subtitle: 'Bascule parasympathique nocturne et protection du sommeil',
    icon: Moon,
  },
};

export function ModulePlan30Jours({
  selectedDay,
  planProgress,
  planDailyRatings,
  onSelectDay,
  onToggleTask,
  onToggleAllForDay,
  onUpdateDayRating,
}: ModulePlan30JoursProps) {
  const [progressView, setProgressView] = useState<'calendar' | 'grid'>('calendar');

  // Guide interactif de cohérence cardiaque (5s inspiration / 5s expiration = 6 resp/min)
  const [ccDurationMin, setCcDurationMin] = useState<5 | 10>(5);
  const [ccRunning, setCcRunning] = useState(false);
  const [ccElapsedSec, setCcElapsedSec] = useState(0);

  const rafRef = useRef<number | null>(null);
  const lastRef = useRef<number | null>(null);

  const totalCcSec = ccDurationMin * 60;

  useEffect(() => {
    if (!ccRunning) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastRef.current = null;
      return;
    }

    const step = (now: number) => {
      if (lastRef.current === null) lastRef.current = now;
      const dt = (now - lastRef.current) / 1000;
      lastRef.current = now;

      setCcElapsedSec((prev) => {
        const next = prev + dt;
        if (next >= totalCcSec) {
          setCcRunning(false);
          return totalCcSec;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [ccRunning, totalCcSec]);

  const cyclePos = ccElapsedSec % 10; // 0..5 inspiration, 5..10 expiration
  const isInhale = cyclePos < 5;
  const breathProgress = isInhale ? cyclePos / 5 : 1 - (cyclePos - 5) / 5;
  const phaseSecLeft = isInhale ? Math.ceil(5 - cyclePos) : Math.ceil(10 - cyclePos);
  const remainingTotal = Math.max(0, Math.ceil(totalCcSec - ccElapsedSec));
  const remMin = Math.floor(remainingTotal / 60);
  const remSec = remainingTotal % 60;

  // Statistiques de régularité sur 30 jours
  const totalTasksPerDay = ROUTINE_ITEMS.length;
  let totalCheckedAllDays = 0;
  let fullDaysCount = 0;
  let activeDaysCount = 0;

  for (let d = 1; d <= 30; d++) {
    const dayMap = planProgress[d] || {};
    const count = ROUTINE_ITEMS.filter((item) => Boolean(dayMap[item.id])).length;
    totalCheckedAllDays += count;
    if (count > 0) activeDaysCount++;
    if (count === totalTasksPerDay) fullDaysCount++;
  }

  const partialDaysCount = activeDaysCount - fullDaysCount;
  const emptyDaysCount = 30 - activeDaysCount;
  const overallMonthPercent = Math.round((totalCheckedAllDays / (30 * totalTasksPerDay)) * 100);

  // Série en cours (plus grande séquence consécutive de jours avec >= 50% des routines)
  let currentStreak = 0;
  let maxActiveDay = 0;
  for (let d = 30; d >= 1; d--) {
    const dayMap = planProgress[d] || {};
    const count = ROUTINE_ITEMS.filter((item) => Boolean(dayMap[item.id])).length;
    if (count > 0) {
      maxActiveDay = d;
      break;
    }
  }
  for (let d = maxActiveDay; d >= 1; d--) {
    const dayMap = planProgress[d] || {};
    const count = ROUTINE_ITEMS.filter((item) => Boolean(dayMap[item.id])).length;
    if (count >= Math.ceil(totalTasksPerDay * 0.5)) {
      currentStreak++;
    } else {
      break;
    }
  }

  const regularityDenominator = Math.max(1, maxActiveDay || 1) * totalTasksPerDay;
  const regularityRate =
    maxActiveDay === 0 ? 0 : Math.round((totalCheckedAllDays / regularityDenominator) * 100);

  const selectedDayMap = planProgress[selectedDay] || {};
  const selectedDayDoneCount = ROUTINE_ITEMS.filter((item) =>
    Boolean(selectedDayMap[item.id])
  ).length;
  const allSelectedChecked = selectedDayDoneCount === totalTasksPerDay;

  const selectedDayRating = planDailyRatings[selectedDay] || {};
  const ratedSleepValues = Object.values(planDailyRatings)
    .map((r) => r.sleepQuality)
    .filter((v): v is number => typeof v === 'number');
  const ratedStressValues = Object.values(planDailyRatings)
    .map((r) => r.stressLevel)
    .filter((v): v is number => typeof v === 'number');
  const avgSleepPlan = ratedSleepValues.length
    ? (ratedSleepValues.reduce((a, b) => a + b, 0) / ratedSleepValues.length).toFixed(1)
    : null;
  const avgStressPlan = ratedStressValues.length
    ? (ratedStressValues.reduce((a, b) => a + b, 0) / ratedStressValues.length).toFixed(1)
    : null;

  const calendarWeeks = [
    { weekLabel: 'S1', days: [1, 2, 3, 4, 5, 6, 7] },
    { weekLabel: 'S2', days: [8, 9, 10, 11, 12, 13, 14] },
    { weekLabel: 'S3', days: [15, 16, 17, 18, 19, 20, 21] },
    { weekLabel: 'S4', days: [22, 23, 24, 25, 26, 27, 28] },
    { weekLabel: 'S5', days: [29, 30] },
  ];

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-mono text-[#d4af37]">
            MODULE 02 · PLAN D’ACTION 30 JOURS & ROUTINES CIRCADIENNES
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
            La régularité bat l’intensité
          </h2>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-3xl">
            Construisez une flexibilité vagale durable grâce à des routines courtes, réalistes et
            réparties sur les trois temps de la journée. Cochez vos actions jour après jour :
            l’objectif est la constance, pas la perfection.
          </p>
        </div>

        {/* 3 Indicateurs de régularité */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 shrink-0">
          <div className="bg-[#0a1628] border border-slate-800 rounded-md px-2.5 sm:px-4 py-2.5 sm:py-3">
            <p className="text-[11px] sm:text-xs text-slate-400">Jours actifs</p>
            <p className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-white mt-0.5">
              {activeDaysCount}
              <span className="text-xs text-slate-400 font-normal"> / 30</span>
            </p>
          </div>
          <div className="bg-[#0a1628] border border-slate-800 rounded-md px-2.5 sm:px-4 py-2.5 sm:py-3">
            <p className="text-[11px] sm:text-xs text-slate-400">Série (&ge;50%)</p>
            <p className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-[#f0c850] mt-0.5">
              {currentStreak}
              <span className="text-xs text-slate-400 font-normal"> j</span>
            </p>
          </div>
          <div className="bg-[#0a1628] border border-slate-800 rounded-md px-2.5 sm:px-4 py-2.5 sm:py-3">
            <p className="text-[11px] sm:text-xs text-slate-400">Régularité</p>
            <p className="text-lg sm:text-xl font-mono font-semibold tabular-nums text-emerald-400 mt-0.5">
              {regularityRate}
              <span className="text-xs text-slate-400 font-normal"> %</span>
            </p>
          </div>
        </div>
      </div>

      {/* Calendrier / Grille 30 Jours + Guide Cohérence Cardiaque */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Calendrier mensuel 30 Jours */}
        <div className="lg:col-span-7 bg-[#0a1628] border border-slate-800 rounded-lg p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">
                {progressView === 'calendar'
                  ? 'Calendrier mensuel de progression (J1 – J30)'
                  : 'Matrice de progression (J1 – J30)'}
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cliquez sur un jour pour afficher et cocher ses {totalTasksPerDay} routines.
              </p>
            </div>

            {/* Sélecteur Vue Calendrier / Vue Grille */}
            <div
              className="inline-flex p-1 bg-[#050d1a] border border-slate-800 rounded-md gap-1 self-start shrink-0"
              role="group"
              aria-label="Mode d'affichage du plan 30 jours"
            >
              <button
                type="button"
                onClick={() => setProgressView('calendar')}
                aria-pressed={progressView === 'calendar'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  progressView === 'calendar'
                    ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                Calendrier
              </button>
              <button
                type="button"
                onClick={() => setProgressView('grid')}
                aria-pressed={progressView === 'grid'}
                className={`inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium rounded whitespace-nowrap transition-colors ${
                  progressView === 'grid'
                    ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                Grille
              </button>
            </div>
          </div>

          {/* Légende accessible avec points colorés + libellés textuels */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-300 pb-3 border-b border-slate-800/80">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.45)] shrink-0"
                aria-hidden="true"
              />
              <span>Complet ({totalTasksPerDay}/{totalTasksPerDay})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full bg-[#f0c850] shadow-[0_0_6px_rgba(240,200,80,0.4)] shrink-0"
                aria-hidden="true"
              />
              <span>Partiel (1–{totalTasksPerDay - 1}/{totalTasksPerDay})</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="w-2.5 h-2.5 rounded-full border border-slate-500 bg-slate-800 shrink-0"
                aria-hidden="true"
              />
              <span className="text-slate-400">Non démarré (0/{totalTasksPerDay})</span>
            </span>
          </div>

          {progressView === 'calendar' ? (
            <div className="space-y-2.5">
              {/* En-tête des colonnes hebdomadaires */}
              <div className="grid grid-cols-[1.85rem_repeat(7,minmax(0,1fr))] sm:grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] gap-1 sm:gap-2 text-center">
                <span className="text-[10px] font-mono text-slate-500 self-center">SEM</span>
                {[1, 2, 3, 4, 5, 6, 7].map((offset) => (
                  <span
                    key={offset}
                    className="text-[10px] font-mono uppercase tracking-wider text-slate-400 py-1"
                  >
                    J+{offset}
                  </span>
                ))}
              </div>

              {/* Lignes hebdomadaires (S1 à S5) */}
              <div className="space-y-1.5 sm:space-y-2">
                {calendarWeeks.map((week) => {
                  const weekFullDays = week.days.filter((d) => {
                    const map = planProgress[d] || {};
                    return (
                      ROUTINE_ITEMS.filter((item) => Boolean(map[item.id])).length ===
                      totalTasksPerDay
                    );
                  }).length;

                  return (
                    <div
                      key={week.weekLabel}
                      className="grid grid-cols-[1.85rem_repeat(7,minmax(0,1fr))] sm:grid-cols-[2.25rem_repeat(7,minmax(0,1fr))] gap-1 sm:gap-2 items-stretch"
                    >
                      {/* Étiquette de semaine */}
                      <div className="flex flex-col items-center justify-center rounded-md bg-[#050d1a] border border-slate-800/80 px-0.5 sm:px-1 py-1.5">
                        <span className="text-[10px] sm:text-[11px] font-mono font-semibold text-[#d4af37]">
                          {week.weekLabel}
                        </span>
                        <span className="text-[9px] font-mono tabular-nums text-slate-500">
                          {weekFullDays}/{week.days.length}
                        </span>
                      </div>

                      {week.days.map((day) => {
                        const dayMap = planProgress[day] || {};
                        const done = ROUTINE_ITEMS.filter((item) => Boolean(dayMap[item.id])).length;
                        const isSelected = selectedDay === day;
                        const isFull = done === totalTasksPerDay;
                        const isPartial = done > 0 && done < totalTasksPerDay;

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => onSelectDay(day)}
                            aria-label={`Jour ${day}, ${done} routines sur ${totalTasksPerDay} complétées`}
                            aria-pressed={isSelected}
                            className={`px-0.5 py-1.5 sm:p-2 min-h-[54px] sm:min-h-[58px] rounded-md border flex flex-col items-center justify-between transition-colors focus-visible:outline-2 focus-visible:outline-[#f0c850] ${
                              isSelected
                                ? 'border-[#f0c850] bg-[#d4af37]/15 ring-1 ring-[#f0c850]/50'
                                : isFull
                                ? 'border-emerald-700/60 bg-emerald-950/35 hover:border-emerald-500/70'
                                : isPartial
                                ? 'border-[#d4af37]/35 bg-[#050d1a] hover:border-[#d4af37]/60'
                                : 'border-slate-800 bg-[#050d1a] hover:border-slate-700'
                            }`}
                          >
                            <span
                              className={`text-[11px] font-mono tabular-nums ${
                                isSelected ? 'text-[#f0c850] font-semibold' : 'text-slate-300'
                              }`}
                            >
                              J{day}
                            </span>

                            {/* Point coloré principal */}
                            <span
                              className={`w-3 h-3 rounded-full shrink-0 ${
                                isFull
                                  ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.5)]'
                                  : isPartial
                                  ? 'bg-[#f0c850] shadow-[0_0_8px_rgba(240,200,80,0.45)]'
                                  : 'border border-slate-600 bg-slate-800/70'
                              }`}
                              aria-hidden="true"
                            />

                            {/* Ratio numérique non ambigu */}
                            <span
                              className={`text-[10px] font-mono tabular-nums font-semibold leading-none ${
                                isFull
                                  ? 'text-emerald-300'
                                  : isPartial
                                  ? 'text-[#f0c850]'
                                  : 'text-slate-500'
                              }`}
                            >
                              {done}/{totalTasksPerDay}
                            </span>
                          </button>
                        );
                      })}

                      {/* Cellules neutres en fin de 5e semaine pour alignement calendaire */}
                      {week.days.length < 7 &&
                        Array.from({ length: 7 - week.days.length }, (_, emptyIdx) => (
                          <div
                            key={`empty-${emptyIdx}`}
                            aria-hidden="true"
                            className="min-h-[58px] rounded-md border border-dashed border-slate-800/50 bg-[#050d1a]/35"
                          />
                        ))}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-2">
              {Array.from({ length: 30 }, (_, idx) => {
                const day = idx + 1;
                const dayMap = planProgress[day] || {};
                const done = ROUTINE_ITEMS.filter((item) => Boolean(dayMap[item.id])).length;
                const isSelected = selectedDay === day;
                const isFull = done === totalTasksPerDay;
                const isPartial = done > 0 && done < totalTasksPerDay;

                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => onSelectDay(day)}
                    aria-label={`Jour ${day}, ${done} routines sur ${totalTasksPerDay} complétées`}
                    aria-pressed={isSelected}
                    className={`p-2 min-h-[54px] rounded-md border text-left flex flex-col justify-between transition-colors ${
                      isSelected
                        ? 'border-[#f0c850] bg-[#d4af37]/15'
                        : isFull
                        ? 'border-emerald-700/60 bg-emerald-950/35 hover:border-emerald-500/70'
                        : isPartial
                        ? 'border-[#d4af37]/35 bg-[#050d1a] hover:border-[#d4af37]/60'
                        : 'border-slate-800 bg-[#050d1a] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-mono text-slate-300">J{day}</span>
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          isFull
                            ? 'bg-emerald-400'
                            : isPartial
                            ? 'bg-[#f0c850]'
                            : 'border border-slate-600 bg-slate-800'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <span
                      className={`text-xs font-mono tabular-nums font-semibold ${
                        isFull
                          ? 'text-emerald-400'
                          : isPartial
                          ? 'text-[#f0c850]'
                          : 'text-slate-500'
                      }`}
                    >
                      {done}/{totalTasksPerDay}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Barre de progression mensuelle globale */}
          <div className="pt-3 border-t border-slate-800/80 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300 font-medium">
                Progression mensuelle globale :{' '}
                <span className="font-mono tabular-nums text-white font-semibold">
                  {overallMonthPercent}%
                </span>{' '}
                <span className="text-slate-400 font-mono tabular-nums">
                  ({totalCheckedAllDays}/{30 * totalTasksPerDay} routines)
                </span>
              </span>
              <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-400">
                <span className="text-emerald-300">{fullDaysCount} complets</span>
                <span className="text-[#f0c850]">{partialDaysCount} partiels</span>
                <span>{emptyDaysCount} restants</span>
              </div>
            </div>
            <div className="h-2 w-full bg-[#050d1a] border border-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-[#f0c850] transition-all duration-300"
                style={{ width: `${overallMonthPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Guide interactif de cohérence cardiaque pour le soir */}
        <div className="lg:col-span-5 bg-[#0a1628] border border-[#d4af37]/30 rounded-lg p-4 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-mono text-[#d4af37]">OUTIL PRATIQUE DU SOIR</p>
              <h3 className="text-lg font-semibold text-white mt-0.5">
                Cohérence cardiaque (5s / 5s · 6 resp./min)
              </h3>
            </div>
            <div className="inline-flex self-start p-1 bg-[#050d1a] border border-slate-800 rounded-md gap-1 shrink-0">
              {([5, 10] as const).map((min) => (
                <button
                  key={min}
                  type="button"
                  disabled={ccRunning}
                  onClick={() => {
                    setCcDurationMin(min);
                    setCcElapsedSec(0);
                  }}
                  className={`px-3 py-1.5 min-h-[40px] text-xs font-mono rounded whitespace-nowrap ${
                    ccDurationMin === min
                      ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                      : 'text-slate-300 hover:text-white disabled:opacity-50'
                  }`}
                >
                  {min} min
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-4 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className={ccRunning ? 'text-[#f0c850]' : 'text-slate-400'}>
                {ccElapsedSec >= totalCcSec
                  ? '● Séance terminée'
                  : ccRunning
                  ? isInhale
                    ? '● Inspiration nasale (5 s)'
                    : '● Expiration fluide (5 s)'
                  : 'Prêt (0,1 Hz)'}
              </span>
              <span className="text-slate-300 tabular-nums">
                {String(remMin).padStart(2, '0')}:{String(remSec).padStart(2, '0')}
              </span>
            </div>

            {/* Onde respiratoire visuelle */}
            <div className="space-y-2">
              <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#d4af37] to-[#f0c850]"
                  style={{ width: `${Math.round(breathProgress * 100)}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] font-mono text-slate-400">
                <span>Expiration (repos)</span>
                <span className="text-[#f0c850] tabular-nums">
                  {ccRunning ? `${phaseSecLeft} s` : '5 s / 5 s'}
                </span>
                <span>Inspiration (5 s)</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  if (ccElapsedSec >= totalCcSec) setCcElapsedSec(0);
                  setCcRunning((r) => !r);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-xs font-semibold rounded-md whitespace-nowrap"
              >
                {ccRunning ? (
                  <>
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                    Pause
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                    {ccElapsedSec > 0 && ccElapsedSec < totalCcSec
                      ? 'Reprendre'
                      : 'Démarrer la séance'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setCcRunning(false);
                  setCcElapsedSec(0);
                }}
                className="inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[44px] bg-[#0a1628] border border-slate-700 text-slate-300 hover:text-white text-xs rounded-md whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Zéro
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Détail des routines du jour sélectionné */}
      <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-4 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <p className="text-xs font-mono text-[#d4af37]">
              FEUILLE DE ROUTE · JOUR {selectedDay} SUR 30
            </p>
            <h3 className="text-xl font-semibold text-white mt-0.5">
              Routines quotidiennes ({selectedDayDoneCount}/{totalTasksPerDay} validées)
            </h3>
          </div>

          <button
            type="button"
            onClick={() => onToggleAllForDay(selectedDay, !allSelectedChecked)}
            className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] text-xs font-medium bg-[#050d1a] hover:bg-[#0f2038] text-[#f0c850] border border-[#d4af37]/35 rounded-md transition-colors text-center sm:whitespace-nowrap shrink-0"
          >
            {allSelectedChecked ? 'Tout décocher pour ce jour' : 'Tout valider pour ce jour'}
          </button>
        </div>

        {/* Évaluation quotidienne 1 à 10 : Qualité du sommeil & Stress ressenti */}
        <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-4 sm:p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-slate-800/80">
            <div>
              <p className="text-[11px] font-mono text-[#d4af37]">
                ESTIMATION QUOTIDIENNE · JOUR {selectedDay} (ÉCHELLE DE 1 À 10)
              </p>
              <p className="text-xs text-slate-400 mt-0.5">
                Notez chaque jour votre qualité de sommeil au réveil et votre niveau de stress ressenti.
              </p>
            </div>
            {(avgSleepPlan || avgStressPlan) && (
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums shrink-0">
                {avgSleepPlan && (
                  <span className="text-sky-400">
                    Moy. sommeil : <strong>{avgSleepPlan}/10</strong>
                  </span>
                )}
                {avgStressPlan && (
                  <span className="text-amber-400">
                    Moy. stress : <strong>{avgStressPlan}/10</strong>
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <DailyScaleInput
              id={`plan-sleep-d${selectedDay}`}
              label="Qualité du sommeil (1 à 10)"
              kind="sleep"
              value={selectedDayRating.sleepQuality}
              onChange={(sleepQuality) => onUpdateDayRating(selectedDay, { sleepQuality })}
            />
            <DailyScaleInput
              id={`plan-stress-d${selectedDay}`}
              label="Stress ressenti (1 à 10)"
              kind="stress"
              value={selectedDayRating.stressLevel}
              onChange={(stressLevel) => onUpdateDayRating(selectedDay, { stressLevel })}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {(['matin', 'journee', 'soir'] as RoutinePeriod[]).map((period) => {
            const meta = PERIOD_META[period];
            const PeriodIcon = meta.icon;
            const items = ROUTINE_ITEMS.filter((item) => item.period === period);

            return (
              <div key={period} className="space-y-4">
                <div className="pb-3 border-b border-slate-800/80">
                  <div className="flex items-center gap-2 text-[#f0c850]">
                    <PeriodIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <h4 className="text-sm font-semibold text-white">{meta.title}</h4>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{meta.subtitle}</p>
                </div>

                <div className="space-y-3">
                  {items.map((item) => {
                    const checked = Boolean(selectedDayMap[item.id]);
                    return (
                      <div
                        key={item.id}
                        className={`p-4 rounded-md border transition-colors ${
                          checked
                            ? 'bg-emerald-950/20 border-emerald-700/50'
                            : 'bg-[#050d1a] border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onToggleTask(selectedDay, item.id)}
                          aria-pressed={checked}
                          className="w-full text-left flex items-start gap-3 focus-visible:outline-2 focus-visible:outline-[#f0c850]"
                        >
                          <span
                            className={`mt-0.5 w-5 h-5 rounded flex items-center justify-center border shrink-0 transition-colors ${
                              checked
                                ? 'bg-emerald-500 border-emerald-500 text-[#050d1a]'
                                : 'border-slate-600 bg-[#0a1628]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                          <div className="space-y-1.5 flex-1">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                              <span
                                className={`text-sm font-medium ${
                                  checked ? 'text-emerald-200' : 'text-white'
                                }`}
                              >
                                {item.label}
                              </span>
                              <span className="text-[11px] font-mono text-[#d4af37]">
                                {item.timing}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {item.protocol}
                            </p>
                            <p className="text-[11px] text-slate-400 leading-relaxed pt-1 border-t border-slate-800/70">
                              Mécanisme : {item.mechanism}
                            </p>
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
