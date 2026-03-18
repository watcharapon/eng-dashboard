import { useMemo } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts";

interface OrderTypeChartProps {
  orders: ServiceOrder[];
}

const COLORS = [
  "hsl(174, 72%, 46%)",
  "hsl(30, 90%, 56%)",
  "hsl(262, 60%, 58%)",
  "hsl(340, 75%, 55%)",
  "hsl(142, 60%, 50%)",
  "hsl(200, 80%, 55%)",
  "hsl(50, 80%, 50%)",
];

const OrderTypeChart = ({ orders }: OrderTypeChartProps) => {
  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach(o => {
      counts[o.orderType] = (counts[o.orderType] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [orders]);

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0];
      const percentage = ((item.value / orders.length) * 100).toFixed(1);
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground">{item.name}</p>
          <p className="text-sm text-muted-foreground">
            {item.value} งาน ({percentage}%)
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="chart-container">
      <h3 className="text-base font-semibold text-foreground mb-4">สัดส่วนประเภทงาน</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={65}
              outerRadius={110}
              paddingAngle={3}
              dataKey="value"
              stroke="none"
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: '12px' }}
              formatter={(value: string) => (
                <span className="text-muted-foreground">{value}</span>
              )}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default OrderTypeChart;
