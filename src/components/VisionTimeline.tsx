import { VISION_MILESTONES } from '../data/siteData';
import { Reveal } from './Reveal';

export function VisionTimeline() {
  return (
    <div className="grid gap-10 lg:grid-cols-3 lg:gap-10">
      {VISION_MILESTONES.map((milestone, index) => {
        const isCurrent = milestone.status === 'active';
        const isUpcoming = milestone.status === 'upcoming';

        return (
          <Reveal
            key={milestone.phase}
            delay={index * 95}
            className="group relative flex flex-col"
          >
            {/* Linie orizontală de cronologie pe desktop */}
            <div className="mb-6 flex items-center gap-4">
              <span
                className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-mono text-[13px] font-medium tabular-nums transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105 ${
                  isCurrent
                    ? 'bg-[#101D35] text-[#C8A96B]'
                    : isUpcoming
                      ? 'border border-[#C8A96B] bg-white text-[#101D35]'
                      : 'border border-[#E6E3DC] bg-white text-[#5B6270]'
                }`}
              >
                {milestone.phase}
              </span>
              {index < VISION_MILESTONES.length - 1 && (
                <div
                  aria-hidden="true"
                  className="hidden h-px flex-1 bg-[#E6E3DC] lg:block"
                />
              )}
            </div>

            <p
              className={`text-[12px] font-semibold tracking-[0.08em] uppercase ${
                isCurrent ? 'text-[#CC6F3E]' : 'text-[#5B6270]'
              }`}
            >
              {milestone.timeframe}
            </p>

            <h3 className="mt-2.5 font-serif text-[22px] font-medium leading-snug text-[#101D35]">
              {milestone.title}
            </h3>

            <p className="mt-3 text-[15px] leading-relaxed text-[#5B6270]">
              {milestone.description}
            </p>
          </Reveal>
        );
      })}
    </div>
  );
}
