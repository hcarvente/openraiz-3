// Makes a PDF in the visitor's own browser and hands it to them as a download. Nothing is sent anywhere. The PDF library
// is loaded only at this moment, so it does not slow down the pages for everyone else.
import { renderPdf } from "./pdfDocument.js";

export async function downloadPdf(blocks, fileName, language) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  doc.setLanguage(language === "es" ? "es" : "en-US");
  doc.setProperties({ title: blocks[0]?.text ?? "OpenRaiz" });
  renderPdf(doc, blocks).save(fileName);
}
