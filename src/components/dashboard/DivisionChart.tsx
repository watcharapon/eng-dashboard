import { useMemo } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface DivisionChartProps {
  orders: ServiceOrder[];
}

const DivisionChart = ({ orders }: DivisionChartProps) => {
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach(o => {
      const short = o.division.replace('Service Engineer - ', '');
      counts[short] = (counts[short] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [orders]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground">{label}</p>
          <p className="text-sm text-primary">{payload[0].value} งาน</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="chart-container">
      <h3 className="text-base font-semibold text-foreground mb-4">งานแยกตามแผนก (Division)</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 8 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 25%, 16%)" horizontal={false} />
            <XAxis type="number" tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} />
            <YAxis
              type="category"
              dataKey="name"
              tick={{ fill: 'hsl(210, 40%, 85%)', fontSize: 12 }}
              width={50}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(222, 30%, 14%)' }} />
            <Bar dataKey="value" fill="hsl(174, 72%, 46%)" radius={[0, 6, 6, 0]} barSize={28} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DivisionChart;
