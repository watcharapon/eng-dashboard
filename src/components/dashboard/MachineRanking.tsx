import { useMemo, useState } from "react";
import { ServiceOrder } from "@/lib/parseServiceData";
import { Cpu, ChevronRight, X } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface MachineRankingProps {
  orders: ServiceOrder[];
}

const MachineRanking = ({ orders }: MachineRankingProps) => {
  const [showAll, setShowAll] = useState(false);
  const [selectedMachine, setSelectedMachine] = useState<string | null>(null);

  const machines = useMemo(() => {
    const counts: Record<string, { count: number; types: Record<string, number>; customers: Set<string> }> = {};

    orders.forEach(o => {
      if (!o.machineName) return;
      if (!counts[o.machineName]) {
        counts[o.machineName] = { count: 0, types: {}, customers: new Set() };
      }
      counts[o.machineName].count++;
      counts[o.machineName].types[o.orderType] = (counts[o.machineName].types[o.orderType] || 0) + 1;
      counts[o.machineName].customers.add(o.customerName);
    });

    return Object.entries(counts)
      .map(([name, data]) => ({
        name,
        count: data.count,
        types: data.types,
        customerCount: data.customers.size,
        customers: [...data.customers],
      }))
      .sort((a, b) => b.count - a.count);
  }, [orders]);

  const selectedDetail = useMemo(() => {
    if (!selectedMachine) return null;
    const machineOrders = orders.filter(o => o.machineName === selectedMachine);
    const byCustomer: Record<string, { count: number; orders: ServiceOrder[] }> = {};
    const byType: Record<string, number> = {};
    const byWorker: Record<string, number> = {};
    const byDivision: Record<string, number> = {};
    const byRegion: Record<string, number> = {};
    const serialNumbers = new Set<string>();
    const machineIds = new Set<string>();

    machineOrders.forEach(o => {
      if (!byCustomer[o.customerName]) byCustomer[o.customerName] = { count: 0, orders: [] };
      byCustomer[o.customerName].count++;
      byCustomer[o.customerName].orders.push(o);
      byType[o.orderType] = (byType[o.orderType] || 0) + 1;
      byWorker[o.workerName] = (byWorker[o.workerName] || 0) + 1;
      if (o.division) byDivision[o.division] = (byDivision[o.division] || 0) + 1;
      if (o.region) byRegion[o.region] = (byRegion[o.region] || 0) + 1;
      if (o.serialName) serialNumbers.add(o.serialName);
      if (o.machine) machineIds.add(o.machine);
    });

    return {
      total: machineOrders.length,
      customers: Object.entries(byCustomer).sort((a, b) => b[1].count - a[1].count),
      types: Object.entries(byType).sort((a, b) => b[1] - a[1]),
      workers: Object.entries(byWorker).sort((a, b) => b[1] - a[1]),
      divisions: Object.entries(byDivision).sort((a, b) => b[1] - a[1]),
      regions: Object.entries(byRegion).sort((a, b) => b[1] - a[1]),
      serialNumbers: [...serialNumbers].sort(),
      machineIds: [...machineIds].sort(),
      orders: machineOrders.sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime()),
    };
  }, [selectedMachine, orders]);

  const displayed = showAll ? machines.slice(0, 20) : machines.slice(0, 8);

  const getRankColor = (i: number) => {
    if (i === 0) return "text-accent";
    if (i === 1) return "text-slate-300";
    if (i === 2) return "text-orange-400";
    return "text-muted-foreground";
  };

  return (
    <div className="chart-container">
      <div className="flex items-center gap-2 mb-4">
        <Cpu className="w-5 h-5 text-chart-6" />
        <h3 className="text-base font-semibold text-foreground">เครื่องจักรที่ได้รับบริการมากที่สุด</h3>
      </div>

      <div className="space-y-1">
        <div className="grid grid-cols-[2rem_1fr_4rem_4rem] gap-2 text-xs text-muted-foreground pb-2 border-b border-border">
          <span>#</span>
          <span>เครื่องจักร</span>
          <span className="text-right">ลูกค้า</span>
          <span className="text-right">จำนวน</span>
        </div>
        {displayed.map((m, i) => (
          <div
            key={m.name}
            onClick={() => setSelectedMachine(m.name)}
            className="grid grid-cols-[2rem_1fr_4rem_4rem] gap-2 items-center py-2 hover:bg-secondary/50 rounded-lg px-1 transition-colors animate-slide-in cursor-pointer"
            style={{ animationDelay: `${i * 40}ms` }}
          >
            <span className={`text-sm font-mono font-bold ${getRankColor(i)}`}>{i + 1}</span>
            <div className="min-w-0">
              <p className="text-sm text-foreground truncate">{m.name}</p>
              <div className="flex gap-1 mt-0.5 flex-wrap">
                {Object.entries(m.types).slice(0, 3).map(([type, count]) => (
                  <span key={type} className="text-[10px] px-1.5 py-0.5 rounded bg-secondary text-muted-foreground">
                    {type}: {count}
                  </span>
                ))}
              </div>
            </div>
            <span className="text-sm text-muted-foreground text-right font-mono">{m.customerCount}</span>
            <span className="text-sm font-mono font-semibold text-primary text-right">{m.count}</span>
          </div>
        ))}
      </div>

      {machines.length > 8 && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-3 flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors"
        >
          {showAll ? 'แสดงน้อยลง' : `ดูเพิ่มเติม (${machines.length} เครื่อง)`}
          <ChevronRight className={`w-4 h-4 transition-transform ${showAll ? 'rotate-90' : ''}`} />
        </button>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selectedMachine} onOpenChange={(open) => !open && setSelectedMachine(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <Cpu className="w-4 h-4 text-primary" />
              {selectedMachine}
            </DialogTitle>
          </DialogHeader>

          {selectedDetail && (
            <div className="space-y-4">
              {/* Compact summary row */}
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-full bg-primary/10 text-primary font-medium">{selectedDetail.total} งาน</span>
                <span className="px-2.5 py-1 rounded-full bg-accent/10 text-accent font-medium">{selectedDetail.customers.length} ลูกค้า</span>
                <span className="px-2.5 py-1 rounded-full bg-chart-3/10 text-chart-3 font-medium">{selectedDetail.workers.length} วิศวกร</span>
                <span className="px-2.5 py-1 rounded-full bg-chart-5/10 text-chart-5 font-medium">{selectedDetail.serialNumbers.length} S/N</span>
                {selectedDetail.divisions.map(([div, count]) => (
                  <span key={div} className="px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">{div}: {count}</span>
                ))}
                {selectedDetail.regions.map(([region, count]) => (
                  <span key={region} className="px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">{region}: {count}</span>
                ))}
                {selectedDetail.types.map(([type, count]) => (
                  <span key={type} className="px-2.5 py-1 rounded-full bg-secondary text-muted-foreground">{type}: {count}</span>
                ))}
              </div>

              {/* Order Table - clean & complete */}
              <div className="border border-border rounded-lg overflow-x-auto">
                <table className="w-full text-xs min-w-[640px]">
                  <thead className="bg-secondary/50">
                    <tr>
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">วันที่</th>
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">ประเภท</th>
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">ลูกค้า</th>
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">วิศวกร</th>
                      <th className="text-left px-3 py-2 text-muted-foreground font-medium">S/N</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedDetail.orders.map((o, idx) => (
                      <tr key={idx} className="border-t border-border hover:bg-secondary/30">
                        <td className="px-3 py-1.5 text-muted-foreground font-mono whitespace-nowrap">{o.orderDateStr}</td>
                        <td className="px-3 py-1.5">
                          <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary whitespace-nowrap">{o.orderType}</span>
                        </td>
                        <td className="px-3 py-1.5 text-foreground truncate max-w-[160px]">{o.customerName}</td>
                        <td className="px-3 py-1.5 text-foreground whitespace-nowrap">{o.workerName}</td>
                        <td className="px-3 py-1.5 text-chart-5 font-mono">{o.serialName}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MachineRanking;
