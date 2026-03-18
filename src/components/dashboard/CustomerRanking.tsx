import { useMemo, useState } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { Building2, ChevronRight } from "lucide-react";

interface CustomerRankingProps {
  orders: ServiceOrder[];
}

const CustomerRanking = ({ orders }: CustomerRankingProps) => {
  const [showAll, setShowAll] = useState(false);

  const customers = useMemo(() => {
    const counts: Record<string, { count: number; types: Record<string, number>; workers: Set<string> }> = {};

    orders.forEach(o => {
      if (!counts[o.customerName]) {
        counts[o.customerName] = { count: 0, types: {}, workers: new Set() };
      }
      counts[o.customerName].count++;
      counts[o.customerName].types[o.orderType] = (counts[o.customerName].types[o.orderType] || 0) + 1;
      counts[o.customerName].workers.add(o.worker);
    });

    return Object.entries(counts)
      .map(([name, data]) => ({
        name,
        count: data.count,
        types: data.types,
        workerCount: data.workers.size,
      }))
      .sort((a, b) => b.count - a.count);
  }, [orders]);

  const displayed = showAll ? customers.slice(0, 20) : customers.slice(0, 8);
  const maxCount = customers[0]?.count || 1;

  const getRankColor = (i: number) => {
    if (i === 0) return "text-accent";
    if (i === 1) return "text-slate-300";
    if (i === 2) return "text-orange-400";
    return "text-muted-foreground";
  };

  return (
    <div className="chart-container">
      <div className="flex items-center gap-2 mb-4">
        <Building2 className="w-5 h-5 text-accent" />
        <h3 className="text-base font-semibold text-foreground">ลูกค้าที่ใช้บริการมากที่สุด</h3>
      </div>

      <div className="space-y-2">
        {displayed.map((c, i) => (
          <div
            key={c.name}
            className="animate-slide-in"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <div className="flex items-center justify-between mb-1">
              <div className="flex items-center gap-2 min-w-0 flex-1">
                <span className={`text-sm font-mono font-bold w-5 ${getRankColor(i)}`}>{i + 1}</span>
                <p className="text-sm text-foreground truncate">{c.name}</p>
              </div>
              <div className="flex items-center gap-3 ml-2">
                <span className="text-xs text-muted-foreground">{c.workerCount} ช่าง</span>
                <span className="text-sm font-mono font-semibold text-primary">{c.count}</span>
              </div>
            </div>
            <div className="ml-7 h-1 bg-secondary rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-primary/60 transition-all duration-700"
                style={{ width: `${(c.count / maxCount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {customers.length > 8 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-3 flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
        >
          {showAll ? 'แสดงน้อยลง' : `ดูเพิ่มเติม (${customers.length} ลูกค้า)`}
          <ChevronRight className={`w-4 h-4 transition-transform ${showAll ? 'rotate-90' : ''}`} />
        </button>
      )}
    </div>
  );
};

export default CustomerRanking;
