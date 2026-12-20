// Génération PDF d'un rapport (pdfkit), écrit dans un flux de réponse.
import PDFDocument from "pdfkit";

const GREEN = "#10b981";
const SLATE = "#334155";
const LIGHT = "#f1f5f9";

export function streamReportPdf(res, dataset, filename) {
  const doc = new PDFDocument({ size: "A4", margin: 40, bufferPages: true });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
  doc.pipe(res);

  // En-tête
  doc.rect(0, 0, doc.page.width, 90).fill(GREEN);
  doc.fillColor("white").fontSize(22).font("Helvetica-Bold").text("LycéoSmart", 40, 28);
  doc.fontSize(10).font("Helvetica").text("Système de gestion scolaire — Bénin", 40, 56);
  doc.fillColor(SLATE);

  // Titre + période
  doc.moveDown(3);
  doc.fontSize(16).font("Helvetica-Bold").fillColor(SLATE).text(dataset.title, 40, 110);
  doc.fontSize(10).font("Helvetica").fillColor("#64748b").text(dataset.periode, 40, 134);

  let y = 160;

  // Synthèse (cartouches)
  if (dataset.summary && dataset.summary.length) {
    dataset.summary.forEach(([label, value], i) => {
      const x = 40 + i * 175;
      doc.roundedRect(x, y, 160, 50, 8).fill(LIGHT);
      doc.fillColor("#64748b").fontSize(9).font("Helvetica").text(label, x + 12, y + 10, { width: 136 });
      doc.fillColor(SLATE).fontSize(18).font("Helvetica-Bold").text(value, x + 12, y + 24);
    });
    y += 70;
  }

  // Tableau
  const { columns, rows } = dataset;
  const tableLeft = 40;
  const tableWidth = doc.page.width - 80;
  const colWidth = tableWidth / columns.length;
  const rowHeight = 22;

  const drawHeader = (yy) => {
    doc.rect(tableLeft, yy, tableWidth, rowHeight).fill(GREEN);
    doc.fillColor("white").fontSize(9).font("Helvetica-Bold");
    columns.forEach((c, i) => {
      doc.text(String(c), tableLeft + i * colWidth + 6, yy + 7, { width: colWidth - 8, ellipsis: true });
    });
    return yy + rowHeight;
  };

  y = drawHeader(y);

  doc.font("Helvetica").fontSize(9);
  rows.forEach((row, idx) => {
    // Nouvelle page si nécessaire
    if (y + rowHeight > doc.page.height - 50) {
      doc.addPage();
      y = 40;
      y = drawHeader(y);
      doc.font("Helvetica").fontSize(9);
    }
    if (idx % 2 === 0) {
      doc.rect(tableLeft, y, tableWidth, rowHeight).fill("#f8fafc");
    }
    doc.fillColor(SLATE);
    row.forEach((cell, i) => {
      doc.text(String(cell), tableLeft + i * colWidth + 6, y + 7, { width: colWidth - 8, ellipsis: true });
    });
    y += rowHeight;
  });

  if (rows.length === 0) {
    doc.fillColor("#94a3b8").text("Aucune donnée pour cette sélection.", tableLeft, y + 10);
  }

  // Pied de page (numérotation)
  const range = doc.bufferedPageRange();
  for (let i = 0; i < range.count; i++) {
    doc.switchToPage(range.start + i);
    doc.fillColor("#94a3b8").fontSize(8).font("Helvetica");
    doc.text(
      `Généré le ${new Date().toLocaleString("fr-FR")} — Page ${i + 1}/${range.count}`,
      40,
      doc.page.height - 30,
      { width: doc.page.width - 80, align: "center" }
    );
  }

  doc.end();
}
