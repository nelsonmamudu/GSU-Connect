import React from 'react';
import { ArrowUpRight, BookOpen, Megaphone } from 'lucide-react';

interface CampusViewProps {
  onOpenNotices: () => void;
  onOpenAcademics: () => void;
}

/** The academic and institutional home for GSU campus life. */
export const CampusView: React.FC<CampusViewProps> = ({
  onOpenNotices,
  onOpenAcademics,
}) => {
  const destinations = [
    {
      key: 'academics',
      label: 'Academics',
      hint: 'Your timetable, study materials and GPA tools',
      icon: BookOpen,
      tone: 'bg-sky-subtle text-sky',
      onClick: onOpenAcademics,
    },
    {
      key: 'notices',
      label: 'Notices',
      hint: 'Updates from your department and university',
      icon: Megaphone,
      tone: 'bg-brand-subtle text-brand',
      onClick: onOpenNotices,
    },
  ];

  return (
    <section aria-labelledby="campus-heading" className="mx-auto w-full max-w-3xl space-y-6">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.08em] text-brand">Gombe State University</p>
        <h1 id="campus-heading" className="text-balance font-display text-2xl font-extrabold tracking-[-0.03em] text-ink sm:text-3xl">
          Campus
        </h1>
        <p className="max-w-prose text-sm leading-relaxed text-ink-muted">
          The useful side of campus life, gathered in one place.
        </p>
      </header>

      <div className="space-y-3" aria-label="Campus destinations">
        {destinations.map((destination) => {
          const Icon = destination.icon;
          return (
            <button
              key={destination.key}
              type="button"
              onClick={destination.onClick}
              className="group flex min-h-[76px] w-full items-center gap-4 rounded-2xl border border-line bg-surface p-4 text-left shadow-resting transition-colors hover:border-line-strong hover:bg-sunken/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
            >
              <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl ${destination.tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-ink">{destination.label}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-ink-muted">{destination.hint}</span>
              </span>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-brand" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </section>
  );
};
