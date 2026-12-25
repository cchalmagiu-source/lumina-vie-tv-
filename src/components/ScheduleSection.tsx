import { useState } from 'react';
import { ArrowRight, Clock } from 'lucide-react';
import { SchedulePeriod, WEEKLY_SCHEDULE } from '../data/siteData';
import { Link } from '../lib/router';

interface ScheduleSectionProps {
  compact?: boolean;
}

const PERIOD_FILTERS: { id: 'toate' | SchedulePeriod; label: string }[] = [
  { id: 'toate', label: 'Toată ziua' },
  { id: 'dimineata', label: 'Dimineață' },
  { id: 'dupa-amiaza', label: 'După-amiază' },
  { id: 'seara', label: 'Seară' },
];

const PERIOD_ORDER: { id: SchedulePeriod; title: string; interval: string }[] = [
  { id: 'dimineata', title: 'Dimineață', interval: '07:00 – 12:00' },
  { id: 'dupa-amiaza', title: 'După-amiază', interval: '12:00 – 18:00' },
  { id: 'seara', title: 'Seară', interval: '18:00 – 21:00' },
];

export function ScheduleSection({ compact = false }: ScheduleSectionProps) {
  const [selectedDayId, setSelectedDayId] = useState(WEEKLY_SCHEDULE[0].dayId);
  const [selectedPeriod, setSelectedPeriod] = useState<'toate' | SchedulePeriod>('toate');

  const activeDay =
    WEEKLY_SCHEDULE.find((day) => day.dayId === selectedDayId) || WEEKLY_SCHEDULE[0];

  const visiblePeriods = PERIOD_ORDER.filter((period) =>
    selectedPeriod === 'toate' ? true : period.id === selectedPeriod
  );

  return (
    <div className="w-full">
      {/* Control bar pentru filtrare și pregătire multi-zi */}
      <div className="flex flex-col gap-4 border-b border-[#E6E3DC] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5 text-[14px] text-[#5B6270]">
          <Clock className="h-4 w-4 text-[#8E6F35] shrink-0" />
          <span>Fus orar: Ora României (EET / EEST)</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {WEEKLY_SCHEDULE.length > 1 && (
            <div className="mr-2 flex items-center gap-1 rounded-md border border-[#E6E3DC] bg-white p-1">
              {WEEKLY_SCHEDULE.map((day) => (
                <button
                  key={day.dayId}
                  type="button"
                  onClick={() => setSelectedDayId(day.dayId)}
                  className={`rounded px-3 py-1.5 text-[13px] font-medium transition-colors whitespace-nowrap ${
                    selectedDayId === day.dayId
                      ? 'bg-[#101D35] text-white'
                      : 'text-[#5B6270] hover:text-[#101D35]'
                  }`}
                >
                  {day.dayLabel}
                </button>
              ))}
            </div>
          )}

          <div
            role="tablist"
            aria-label="Filtrează programul după momentul zilei"
            className="inline-flex flex-wrap items-center gap-1 rounded-md border border-[#E6E3DC] bg-[#F2F0EA]/70 p-1"
          >
            {PERIOD_FILTERS.map((filter) => {
              const active = selectedPeriod === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedPeriod(filter.id)}
                  className={`rounded px-3.5 py-1.5 text-[13px] font-medium transition-colors duration-150 whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#101D35] shadow-xs'
                      : 'text-[#5B6270] hover:text-[#101D35]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Grila pe momente ale zilei */}
      <div className={`mt-8 ${compact ? 'space-y-8' : 'space-y-10'}`}>
        {visiblePeriods.map((period) => {
          const slots = activeDay.slots.filter((slot) => slot.period === period.id);
          if (slots.length === 0) return null;

          return (
            <div key={period.id} className="grid gap-4 lg:grid-cols-12 lg:gap-8">
              <div className="lg:col-span-3">
                <h3 className="font-serif text-[21px] font-medium text-[#101D35]">{period.title}</h3>
                <p className="mt-1 font-mono text-[12px] text-[#5B6270] tabular-nums">
                  {period.interval}
                </p>
              </div>

              <div className="lg:col-span-9">
                <ul className="divide-y divide-[#E6E3DC] rounded-lg border border-[#E6E3DC] bg-white">
                  {slots.map((slot) => (
                    <li key={slot.id}>
                      <Link
                        to={`/emisiuni/${slot.showSlug}`}
                        className="group flex min-h-[70px] flex-col justify-between gap-2 px-5 py-4 transition-[background-color,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#FAFAF8] sm:flex-row sm:items-center sm:px-7"
                      >
                        <div className="flex items-baseline gap-5 sm:gap-8">
                          <span className="font-mono text-[16px] font-medium text-[#8E6F35] tabular-nums shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5">
                            {slot.time}
                          </span>
                          <span className="text-[17px] font-semibold text-[#101D35] transition-colors duration-300 group-hover:text-[#CC6F3E]">
                            {slot.title}
                          </span>
                        </div>

                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5B6270] transition-colors duration-300 group-hover:text-[#101D35]">
                          <span>Detalii emisiune</span>
                          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      {compact && (
        <div className="mt-9 flex justify-end">
          <Link
            to="/program-tv"
            className="inline-flex items-center gap-2 text-[14px] font-semibold text-[#101D35] transition-colors hover:text-[#8E6F35]"
          >
            <span>Vezi pagina completă Program TV</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      )}
    </div>
  );
}
