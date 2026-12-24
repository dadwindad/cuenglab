import writeXlsxFile, { type Row } from 'write-excel-file/browser';

// columns: [header, value getter]. Numbers stay numeric in Excel; everything else is text.
export function exportXlsx<T>(fileName: string, rows: T[], columns: [string, (row: T) => string | number | null][]) {
  const header: Row = columns.map(([h]) => ({ value: h, fontWeight: 'bold' as const }));
  const data: Row[] = rows.map(row => columns.map(([, get]) => {
    const value = get(row);
    if (value === null || value === undefined) return null;
    return typeof value === 'number' ? { value, type: Number } : { value, type: String };
  }));
  const date = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Bangkok' });
  return writeXlsxFile([header, ...data], { columns: columns.map(() => ({ width: 22 })) }).toFile(`${fileName}-${date}.xlsx`);
}
