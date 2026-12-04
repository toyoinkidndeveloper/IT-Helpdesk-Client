import ExcelJS from "exceljs";
import { saveAs } from "file-saver";

export type ExportLanguage = "id" | "en" | "ja";

export interface ExportColumn {
  header: string;
  key: string;
  width?: number;
}

export interface ExportOptions {
  reportTitle?: string;
  language?: ExportLanguage;
  exportedBy?: string;
  filterInfo?: string;
  sheetName?: string;
}

const exportMetaDictionary: Record<
  ExportLanguage,
  {
    company: string;
    exportedAt: string;
    exportedBy: string;
    totalRecords: string;
    filterApplied: string;
    noFilter: string;
    recordsUnit: string;
  }
> = {
  id: {
    company: "PT. TOYO INK INDONESIA — SISTEM IT HELPDESK",
    exportedAt: "Waktu Ekspor",
    exportedBy: "Diekspor Oleh",
    totalRecords: "Total Data",
    filterApplied: "Filter / Pencarian",
    noFilter: "Semua Data (Tanpa Filter)",
    recordsUnit: "baris",
  },
  en: {
    company: "PT. TOYO INK INDONESIA — IT HELPDESK SYSTEM",
    exportedAt: "Exported At",
    exportedBy: "Exported By",
    totalRecords: "Total Records",
    filterApplied: "Filter / Search",
    noFilter: "All Data (No Filter)",
    recordsUnit: "records",
  },
  ja: {
    company: "PT. TOYO INK INDONESIA — ITヘルプデスクシステム",
    exportedAt: "出力日時",
    exportedBy: "出力者",
    totalRecords: "総データ件数",
    filterApplied: "フィルター / 検索条件",
    noFilter: "全データ（フィルターなし）",
    recordsUnit: "件",
  },
};

