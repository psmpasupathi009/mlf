import ExcelJS from "exceljs";

const MAX_SHEET_BYTES = 5 * 1024 * 1024;

/** Excel date cell → YYYY-MM-DD. Excel stores dates as UTC midnight. */
function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** Any Excel cell value → plain text, the same shape a CSV cell would have. */
export function cellText(value: ExcelJS.CellValue): string {
  if (value == null) return "";
  if (value instanceof Date) return dateKey(value);
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (typeof value === "string") return value.trim();
  if (typeof value === "object") {
    if ("richText" in value) {
      return value.richText.map((r) => r.text).join("").trim();
    }
    if ("result" in value) {
      return cellText(value.result as ExcelJS.CellValue);
    }
    if ("text" in value) return String(value.text).trim();
    if ("error" in value) return "";
  }
  return String(value).trim();
}

/**
 * First worksheet → rows keyed by header (row 1), like parseCsv.
 * Fully empty rows are skipped.
 */
export async function readSheetRows(
  buffer: ArrayBuffer
): Promise<Record<string, string>[]> {
  if (buffer.byteLength > MAX_SHEET_BYTES) {
    throw new Error("File is too large (max 5 MB)");
  }
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) return [];

  const header: string[] = [];
  sheet.getRow(1).eachCell({ includeEmpty: true }, (cell, col) => {
    header[col] = cellText(cell.value);
  });

  const out: Record<string, string>[] = [];
  for (let r = 2; r <= sheet.rowCount; r++) {
    const row = sheet.getRow(r);
    const record: Record<string, string> = {};
    let hasValue = false;
    header.forEach((key, col) => {
      if (!key) return;
      const text = cellText(row.getCell(col).value);
      if (text) hasValue = true;
      record[key] = text;
    });
    if (hasValue) out.push(record);
  }
  return out;
}

