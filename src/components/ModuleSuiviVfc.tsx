import { CalendarCheck, Download, FileText, Info, Plus, Trash2, Watch } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { DailyWellnessEntry, UserProfile, VfcEntry } from '../types/vagus';
import { exportVfcWeeklyPdf } from '../utils/exportVfcPdf';
import { DailyScaleInput } from './DailyScaleInput';

interface ModuleSuiviVfcProps {
  entries: VfcEntry[];
  dailyEntries: DailyWellnessEntry[];
  userProfile?: UserProfile | null;
  onAddOrUpdateEntry: (entry: VfcEntry) => void;
  onDeleteEntry: (id: string) => void;
  onAddOrUpdateDailyEntry: (entry: DailyWellnessEntry) => void;
  onDeleteDailyEntry: (id: string) => void;
  onLoadSample: () => void;
}

function getPhaseLabel(weekNumber: number): {
  title: string;
  description: string;
} {
  if (weekNumber <= 1) {
    return {
      title: 'Semaine 1 · Adaptation & prise de conscience',
      description: 'Établissement de votre ligne de base personnelle sans jugement.',
    };
  }
  if (weekNumber <= 4) {
    return {
      title: 'Semaines 2–4 · Ajustement physiologique',
      description: 'Premiers signaux d’évolution sur le sommeil, la digestion et la VFC.',
    };
  }
  if (weekNumber <= 7) {
    return {
      title: 'Semaines 5–7 · Consolidation autonome',
      description: 'Stabilisation du frein vagal ventral et meilleure récupération au stress.',
    };
  }
  return {
    title: 'Semaine 8+ · Restructuration & neuroplasticité',
    description: 'Flexibilité vagale durable et adaptation structurelle de la réponse autonome.',
  };
}

