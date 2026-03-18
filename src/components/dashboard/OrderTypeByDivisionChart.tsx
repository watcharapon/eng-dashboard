import { useMemo } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from "recharts";

interface OrderTypeByDivisionChartProps {
  orders: ServiceOrder[];
}

const COLORS: Record<string, string> = {
  "Repair": "hsl(340, 75%, 55%)",
  "PM": "hsl(174, 72%, 46%)",
  "Service Call": "hsl(30, 90%, 56%)",
  "Other": "hsl(262, 60%, 58%)",
  "Installation": "hsl(142, 60%, 50%)",
  "Return/Exchange": "hsl(200, 80%, 55%)",
  "Job Follow up": "hsl(50, 80%, 50%)",
};

const OrderTypeByDivisionChart = ({ orders }: OrderTypeByDivisionChartProps) => {
  const { data, orderTypes } = useMemo(() => {
    const divisionMap: Record<string, Record<string, number>> = {};
    const allTypes = new Set<string>();

    orders.forEach(o => {
      const div = o.division.replace('Service Engineer - ', '');
      if (!divisionMap[div]) divisionMap[div] = {};
      divisionMap[div][o.orderType] = (divisionMap[div][o.orderType] || 0) + 1;
      allTypes.add(o.orderType);
    });

    const data = Object.entries(divisionMap).map(([name, types]) => ({
      name,
      ...types,
    }));

    return { data, orderTypes: [...allTypes].sort() };
  }, [orders]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground mb-1">{label}</p>
          {payload.map((p: any) => (
            <div key={p.dataKey} className="flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.fill }} />
              <span className="text-muted-foreground">{p.dataKey}:</span>
              <span className="text-foreground font-medium">{p.value}</span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="chart-container">
      <h3 className="text-base font-semibold text-foreground mb-4">ประเภทงาน แยกตามแผนก</h3>
      <div className="h-[300px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 25%, 16%)" />
            <XAxis dataKey="name" tick={{ fill: 'hsl(210, 40%, 85%)', fontSize: 12 }} />
            <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 12 }} />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'hsl(222, 30%, 14%)' }} />
            <Legend
              wrapperStyle={{ fontSize: '11px' }}
              formatter={(value: string) => (
                <span className="text-muted-foreground">{value}</span>
              )}
            />
            {orderTypes.map(type => (
              <Bar
                key={type}
                dataKey={type}
                fill={COLORS[type] || "hsl(215, 20%, 55%)"}
                stackId="a"
                radius={orderTypes.indexOf(type) === orderTypes.length - 1 ? [4, 4, 0, 0] : undefined}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default OrderTypeByDivisionChart;
