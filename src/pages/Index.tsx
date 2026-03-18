import { useState, useMemo, useCallback, useEffect } from "react";
import { filterOrders, FilterState, parseServiceData } from "@/lib/parseServiceData";
import StatCards from "@/components/dashboard/StatCards";
import DashboardFilters from "@/components/dashboard/DashboardFilters";
import OrderTypeChart from "@/components/dashboard/OrderTypeChart";
import DivisionChart from "@/components/dashboard/DivisionChart";
import TimelineChart from "@/components/dashboard/TimelineChart";
import TopPerformers from "@/components/dashboard/TopPerformers";
import MachineRanking from "@/components/dashboard/MachineRanking";
import CustomerRanking from "@/components/dashboard/CustomerRanking";
import RegionChart from "@/components/dashboard/RegionChart";
import OrderTypeByDivisionChart from "@/components/dashboard/OrderTypeByDivisionChart";
import FileUpload, { UploadedFile } from "@/components/dashboard/FileUpload";
import FileSelector from "@/components/dashboard/FileSelector";
import { Activity, UploadCloud } from "lucide-react";
import { toast } from "sonner";

const DEFAULT_CSV_PATH = "/data/default-data.csv";

const Index = () => {
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>({
    orderType: 'all',
    division: 'all',
    region: 'all',
    worker: 'all',
    search: '',
    dateRange: { start: null, end: null },
  });

  // Auto-load default CSV on mount
  useEffect(() => {
    fetch(DEFAULT_CSV_PATH)
      .then(res => res.text())
      .then(text => {
        const orders = parseServiceData(text);
        if (orders.length > 0) {
          const defaultFile: UploadedFile = {
            id: "default-file",
            name: "ข้อมูลงานทั้งหมด_2026_รวม_3.csv",
            orders,
            uploadedAt: new Date(),
          };
          setFiles(prev => prev.length === 0 ? [defaultFile] : prev);
          setActiveFileId(prev => prev === null ? "default-file" : prev);
        }
      })
      .catch(err => console.error("Failed to load default data:", err));
  }, []);

  const activeFile = useMemo(() => files.find(f => f.id === activeFileId) || null, [files, activeFileId]);
  const allOrders = activeFile?.orders || [];

  const filteredOrders = useMemo(() => filterOrders(allOrders, filters), [allOrders, filters]);

  const handleFiltersChange = useCallback((newFilters: FilterState) => {
    setFilters(newFilters);
  }, []);

  const handleFileLoaded = useCallback((file: UploadedFile) => {
    setFiles(prev => {
      const existing = prev.findIndex(f => f.name === file.name);
      if (existing !== -1) {
        const updated = [...prev];
        updated[existing] = file;
        return updated;
      }
      return [...prev, file];
    });
    setActiveFileId(file.id);
    setFilters({ orderType: 'all', division: 'all', region: 'all', worker: 'all', search: '', dateRange: { start: null, end: null } });
  }, []);

  const handleFileSelect = useCallback((id: string) => {
    setActiveFileId(id);
    setFilters({ orderType: 'all', division: 'all', region: 'all', worker: 'all', search: '', dateRange: { start: null, end: null } });
  }, []);

  const handleFileDelete = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id));
    if (activeFileId === id) {
      const remaining = files.filter(f => f.id !== id);
      setActiveFileId(remaining.length > 0 ? remaining[0].id : null);
      setFilters({ orderType: 'all', division: 'all', region: 'all', worker: 'all', search: '', dateRange: { start: null, end: null } });
    }
    toast.success("ลบไฟล์สำเร็จ");
  }, [activeFileId, files]);

  const hasData = activeFile && allOrders.length > 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src="/favicon.png" alt="Logo" className="w-10 h-10 rounded-lg" />
              <div>
                <h1 className="text-xl font-bold text-foreground">
                  Service Engineer Dashboard
                </h1>
                <p className="text-sm text-muted-foreground">
                  ข้อมูลงานทีมวิศวกรบริการ
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              {files.length > 0 && (
                <FileSelector
                  files={files}
                  activeFileId={activeFileId || ""}
                  onSelect={handleFileSelect}
                  onDelete={handleFileDelete}
                />
              )}
              <FileUpload onFileLoaded={handleFileLoaded} />
              {hasData && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-xs font-medium text-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  {allOrders.length} รายการ
                </span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {!hasData ? (
          /* Empty State */
          <div className="flex flex-col items-center justify-center py-32 gap-6">
            <div className="p-6 rounded-2xl bg-primary/5 border border-dashed border-primary/20">
              <UploadCloud className="w-16 h-16 text-primary/40" />
            </div>
            <div className="text-center space-y-2">
              <h2 className="text-xl font-semibold text-foreground">ยังไม่มีข้อมูล</h2>
              <p className="text-muted-foreground text-sm max-w-md">
                อัปโหลดไฟล์ CSV ข้อมูลงานบริการเพื่อเริ่มดู Dashboard สถิติและกราฟวิเคราะห์
              </p>
            </div>
            <FileUpload onFileLoaded={handleFileLoaded} />
          </div>
        ) : (
          <>
            {/* Filters */}
            <DashboardFilters
              orders={allOrders}
              filters={filters}
              onFiltersChange={handleFiltersChange}
            />

            {/* Stat Cards */}
            <StatCards orders={filteredOrders} totalOrders={allOrders.length} />

            {/* Charts Row 1 */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <OrderTypeChart orders={filteredOrders} />
              <DivisionChart orders={filteredOrders} />
              <RegionChart orders={filteredOrders} />
            </div>

            {/* Timeline */}
            <TimelineChart orders={filteredOrders} />

            {/* Stacked Bar */}
            <OrderTypeByDivisionChart orders={filteredOrders} />

            {/* Rankings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <TopPerformers orders={filteredOrders} />
              <CustomerRanking orders={filteredOrders} />
            </div>

            {/* Machine Ranking */}
            <MachineRanking orders={filteredOrders} />

            {/* Footer */}
            <footer className="text-center text-xs text-muted-foreground py-6 border-t border-border">
              Service Engineer Dashboard — {activeFile?.name}
            </footer>
          </>
        )}
      </main>
    </div>
  );
};

export default Index;
