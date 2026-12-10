import { ChevronLeft, ChevronRight } from 'lucide-react'
import { PERIOD_OPTIONS, formatPeriodLabel } from '../lib/atlasData'

export default function PeriodFilter({ period, monthOffset, onChange }) {
  return (
    <section className="panel rounded-2xl p-3 sm:p-4" aria-label="Filtrar por periodo">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex rounded-lg border border-[#f5f3ef]/10 bg-[#141312] p-1">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              aria-pressed={period === option.id}
              onClick={() => onChange(option.id, 0)}
              className={`rounded-md px-4 py-2 text-[12px] font-medium transition-colors ${
                period === option.id
                  ? 'bg-[#2a2826] text-[#f5f3ef]'
                  : 'text-[#7a7672] hover:text-[#d6d2cd]'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        {period === 'month' ? (
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => onChange('month', monthOffset - 1)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#f5f3ef]/10 bg-transparent text-[#a8a4a0] transition-colors hover:border-[#f5f3ef]/18 hover:text-[#e6e2dd]"
              aria-label="Ver mes anterior"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <p className="min-w-[10rem] text-center text-[13px] font-medium text-[#d6d2cd]">
              {formatPeriodLabel('month', monthOffset)}
            </p>
            <button
              type="button"
              onClick={() => onChange('month', Math.min(0, monthOffset + 1))}
              disabled={monthOffset >= 0}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#f5f3ef]/10 bg-transparent text-[#a8a4a0] transition-colors hover:border-[#f5f3ef]/18 hover:text-[#e6e2dd] disabled:cursor-not-allowed disabled:opacity-30"
              aria-label="Ver mes siguiente"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <p className="text-[13px] font-medium text-[#8a8682]">
            {formatPeriodLabel(period, monthOffset)}
          </p>
        )}
      </div>
    </section>
  )
}
