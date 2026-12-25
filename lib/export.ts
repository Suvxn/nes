import ExcelJS from "exceljs";

export interface ExportColumn<T extends Record<string, unknown>> {
  header: string;
  key: keyof T & string;
  width?: number;
}

/**
 * Prevents CSV / Excel formula injection when opening untrusted user fields.
 */
function neutralizeFormula(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function buildCsvBuffer<T extends Record<string, unknown>>(
  columns: ExportColumn<T>[],
  rows: T[]
): Buffer {
  const escapeCell = (val: unknown) => {
    const safe = neutralizeFormula(val).replace(/"/g, '""');
    return `"${safe}"`;
  };

  const lines: string[] = [];
  lines.push(columns.map((c) => escapeCell(c.header)).join(","));

  for (const row of rows) {
    lines.push(columns.map((c) => escapeCell(row[c.key])).join(","));
  }

  // Add UTF-8 BOM so Excel opens Unicode text (like ₹ or Indian names) cleanly
  return Buffer.from("\uFEFF" + lines.join("\r\n"), "utf-8");
}

export async function buildXlsxBuffer<T extends Record<string, unknown>>(
  sheetName: string,
  columns: ExportColumn<T>[],
  rows: T[]
): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "NES 2027 — NIT Rourkela";
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.columns = columns.map((c) => ({
    header: c.header,
    key: c.key,
    width: c.width ?? 22,
  }));

  // Style header row in NES emerald & gold theme
  const headerRow = sheet.getRow(1);
  headerRow.height = 28;
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFF2EEE5" }, size: 11 };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0D3027" },
    };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = {
      bottom: { style: "medium", color: { argb: "FFD6B56D" } },
    };
  });

  for (const row of rows) {
    const sanitized: Record<string, string> = {};
    for (const col of columns) {
      sanitized[col.key] = neutralizeFormula(row[col.key]);
    }
    const added = sheet.addRow(sanitized);
    added.alignment = { vertical: "middle", wrapText: false };
  }

  const arrayBuffer = await workbook.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
