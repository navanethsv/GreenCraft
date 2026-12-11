import { Leaf } from 'lucide-react';

export default function EcoScoreBadge({ score = 0, size = 'sm' }) {
  const numeric = Math.round(Number(score) || 0);
  const colorClass =
    numeric >= 75
      ? 'bg-emerald-900 text-[#FAF8F3] border-emerald-700'
      : numeric >= 50
      ? 'bg-[#143D2B]/10 text-[#143D2B] border-[#143D2B]/25'
      : 'bg-amber-50 text-amber-900 border-amber-200';

  const padClass = size === 'lg' ? 'px-3 py-1 text-sm' : 'px-2.5 py-0.5 text-xs';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border font-semibold ${colorClass} ${padClass}`}
      title={`Deterministic Eco Score: ${numeric}/100`}
    >
      <Leaf className={size === 'lg' ? 'w-4 h-4 text-[#C89B3C]' : 'w-3 h-3 text-[#C89B3C]'} />
      Eco {numeric}/100
    </span>
  );
}

export function EcoBreakdownCard({ breakdown, score }) {
  if (!breakdown) return null;

  const rows = [
    {
      label: `Recycled Content (${breakdown.recycledContent.percent}%)`,
      points: breakdown.recycledContent.points,
      max: breakdown.recycledContent.max,
      active: breakdown.recycledContent.percent > 0,
    },
    {
      label: 'Reusable Product',
      points: breakdown.reusable.points,
      max: breakdown.reusable.max,
      active: breakdown.reusable.value,
    },
    {
      label: 'Biodegradable Material',
      points: breakdown.biodegradable.points,
      max: breakdown.biodegradable.max,
      active: breakdown.biodegradable.value,
    },
    {
      label: 'Plastic-Free Packaging',
      points: breakdown.plasticFreePackaging.points,
      max: breakdown.plasticFreePackaging.max,
      active: breakdown.plasticFreePackaging.value,
    },
    {
      label: `Certifications (sample data — ${breakdown.certifications.items.length} listed)`,
      points: breakdown.certifications.points,
      max: breakdown.certifications.max,
      active: breakdown.certifications.items.length > 0,
    },
  ];

  return (
    <div className="rounded-2xl bg-[#FAF8F3] border border-[#143D2B]/15 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-[#143D2B]">How Eco Score is Calculated</h4>
          <p className="text-xs text-[#143D2B]/65">
            Calculated deterministically from product attributes (not by AI)
          </p>
        </div>
        <EcoScoreBadge score={score} size="lg" />
      </div>

      <div className="space-y-2">
        {rows.map((row) => (
          <div key={row.label} className="space-y-1">
            <div className="flex justify-between text-xs">
              <span className={row.active ? 'text-[#143D2B] font-medium' : 'text-[#143D2B]/50'}>
                {row.label}
              </span>
              <span className="font-semibold text-[#143D2B]">
                {row.points} / {row.max} pts
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-[#143D2B]/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#143D2B]"
                style={{ width: `${(row.points / row.max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {breakdown.certifications.items.length > 0 && (
        <div className="pt-2 border-t border-[#143D2B]/10">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#143D2B]/60 mb-1.5">
            Listed Certifications (Sample Data)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {breakdown.certifications.items.map((cert) => (
              <span
                key={cert}
                className="text-[11px] px-2 py-0.5 rounded-full bg-white border border-[#143D2B]/15 text-[#143D2B]"
              >
                {cert}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