function resolveActiveLanguage(explicitLang?: ExportLanguage): ExportLanguage {
  if (
    explicitLang === "id" ||
    explicitLang === "en" ||
    explicitLang === "ja"
  ) {
    return explicitLang;
  }
  try {
    const saved = localStorage.getItem("dms-qa-language");
    if (saved === "id" || saved === "en" || saved === "ja") {
      return saved;
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return "id";
}

function formatLocalizedDateTime(date: Date, lang: ExportLanguage): string {
  const localeMap: Record<ExportLanguage, string> = {
    id: "id-ID",
    en: "en-US",
    ja: "ja-JP",
  };
  try {
    return new Intl.DateTimeFormat(localeMap[lang], {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
      timeZoneName: "short",
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function formatExportDateField(
  value: string | Date | null | undefined,
  lang?: ExportLanguage
): string {
  if (!value) return "-";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);

  const activeLang = resolveActiveLanguage(lang);
  const localeMap: Record<ExportLanguage, string> = {
    id: "id-ID",
    en: "en-GB",
    ja: "ja-JP",
  };

  try {
    return new Intl.DateTimeFormat(localeMap[activeLang], {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d);
  } catch {
    return d.toISOString().replace("T", " ").slice(0, 16);
  }
}

function buildTimestampSuffix(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}_${pad(date.getHours())}-${pad(date.getMinutes())}-${pad(
    date.getSeconds()
  )}`;
}

// Hitung lebar visual karakter (termasuk huruf Jepang/CJK yang lebarnya 2x huruf Latin)
function getVisualLength(text: unknown): number {
  const str = String(text ?? "");
  let len = 0;
  for (const ch of str) {
    len += /[^\x00-\xff]/.test(ch) ? 2.1 : 1.05;
  }
  return Math.ceil(len);
}

export const exportToExcel = async (
  data: any[],
  columns: ExportColumn[],
  fileName: string,
  options?: ExportOptions
) => {
  const lang = resolveActiveLanguage(options?.language);
  const meta = exportMetaDictionary[lang];
  const now = new Date();
  const formattedExportTime = formatLocalizedDateTime(now, lang);
  const reportTitle = (options?.reportTitle || fileName).toUpperCase();
  const exporter = options?.exportedBy || "System Administrator";
  const filterText = options?.filterInfo?.trim()
    ? options.filterInfo.trim()
    : meta.noFilter;

  const workbook = new ExcelJS.Workbook();
  workbook.creator = exporter;
  workbook.created = now;
  workbook.modified = now;

  const safeSheetName = (options?.sheetName || fileName || "Report")
    .replace(/[\\/*?:[\]]/g, "")
    .slice(0, 31);
  const worksheet = workbook.addWorksheet(safeSheetName, {
    views: [{ showGridLines: true, state: "frozen", ySplit: 7 }],
    pageSetup: {
      orientation: "landscape",
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  const totalCols = Math.max(columns.length, 2);
  const lastColLetter = worksheet.getColumn(totalCols).letter;

  // Hitung lebar kolom optimal agar teks header & isi (termasuk Kanji/Katakana) tidak terpotong
  columns.forEach((col, idx) => {
    const column = worksheet.getColumn(idx + 1);
    const headerLen = getVisualLength(col.header) + 5;
    const maxDataLen = data.reduce((max, row) => {
      const valLen = getVisualLength(row[col.key]) + 4;
      return valLen > max ? valLen : max;
    }, 0);
    const calculated = Math.max(col.width || 14, headerLen, maxDataLen);
    column.width = Math.min(calculated, 48);
  });

  // Baris 1: Kop Perusahaan
  worksheet.mergeCells(`A1:${lastColLetter}1`);
  const companyCell = worksheet.getCell("A1");
  companyCell.value = meta.company;
  companyCell.font = {
    name: "Calibri",
    size: 11,
    bold: true,
    color: { argb: "FF1E3A8A" },
  };
  companyCell.alignment = { vertical: "middle", horizontal: "left" };
  worksheet.getRow(1).height = 22;

  // Baris 2: Judul Laporan Utama
  worksheet.mergeCells(`A2:${lastColLetter}2`);
  const titleCell = worksheet.getCell("A2");
  titleCell.value = reportTitle;
  titleCell.font = {
    name: "Calibri",
    size: 15,
    bold: true,
    color: { argb: "FF0F172A" },
  };
  titleCell.alignment = { vertical: "middle", horizontal: "left" };
  worksheet.getRow(2).height = 28;

  // Baris 3: Waktu Ekspor Lengkap
  worksheet.mergeCells(`A3:${lastColLetter}3`);
  const timeCell = worksheet.getCell("A3");
  timeCell.value = `${meta.exportedAt}: ${formattedExportTime}`;
  timeCell.font = {
    name: "Calibri",
    size: 10,
    italic: true,
    color: { argb: "FF475569" },
  };
  worksheet.getRow(3).height = 18;

  // Baris 4: Pengekspor & Total Data
  worksheet.mergeCells(`A4:${lastColLetter}4`);
  const infoCell = worksheet.getCell("A4");
  infoCell.value = `${meta.exportedBy}: ${exporter}   |   ${meta.totalRecords}: ${data.length} ${meta.recordsUnit}`;
  infoCell.font = {
    name: "Calibri",
    size: 10,
    color: { argb: "FF475569" },
  };
  worksheet.getRow(4).height = 18;

  // Baris 5: Filter Aktif
  worksheet.mergeCells(`A5:${lastColLetter}5`);
  const filterCell = worksheet.getCell("A5");
  filterCell.value = `${meta.filterApplied}: ${filterText}`;
  filterCell.font = {
    name: "Calibri",
    size: 10,
    color: { argb: "FF64748B" },
  };
  worksheet.getRow(5).height = 18;

  // Baris 6: Spasi Pemisah
  worksheet.getRow(6).height = 10;

  // Baris 7: Header Tabel Biru Solid
  const headerRowIndex = 7;
  const headerRow = worksheet.getRow(headerRowIndex);
  headerRow.height = 28;

  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF1D4ED8" },
    };
    cell.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };
    cell.border = {
      top: { style: "thin", color: { argb: "FF1E40AF" } },
      left: { style: "thin", color: { argb: "FF3B82F6" } },
      bottom: { style: "medium", color: { argb: "FF1E3A8A" } },
      right: { style: "thin", color: { argb: "FF3B82F6" } },
    };
  });

  // Baris 8+: Baris Data Rapi
  data.forEach((rowObj, rowIdx) => {
    const excelRow = worksheet.getRow(headerRowIndex + 1 + rowIdx);
    excelRow.height = 22;
    const isEven = rowIdx % 2 === 1;
    const isLastRow = rowIdx === data.length - 1;

    columns.forEach((col, colIdx) => {
      const cell = excelRow.getCell(colIdx + 1);
      const rawVal = rowObj[col.key];
      cell.value =
        rawVal === undefined || rawVal === null || rawVal === "" ? "-" : rawVal;

      cell.font = {
        name: "Calibri",
        size: 10,
        color: { argb: "FF1E293B" },
      };

      if (isEven) {
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF8FAFC" },
        };
      }

      cell.alignment = {
        vertical: "middle",
        horizontal:
          col.key === "no" ||
          col.key === "userId" ||
          col.key === "deptId" ||
          col.key === "roleId" ||
          col.key === "catId" ||
          col.key === "subCount" ||
          col.key === "usersCount" ||
          col.key === "permissions" ||
          col.key === "users"
            ? "center"
            : "left",
        wrapText: true,
      };

      cell.border = {
        top: { style: "thin", color: { argb: "FFE2E8F0" } },
        left: { style: "thin", color: { argb: "FFE2E8F0" } },
        bottom: {
          style: isLastRow ? "medium" : "thin",
          color: { argb: isLastRow ? "FFCBD5E1" : "FFE2E8F0" },
        },
        right: { style: "thin", color: { argb: "FFE2E8F0" } },
      };
    });
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  saveAs(blob, `${fileName}_${buildTimestampSuffix(now)}.xlsx`);
};