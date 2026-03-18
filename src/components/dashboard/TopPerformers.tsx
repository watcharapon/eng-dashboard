import { useMemo, useState } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { Trophy, ChevronDown, ChevronUp } from "lucide-react";

interface TopPerformersProps {
  orders: ServiceOrder[];
}

const TopPerformers = ({ orders }: TopPerformersProps) => {
  const [selectedType, setSelectedType] = useState<string>("all");

  const orderTypes = useMemo(() => {
    return ["all", ...new Set(orders.map(o => o.orderType))].filter(Boolean);
  }, [orders]);

  const performers = useMemo(() => {
    const filtered = selectedType === "all" ? orders : orders.filter(o => o.orderType === selectedType);
    const counts: Record<string, { count: number; types: Record<string, number> }> = {};

    filtered.forEach(o => {
      if (!counts[o.worker]) {
        counts[o.worker] = { count: 0, types: {} };
      }
      counts[o.worker].count++;
      counts[o.worker].types[o.orderType] = (counts[o.worker].types[o.orderType] || 0) + 1;
    });

    return Object.entries(counts)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [orders, selectedType]);

  const getRankBadge = (index: number) => {
    if (index === 0) return "rank-badge rank-badge-gold";
    if (index === 1) return "rank-badge rank-badge-silver";
    if (index === 2) return "rank-badge rank-badge-bronze";
    return "rank-badge bg-secondary text-muted-foreground";
  };

  const maxCount = performers[0]?.count || 1;

  return (
    <div className="chart-container">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-accent" />
          <h3 className="text-base font-semibold text-foreground">Top วิศวกร</h3>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {orderTypes.map(type => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`filter-chip text-xs ${
                selectedType === type ? 'filter-chip-active' : 'filter-chip-inactive'
              }`}
            >
              {type === 'all' ? 'ทั้งหมด' : type}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5">
        {performers.map((p, i) => (
          <div
            key={p.name}
            className="flex items-center gap-3 animate-slide-in"
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <span className={getRankBadge(i)}>{i + 1}</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm text-foreground truncate">{p.name}</p>
                <span className="text-sm font-mono font-semibold text-primary ml-2">{p.count}</span>
              </div>
              <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${(p.count / maxCount) * 100}%`,
                    background: i === 0
                      ? 'linear-gradient(90deg, hsl(30, 90%, 56%), hsl(40, 95%, 52%))'
                      : i === 1
                      ? 'linear-gradient(90deg, hsl(210, 20%, 60%), hsl(210, 30%, 70%))'
                      : i === 2
                      ? 'linear-gradient(90deg, hsl(25, 70%, 45%), hsl(30, 80%, 50%))'
                      : 'hsl(174, 72%, 46%)',
                  }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TopPerformers;
