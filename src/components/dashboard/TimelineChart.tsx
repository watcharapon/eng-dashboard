import { useMemo, useState } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TimelineChartProps {
  orders: ServiceOrder[];
}

interface DayData {
  date: string;
  displayDate: string;
  count: number;
}

const TimelineChart = ({ orders }: TimelineChartProps) => {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const data = useMemo(() => {
    const counts: Record<string, number> = {};
    orders.forEach(o => {
      const dateKey = format(o.orderDate, 'yyyy-MM-dd');
      counts[dateKey] = (counts[dateKey] || 0) + 1;
    });

    return Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({
        date,
        displayDate: format(new Date(date), 'd/M'),
        count,
      }));
  }, [orders]);

  const selectedOrders = useMemo(() => {
    if (!selectedDay) return [];
    return orders.filter(o => format(o.orderDate, 'yyyy-MM-dd') === selectedDay);
  }, [orders, selectedDay]);

  const summary = useMemo(() => {
    if (!selectedOrders.length) return null;
    const countBy = (key: keyof ServiceOrder) => {
      const map: Record<string, number> = {};
      selectedOrders.forEach(o => {
        const v = String(o[key]);
        map[v] = (map[v] || 0) + 1;
      });
      return Object.entries(map).sort((a, b) => b[1] - a[1]);
    };
    return {
      customers: countBy('customerName'),
      workers: countBy('workerName'),
      orderTypes: countBy('orderType'),
      machines: countBy('machineName'),
    };
  }, [selectedOrders]);

  const handleClick = (data: any) => {
    if (data?.activePayload?.[0]?.payload) {
      setSelectedDay(data.activePayload[0].payload.date);
    }
  };

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-medium text-foreground">{item.date}</p>
          <p className="text-sm text-primary">{item.count} งาน</p>
          <p className="text-xs text-muted-foreground mt-1">คลิกเพื่อดูรายละเอียด</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="chart-container">
      <h3 className="text-base font-semibold text-foreground mb-4">จำนวนงานรายวัน</h3>
      <div className="h-[300px] cursor-pointer">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: -10, bottom: 0 }} onClick={handleClick}>
            <defs>
              <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(174, 72%, 46%)" stopOpacity={0.3} />
                <stop offset="95%" stopColor="hsl(174, 72%, 46%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(222, 25%, 16%)" />
            <XAxis
              dataKey="displayDate"
              tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 11 }}
              interval="preserveStartEnd"
            />
            <YAxis tick={{ fill: 'hsl(215, 20%, 55%)', fontSize: 11 }} />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="count"
              stroke="hsl(174, 72%, 46%)"
              strokeWidth={2}
              fill="url(#colorCount)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Day Detail Dialog */}
      <Dialog open={!!selectedDay} onOpenChange={(open) => !open && setSelectedDay(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="text-foreground">
              รายละเอียดงานวันที่{" "}
              {selectedDay && format(new Date(selectedDay), 'd MMMM yyyy', { locale: th })}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({selectedOrders.length} งาน)
              </span>
            </DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {summary && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                {([
                  ['ลูกค้า', summary.customers],
                  ['วิศวกร', summary.workers],
                  ['ประเภทงาน', summary.orderTypes],
                  ['เครื่อง', summary.machines],
                ] as [string, [string, number][]][]).map(([label, items]) => (
                  <div key={label} className="p-3 rounded-lg bg-secondary/50 border border-border">
                    <p className="text-xs font-semibold text-muted-foreground mb-2">{label} ({items.length})</p>
                    <div className="space-y-1">
                      {items.map(([name, count]) => (
                        <div key={name} className="flex justify-between items-center text-sm">
                          <span className="text-foreground truncate mr-2">{name}</span>
                          <span className="text-xs font-medium text-primary shrink-0">{count}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs font-semibold text-muted-foreground mb-2">รายการงานทั้งหมด</p>
            <div className="space-y-2">
              {selectedOrders.map((order, i) => (
                <div
                  key={order.orderNo + i}
                  className="flex flex-col gap-1 p-3 rounded-lg bg-secondary/50 border border-border"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-foreground">{order.orderNo}</span>
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/30">
                      {order.orderType}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{order.customerName}</p>
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span>ช่าง: {order.workerName}</span>
                    <span>•</span>
                    <span>{order.machineName}</span>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TimelineChart;
