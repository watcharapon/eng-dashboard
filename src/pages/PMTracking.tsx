import { useState, useMemo, useEffect, useCallback } from "react";
import { parsePMData, PMScheduledItem, classifyStatus, PMStatusGroup } from "@/lib/parsePMData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link } from "react-router-dom";
import {
  CheckCircle2, Clock, AlertTriangle, Search, ArrowLeft,
  Users, Wrench, Building2, BarChart3, MessageSquare, X, Filter
} from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from "recharts";

const STATUS_COLORS: Record<PMStatusGroup, string> = {
  'สำเร็จ': 'hsl(142 60% 50%)',
  'เลื่อน': 'hsl(30 90% 56%)',
  'รอดำเนินการ': 'hsl(200 80% 55%)',
  'อื่นๆ': 'hsl(262 60% 58%)',
};

const STATUS_BADGE: Record<PMStatusGroup, string> = {
  'สำเร็จ': 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  'เลื่อน': 'bg-amber-500/15 text-amber-400 border-amber-500/30',
  'รอดำเนินการ': 'bg-sky-500/15 text-sky-400 border-sky-500/30',
  'อื่นๆ': 'bg-purple-500/15 text-purple-400 border-purple-500/30',
};

const TOOLTIP_STYLE = {
  background: 'hsl(222 41% 9%)',
  border: '1px solid hsl(222 25% 16%)',
  borderRadius: '8px',
  color: 'hsl(210 40% 93%)',
};

