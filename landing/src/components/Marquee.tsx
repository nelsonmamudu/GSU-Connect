/** A slow news ticker of sample notices. Decorative, so hidden from screen readers. */
const ITEMS: Array<[string, string, string]> = [
  ['09:12', 'Registry', 'Second-semester exam timetable is out'],
  ['09:40', 'CSC 300', 'Lab moved to Thursday'],
  ['10:05', 'MTH 301', 'Handout uploaded to the library'],
  ['11:30', 'Hostel B', 'Water is back on'],
  ['12:15', 'GST 111', 'Notes added for week 6'],
  ['13:02', 'CSC 305', 'Assignment due 11:59 PM'],
  ['14:20', 'Student Affairs', 'Hostel allocation portal opens Monday'],
];

export function Marquee() {
  const row = [...ITEMS, ...ITEMS];
  return (
    <div className="relative overflow-hidden bg-brand-deep py-4 text-white" aria-hidden>
      <div className="flex w-max animate-marquee gap-12 whitespace-nowrap">
        {row.map(([t, src, msg], i) => (
          <span key={i} className="flex items-center gap-3 text-[15px]">
            <span className="font-mono text-[12px] text-mint">{t}</span>
            <span className="font-mono text-[12px] font-medium uppercase tracking-wider text-gold">{src}</span>
            <span className="text-white/85">{msg}</span>
            <i className="ml-9 block h-1.5 w-1.5 rotate-45 bg-white/25" />
          </span>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-brand-deep to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-brand-deep to-transparent" />
    </div>
  );
}
