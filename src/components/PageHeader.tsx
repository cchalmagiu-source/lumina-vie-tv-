import { Link } from '../lib/router';
import { ChevronRight } from 'lucide-react';

interface PageHeaderProps {
  kicker?: string;
  title: string;
  description?: string;
  breadcrumbLabel?: string;
  parentBreadcrumb?: { label: string; path: string };
}

export function PageHeader({
  kicker,
  title,
  description,
  breadcrumbLabel,
  parentBreadcrumb,
}: PageHeaderProps) {
  return (
    <section className="border-b border-[#E6E3DC] bg-white">
      <div className="mx-auto max-w-[1380px] px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        {breadcrumbLabel && (
          <nav aria-label="Cale de navigare" className="mb-6 flex items-center gap-2 text-[13px] text-[#5B6270]">
            <Link to="/" className="transition-colors hover:text-[#101D35]">
              Acasă
            </Link>
            {parentBreadcrumb && (
              <>
                <ChevronRight className="h-3.5 w-3.5 text-[#5B6270]/60" aria-hidden="true" />
                <Link to={parentBreadcrumb.path} className="transition-colors hover:text-[#101D35]">
                  {parentBreadcrumb.label}
                </Link>
              </>
            )}
            <ChevronRight className="h-3.5 w-3.5 text-[#5B6270]/60" aria-hidden="true" />
            <span className="text-[#101D35] font-medium">{breadcrumbLabel}</span>
          </nav>
        )}

        {kicker && (
          <p className="text-[13px] font-semibold tracking-[0.08em] text-[#8E6F35] uppercase">
            {kicker}
          </p>
        )}

        <h1 className="mt-3 max-w-3xl text-[clamp(2rem,3.6vw,3.1rem)] font-semibold leading-[1.12] tracking-[-0.025em] text-[#101D35]">
          {title}
        </h1>

        {description && (
          <p className="mt-5 max-w-2xl text-[17px] leading-[1.68] text-[#5B6270]">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
