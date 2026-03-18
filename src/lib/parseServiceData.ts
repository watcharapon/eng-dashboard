export interface ServiceOrder {
  customer: string;
  customerName: string;
  division: string;
  region: string;
  orderDate: Date;
  orderDateStr: string;
  orderNo: string;
  orderType: string;
  worker: string;
  workerName: string;
  machine: string;
  machineName: string;
  serialName: string;
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function parseDate(dateStr: string): Date {
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const year = parseInt(parts[2], 10);
    return new Date(year, month, day);
  }
  return new Date();
}

function extractName(raw: string): string {
  // Extract name from bracket format like "[CTE-M09-20033] Hospital Name"
  const match = raw.match(/\]\s*(.+)/);
  return match ? match[1].trim() : raw.trim();
}

function extractMachineName(raw: string): string {
  // Extract machine name from "[IA20-0379] PANTHER INSTRUMENT SYSTEM"
  const match = raw.match(/\]\s*(.+)/);
  return match ? match[1].trim() : raw.trim();
}

function extractWorkerName(raw: string): string {
  // Remove prefix like "นาย" or "นาง" etc. but keep full name
  return raw.trim();
}

export function parseServiceData(csvText: string): ServiceOrder[] {
  const lines = csvText.split('\n').filter(line => line.trim());
  const orders: ServiceOrder[] = [];

  // Skip header (first line)
  for (let i = 1; i < lines.length; i++) {
    const fields = parseCSVLine(lines[i]);
    if (fields.length < 7) continue;

    // Detect if Region column exists (9 fields = with region, 8 = without)
    const hasRegion = fields.length >= 9;
    const offset = hasRegion ? 1 : 0;

    const order: ServiceOrder = {
      customer: fields[0] || '',
      customerName: extractName(fields[0] || ''),
      division: fields[1] || '',
      region: hasRegion ? (fields[2] || '') : '',
      orderDate: parseDate(fields[2 + offset] || ''),
      orderDateStr: fields[2 + offset] || '',
      orderNo: fields[3 + offset] || '',
      orderType: fields[4 + offset] || '',
      worker: fields[5 + offset] || '',
      workerName: extractWorkerName(fields[5 + offset] || ''),
      machine: fields[6 + offset] || '',
      machineName: extractMachineName(fields[6 + offset] || ''),
      serialName: fields[7 + offset] || '',
    };

    orders.push(order);
  }

  return orders;
}

export function getUniqueValues(orders: ServiceOrder[], key: keyof ServiceOrder): string[] {
  return [...new Set(orders.map(o => String(o[key])))].filter(Boolean).sort();
}

export interface FilterState {
  orderType: string;
  division: string;
  region: string;
  worker: string;
  search: string;
  dateRange: { start: Date | null; end: Date | null };
}

export function filterOrders(orders: ServiceOrder[], filters: FilterState): ServiceOrder[] {
  return orders.filter(order => {
    if (filters.orderType && filters.orderType !== 'all' && order.orderType !== filters.orderType) return false;
    if (filters.division && filters.division !== 'all' && order.division !== filters.division) return false;
    if (filters.region && filters.region !== 'all' && order.region !== filters.region) return false;
    if (filters.worker && filters.worker !== 'all' && order.worker !== filters.worker) return false;
    if (filters.dateRange.start && order.orderDate < filters.dateRange.start) return false;
    if (filters.dateRange.end && order.orderDate > filters.dateRange.end) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      const match = [order.customerName, order.workerName, order.orderNo, order.machineName, order.orderType, order.serialName]
        .some(v => v.toLowerCase().includes(q));
      if (!match) return false;
    }
    return true;
  });
}
