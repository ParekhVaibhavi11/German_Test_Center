/**
 * Clean Excel / CSV exporter utility for browser downloads.
 * Uses UTF-8 BOM so Microsoft Excel correctly reads special characters and formatted strings.
 */
const LOOKS_NUMERIC = /^[+-]?[\d\s().,-]+$/;

export function csvCell(val) {
  if (val === null || val === undefined) return '""';
  let str = String(val);
  if (typeof val === 'string' && /^[=+\-@\t\r]/.test(str) && !LOOKS_NUMERIC.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function exportToCsv(filename, headers, rows) {
  if (!rows || !rows.length) {
    alert('No data available to export.');
    return;
  }

  const headerLine = headers.map((h) => csvCell(h.label)).join(',');
  const rowLines = rows.map((row) =>
    headers
      .map((h) => csvCell(typeof h.value === 'function' ? h.value(row) : row[h.key]))
      .join(',')
  );

  const csvContent = '\uFEFF' + [headerLine, ...rowLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });

  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename.endsWith('.csv') ? filename : `${filename}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
