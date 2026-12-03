import { SECTIONS } from "./questions.js";

const TOPIC = "The Influence of Conexa on Social Media Presence and Customer Engagement among Small and Medium-Sized Enterprises: A Critical Interrogation of Digital Business Management Platforms as Instruments for Enhancing Online Visibility and Customer Interaction";

export function fmt(a, q) {
  const n = "q" + q.id, v = a?.[n];
  if (v == null || (Array.isArray(v) && !v.length)) return "";
  const o = a[n + "_other"];
  return (Array.isArray(v) ? v : [v]).map((x) => (x === "Other" && o ? `Other: ${o}` : String(x))).join(", ");
}
export const when = (r) => (r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString() : "");

// The built-in PDF fonts only cover Latin text, so swap or drop anything outside it
const clean = (s) => String(s ?? "").replace(/₦/g, "NGN ").replace(/\r/g, "").replace(/\t/g, " ")
  .replace(/[^\n\u0020-\u007E\u00A0-\u00FF\u2013\u2014\u2018\u2019\u201C\u201D\u2026]/g, "");

// items: [{ r: responseDoc, n: responseNumber }]
export function buildPdf(items, single) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), M = 48, TW = W - 2 * M;
  const BROWN = [107, 63, 34], INK = [42, 26, 16], MUTED = [130, 110, 98], SAND = [243, 234, 226], CARAMEL = [224, 164, 88], LIGHT = [236, 222, 208];
  let y = 0;

  const wordmark = (x, yy, size) => {
    doc.setFont("helvetica", "bold"); doc.setFontSize(size); doc.setTextColor(255, 255, 255);
    doc.text("Conexa", x, yy);
    doc.setFillColor(...CARAMEL);
    doc.circle(x + doc.getTextWidth("Conexa") + size * 0.28, yy - size * 0.62, size * 0.1, "F");
  };
  const header = (title, sub) => {
    doc.setFillColor(...BROWN); doc.rect(0, 0, W, 98, "F");
    wordmark(M, 46, 22);
    doc.setFont("helvetica", "normal"); doc.setFontSize(12); doc.setTextColor(255, 255, 255); doc.text(clean(title), M, 72);
    doc.setFontSize(9); doc.setTextColor(...LIGHT); doc.text(clean(sub), M, 87);
    y = 98 + 30;
  };
  const ensure = (h) => { if (y + h > H - 56) { doc.addPage(); y = M + 4; } };

  if (!single) {
    doc.setFillColor(...BROWN); doc.rect(0, 0, W, H, "F");
    wordmark(M, 220, 44);
    doc.setFont("helvetica", "normal"); doc.setFontSize(20); doc.setTextColor(255, 255, 255); doc.text("Questionnaire responses", M, 262);
    doc.setFontSize(10); doc.setTextColor(...LIGHT);
    const t = doc.splitTextToSize(TOPIC, TW); doc.text(t, M, 292);
    const y2 = 292 + t.length * 14 + 30;
    doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(...CARAMEL);
    doc.text(`${items.length} response${items.length === 1 ? "" : "s"}`, M, y2);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.setTextColor(...LIGHT);
    doc.text("Generated " + new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" }), M, y2 + 18);
    doc.setFontSize(9); doc.text("Powered by Drexx Technologies", M, H - 40);
  }

  items.forEach(({ r, n }, idx) => {
    if (!single || idx > 0) doc.addPage();
    header(`Response #${n}`, `Submitted ${when(r)}     ID ${r.id}`);
    SECTIONS.forEach((s) => {
      ensure(70);
      doc.setFillColor(...SAND); doc.roundedRect(M, y, TW, 26, 4, 4, "F");
      doc.setFont("helvetica", "bold"); doc.setFontSize(11); doc.setTextColor(...BROWN);
      doc.text(clean(`Section ${s.id}: ${s.title}`), M + 12, y + 17);
      y += 26 + 18;
      s.qs.forEach((q) => {
        doc.setFont("helvetica", "normal"); doc.setFontSize(9.5);
        const label = doc.splitTextToSize(clean(`${q.id}. ${q.t}`), TW - 14);
        const v = clean(fmt(r.answers, q));
        doc.setFont("helvetica", "bold"); doc.setFontSize(11);
        const ans = doc.splitTextToSize(v || "No answer", TW - 14);
        ensure(label.length * 12 + 4 + Math.min(ans.length, 2) * 15 + 10);
        doc.setFont("helvetica", "normal"); doc.setFontSize(9.5); doc.setTextColor(...MUTED);
        label.forEach((l) => { doc.text(l, M, y + 9); y += 12; });
        y += 4;
        ans.forEach((l) => {
          ensure(16);
          doc.setFillColor(...(v ? CARAMEL : LIGHT)); doc.rect(M, y - 1, 2, 14, "F");
          if (v) { doc.setFont("helvetica", "bold"); doc.setTextColor(...INK); } else { doc.setFont("helvetica", "italic"); doc.setTextColor(...MUTED); }
          doc.setFontSize(11); doc.text(l, M + 12, y + 10); y += 15;
        });
        y += 10;
      });
      y += 6;
    });
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    if (!single && i === 1) continue;
    doc.setPage(i);
    doc.setDrawColor(...LIGHT); doc.line(M, H - 40, W - M, H - 40);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...MUTED);
    doc.text("Powered by Drexx Technologies", M, H - 24);
    doc.text(`Page ${i} of ${pages}`, W - M, H - 24, { align: "right" });
  }
  return doc;
}
