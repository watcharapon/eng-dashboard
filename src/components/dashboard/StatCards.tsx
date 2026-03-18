import { useMemo } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { ClipboardList, Users, Wrench, Building2 } from "lucide-react";

interface StatCardsProps {
  orders: ServiceOrder[];
  totalOrders: number;
}

const StatCards = ({ orders, totalOrders }: StatCardsProps) => {
  const stats = useMemo(() => {
    const uniqueCustomers = new Set(orders.map(o => o.customer)).size;
    const uniqueWorkers = new Set(orders.map(o => o.worker)).size;
    const uniqueMachines = new Set(orders.map(o => o.machine).filter(Boolean)).size;

    return [
      {
        label: "จำนวนงานทั้งหมด",
        value: orders.length,
        total: totalOrders,
        icon: ClipboardList,
        color: "primary" as const,
      },
      {
        label: "ลูกค้า",
        value: uniqueCustomers,
        icon: Building2,
        color: "accent" as const,
      },
      {
        label: "วิศวกร",
        value: uniqueWorkers,
        icon: Users,
        color: "chart3" as const,
      },
      {
        label: "เครื่องจักร",
        value: uniqueMachines,
        icon: Wrench,
        color: "chart5" as const,
      },
    ];
  }, [orders, totalOrders]);

  const colorMap = {
    primary: { text: "text-primary", bg: "bg-primary/10", border: "border-primary/20" },
    accent: { text: "text-accent", bg: "bg-accent/10", border: "border-accent/20" },
    chart3: { text: "text-chart-3", bg: "bg-chart-3/10", border: "border-chart-3/20" },
    chart5: { text: "text-chart-5", bg: "bg-chart-5/10", border: "border-chart-5/20" },
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, i) => {
        const colors = colorMap[stat.color];
        const Icon = stat.icon;
        return (
          <div
            key={stat.label}
            className="stat-card animate-fade-in"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground mb-1">{stat.label}</p>
                <p className={`text-3xl font-bold ${colors.text} glow-text font-mono`}>
                  {stat.value.toLocaleString()}
                </p>
                {stat.total && stat.total !== stat.value && (
                  <p className="text-xs text-muted-foreground mt-1">
                    จากทั้งหมด {stat.total.toLocaleString()}
                  </p>
                )}
              </div>
              <div className={`p-2.5 rounded-lg ${colors.bg} ${colors.border} border`}>
                <Icon className={`w-5 h-5 ${colors.text}`} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default StatCards;