const PMTracking = () => {
  const [items, setItems] = useState<PMScheduledItem[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [zoneFilter, setZoneFilter] = useState<string>('all');
  const [engineerFilter, setEngineerFilter] = useState<string>('all');
  const [machineFilter, setMachineFilter] = useState<string>('all');
  const [dialogItems, setDialogItems] = useState<PMScheduledItem[] | null>(null);
  const [dialogTitle, setDialogTitle] = useState('');

  useEffect(() => {
    fetch("/data/pm-scheduled.csv")
      .then(r => r.text())
      .then(text => setItems(parsePMData(text)))
      .catch(err => console.error("Failed to load PM data:", err));
  }, []);

  const zones = useMemo(() => [...new Set(items.map(i => i.zone).filter(Boolean))].sort(), [items]);
  const engineers = useMemo(() => [...new Set(items.map(i => i.engineer).filter(Boolean))].sort(), [items]);
  const machines = useMemo(() => [...new Set(items.map(i => i.machineName).filter(Boolean))].sort(), [items]);

  const filtered = useMemo(() => {
    return items.filter(item => {
      if (statusFilter !== 'all' && classifyStatus(item.status) !== statusFilter) return false;
      if (zoneFilter !== 'all' && item.zone !== zoneFilter) return false;
      if (engineerFilter !== 'all' && item.engineer !== engineerFilter) return false;
      if (machineFilter !== 'all' && item.machineName !== machineFilter) return false;
      if (search) {
        const q = search.toLowerCase();
        return [item.customer, item.machineName, item.engineer, item.serialNo, item.serviceOrderNo, item.remark]
          .some(v => v.toLowerCase().includes(q));
      }
      return true;
    });
  }, [items, search, statusFilter, zoneFilter, engineerFilter, machineFilter]);

  const stats = useMemo(() => {
    const groups: Record<PMStatusGroup, number> = { 'สำเร็จ': 0, 'เลื่อน': 0, 'รอดำเนินการ': 0, 'อื่นๆ': 0 };
    items.forEach(i => { groups[classifyStatus(i.status)]++; });
    return groups;
  }, [items]);

  const total = items.length;
  const completionRate = total > 0 ? Math.round((stats['สำเร็จ'] / total) * 100) : 0;

  const pieData = useMemo(() =>
    (Object.entries(stats) as [PMStatusGroup, number][])
      .filter(([_, v]) => v > 0)
      .map(([name, value]) => ({ name, value, fill: STATUS_COLORS[name] })),
    [stats]
  );

  const postponedItems = useMemo(() =>
    items.filter(i => classifyStatus(i.status) === 'เลื่อน'),
    [items]
  );

  const postponedReasons = useMemo(() => {
    const reasons: Record<string, PMScheduledItem[]> = {};
    postponedItems.forEach(i => {
      const reason = i.remark.trim() || 'ไม่ระบุเหตุผล';
      if (!reasons[reason]) reasons[reason] = [];
      reasons[reason].push(i);
    });
    return Object.entries(reasons).sort((a, b) => b[1].length - a[1].length);
  }, [postponedItems]);

  const postponedMachines = useMemo(() => {
    const map: Record<string, { count: number; customers: Set<string>; remarks: Set<string>; items: PMScheduledItem[] }> = {};
    postponedItems.forEach(i => {
      const key = i.machineName || 'ไม่ระบุ';
      if (!map[key]) map[key] = { count: 0, customers: new Set(), remarks: new Set(), items: [] };
      map[key].count++;
      map[key].items.push(i);
      if (i.customer) map[key].customers.add(i.customer);
      if (i.remark.trim()) map[key].remarks.add(i.remark.trim());
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, count: d.count, customers: [...d.customers], remarks: [...d.remarks], items: d.items }))
      .sort((a, b) => b.count - a.count);
  }, [postponedItems]);

  const engineerStats = useMemo(() => {
    const map: Record<string, { total: number; done: number; postponed: number; items: PMScheduledItem[] }> = {};
    items.forEach(i => {
      if (!i.engineer) return;
      if (!map[i.engineer]) map[i.engineer] = { total: 0, done: 0, postponed: 0, items: [] };
      map[i.engineer].total++;
      map[i.engineer].items.push(i);
      const s = classifyStatus(i.status);
      if (s === 'สำเร็จ') map[i.engineer].done++;
      if (s === 'เลื่อน') map[i.engineer].postponed++;
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, ...d, remaining: d.total - d.done }))
      .sort((a, b) => b.total - a.total);
  }, [items]);

  const barData = useMemo(() =>
    engineerStats.map(e => ({
      name: e.name.replace(/^นาย\s*/, '').replace(/^นาง(สาว)?\s*/, ''),
      fullName: e.name,
      สำเร็จ: e.done,
      เลื่อน: e.postponed,
      เหลือ: e.remaining - e.postponed,
    })),
    [engineerStats]
  );

  // Zone breakdown chart
  const zoneData = useMemo(() => {
    const map: Record<string, { done: number; postponed: number; pending: number }> = {};
    items.forEach(i => {
      const z = i.zone || 'ไม่ระบุ';
      if (!map[z]) map[z] = { done: 0, postponed: 0, pending: 0 };
      const s = classifyStatus(i.status);
      if (s === 'สำเร็จ') map[z].done++;
      else if (s === 'เลื่อน') map[z].postponed++;
      else map[z].pending++;
    });
    return Object.entries(map)
      .map(([name, d]) => ({ name, สำเร็จ: d.done, เลื่อน: d.postponed, รอดำเนินการ: d.pending }))
      .sort((a, b) => (b.สำเร็จ + b.เลื่อน + b.รอดำเนินการ) - (a.สำเร็จ + a.เลื่อน + a.รอดำเนินการ));
  }, [items]);

  const clearAllFilters = useCallback(() => {
    setStatusFilter('all');
    setZoneFilter('all');
    setEngineerFilter('all');
    setMachineFilter('all');
    setSearch('');
  }, []);

  const hasActiveFilters = statusFilter !== 'all' || zoneFilter !== 'all' || engineerFilter !== 'all' || machineFilter !== 'all' || search !== '';

  const handleStatCardClick = useCallback((status: PMStatusGroup) => {
    setStatusFilter(prev => prev === status ? 'all' : status);
  }, []);

  const handlePieClick = useCallback((data: any) => {
    if (data?.name) {
      setStatusFilter(prev => prev === data.name ? 'all' : data.name);
    }
  }, []);

  const handleBarClick = useCallback((data: any) => {
    if (data?.fullName) {
      setEngineerFilter(prev => prev === data.fullName ? 'all' : data.fullName);
    }
  }, []);

  const handleZoneBarClick = useCallback((data: any) => {
    if (data?.name) {
      setZoneFilter(prev => prev === data.name ? 'all' : data.name);
    }
  }, []);

  const showDialog = useCallback((title: string, dialogItems: PMScheduledItem[]) => {
    setDialogTitle(title);
    setDialogItems(dialogItems);
  }, []);

  const handleMachineCardClick = useCallback((machine: typeof postponedMachines[0]) => {
    showDialog(`เครื่องที่เลื่อน: ${machine.name}`, machine.items);
  }, [showDialog]);

  const handleReasonClick = useCallback((reason: string, reasonItems: PMScheduledItem[]) => {
    showDialog(`เหตุผล: ${reason}`, reasonItems);
  }, [showDialog]);

  const activeFilterTags = useMemo(() => {
    const tags: { label: string; onClear: () => void }[] = [];
    if (statusFilter !== 'all') tags.push({ label: `สถานะ: ${statusFilter}`, onClear: () => setStatusFilter('all') });
    if (zoneFilter !== 'all') tags.push({ label: `เขต: ${zoneFilter}`, onClear: () => setZoneFilter('all') });
    if (engineerFilter !== 'all') tags.push({ label: `วิศวกร: ${engineerFilter}`, onClear: () => setEngineerFilter('all') });
    if (machineFilter !== 'all') tags.push({ label: `เครื่อง: ${machineFilter}`, onClear: () => setMachineFilter('all') });
    return tags;
  }, [statusFilter, zoneFilter, engineerFilter, machineFilter]);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center gap-3">
            <Link to="/" className="p-2 rounded-lg hover:bg-secondary transition-colors">
              <ArrowLeft className="w-5 h-5 text-muted-foreground" />
            </Link>
            <img src="/favicon.png" alt="Logo" className="w-10 h-10 rounded-lg" />
            <div>
              <h1 className="text-xl font-bold text-foreground">PM Tracking</h1>
              <p className="text-sm text-muted-foreground">ติดตามงาน Preventive Maintenance — มกราคม 2026</p>
            </div>
            {total > 0 && (
              <span className="ml-auto inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-xs font-medium text-primary">
                {total} เครื่อง
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Filters */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 p-4 rounded-xl bg-card border border-border">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <div className="relative flex-1 min-w-[180px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="ค้นหาลูกค้า, เครื่อง, วิศวกร..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 bg-secondary border-border text-sm"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[140px] bg-secondary border-border text-sm">
                <SelectValue placeholder="สถานะ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกสถานะ</SelectItem>
                <SelectItem value="สำเร็จ">สำเร็จ</SelectItem>
                <SelectItem value="เลื่อน">เลื่อน</SelectItem>
                <SelectItem value="รอดำเนินการ">รอดำเนินการ</SelectItem>
              </SelectContent>
            </Select>
            <Select value={zoneFilter} onValueChange={setZoneFilter}>
              <SelectTrigger className="w-[140px] bg-secondary border-border text-sm">
                <SelectValue placeholder="เขต" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกเขต</SelectItem>
                {zones.map(z => <SelectItem key={z} value={z}>{z}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={engineerFilter} onValueChange={setEngineerFilter}>
              <SelectTrigger className="w-[180px] bg-secondary border-border text-sm">
                <SelectValue placeholder="วิศวกร" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกคน</SelectItem>
                {engineers.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={machineFilter} onValueChange={setMachineFilter}>
              <SelectTrigger className="w-[160px] bg-secondary border-border text-sm">
                <SelectValue placeholder="เครื่อง" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกเครื่อง</SelectItem>
                {machines.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <button onClick={clearAllFilters} className="flex items-center gap-1 px-3 py-2 rounded-lg bg-destructive/10 text-destructive text-sm hover:bg-destructive/20 transition-colors">
                <X className="w-3.5 h-3.5" /> ล้างทั้งหมด
              </button>
            )}
          </div>
          {/* Active filter tags */}
          {activeFilterTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {activeFilterTags.map((tag, i) => (
                <button
                  key={i}
                  onClick={tag.onClear}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/30 text-xs text-primary hover:bg-primary/20 transition-colors"
                >
                  {tag.label}
                  <X className="w-3 h-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Interactive Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {([
            { key: 'all' as const, label: 'ทั้งหมด', icon: BarChart3, value: total, sub: `${filtered.length} ที่แสดง`, color: undefined },
            { key: 'สำเร็จ' as PMStatusGroup, label: 'สำเร็จ', icon: CheckCircle2, value: stats['สำเร็จ'], sub: `${completionRate}%`, color: STATUS_COLORS['สำเร็จ'] },
            { key: 'เลื่อน' as PMStatusGroup, label: 'เลื่อน', icon: Clock, value: stats['เลื่อน'], sub: `${postponedMachines.length} รุ่นเครื่อง`, color: STATUS_COLORS['เลื่อน'] },
            { key: 'รอดำเนินการ' as PMStatusGroup, label: 'รอดำเนินการ', icon: AlertTriangle, value: stats['รอดำเนินการ'], sub: '', color: STATUS_COLORS['รอดำเนินการ'] },
          ]).map(card => {
            const Icon = card.icon;
            const isActive = statusFilter === card.key || (card.key === 'all' && statusFilter === 'all');
            return (
              <div
                key={card.key}
                onClick={() => card.key === 'all' ? setStatusFilter('all') : handleStatCardClick(card.key as PMStatusGroup)}
                className={`stat-card cursor-pointer transition-all duration-200 ${isActive ? 'ring-2 ring-primary/40 scale-[1.02]' : 'hover:scale-[1.01]'}`}
              >
                <div className="flex items-center gap-2 text-xs mb-2" style={card.color ? { color: card.color } : undefined}>
                  <Icon className={`w-4 h-4 ${!card.color ? 'text-muted-foreground' : ''}`} />
                  <span className={!card.color ? 'text-muted-foreground' : ''}>{card.label}</span>
                </div>
                <p className="text-2xl font-bold" style={card.color ? { color: card.color } : undefined}>
                  <span className={!card.color ? 'text-foreground' : ''}>{card.value}</span>
                </p>
                {card.sub && <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>}
              </div>
            );
          })}
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Interactive Pie Chart */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                สัดส่วนสถานะ PM <span className="text-xs opacity-60">(คลิกเพื่อกรอง)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={95}
                      dataKey="value"
                      stroke="hsl(222 41% 9%)"
                      strokeWidth={2}
                      label={({ name, value, percent }) => `${name} ${value} (${(percent * 100).toFixed(0)}%)`}
                      onClick={handlePieClick}
                      className="cursor-pointer"
                    >
                      {pieData.map((entry, i) => (
                        <Cell
                          key={i}
                          fill={entry.fill}
                          opacity={statusFilter === 'all' || statusFilter === entry.name ? 1 : 0.3}
                          className="cursor-pointer transition-opacity"
                        />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Postponed Reasons - clickable */}
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <MessageSquare className="w-4 h-4" /> เหตุผลที่เลื่อน ({stats['เลื่อน']} รายการ)
                <span className="text-xs opacity-60">(คลิกดูรายละเอียด)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[260px]">
                {postponedReasons.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-8">ไม่มีงานเลื่อน</p>
                ) : (
                  <div className="space-y-2">
                    {postponedReasons.map(([reason, reasonItems], i) => (
                      <div
                        key={i}
                        onClick={() => handleReasonClick(reason, reasonItems)}
                        className="flex items-start gap-3 p-2.5 rounded-lg bg-secondary/50 cursor-pointer hover:bg-secondary/80 transition-colors group"
                      >
                        <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold shrink-0 group-hover:scale-110 transition-transform">
                          {reasonItems.length}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground leading-relaxed">{reason}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {[...new Set(reasonItems.map(r => r.machineName))].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <Search className="w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity mt-1" />
                      </div>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>

        {/* Engineer Breakdown - clickable */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Users className="w-4 h-4" /> สถานะ PM รายวิศวกร
              <span className="text-xs opacity-60">(คลิกแท่งเพื่อกรอง)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData} layout="vertical" margin={{ left: 100, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 25% 16%)" />
                  <XAxis type="number" tick={{ fill: 'hsl(215 20% 55%)', fontSize: 12 }} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tick={{ fill: 'hsl(210 40% 85%)', fontSize: 12 }}
                    width={95}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(215 20% 55%)' }} />
                  <Bar dataKey="สำเร็จ" stackId="a" fill={STATUS_COLORS['สำเร็จ']} onClick={handleBarClick} className="cursor-pointer" />
                  <Bar dataKey="เลื่อน" stackId="a" fill={STATUS_COLORS['เลื่อน']} onClick={handleBarClick} className="cursor-pointer" />
                  <Bar dataKey="เหลือ" stackId="a" fill={STATUS_COLORS['รอดำเนินการ']} radius={[0, 4, 4, 0]} onClick={handleBarClick} className="cursor-pointer" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Zone Breakdown */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Building2 className="w-4 h-4" /> สถานะ PM รายเขต
              <span className="text-xs opacity-60">(คลิกเพื่อกรอง)</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={zoneData} margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 25% 16%)" />
                  <XAxis dataKey="name" tick={{ fill: 'hsl(210 40% 85%)', fontSize: 12 }} />
                  <YAxis tick={{ fill: 'hsl(215 20% 55%)', fontSize: 12 }} />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Legend wrapperStyle={{ fontSize: 12, color: 'hsl(215 20% 55%)' }} />
                  <Bar dataKey="สำเร็จ" stackId="a" fill={STATUS_COLORS['สำเร็จ']} onClick={handleZoneBarClick} className="cursor-pointer" />
                  <Bar dataKey="เลื่อน" stackId="a" fill={STATUS_COLORS['เลื่อน']} onClick={handleZoneBarClick} className="cursor-pointer" />
                  <Bar dataKey="รอดำเนินการ" stackId="a" fill={STATUS_COLORS['รอดำเนินการ']} radius={[4, 4, 0, 0]} onClick={handleZoneBarClick} className="cursor-pointer" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Postponed Machines - clickable cards */}
        {postponedMachines.length > 0 && (
          <Card className="bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Wrench className="w-4 h-4" /> เครื่องที่ถูกเลื่อน ({postponedItems.length} เครื่อง, {postponedMachines.length} รุ่น)
                <span className="text-xs opacity-60">(คลิกดูรายละเอียด)</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {postponedMachines.map((m, i) => (
                  <div
                    key={i}
                    onClick={() => handleMachineCardClick(m)}
                    className="p-3 rounded-lg bg-secondary/50 border border-amber-500/10 space-y-2 cursor-pointer hover:bg-secondary/80 hover:border-amber-500/30 transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground text-sm group-hover:text-amber-400 transition-colors">{m.name}</span>
                      <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 text-xs font-bold border border-amber-500/30">
                        {m.count}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {m.customers.slice(0, 3).map((c, j) => (
                        <p key={j} className="text-xs text-muted-foreground flex items-center gap-1.5 truncate">
                          <Building2 className="w-3 h-3 shrink-0" /> {c}
                        </p>
                      ))}
                      {m.customers.length > 3 && (
                        <p className="text-xs text-muted-foreground">+{m.customers.length - 3} อื่นๆ</p>
                      )}
                    </div>
                    {m.remarks.length > 0 && (
                      <div className="pt-1 border-t border-border/50">
                        <p className="text-xs text-amber-400/80 italic truncate">"{m.remarks[0]}"</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Data Table */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center justify-between">
              <span>รายการ PM ({filtered.length} จาก {total})</span>
              {hasActiveFilters && (
                <span className="text-xs text-primary">กรองอยู่</span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <ScrollArea className="h-[500px]">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-card z-10">
                    <tr className="border-b border-border text-muted-foreground text-xs">
                      <th className="text-left p-3">ลูกค้า</th>
                      <th className="text-left p-3">เครื่อง</th>
                      <th className="text-left p-3">Serial</th>
                      <th className="text-left p-3">วิศวกร</th>
                      <th className="text-left p-3">วันที่</th>
                      <th className="text-left p-3">เขต</th>
                      <th className="text-left p-3">สถานะ</th>
                      <th className="text-left p-3">หมายเหตุ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item, i) => {
                      const statusGroup = classifyStatus(item.status);
                      return (
                        <tr key={i} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                          <td className="p-3 max-w-[200px] truncate text-foreground">{item.customer}</td>
                          <td
                            className="p-3 text-foreground cursor-pointer hover:text-primary transition-colors"
                            onClick={() => setMachineFilter(prev => prev === item.machineName ? 'all' : item.machineName)}
                          >
                            {item.machineName} {item.model && <span className="text-muted-foreground text-xs">({item.model})</span>}
                          </td>
                          <td className="p-3 font-mono text-xs text-muted-foreground">{item.serialNo}</td>
                          <td
                            className="p-3 text-foreground whitespace-nowrap cursor-pointer hover:text-primary transition-colors"
                            onClick={() => setEngineerFilter(prev => prev === item.engineer ? 'all' : item.engineer)}
                          >
                            {item.engineer}
                          </td>
                          <td className="p-3 text-muted-foreground whitespace-nowrap">{item.orderDate}</td>
                          <td
                            className="p-3 text-muted-foreground cursor-pointer hover:text-primary transition-colors"
                            onClick={() => setZoneFilter(prev => prev === item.zone ? 'all' : item.zone)}
                          >
                            {item.zone}
                          </td>
                          <td className="p-3">
                            <span
                              className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border cursor-pointer hover:opacity-80 transition-opacity ${STATUS_BADGE[statusGroup]}`}
                              onClick={() => setStatusFilter(prev => prev === statusGroup ? 'all' : statusGroup)}
                            >
                              {statusGroup}
                            </span>
                          </td>
                          <td className="p-3 max-w-[200px] text-xs text-muted-foreground">{item.remark}</td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-muted-foreground">
                          ไม่พบข้อมูลที่ตรงกับฟิลเตอร์
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        <footer className="text-center text-xs text-muted-foreground py-6 border-t border-border">
          PM Tracking — Preventive Maintenance January 2026
        </footer>
      </main>

      {/* Detail Dialog */}
      <Dialog open={dialogItems !== null} onOpenChange={(open) => !open && setDialogItems(null)}>
        <DialogContent className="max-w-2xl bg-card border-border max-h-[80vh]">
          <DialogHeader>
            <DialogTitle className="text-foreground">{dialogTitle}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh]">
            {dialogItems && (
              <div className="space-y-2">
                {dialogItems.map((item, i) => {
                  const statusGroup = classifyStatus(item.status);
                  return (
                    <div key={i} className="p-3 rounded-lg bg-secondary/50 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-foreground text-sm truncate">{item.customer}</span>
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium border shrink-0 ${STATUS_BADGE[statusGroup]}`}>
                          {statusGroup}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><Wrench className="w-3 h-3" /> {item.machineName} {item.model && `(${item.model})`}</span>
                        <span>S/N: {item.serialNo}</span>
                        <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {item.engineer}</span>
                        <span>{item.zone}</span>
                      </div>
                      {item.remark && (
                        <p className="text-xs text-amber-400/80 italic mt-1">"{item.remark}"</p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PMTracking;
