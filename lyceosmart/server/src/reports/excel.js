// Génération Excel (.xlsx) d'un rapport via exceljs, écrit dans la réponse.
import ExcelJS from "exceljs";

export async function streamReportExcel(res, dataset, filename) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "LycéoSmart";
  wb.created = new Date();
  const ws = wb.addWorksheet("Rapport", {
    views: [{ state: "frozen", ySplit: 4 }],
  });

  // Titre
  ws.mergeCells(1, 1, 1, dataset.columns.length);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = dataset.title;
  titleCell.font = { size: 16, bold: true, color: { argb: "FF0F172A" } };

  ws.mergeCells(2, 1, 2, dataset.columns.length);
  const perCell = ws.getCell(2, 1);
  perCell.value = dataset.periode;
  perCell.font = { size: 10, color: { argb: "FF64748B" } };

  // Ligne d'en-tête (ligne 4)
  const headerRow = ws.getRow(4);
  dataset.columns.forEach((c, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = c;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF10B981" } };
    cell.alignment = { vertical: "middle", horizontal: "left" };
    cell.border = { bottom: { style: "thin", color: { argb: "FFE2E8F0" } } };
  });
  headerRow.height = 20;

  // Données
  dataset.rows.forEach((row, idx) => {
    const r = ws.addRow(row);
    if (idx % 2 === 1) {
      r.eachCell((cell) => {
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF8FAFC" } };
      });
    }
  });

  // Largeurs de colonnes auto (approximatif)
  dataset.columns.forEach((c, i) => {
    let maxLen = String(c).length;
    dataset.rows.forEach((row) => {
      maxLen = Math.max(maxLen, String(row[i] ?? "").length);
    });
    ws.getColumn(i + 1).width = Math.min(Math.max(maxLen + 2, 10), 40);
  });

  // Feuille synthèse
  if (dataset.summary && dataset.summary.length) {
    const ws2 = wb.addWorksheet("Synthèse");
    ws2.addRow(["Indicateur", "Valeur"]).font = { bold: true };
    dataset.summary.forEach(([label, value]) => ws2.addRow([label, value]));
    ws2.getColumn(1).width = 28;
    ws2.getColumn(2).width = 16;
  }

  res.setHeader(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  );
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  await wb.xlsx.write(res);
  res.end();
}
