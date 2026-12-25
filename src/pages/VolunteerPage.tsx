import { useRef, useState } from 'react';
import { PageHeader } from '../components/PageHeader';
import { Reveal } from '../components/Reveal';
import { VolunteerForm } from '../components/VolunteerForm';
import { VOLUNTEER_AREAS } from '../data/siteData';
import { usePageSeo } from '../lib/router';

export function VolunteerPage() {
  const [selectedArea, setSelectedArea] = useState<string>(VOLUNTEER_AREAS[0].label);
  const formRef = useRef<HTMLDivElement>(null);

  usePageSeo(
    'Implică-te',
    'Fii parte din misiunea Lumina Vie TV. Alătură-te echipei prin filmare, editare video, traduceri, interviuri, organizare, rugăciune, promovare sau susținere financiară.',
    '/implica-te'
  );

  const handleSelectArea = (areaLabel: string) => {
    setSelectedArea(areaLabel);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div>
      <PageHeader
        kicker="Voluntariat"
        title="Fii parte din misiunea Lumina Vie."
        description="Avem nevoie de oameni care să ducă mai departe mesajul speranței. Timpul tău, talentul tău și dorința de a ajuta pot face o diferență reală."
        breadcrumbLabel="Implică-te"
      />

      <section className="mx-auto max-w-[1380px] px-4 py-14 sm:px-6 sm:py-18 lg:px-8 lg:py-22">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Domenii de implicare */}
          <Reveal className="lg:col-span-5">
            <h2 className="text-[22px] font-medium text-[#101D35]">
              Cum te poți implica
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#5B6270]">
              Selectează un domeniu pentru a-l preselecta direct în formularul de înscriere.
            </p>

            <div className="mt-6 divide-y divide-[#E6E3DC] overflow-hidden rounded-lg border border-[#E6E3DC] bg-white">
              {VOLUNTEER_AREAS.map((item) => {
                const isSelected = selectedArea === item.label;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectArea(item.label)}
                    className={`flex min-h-[64px] w-full items-start justify-between gap-4 px-5 py-4 text-left transition-[background-color,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.996] ${
                      isSelected ? 'bg-[#F2F0EA]/90' : 'hover:bg-[#FAFAF8]'
                    }`}
                  >
                    <div>
                      <span className="block text-[15px] font-semibold text-[#101D35]">
                        {item.label}
                      </span>
                      <span className="mt-1 block text-[13px] leading-relaxed text-[#5B6270]">
                        {item.description}
                      </span>
                    </div>
                    <span
                      className={`mt-1 shrink-0 text-[12px] font-semibold transition-colors duration-200 ${
                        isSelected ? 'text-[#CC6F3E]' : 'text-[#5B6270]'
                      }`}
                    >
                      {isSelected ? 'Selectat' : 'Alege'}
                    </span>
                  </button>
                );
              })}
            </div>
          </Reveal>

          {/* Formularul */}
          <Reveal delay={90} className="scroll-mt-24 lg:col-span-7">
            <div ref={formRef}>
              <VolunteerForm preselectedArea={selectedArea} />
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