export function ModuleSuiviVfc({
  entries,
  dailyEntries,
  userProfile,
  onAddOrUpdateEntry,
  onDeleteEntry,
  onAddOrUpdateDailyEntry,
  onDeleteDailyEntry,
  onLoadSample,
}: ModuleSuiviVfcProps) {
  const sortedEntries = useMemo(
    () => [...entries].sort((a, b) => a.weekNumber - b.weekNumber),
    [entries]
  );

  const sortedDailyEntries = useMemo(
    () => [...dailyEntries].sort((a, b) => a.date.localeCompare(b.date)),
    [dailyEntries]
  );

  const nextWeekDefault =
    sortedEntries.length > 0 ? sortedEntries[sortedEntries.length - 1].weekNumber + 1 : 1;

  const todayIso = new Date().toISOString().slice(0, 10);

  // État formulaire quotidien (échelle 1 à 10)
  const [dailyDate, setDailyDate] = useState<string>(todayIso);
  const [dailySleep, setDailySleep] = useState<number>(7);
  const [dailyStress, setDailyStress] = useState<number>(4);
  const [dailyNote, setDailyNote] = useState<string>('');
  const [dailySavedFeedback, setDailySavedFeedback] = useState<boolean>(false);

  // État formulaire bilan hebdomadaire du dimanche
  const [weekNumber, setWeekNumber] = useState<number>(nextWeekDefault);
  const [date, setDate] = useState<string>(todayIso);
  const [restingVfcMs, setRestingVfcMs] = useState<string>('45');
  const [stressLevel, setStressLevel] = useState<number>(5);
  const [sleepQuality, setSleepQuality] = useState<number>(7);
  const [note, setNote] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [showContextCurves, setShowContextCurves] = useState<boolean>(true);

  const handleDailySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!dailyDate) return;
    const existing = sortedDailyEntries.find((item) => item.date === dailyDate);
    onAddOrUpdateDailyEntry({
      id: existing ? existing.id : `dw-${dailyDate}-${Date.now()}`,
      date: dailyDate,
      sleepQuality: dailySleep,
      stressLevel: dailyStress,
      note: dailyNote.trim() || undefined,
    });
    setDailyNote('');
    setDailySavedFeedback(true);
    window.setTimeout(() => setDailySavedFeedback(false), 2000);
  };

  const recent7Days = useMemo(() => sortedDailyEntries.slice(-7), [sortedDailyEntries]);
  const avg7Sleep = recent7Days.length
    ? Number((recent7Days.reduce((acc, item) => acc + item.sleepQuality, 0) / recent7Days.length).toFixed(1))
    : null;
  const avg7Stress = recent7Days.length
    ? Number((recent7Days.reduce((acc, item) => acc + item.stressLevel, 0) / recent7Days.length).toFixed(1))
    : null;

  const dailyChartData = useMemo(
    () =>
      sortedDailyEntries.map((item) => ({
        shortDate: item.date.slice(5).split('-').reverse().join('/'),
        date: item.date,
        sleepQuality: item.sleepQuality,
        stressLevel: item.stressLevel,
        note: item.note,
      })),
    [sortedDailyEntries]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedVfc = Number(restingVfcMs);
    if (!Number.isFinite(parsedVfc) || parsedVfc < 5 || parsedVfc > 250) {
      setFormError('Veuillez saisir une moyenne hebdomadaire de VFC réaliste (entre 5 et 250 ms).');
      return;
    }
    if (!Number.isFinite(weekNumber) || weekNumber < 1 || weekNumber > 104) {
      setFormError('Le numéro de semaine doit être compris entre 1 et 104.');
      return;
    }
    setFormError('');

    const existing = sortedEntries.find((item) => item.weekNumber === weekNumber);
    onAddOrUpdateEntry({
      id: existing ? existing.id : `vfc-w${weekNumber}-${Date.now()}`,
      weekNumber,
      date,
      restingVfcMs: Math.round(parsedVfc),
      stressLevel,
      sleepQuality,
      note: note.trim() || undefined,
    });

    setWeekNumber(weekNumber + 1);
    setNote('');
  };

  // Calculs statistiques & tendances
  const baselineEntry = sortedEntries[0];
  const latestEntry = sortedEntries[sortedEntries.length - 1];
  const vfcDelta =
    baselineEntry && latestEntry && sortedEntries.length > 1
      ? latestEntry.restingVfcMs - baselineEntry.restingVfcMs
      : null;

  const latestPhase = latestEntry ? getPhaseLabel(latestEntry.weekNumber) : getPhaseLabel(1);

  const hasExportableData = sortedEntries.length > 0 || sortedDailyEntries.length > 0;

  const handleExportCsv = () => {
    if (!hasExportableData) return;

    const escapeCsvField = (value: string | number): string => {
      const str = String(value);
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const headers = [
      'Type de suivi',
      'Semaine',
      'Date',
      'VFC au repos (ms)',
      'Delta vs S1 (ms)',
      'Stress (1-10)',
      'Sommeil (1-10)',
      'Phase',
      'Observation',
    ];

    const weeklyRows = sortedEntries.map((entry) => {
      const delta = baselineEntry ? entry.restingVfcMs - baselineEntry.restingVfcMs : 0;
      const deltaStr =
        entry.weekNumber === baselineEntry?.weekNumber
          ? '0 (Référence)'
          : delta >= 0
          ? `+${delta}`
          : `${delta}`;
      const phase = getPhaseLabel(entry.weekNumber).title;

      return [
        escapeCsvField('Hebdomadaire VFC'),
        escapeCsvField(`S${entry.weekNumber}`),
        escapeCsvField(entry.date),
        entry.restingVfcMs,
        escapeCsvField(deltaStr),
        entry.stressLevel,
        entry.sleepQuality,
        escapeCsvField(phase),
        escapeCsvField(entry.note || ''),
      ].join(',');
    });

    const dailyRows = sortedDailyEntries.map((entry) =>
      [
        escapeCsvField('Quotidien Bien-être'),
        escapeCsvField('—'),
        escapeCsvField(entry.date),
        escapeCsvField(''),
        escapeCsvField(''),
        entry.stressLevel,
        entry.sleepQuality,
        escapeCsvField('Suivi quotidien'),
        escapeCsvField(entry.note || ''),
      ].join(',')
    );

    const csvContent =
      '\uFEFF' + [headers.map(escapeCsvField).join(','), ...weeklyRows, ...dailyRows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `vagali-csd40-suivi-vfc-et-bien-etre-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportPdf = () => {
    if (sortedEntries.length === 0) return;
    exportVfcWeeklyPdf({
      entries: sortedEntries,
      user: userProfile,
      getPhaseLabel,
    });
  };

  const { chartData, avgVfc, trendSlopePerWeek } = useMemo(() => {
    const n = sortedEntries.length;
    if (n === 0) {
      return {
        chartData: [] as {
          label: string;
          weekNumber: number;
          date: string;
          restingVfcMs: number;
          trendVfcMs: number | null;
          sleepQuality: number;
          stressLevel: number;
          phase: string;
        }[],
        avgVfc: null as number | null,
        trendSlopePerWeek: null as number | null,
      };
    }

    const totalVfc = sortedEntries.reduce((sum, e) => sum + e.restingVfcMs, 0);
    const meanY = totalVfc / n;

    let slope = 0;
    let intercept = meanY;
    if (n >= 2) {
      const meanX = sortedEntries.reduce((sum, e) => sum + e.weekNumber, 0) / n;
      let num = 0;
      let den = 0;
      for (const e of sortedEntries) {
        const dx = e.weekNumber - meanX;
        num += dx * (e.restingVfcMs - meanY);
        den += dx * dx;
      }
      if (den > 0) {
        slope = num / den;
        intercept = meanY - slope * meanX;
      }
    }

    const data = sortedEntries.map((entry) => ({
      label: `S${entry.weekNumber}`,
      weekNumber: entry.weekNumber,
      date: entry.date,
      restingVfcMs: entry.restingVfcMs,
      trendVfcMs: n >= 2 ? Number((slope * entry.weekNumber + intercept).toFixed(1)) : null,
      sleepQuality: entry.sleepQuality,
      stressLevel: entry.stressLevel,
      phase: getPhaseLabel(entry.weekNumber).title,
    }));

    return {
      chartData: data,
      avgVfc: Math.round(meanY),
      trendSlopePerWeek: n >= 2 ? Number(slope.toFixed(1)) : null,
    };
  }, [sortedEntries]);

  const vfcValues = sortedEntries.map((e) => e.restingVfcMs);
  const minVfc = vfcValues.length ? Math.max(10, Math.floor((Math.min(...vfcValues) - 8) / 5) * 5) : 20;
  const maxVfc = vfcValues.length ? Math.ceil((Math.max(...vfcValues) + 8) / 5) * 5 : 80;

  return (
    <div className="space-y-8">
      {/* En-tête */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <p className="text-xs font-mono text-[#d4af37]">
            MODULE 03 · BILAN HEBDOMADAIRE DU DIMANCHE
          </p>
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-white mt-1 [text-wrap:balance]">
            Suivi VFC (HRV), Stress & Sommeil
          </h2>
          <p className="text-sm sm:text-base text-slate-300 mt-2 max-w-3xl">
            Enregistrez chaque dimanche votre moyenne hebdomadaire de variabilité cardiaque au
            repos, votre niveau de stress perçu et votre qualité de sommeil afin d’observer la
            trajectoire à moyen terme.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
          {latestEntry && (
            <div className="bg-[#0a1628] border border-[#d4af37]/30 rounded-md px-4 py-3">
              <p className="text-[11px] font-mono text-[#d4af37]">{latestPhase.title}</p>
              <p className="text-xs text-slate-300 mt-0.5">{latestPhase.description}</p>
            </div>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={!hasExportableData}
            title={
              hasExportableData
                ? 'Télécharger les bilans hebdomadaires VFC et les relevés quotidiens au format CSV'
                : 'Enregistrez au moins un relevé quotidien ou hebdomadaire pour exporter en CSV'
            }
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#0a1628] hover:bg-[#0f2038] border border-[#d4af37]/40 rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#f0c850]"
          >
            <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Exporter en CSV</span>
          </button>
        </div>
      </div>

      {/* SECTION 1 : SUIVI QUOTIDIEN SOMMEIL & STRESS RESSENTI (ÉCHELLE 1 À 10) */}
      <section
        aria-label="Relevé quotidien de la qualité du sommeil et du stress ressenti"
        className="bg-[#0a1628] border border-slate-800 rounded-lg p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono text-[#d4af37]">
              <CalendarCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>RELEVÉ QUOTIDIEN · ÉCHELLE D’ESTIMATION DE 1 À 10</span>
            </div>
            <h3 className="text-xl font-semibold text-white mt-0.5">
              Qualité du sommeil &amp; Stress ressenti au jour le jour
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Estimez chaque jour votre récupération nocturne et votre charge de stress perçue sur
              une échelle de 1 à 10 pour objectiver l’effet de vos routines.
            </p>
          </div>

          {recent7Days.length > 0 && (
            <div className="bg-[#050d1a] border border-slate-800 rounded-md px-4 py-2.5 flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums shrink-0">
              <span className="text-slate-400">Moy. {recent7Days.length}j :</span>
              <span className="text-sky-400">
                Sommeil <strong>{avg7Sleep}/10</strong>
              </span>
              <span className="text-amber-400">
                Stress <strong>{avg7Stress}/10</strong>
              </span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Formulaire quotidien */}
          <form
            onSubmit={handleDailySubmit}
            className="lg:col-span-5 bg-[#050d1a] border border-slate-800 rounded-lg p-4 sm:p-5 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-base font-semibold text-white">Saisie du jour</h4>
              <input
                id="daily-wellness-date"
                type="date"
                value={dailyDate}
                onChange={(e) => setDailyDate(e.target.value)}
                aria-label="Date du relevé quotidien"
                className="px-3 py-2 min-h-[44px] bg-[#0a1628] border border-slate-700 rounded-md text-xs sm:text-sm font-mono text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <DailyScaleInput
              id="daily-sleep-scale"
              label="Qualité du sommeil (1 à 10)"
              kind="sleep"
              value={dailySleep}
              onChange={setDailySleep}
              compact
            />

            <DailyScaleInput
              id="daily-stress-scale"
              label="Stress ressenti (1 à 10)"
              kind="stress"
              value={dailyStress}
              onChange={setDailyStress}
              compact
            />

            <div>
              <label htmlFor="daily-wellness-note" className="block text-xs text-slate-300 mb-1">
                Contexte du jour (optionnel)
              </label>
              <input
                id="daily-wellness-note"
                type="text"
                value={dailyNote}
                onChange={(e) => setDailyNote(e.target.value)}
                placeholder="ex. Dîner léger, soupir physiologique, réveil calme..."
                className="w-full px-3 py-2.5 min-h-[44px] bg-[#0a1628] border border-slate-700 rounded-md text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              {dailySavedFeedback ? 'Relevé du jour enregistré' : 'Enregistrer le relevé du jour'}
            </button>
          </form>

          {/* Courbe quotidienne & historique récent */}
          <div className="lg:col-span-7 space-y-4">
            {dailyChartData.length === 0 ? (
              <div className="h-[260px] bg-[#050d1a] border border-slate-800 rounded-lg flex flex-col items-center justify-center p-6 text-center gap-4">
                <p className="text-sm text-slate-300 max-w-md">
                  Aucun relevé quotidien enregistré. Notez votre sommeil et votre stress ressenti à
                  gauche ou chargez un exemple sur 14 jours.
                </p>
                <button
                  type="button"
                  onClick={onLoadSample}
                  className="px-4 py-2 min-h-[40px] text-xs font-semibold bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] rounded-md"
                >
                  Charger un exemple sur 14 jours
                </button>
              </div>
            ) : (
              <>
                <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">
                      Courbe quotidienne : Sommeil vs Stress ressenti (/10)
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      {sortedDailyEntries.length} jour{sortedDailyEntries.length > 1 ? 's' : ''}
                    </span>
                  </div>
                  <div className="w-full h-[220px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart
                        data={dailyChartData}
                        margin={{ top: 10, right: 12, left: -12, bottom: 4 }}
                      >
                        <CartesianGrid stroke="rgba(148, 163, 184, 0.12)" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="shortDate"
                          stroke="#94a3b8"
                          tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                          tickLine={false}
                        />
                        <YAxis
                          domain={[1, 10]}
                          ticks={[1, 3, 5, 7, 10]}
                          stroke="#94a3b8"
                          tick={{ fill: '#94a3b8', fontSize: 10, fontFamily: 'IBM Plex Mono, monospace' }}
                          tickLine={false}
                        />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const d = payload[0].payload as (typeof dailyChartData)[number];
                            return (
                              <div className="bg-[#0a1628] border border-[#d4af37]/45 rounded-md px-3 py-2 text-xs space-y-1 shadow-lg">
                                <p className="font-mono text-[#f0c850] font-semibold">{d.date}</p>
                                <p className="font-mono tabular-nums text-sky-400">
                                  Sommeil : <strong>{d.sleepQuality} / 10</strong>
                                </p>
                                <p className="font-mono tabular-nums text-amber-400">
                                  Stress ressenti : <strong>{d.stressLevel} / 10</strong>
                                </p>
                                {d.note && (
                                  <p className="text-[11px] text-slate-300 pt-1 border-t border-slate-800 max-w-[220px]">
                                    {d.note}
                                  </p>
                                )}
                              </div>
                            );
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '11px', color: '#cbd5e1' }} />
                        <Line
                          type="monotone"
                          dataKey="sleepQuality"
                          name="Qualité du sommeil (/10)"
                          stroke="#38bdf8"
                          strokeWidth={2.2}
                          dot={{ r: 3.5, fill: '#38bdf8' }}
                          activeDot={{ r: 5 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="stressLevel"
                          name="Stress ressenti (/10)"
                          stroke="#f59e0b"
                          strokeWidth={2.2}
                          strokeDasharray="4 3"
                          dot={{ r: 3.5, fill: '#f59e0b' }}
                          activeDot={{ r: 5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Journal quotidien récent compact */}
                <div className="bg-[#050d1a] border border-slate-800 rounded-lg overflow-hidden">
                  <div className="max-h-[240px] overflow-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="sticky top-0 bg-[#0a1628] border-b border-slate-800 text-[11px] font-mono text-slate-400">
                        <tr>
                          <th className="py-2.5 px-3">Date</th>
                          <th className="py-2.5 px-3">Sommeil</th>
                          <th className="py-2.5 px-3">Stress</th>
                          <th className="py-2.5 px-3">Contexte</th>
                          <th className="py-2.5 px-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/70">
                        {[...sortedDailyEntries].reverse().map((item) => (
                          <tr key={item.id} className="hover:bg-[#0f2038]/50">
                            <td className="py-2 px-3 font-mono tabular-nums text-slate-300 whitespace-nowrap">
                              {item.date}
                            </td>
                            <td className="py-2 px-3 font-mono tabular-nums text-sky-400 font-semibold whitespace-nowrap">
                              {item.sleepQuality}/10
                            </td>
                            <td className="py-2 px-3 font-mono tabular-nums text-amber-400 font-semibold whitespace-nowrap">
                              {item.stressLevel}/10
                            </td>
                            <td className="py-2 px-3 text-slate-300 truncate max-w-[160px] sm:max-w-[220px]">
                              {item.note || '—'}
                            </td>
                            <td className="py-1.5 px-2 text-right">
                              <button
                                type="button"
                                onClick={() => onDeleteDailyEntry(item.id)}
                                aria-label={`Supprimer le relevé du ${item.date}`}
                                className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-slate-400 hover:text-rose-400 rounded transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Section informative : Comprendre la VFC (Livre 5) */}
      <section
        aria-label="Comprendre la Variabilité de la Fréquence Cardiaque"
        className="bg-[#0a1628] border border-[#d4af37]/30 rounded-lg p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 pb-5 border-b border-slate-800">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-mono text-[#d4af37]">
              PÉDAGOGIE DU LIVRE 5 · VARIABILITÉ DE LA FRÉQUENCE CARDIAQUE (HRV)
            </p>
            <h3 className="text-xl sm:text-2xl font-semibold text-white">
              Qu’est-ce que la VFC et pourquoi varie-t-elle ?
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              La <strong>VFC (Variabilité de la Fréquence Cardiaque)</strong> — <em>HRV</em> en
              anglais — mesure en millisecondes (indice <span className="font-mono text-[#f0c850]">RMSSD</span>)
              les micro-variations de durée entre deux battements cardiaques successifs (intervalles R–R).
              Contrairement à une idée reçue, un cœur sain ne bat pas comme un métronome rigide :
              cette irrégularité fine reflète en temps réel l’agilité de votre régulation nerveuse.
            </p>
          </div>

          {/* Schéma pédagogique intervalles R-R */}
          <div className="bg-[#050d1a] border border-slate-800 rounded-md p-4 shrink-0 lg:w-80 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>Intervalles entre battements (R–R)</span>
              <span className="text-[#f0c850]">RMSSD (ms)</span>
            </div>
            <svg viewBox="0 0 260 56" className="w-full h-14" aria-hidden="true">
              <polyline
                fill="none"
                stroke="#d4af37"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                points="4,36 22,36 27,10 32,46 37,36 74,36 79,10 84,46 89,36 138,36 143,10 148,46 153,36 196,36 201,10 206,46 211,36 256,36"
              />
              <text x="54" y="20" textAnchor="middle" className="fill-slate-300 text-[9px] font-mono">
                820 ms
              </text>
              <text x="115" y="20" textAnchor="middle" className="fill-[#f0c850] text-[9px] font-mono">
                910 ms
              </text>
              <text x="175" y="20" textAnchor="middle" className="fill-slate-300 text-[9px] font-mono">
                790 ms
              </text>
            </svg>
            <p className="text-[11px] text-slate-400 leading-snug">
              Variation naturelle saine : le frein vagal ralentit le cœur à chaque expiration.
            </p>
          </div>
        </div>

        {/* 4 Piliers explicatifs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#050d1a]/60 border border-slate-800/80 rounded-md p-4 sm:p-5 space-y-2">
            <p className="text-xs font-mono text-[#f0c850]">01 · INDICATEUR DU SYSTÈME AUTONOME</p>
            <h4 className="text-sm font-semibold text-white">
              Équilibre Sympathique / Parasympathique
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Le cœur reçoit deux commandes opposées : le <strong>système sympathique</strong>{' '}
              (accélérateur via noradrénaline et adrénaline) et le <strong>nerf vague</strong>{' '}
              (frein parasympathique rapide via l’<strong>acétylcholine</strong> sur le nœud sinusal).
              À l’inspiration le rythme accélère légèrement, à l’expiration le nerf vague le freine
              (arythmie sinusale respiratoire) : la VFC reflète cet équilibre dynamique.
            </p>
          </div>

          <div className="bg-[#050d1a]/60 border border-slate-800/80 rounded-md p-4 sm:p-5 space-y-2">
            <p className="text-xs font-mono text-amber-400">02 · SOUS L’EFFET DU STRESS</p>
            <h4 className="text-sm font-semibold text-white">
              Pourquoi la VFC baisse lors des charges
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              En période de stress psychologique, de manque de sommeil, d’entraînement intense,
              d’infection débutante ou de repas tardif, la branche sympathique prend le dessus pour
              mobiliser l’organisme. Le frein vagal se relâche temporairement : les battements
              deviennent plus réguliers et la VFC diminue. Ce n’est pas une « panne », mais une
              réponse d’adaptation normale.
            </p>
          </div>

          <div className="bg-[#050d1a]/60 border border-slate-800/80 rounded-md p-4 sm:p-5 space-y-2">
            <p className="text-xs font-mono text-emerald-400">03 · LORS DE LA RÉCUPÉRATION</p>
            <h4 className="text-sm font-semibold text-white">
              Pourquoi elle remonte au repos adapté
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Lorsque le sommeil est réparateur et que la pratique régulière (cohérence cardiaque,
              lumière matinale, digestion apaisée) consolide la branche vagale ventrale, le frein
              cholinergique redevient agile. Une VFC de repos qui progresse en moyenne hebdomadaire
              signale une meilleure <strong>flexibilité vagale</strong> et une récupération efficace.
            </p>
          </div>

          <div className="bg-[#050d1a]/60 border border-[#d4af37]/25 rounded-md p-4 sm:p-5 space-y-2">
            <p className="text-xs font-mono text-sky-400">
              04 · PRUDENCE &amp; OUTILS EXTERNES DÉDIÉS
            </p>
            <h4 className="text-sm font-semibold text-white">
              Pourquoi l’interprétation exige rigueur et capteur dédié
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              La VFC reste un indicateur indirect, très sensible au moindre mouvement, à la fréquence
              respiratoire, à l’hydratation, à l’alcool ou à une infection. Elle ne mesure jamais
              l’activité électrique directe du nerf vague et ne se compare pas d’une personne à
              l’autre. Pour fiabiliser vos moyennes hebdomadaires, utilisez un outil de mesure
              externe reproductible — idéalement une <strong>ceinture pectorale ECG</strong> (ex.
              Polar H10, Garmin HRM-Pro) ou une <strong>bague connectée dédiée</strong> (ex. Oura
              Ring) — toujours au repos et dans les mêmes conditions.
            </p>
          </div>
        </div>
      </section>

      {/* Avertissement important : Appareil de mesure indépendant requis */}
      <div
        role="note"
        aria-label="Appareil de mesure indépendant requis pour la VFC"
        className="bg-[#0a1628] border border-[#d4af37]/45 rounded-lg p-5 sm:p-6 space-y-3"
      >
        <div className="flex items-start gap-3">
          <Watch className="w-5 h-5 text-[#f0c850] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-2">
            <p className="text-xs font-mono text-[#f0c850]">
              PRÉREQUIS DE MESURE · APPAREIL INDÉPENDANT DE L’APPLICATION
            </p>
            <h3 className="text-base sm:text-lg font-semibold text-white">
              La VFC doit être mesurée par un appareil externe indépendant de VAGALI CSD40°
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Cette application ne contient aucun capteur cardiaque : elle sert à enregistrer,
              analyser et suivre vos relevés dans le temps. Pour obtenir votre{' '}
              <strong>VFC au repos (RMSSD en ms)</strong>, utilisez un dispositif externe fiable le
              matin au réveil (ou la moyenne nocturne) toujours dans les mêmes conditions, puis
              reportez la valeur ici chaque dimanche.
            </p>
            <div className="pt-1 flex flex-wrap gap-2 text-xs">
              <span className="px-2.5 py-1 rounded bg-[#050d1a] border border-slate-700 text-slate-200">
                <strong className="text-[#f0c850]">Ceintures ECG (référence) :</strong> Polar H10,
                Garmin HRM-Pro
              </span>
              <span className="px-2.5 py-1 rounded bg-[#050d1a] border border-slate-700 text-slate-200">
                <strong className="text-[#f0c850]">Montres connectées :</strong> Apple Watch, Garmin
                (Forerunner / Fenix / Venu), Polar, Coros, Samsung Galaxy Watch
              </span>
              <span className="px-2.5 py-1 rounded bg-[#050d1a] border border-slate-700 text-slate-200">
                <strong className="text-[#f0c850]">Bagues &amp; capteurs :</strong> Oura Ring, Whoop,
                applications dédiées (Elite HRV, HRV4Training)
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Rappel méthodologique essentiel */}
      <div className="bg-[#0a1628] border border-slate-800 rounded-lg p-5 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-[#f0c850]">
            <Info className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>TENDANCE HEBDOMADAIRE</span>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Évaluez la <strong>moyenne hebdomadaire</strong> et la tendance sur 4 à 8+ semaines,
            jamais un score quotidien isolé qui varie selon l’effort, le repas ou l’alcool.
          </p>
        </div>

        <div className="space-y-1.5 md:border-l md:border-slate-800 md:pl-6">
          <p className="text-xs font-mono text-[#f0c850]">PAS DE CHIFFRE UNIVERSEL</p>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Il n’existe pas de VFC idéale absolue : l’âge, la génétique et la condition physique
            déterminent votre ligne de base. Comparez-vous uniquement à vous-même.
          </p>
        </div>

        <div className="space-y-1.5 md:border-l md:border-slate-800 md:pl-6">
          <p className="text-xs font-mono text-[#f0c850]">MESURE EXTERNE (ECG / PPG)</p>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            Les montres, bagues et ceintures externes mesurent la variabilité cardiaque périphérique
            ou électrique, un reflet indirect du tonus autonome — utilisez toujours le même appareil
            pour rester comparable.
          </p>
        </div>
      </div>

      {/* Formulaire de saisie + Graphique d'évolution */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Formulaire bilan du dimanche */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 bg-[#0a1628] border border-slate-800 rounded-lg p-5 sm:p-6 space-y-4"
        >
          <div>
            <h3 className="text-lg font-semibold text-white">Saisir le bilan du dimanche</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Si le numéro de semaine existe déjà, l’entrée sera mise à jour.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="vfc-week" className="block text-xs text-slate-300 mb-1">
                Semaine n°
              </label>
              <input
                id="vfc-week"
                type="number"
                min={1}
                max={104}
                value={weekNumber}
                onChange={(e) => setWeekNumber(Number(e.target.value))}
                className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm font-mono tabular-nums text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="vfc-date" className="block text-xs text-slate-300 mb-1">
                Date (dimanche)
              </label>
              <input
                id="vfc-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm font-mono text-white focus:border-[#d4af37] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="vfc-ms" className="block text-xs text-slate-300 mb-1">
              Moyenne hebdomadaire VFC au repos (ms — RMSSD)
            </label>
            <input
              id="vfc-ms"
              type="number"
              min={5}
              max={250}
              value={restingVfcMs}
              onChange={(e) => setRestingVfcMs(e.target.value)}
              placeholder="ex. 46"
              className="w-full px-3 py-2 min-h-[44px] bg-[#050d1a] border border-slate-700 rounded-md text-sm font-mono tabular-nums text-white focus:border-[#d4af37] focus:outline-none"
            />
            <p className="text-xs text-slate-400 mt-1.5 leading-snug">
              Relevé issu de votre appareil indépendant (ex. Polar H10, Apple Watch, Garmin, Oura
              Ring, Whoop).
            </p>
          </div>

          <div className="space-y-4">
            {avg7Sleep !== null && avg7Stress !== null && (
              <button
                type="button"
                onClick={() => {
                  setSleepQuality(Math.round(avg7Sleep));
                  setStressLevel(Math.round(avg7Stress));
                }}
                className="w-full px-3 py-2.5 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#050d1a] hover:bg-[#0f2038] border border-[#d4af37]/35 rounded-md transition-colors"
              >
                Reporter les moyennes quotidiennes ({avg7Sleep}/10 · {avg7Stress}/10)
              </button>
            )}

            <DailyScaleInput
              id="vfc-stress"
              label="Niveau de stress moyen (1 à 10)"
              kind="stress"
              value={stressLevel}
              onChange={setStressLevel}
              compact
            />

            <DailyScaleInput
              id="vfc-sleep"
              label="Qualité du sommeil moyenne (1 à 10)"
              kind="sleep"
              value={sleepQuality}
              onChange={setSleepQuality}
              compact
            />
          </div>

          <div>
            <label htmlFor="vfc-note" className="block text-xs text-slate-300 mb-1">
              Observation contextuelle (optionnel)
            </label>
            <textarea
              id="vfc-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="ex. Charge pro, qualité de digestion, régularité du soir..."
              className="w-full px-3 py-2 bg-[#050d1a] border border-slate-700 rounded-md text-xs sm:text-sm text-white placeholder:text-slate-500 focus:border-[#d4af37] focus:outline-none"
            />
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] text-sm font-semibold rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Enregistrer le bilan hebdomadaire
          </button>
        </form>

        {/* Graphique d'évolution temporelle */}
        <div className="lg:col-span-8 bg-[#0a1628] border border-slate-800 rounded-lg p-4 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold text-white">
                Trajectoire de flexibilité vagale
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Phases du Livre 5 : S1 Adaptation · S2–S4 Ajustement · S8+ Restructuration &
                neuroplasticité
              </p>
            </div>

            {latestEntry && (
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-mono">
                <div>
                  <span className="text-slate-400">Dernière VFC : </span>
                  <strong className="text-[#f0c850] tabular-nums">
                    {latestEntry.restingVfcMs} ms
                  </strong>
                </div>
                {vfcDelta !== null && (
                  <div>
                    <span className="text-slate-400">vs S1 : </span>
                    <strong
                      className={`tabular-nums ${
                        vfcDelta >= 0 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {vfcDelta >= 0 ? `+${vfcDelta}` : vfcDelta} ms
                    </strong>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleExportPdf}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] font-sans text-xs font-medium text-[#050d1a] bg-[#d4af37] hover:bg-[#f0c850] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f0c850]"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  Exporter en PDF
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] font-sans text-xs font-medium text-[#f0c850] bg-[#050d1a] hover:bg-[#0f2038] border border-[#d4af37]/35 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f0c850]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Exporter en CSV
                </button>
              </div>
            )}
          </div>

          {sortedEntries.length === 0 ? (
            <div className="h-[290px] bg-[#050d1a] border border-slate-800 rounded-lg flex flex-col items-center justify-center p-6 text-center gap-4">
              <p className="text-sm text-slate-300 max-w-md">
                Aucun bilan hebdomadaire enregistré pour le moment. Saisissez votre première
                semaine à gauche ou chargez un suivi d’exemple sur 8 semaines.
              </p>
              <button
                type="button"
                onClick={onLoadSample}
                className="px-4 py-2 min-h-[40px] text-xs font-semibold bg-[#d4af37] hover:bg-[#f0c850] text-[#050d1a] rounded-md"
              >
                Charger un exemple sur 8 semaines
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Indicateurs rapides de tendance de récupération */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="bg-[#050d1a] border border-slate-800 rounded-md px-3.5 py-2.5">
                  <p className="text-[11px] font-mono text-slate-400">RÉFÉRENCE S1</p>
                  <p className="text-sm font-mono font-semibold text-white tabular-nums mt-0.5">
                    {baselineEntry ? `${baselineEntry.restingVfcMs} ms` : '—'}
                  </p>
                </div>
                <div className="bg-[#050d1a] border border-slate-800 rounded-md px-3.5 py-2.5">
                  <p className="text-[11px] font-mono text-slate-400">MOYENNE PÉRIODE</p>
                  <p className="text-sm font-mono font-semibold text-[#f0c850] tabular-nums mt-0.5">
                    {avgVfc !== null ? `${avgVfc} ms` : '—'}
                  </p>
                </div>
                <div className="bg-[#050d1a] border border-slate-800 rounded-md px-3.5 py-2.5">
                  <p className="text-[11px] font-mono text-slate-400">TENDANCE RÉCUPÉRATION</p>
                  <p
                    className={`text-sm font-mono font-semibold tabular-nums mt-0.5 ${
                      trendSlopePerWeek === null
                        ? 'text-slate-300'
                        : trendSlopePerWeek > 0.3
                        ? 'text-emerald-400'
                        : trendSlopePerWeek < -0.3
                        ? 'text-amber-400'
                        : 'text-sky-400'
                    }`}
                  >
                    {trendSlopePerWeek === null
                      ? 'En attente (≥ 2 sem.)'
                      : `${trendSlopePerWeek >= 0 ? `+${trendSlopePerWeek}` : trendSlopePerWeek} ms/sem · ${
                          trendSlopePerWeek > 0.3
                            ? 'Progression'
                            : trendSlopePerWeek < -0.3
                            ? 'Fatigue à surveiller'
                            : 'Stable'
                        }`}
                  </p>
                </div>
              </div>

              {/* Sélecteur d'affichage des courbes */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-mono text-slate-400">
                  Graphique linéaire Recharts · Évolution hebdomadaire
                </span>
                <div className="inline-flex flex-wrap rounded-md border border-slate-700 bg-[#050d1a] p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setShowContextCurves(true)}
                    className={`px-3 py-2 min-h-[44px] text-xs font-medium rounded transition-colors ${
                      showContextCurves
                        ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    VFC + Sommeil &amp; Stress
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowContextCurves(false)}
                    className={`px-3 py-2 min-h-[44px] text-xs font-medium rounded transition-colors ${
                      !showContextCurves
                        ? 'bg-[#d4af37] text-[#050d1a] font-semibold'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    VFC &amp; Tendance seule
                  </button>
                </div>
              </div>

              <div className="bg-[#050d1a] border border-slate-800 rounded-lg p-3 sm:p-4">
                <div className="w-full h-[300px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart
                      data={chartData}
                      margin={{ top: 12, right: showContextCurves ? 12 : 18, left: 4, bottom: 8 }}
                    >
                      <CartesianGrid stroke="rgba(148, 163, 184, 0.12)" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="label"
                        stroke="#94a3b8"
                        tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                        tickLine={false}
                      />
                      <YAxis
                        yAxisId="vfc"
                        domain={[minVfc, maxVfc]}
                        stroke="#f0c850"
                        tick={{ fill: '#f0c850', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                        tickLine={false}
                        width={46}
                        unit=" ms"
                      />
                      {showContextCurves && (
                        <YAxis
                          yAxisId="score"
                          orientation="right"
                          domain={[1, 10]}
                          ticks={[1, 3, 5, 7, 10]}
                          stroke="#94a3b8"
                          tick={{ fill: '#94a3b8', fontSize: 11, fontFamily: 'IBM Plex Mono, monospace' }}
                          tickLine={false}
                          width={34}
                        />
                      )}
                      {baselineEntry && (
                        <ReferenceLine
                          yAxisId="vfc"
                          y={baselineEntry.restingVfcMs}
                          stroke="rgba(212, 175, 55, 0.45)"
                          strokeDasharray="4 4"
                          label={{
                            value: `Base S1 (${baselineEntry.restingVfcMs} ms)`,
                            position: 'insideTopLeft',
                            fill: '#d4af37',
                            fontSize: 10,
                            fontFamily: 'IBM Plex Mono, monospace',
                          }}
                        />
                      )}
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload || payload.length === 0) return null;
                          const data = payload[0].payload as (typeof chartData)[number];
                          return (
                            <div className="bg-[#0a1628] border border-[#d4af37]/45 rounded-md px-3.5 py-2.5 shadow-lg text-xs space-y-1.5">
                              <div className="flex items-center justify-between gap-4 font-mono">
                                <span className="text-[#f0c850] font-semibold">
                                  Semaine {data.weekNumber}
                                </span>
                                <span className="text-slate-400">{data.date}</span>
                              </div>
                              <div className="space-y-1 font-mono tabular-nums pt-1 border-t border-slate-800">
                                <p className="text-[#f0c850]">
                                  VFC au repos : <strong>{data.restingVfcMs} ms</strong>
                                </p>
                                {data.trendVfcMs !== null && (
                                  <p className="text-emerald-400">
                                    Tendance linéaire : <strong>{data.trendVfcMs} ms</strong>
                                  </p>
                                )}
                                <p className="text-sky-400">
                                  Sommeil : <strong>{data.sleepQuality} / 10</strong>
                                </p>
                                <p className="text-amber-400">
                                  Stress : <strong>{data.stressLevel} / 10</strong>
                                </p>
                              </div>
                              <p className="text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                                {data.phase}
                              </p>
                            </div>
                          );
                        }}
                      />
                      <Legend
                        wrapperStyle={{
                          fontSize: '12px',
                          paddingTop: '10px',
                          color: '#cbd5e1',
                        }}
                      />
                      <Line
                        yAxisId="vfc"
                        type="monotone"
                        dataKey="restingVfcMs"
                        name="VFC au repos (ms)"
                        stroke="#f0c850"
                        strokeWidth={2.5}
                        dot={{ r: 4, fill: '#f0c850', stroke: '#050d1a', strokeWidth: 1.5 }}
                        activeDot={{ r: 6, fill: '#f0c850', stroke: '#ffffff', strokeWidth: 1.5 }}
                      />
                      {sortedEntries.length >= 2 && (
                        <Line
                          yAxisId="vfc"
                          type="linear"
                          dataKey="trendVfcMs"
                          name="Tendance de récupération (ms)"
                          stroke="#34d399"
                          strokeWidth={2}
                          strokeDasharray="6 4"
                          dot={false}
                          activeDot={false}
                        />
                      )}
                      {showContextCurves && (
                        <Line
                          yAxisId="score"
                          type="monotone"
                          dataKey="sleepQuality"
                          name="Qualité du sommeil (/10)"
                          stroke="#38bdf8"
                          strokeWidth={2}
                          dot={{ r: 3.5, fill: '#38bdf8' }}
                          activeDot={{ r: 5 }}
                        />
                      )}
                      {showContextCurves && (
                        <Line
                          yAxisId="score"
                          type="monotone"
                          dataKey="stressLevel"
                          name="Niveau de stress (/10)"
                          stroke="#f59e0b"
                          strokeWidth={2}
                          strokeDasharray="5 4"
                          dot={{ r: 3.5, fill: '#f59e0b' }}
                          activeDot={{ r: 5 }}
                        />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <p className="text-xs text-slate-400 font-mono">
                Survolez les points du graphique pour comparer l’évolution de votre VFC (ms), sa
                droite de tendance de récupération, votre sommeil et votre stress hebdomadaire.
              </p>
            </div>
          )}

          {/* Jalons temporels du livre */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="p-3 bg-[#050d1a] border border-slate-800 rounded-md">
              <p className="text-[11px] font-mono text-[#d4af37]">SEMAINE 1</p>
              <p className="text-xs font-semibold text-white mt-0.5">Adaptation & conscience</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Mesure de la ligne de base, repérage des pics sympathiques quotidiens.
              </p>
            </div>
            <div className="p-3 bg-[#050d1a] border border-slate-800 rounded-md">
              <p className="text-[11px] font-mono text-[#d4af37]">SEMAINES 2–4</p>
              <p className="text-xs font-semibold text-white mt-0.5">Ajustement</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Évolution progressive du sommeil, du confort digestif et de la VFC de repos.
              </p>
            </div>
            <div className="p-3 bg-[#050d1a] border border-slate-800 rounded-md">
              <p className="text-[11px] font-mono text-emerald-400">SEMAINE 8+</p>
              <p className="text-xs font-semibold text-white mt-0.5">Restructuration</p>
              <p className="text-[11px] text-slate-400 mt-1">
                Neuroplasticité vagale et flexibilité accrue face aux stresseurs imprévus.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Tableau journalier des bilans */}
      {sortedEntries.length > 0 && (
        <div className="bg-[#0a1628] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <h3 className="text-base font-semibold text-white">Journal hebdomadaire enregistré</h3>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                · {sortedEntries.length} bilan{sortedEntries.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleExportPdf}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-xs font-semibold text-[#050d1a] bg-[#d4af37] hover:bg-[#f0c850] rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f0c850]"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                Exporter en PDF
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[44px] text-xs font-medium text-[#f0c850] bg-[#050d1a] hover:bg-[#0f2038] border border-[#d4af37]/35 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#f0c850]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                Exporter en CSV
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono text-slate-400 bg-[#050d1a]/60">
                  <th className="py-3 px-4">Semaine</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">VFC repos</th>
                  <th className="py-3 px-4">Delta S1</th>
                  <th className="py-3 px-4">Stress</th>
                  <th className="py-3 px-4">Sommeil</th>
                  <th className="py-3 px-4">Note</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sortedEntries.map((entry) => {
                  const delta = baselineEntry ? entry.restingVfcMs - baselineEntry.restingVfcMs : 0;
                  return (
                    <tr key={entry.id} className="hover:bg-[#0f2038]/50">
                      <td className="py-3 px-4 font-mono tabular-nums text-[#f0c850] font-medium">
                        S{entry.weekNumber}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-300 text-xs whitespace-nowrap">
                        {entry.date}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-white font-semibold whitespace-nowrap">
                        {entry.restingVfcMs} ms
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs whitespace-nowrap">
                        {entry.weekNumber === baselineEntry?.weekNumber ? (
                          <span className="text-slate-500">Réf.</span>
                        ) : (
                          <span className={delta >= 0 ? 'text-emerald-400' : 'text-amber-400'}>
                            {delta >= 0 ? `+${delta}` : delta} ms
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-amber-400 whitespace-nowrap">
                        {entry.stressLevel}/10
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-sky-400 whitespace-nowrap">
                        {entry.sleepQuality}/10
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-300 max-w-xs">
                        {entry.note || '—'}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteEntry(entry.id)}
                          aria-label={`Supprimer la semaine ${entry.weekNumber}`}
                          className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-slate-400 hover:text-rose-400 rounded transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
