import { useState, useMemo, useCallback } from "react";
import { ServiceOrder, FilterState } from "@/lib/parseServiceData";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Filter, X, CalendarIcon, Search } from "lucide-react";
import { format } from "date-fns";
import { th } from "date-fns/locale";
import { cn } from "@/lib/utils";
interface DashboardFiltersProps {
  orders: ServiceOrder[];
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
}

const DashboardFilters = ({ orders, filters, onFiltersChange }: DashboardFiltersProps) => {
  const orderTypes = useMemo(() => {
    const types = [...new Set(orders.map(o => o.orderType))].filter(Boolean).sort();
    return types;
  }, [orders]);

  const divisions = useMemo(() => {
    const divs = [...new Set(orders.map(o => o.division))].filter(Boolean).sort();
    return divs;
  }, [orders]);

  const workers = useMemo(() => {
    const ws = [...new Set(orders.map(o => o.worker))].filter(Boolean).sort();
    return ws;
  }, [orders]);

  const regions = useMemo(() => {
    const rs = [...new Set(orders.map(o => o.region))].filter(Boolean).sort();
    return rs;
  }, [orders]);

  const hasActiveFilters = filters.orderType !== 'all' || filters.division !== 'all' || filters.region !== 'all' || filters.worker !== 'all' || filters.search !== '' || filters.dateRange.start !== null;

  const clearFilters = useCallback(() => {
    onFiltersChange({
      orderType: 'all',
      division: 'all',
      region: 'all',
      worker: 'all',
      search: '',
      dateRange: { start: null, end: null },
    });
  }, [onFiltersChange]);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Filter className="w-4 h-4" />
        <span className="text-sm font-medium">ฟิลเตอร์:</span>
      </div>

      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          placeholder="ค้นหา..."
          value={filters.search}
          onChange={(e) => onFiltersChange({ ...filters, search: e.target.value })}
          className="w-[180px] pl-8 bg-secondary border-border text-sm h-10"
        />
      </div>

      <Select
        value={filters.orderType}
        onValueChange={(value) => onFiltersChange({ ...filters, orderType: value })}
      >
        <SelectTrigger className="w-[160px] bg-secondary border-border text-sm">
          <SelectValue placeholder="ประเภทงาน" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">ทุกประเภท</SelectItem>
          {orderTypes.map(type => (
            <SelectItem key={type} value={type}>{type}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.division}
        onValueChange={(value) => onFiltersChange({ ...filters, division: value })}
      >
        <SelectTrigger className="w-[200px] bg-secondary border-border text-sm">
          <SelectValue placeholder="แผนก" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">ทุกแผนก</SelectItem>
          {divisions.map(div => (
            <SelectItem key={div} value={div}>{div.replace('Service Engineer - ', '')}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.region}
        onValueChange={(value) => onFiltersChange({ ...filters, region: value })}
      >
        <SelectTrigger className="w-[160px] bg-secondary border-border text-sm">
          <SelectValue placeholder="ภูมิภาค" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">ทุกภูมิภาค</SelectItem>
          {regions.map(r => (
            <SelectItem key={r} value={r}>{r}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.worker}
        onValueChange={(value) => onFiltersChange({ ...filters, worker: value })}
      >
        <SelectTrigger className="w-[200px] bg-secondary border-border text-sm">
          <SelectValue placeholder="ช่าง" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">ทุกคน</SelectItem>
          {workers.map(w => (
            <SelectItem key={w} value={w}>{w}</SelectItem>
          ))}
        </SelectContent>
      </Select>

      {/* Date Range Filter */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              "w-[220px] justify-start text-left text-sm bg-secondary border-border",
              !filters.dateRange.start && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {filters.dateRange.start
              ? filters.dateRange.end
                ? `${format(filters.dateRange.start, 'd/M/yy')} - ${format(filters.dateRange.end, 'd/M/yy')}`
                : format(filters.dateRange.start, 'd MMM yyyy', { locale: th })
              : "ช่วงเวลา"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            selected={
              filters.dateRange.start
                ? { from: filters.dateRange.start, to: filters.dateRange.end || undefined }
                : undefined
            }
            onSelect={(range) => {
              onFiltersChange({
                ...filters,
                dateRange: {
                  start: range?.from || null,
                  end: range?.to || null,
                },
              });
            }}
            numberOfMonths={2}
            className={cn("p-3 pointer-events-auto")}
          />
        </PopoverContent>
      </Popover>

      {hasActiveFilters && (
        <button
          onClick={clearFilters}
          className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-sm bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
        >
          <X className="w-3.5 h-3.5" />
          ล้างฟิลเตอร์
        </button>
      )}
    </div>
  );
};

export default DashboardFilters;
