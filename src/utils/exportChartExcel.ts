import XLSX from "xlsx-js-style";
import { getTickets } from "@/services/api/tickets";
import { format } from "date-fns";

interface SummaryRow {
  name: string;
  value: number;
}

interface ExportExcelOptions {
  fileName: string;
  reportTitle: string;
  categoryColumnLabel: string;
  valueColumnLabel: string;
  summaryData: SummaryRow[];
  selectedDepartment?: string;
  language?: "id" | "en" | "ja";
}

export async function exportAestheticExcel({
  fileName,
  reportTitle,
  categoryColumnLabel,
  valueColumnLabel,
  summaryData,
  selectedDepartment = "all",
  language = "id",
}: ExportExcelOptions) {
  try {
    const wb = XLSX.utils.book_new();
    const printDate = format(new Date(), "dd MMM yyyy, HH:mm");

    const labels = {
      id: {
        company: "PT. TOYO INK INDONESIA - IT HELPDESK SYSTEM",
        printedAt: `Dicetak pada: ${printDate}`,
        summarySheet: "Ringkasan Grafik",
        detailSheet: "Detail Data Tiket",
        no: "No",
        percent: "Persentase (%)",
        total: "TOTAL KESELURUHAN",
        ticketNo: "Nomor Tiket",
        title: "Judul / Keluhan",
        category: "Kategori",
        department: "Departemen",
        status: "Status",
        requester: "Pelapor",
        createdAt: "Tanggal Dibuat",
      },
      en: {
        company: "PT. TOYO INK INDONESIA - IT HELPDESK SYSTEM",
        printedAt: `Generated on: ${printDate}`,
        summarySheet: "Chart Summary",
        detailSheet: "Ticket Details",
        no: "No",
        percent: "Percentage (%)",
        total: "GRAND TOTAL",
        ticketNo: "Ticket Number",
        title: "Title / Issue",
        category: "Category",
        department: "Department",
        status: "Status",
        requester: "Requester",
        createdAt: "Created At",
      },
      ja: {
        company: "PT. TOYO INK INDONESIA - IT HELPDESK SYSTEM",
        printedAt: `作成日時: ${printDate}`,
        summarySheet: "グラフ集計",
        detailSheet: "チケット詳細データ",
        no: "No",
        percent: "割合 (%)",
        total: "合計",
        ticketNo: "チケット番号",
        title: "件名",
        category: "カテゴリ",
        department: "部署",
        status: "ステータス",
        requester: "申請者",
        createdAt: "作成日",
      },
    }[language] || {
      company: "PT. TOYO INK INDONESIA - IT HELPDESK SYSTEM",
      printedAt: `Dicetak pada: ${printDate}`,
      summarySheet: "Ringkasan Grafik",
      detailSheet: "Detail Data Tiket",
      no: "No",
      percent: "Persentase (%)",
      total: "TOTAL KESELURUHAN",
      ticketNo: "Nomor Tiket",
      title: "Judul / Keluhan",
      category: "Kategori",
      department: "Departemen",
      status: "Status",
      requester: "Pelapor",
      createdAt: "Tanggal Dibuat",
    };

    const borderThin = {
      top: { style: "thin", color: { rgb: "CBD5E1" } },
      bottom: { style: "thin", color: { rgb: "CBD5E1" } },
      left: { style: "thin", color: { rgb: "CBD5E1" } },
      right: { style: "thin", color: { rgb: "CBD5E1" } },
    };

    const styleCompany = {
      font: { name: "Calibri", sz: 10, bold: true, color: { rgb: "2563EB" } },
    };
    const styleTitle = {
      font: { name: "Calibri", sz: 15, bold: true, color: { rgb: "0F172A" } },
    };
    const styleSubtitle = {
      font: { name: "Calibri", sz: 10, italic: true, color: { rgb: "64748B" } },
    };
    const styleHeader = {
      font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "FFFFFF" } },
      fill: { fgColor: { rgb: "1E3A8A" } },
      alignment: { horizontal: "center", vertical: "center" },
      border: borderThin,
    };
    const styleTotal = {
      font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "0F172A" } },
      fill: { fgColor: { rgb: "DBEAFE" } },
      border: {
        top: { style: "medium", color: { rgb: "1E3A8A" } },
        bottom: { style: "double", color: { rgb: "1E3A8A" } },
        left: { style: "thin", color: { rgb: "CBD5E1" } },
        right: { style: "thin", color: { rgb: "CBD5E1" } },
      },
    };

    // SHEET 1: RINGKASAN GRAFIK
    const totalValue = summaryData.reduce(
      (acc, item) => acc + (Number(item.value) || 0),
      0
    );

    const wsSummaryRows: any[][] = [
      [{ v: labels.company, s: styleCompany }],
      [{ v: reportTitle.toUpperCase(), s: styleTitle }],
      [{ v: labels.printedAt, s: styleSubtitle }],
      [],
      [
        { v: labels.no, s: styleHeader },
        { v: categoryColumnLabel, s: styleHeader },
        { v: valueColumnLabel, s: styleHeader },
        { v: labels.percent, s: styleHeader },
      ],
    ];

    summaryData.forEach((item, idx) => {
      const isEven = idx % 2 === 1;
      const rowFill = { fgColor: { rgb: isEven ? "F8FAFC" : "FFFFFF" } };
      const val = Number(item.value) || 0;
      const pct =
        totalValue > 0 ? ((val / totalValue) * 100).toFixed(1) + "%" : "0.0%";

      wsSummaryRows.push([
        {
          v: idx + 1,
          s: {
            font: { name: "Calibri", sz: 11, color: { rgb: "334155" } },
            fill: rowFill,
            alignment: { horizontal: "center", vertical: "center" },
            border: borderThin,
          },
        },
        {
          v: item.name,
          s: {
            font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "1E293B" } },
            fill: rowFill,
            alignment: { horizontal: "left", vertical: "center" },
            border: borderThin,
          },
        },
        {
          v: val,
          s: {
            font: { name: "Calibri", sz: 11, bold: true, color: { rgb: "2563EB" } },
            fill: rowFill,
            alignment: { horizontal: "center", vertical: "center" },
            border: borderThin,
          },
        },
        {
          v: pct,
          s: {
            font: { name: "Calibri", sz: 11, color: { rgb: "475569" } },
            fill: rowFill,
            alignment: { horizontal: "center", vertical: "center" },
            border: borderThin,
          },
        },
      ]);
    });

    wsSummaryRows.push([
      { v: "", s: styleTotal },
      {
        v: labels.total,
        s: { ...styleTotal, alignment: { horizontal: "left", vertical: "center" } },
      },
      {
        v: totalValue,
        s: { ...styleTotal, alignment: { horizontal: "center", vertical: "center" } },
      },
      {
        v: totalValue > 0 ? "100.0%" : "0.0%",
        s: { ...styleTotal, alignment: { horizontal: "center", vertical: "center" } },
      },
    ]);

    const wsSummary = XLSX.utils.aoa_to_sheet(wsSummaryRows);
    wsSummary["!cols"] = [{ wch: 8 }, { wch: 32 }, { wch: 20 }, { wch: 18 }];
    wsSummary["!rows"] = [{ hpt: 18 }, { hpt: 24 }, { hpt: 18 }, { hpt: 10 }, { hpt: 26 }];
    XLSX.utils.book_append_sheet(wb, wsSummary, labels.summarySheet);

    // SHEET 2: DATA TIKET REALITA DARI DATABASE
    try {
      const rawResponse: any = await getTickets();
      let ticketList: any[] = Array.isArray(rawResponse)
        ? rawResponse
        : Array.isArray(rawResponse?.data)
        ? rawResponse.data
        : Array.isArray(rawResponse?.tickets)
        ? rawResponse.tickets
        : [];

      if (selectedDepartment && selectedDepartment !== "all") {
        ticketList = ticketList.filter((t: any) => {
          const deptId = String(t.departmentId || t.department?.id || "");
          return deptId === String(selectedDepartment);
        });
      }

      const wsDetailRows: any[][] = [
        [{ v: labels.company, s: styleCompany }],
        [{ v: `${reportTitle.toUpperCase()} - ${labels.detailSheet.toUpperCase()}`, s: styleTitle }],
        [{ v: labels.printedAt, s: styleSubtitle }],
        [],
        [
          { v: labels.no, s: styleHeader },
          { v: labels.ticketNo, s: styleHeader },
          { v: labels.title, s: styleHeader },
          { v: labels.category, s: styleHeader },
          { v: labels.department, s: styleHeader },
          { v: labels.status, s: styleHeader },
          { v: labels.requester, s: styleHeader },
          { v: labels.createdAt, s: styleHeader },
        ],
      ];

      ticketList.forEach((t: any, idx: number) => {
        const isEven = idx % 2 === 1;
        const rowFill = { fgColor: { rgb: isEven ? "F8FAFC" : "FFFFFF" } };
        const statusText = String(t.status || "OPEN").toUpperCase().replace(/_/g, " ");
        const statusColor =
          statusText === "OPEN"
            ? "D97706"
            : statusText === "IN PROGRESS"
            ? "059669"
            : statusText === "CLOSED"
            ? "7C3AED"
            : "2563EB";

        const cellStyle = (
          align: "left" | "center" = "left",
          bold = false,
          color = "1E293B"
        ) => ({
          font: { name: "Calibri", sz: 10, bold, color: { rgb: color } },
          fill: rowFill,
          alignment: { horizontal: align, vertical: "center" },
          border: borderThin,
        });

        wsDetailRows.push([
          { v: idx + 1, s: cellStyle("center") },
          { v: t.ticketNumber || `TKT-${t.id}`, s: cellStyle("center", true, "2563EB") },
          { v: t.title || "-", s: cellStyle("left", true) },
          { v: t.category?.name || t.categoryName || "-", s: cellStyle("center") },
          { v: t.department?.name || t.departmentName || "-", s: cellStyle("center") },
          { v: statusText, s: cellStyle("center", true, statusColor) },
          { v: t.requester?.fullName || t.requester?.username || "-", s: cellStyle("left") },
          {
            v: t.createdAt ? format(new Date(t.createdAt), "dd MMM yyyy HH:mm") : "-",
            s: cellStyle("center"),
          },
        ]);
      });

      const wsDetail = XLSX.utils.aoa_to_sheet(wsDetailRows);
      wsDetail["!cols"] = [
        { wch: 6 },
        { wch: 22 },
        { wch: 38 },
        { wch: 18 },
        { wch: 20 },
        { wch: 16 },
        { wch: 22 },
        { wch: 20 },
      ];
      wsDetail["!rows"] = [{ hpt: 18 }, { hpt: 24 }, { hpt: 18 }, { hpt: 10 }, { hpt: 26 }];
      XLSX.utils.book_append_sheet(wb, wsDetail, labels.detailSheet);
    } catch (err) {
      console.error("Gagal memuat detail tiket untuk Excel:", err);
    }

    XLSX.writeFile(wb, `${fileName}.xlsx`);
  } catch (error) {
    console.error("Gagal mengekspor Excel:", error);
    alert("Terjadi kendala saat mengunduh file Excel. Silakan cek console browser.");
  }
}