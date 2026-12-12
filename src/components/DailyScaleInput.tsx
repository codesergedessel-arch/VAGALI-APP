interface DailyScaleInputProps {
  id: string;
  label: string;
  kind: 'sleep' | 'stress';
  value: number | null | undefined;
  onChange: (score: number) => void;
  compact?: boolean;
}

function getSleepDescriptor(score: number): { text: string; colorClass: string } {
  if (score <= 3) return { text: 'Fragmenté', colorClass: 'text-rose-400' };
  if (score <= 5) return { text: 'Moyen', colorClass: 'text-amber-400' };
  if (score <= 7) return { text: 'Correct', colorClass: 'text-sky-300' };
  return { text: 'Réparateur', colorClass: 'text-emerald-400' };
}

function getStressDescriptor(score: number): { text: string; colorClass: string } {
  if (score <= 3) return { text: 'Calme', colorClass: 'text-emerald-400' };
  if (score <= 5) return { text: 'Modéré', colorClass: 'text-sky-300' };
  if (score <= 7) return { text: 'Élevé', colorClass: 'text-amber-400' };
  return { text: 'Saturation', colorClass: 'text-rose-400' };
}

const SCALE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export function DailyScaleInput({
  id,
  label,
  kind,
  value,
  onChange,
  compact = false,
}: DailyScaleInputProps) {
  const hasValue = typeof value === 'number' && value >= 1 && value <= 10;
  const descriptor = hasValue
    ? kind === 'sleep'
      ? getSleepDescriptor(value)
      : getStressDescriptor(value)
    : null;

  const minLabel = kind === 'sleep' ? '1 · Très fragmenté' : '1 · Calme total';
  const maxLabel = kind === 'sleep' ? '10 · Profond & réparateur' : '10 · Saturation aiguë';

  return (
    <div className="space-y-2" role="group" aria-labelledby={id}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span id={id} className="text-xs font-medium text-slate-200">
          {label}
        </span>
        {hasValue && descriptor ? (
          <span className="text-xs font-mono tabular-nums">
            <strong className={kind === 'sleep' ? 'text-sky-400' : 'text-amber-400'}>
              {value} / 10
            </strong>
            <span aria-hidden="true" className="text-slate-600 mx-1.5">·</span>
            <span className={descriptor.colorClass}>{descriptor.text}</span>
          </span>
        ) : (
          <span className="text-xs font-mono text-slate-500">Non évalué (1–10)</span>
        )}
      </div>

      <div className="grid grid-cols-10 gap-0.5 sm:gap-1">
        {SCALE_NUMBERS.map((num) => {
          const isSelected = value === num;
          const activeClass =
            kind === 'sleep'
              ? 'bg-sky-400 text-[#050d1a] border-sky-300 font-bold'
              : 'bg-amber-400 text-[#050d1a] border-amber-300 font-bold';

          return (
            <button
              key={num}
              type="button"
              onClick={() => onChange(num)}
              aria-pressed={isSelected}
              aria-label={`${label} : ${num} sur 10`}
              className={`w-full min-w-0 px-0 flex items-center justify-center rounded border font-mono tabular-nums leading-none transition-colors focus-visible:outline-2 focus-visible:outline-[#f0c850] ${
                compact ? 'h-9 sm:h-7 text-xs sm:text-[11px]' : 'h-9 sm:h-8 text-xs'
              } ${
                isSelected
                  ? activeClass
                  : 'bg-[#050d1a] text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white'
              }`}
            >
              {num}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
        <span>{minLabel}</span>
        <span>{maxLabel}</span>
      </div>
    </div>
  );
}
