export interface PMScheduledItem {
  no: string;
  customer: string;
  machineName: string;
  model: string;
  serialNo: string;
  serviceOrderNo: string;
  orderDate: string;
  orderDateParsed: Date | null;
  engineer: string;
  zone: string;
  status: string; // สำเร็จ, เลื่อน, etc.
  remark: string;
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

function parseDatePM(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split('/');
  if (parts.length === 3) {
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    let year = parseInt(parts[2], 10);
    // Handle Buddhist Era (2569 -> 2026)
    if (year > 2500) year -= 543;
    return new Date(year, month, day);
  }
  return null;
}

export function parsePMData(csvText: string): PMScheduledItem[] {
  const lines = csvText.split('\n').filter(line => line.trim());
  const items: PMScheduledItem[] = [];

  // Skip header
  for (let i = 1; i < lines.length; i++) {
    const fields = parseCSVLine(lines[i]);
    if (fields.length < 5) continue;

    // Clean zero-width chars from serial
    const serialNo = (fields[4] || '').replace(/[\u200B-\u200D\uFEFF]/g, '');

    items.push({
      no: fields[0] || '',
      customer: fields[1] || '',
      machineName: fields[2] || '',
      model: fields[3] || '',
      serialNo,
      serviceOrderNo: fields[5] || '',
      orderDate: fields[6] || '',
      orderDateParsed: parseDatePM(fields[6] || ''),
      engineer: fields[7] || '',
      zone: fields[8] || '',
      status: fields[9] || '',
      remark: fields[10] || '',
    });
  }

  return items;
}

export type PMStatusGroup = 'สำเร็จ' | 'เลื่อน' | 'รอดำเนินการ' | 'อื่นๆ';

export function classifyStatus(status: string): PMStatusGroup {
  const s = status.trim();
  if (s === 'สำเร็จ') return 'สำเร็จ';
  if (s === 'เลื่อน') return 'เลื่อน';
  if (s === '' || s === 'รอดำเนินการ') return 'รอดำเนินการ';
  return 'อื่นๆ';
}
