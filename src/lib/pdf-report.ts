import jsPDF from "jspdf";
import { sanitizeAscii as s } from "./ascii";
import type { AnalysisResult, PolicyData } from "./rbi-api";

interface PdfInput {
  policy: PolicyData;
  scenario: { repoChange: number; crrChange: number; slrChange: number; newStance: string };
  result: AnalysisResult;
}

const PAGE_W = 210; // A4 mm
const PAGE_H = 297;
const MARGIN_L = 18;
const MARGIN_R = 18;
const CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R;
const FOOTER_Y = PAGE_H - 12;
const HEADER_Y = 12;
const TOP_START = 22;

function reportDate(): string {
  const now = new Date();
  const useCurrent = now.getDate() > 10;
  const target = useCurrent ? now : new Date(now.getFullYear(), now.getMonth() - 1, 1);
  return target.toLocaleString("en-US", { month: "long", year: "numeric" });
}

function drawHeaderFooter(doc: jsPDF, pageNum: number, totalPages: number) {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(26, 107, 255);
  doc.text("RBI Impact AI", PAGE_W / 2, HEADER_Y, { align: "center" });
  doc.setDrawColor(230, 230, 230);
  doc.setLineWidth(0.2);
  doc.line(MARGIN_L, HEADER_Y + 2, PAGE_W - MARGIN_R, HEADER_Y + 2);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text(
    s(`Built by Shikhar Tripathi | shikhartripathi@gmail.com | Page ${pageNum} of ${totalPages}`),
    PAGE_W / 2,
    FOOTER_Y,
    { align: "center" }
  );
  doc.setTextColor(0);
}

type Cursor = { y: number; page: number };

function ensureSpace(doc: jsPDF, c: Cursor, needed: number) {
  if (c.y + needed > FOOTER_Y - 8) {
    doc.addPage();
    c.page += 1;
    c.y = TOP_START;
  }
}

function wrapText(doc: jsPDF, text: string, maxW: number): string[] {
  return doc.splitTextToSize(s(text), maxW) as string[];
}

function writeParagraph(doc: jsPDF, c: Cursor, text: string, opts?: { size?: number; font?: "helvetica" | "times"; style?: "normal" | "bold" | "italic"; color?: [number, number, number]; lineH?: number }) {
  const size = opts?.size ?? 10;
  const font = opts?.font ?? "helvetica";
  const style = opts?.style ?? "normal";
  const color = opts?.color ?? [40, 40, 40];
  const lineH = opts?.lineH ?? size * 0.45 + 1.6;
  doc.setFont(font, style);
  doc.setFontSize(size);
  doc.setTextColor(...color);
  const lines = wrapText(doc, text, CONTENT_W);
  for (const ln of lines) {
    ensureSpace(doc, c, lineH);
    doc.text(ln, MARGIN_L, c.y);
    c.y += lineH;
  }
}

function writeHeading(doc: jsPDF, c: Cursor, text: string, size = 14) {
  c.y += 4;
  ensureSpace(doc, c, size);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(size);
  doc.setTextColor(17, 24, 39);
  doc.text(s(text), MARGIN_L, c.y);
  c.y += size * 0.45 + 3;
  doc.setDrawColor(26, 107, 255);
  doc.setLineWidth(0.6);
  doc.line(MARGIN_L, c.y, MARGIN_L + 24, c.y);
  c.y += 5;
}

function drawVerdictBadge(doc: jsPDF, x: number, y: number, verdict: string) {
  const colors: Record<string, [number, number, number, number, number, number]> = {
    Positive: [220, 252, 231, 22, 163, 74],
    Negative: [254, 226, 226, 220, 38, 38],
    Neutral: [243, 244, 246, 107, 114, 128],
  };
  const c = colors[verdict] || colors.Neutral;
  const label = verdict.toUpperCase();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const tw = doc.getTextWidth(label) + 8;
  doc.setFillColor(c[0], c[1], c[2]);
  doc.roundedRect(x, y - 4, tw, 6.5, 3.2, 3.2, "F");
  doc.setTextColor(c[3], c[4], c[5]);
  doc.text(label, x + 4, y);
  doc.setTextColor(0);
}

export function generatePdfReport({ policy, scenario, result }: PdfInput) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const c: Cursor = { y: TOP_START, page: 1 };

  // ===== COVER PAGE =====
  // Top branding row
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(17, 24, 39);
  doc.text("Shikhar Tripathi", MARGIN_L, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(80);
  doc.text("Equity and AI Research Analyst", MARGIN_L, 35);
  doc.text("inform.shikhar@gmail.com", MARGIN_L, 40);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(26, 107, 255);
  doc.text("Built by Shikhar Tripathi", PAGE_W - MARGIN_R, 30, { align: "right" });

  // Big title centered
  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  doc.setTextColor(17, 24, 39);
  doc.text("RBI Impact AI", PAGE_W / 2, 110, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(100);
  doc.text(s("Decode every RBI decision. Instantly."), PAGE_W / 2, 120, { align: "center" });

  doc.setFont("times", "italic");
  doc.setFontSize(11);
  doc.setTextColor(80);
  doc.text(reportDate(), PAGE_W / 2, 135, { align: "center" });

  // Move to page 2
  doc.addPage();
  c.page = 2;
  c.y = TOP_START;

  // ===== EXECUTIVE SUMMARY =====
  writeHeading(doc, c, "Executive Summary");
  writeParagraph(doc, c, result.executiveSummary, { font: "times", size: 11, color: [40, 40, 40] });

  // ===== CURRENT RBI POLICY DATA =====
  writeHeading(doc, c, "Current RBI Policy Data");
  writeParagraph(doc, c, `Repo Rate: ${policy.repoRate}%`, { size: 10 });
  writeParagraph(doc, c, `CRR: ${policy.crr}%`, { size: 10 });
  writeParagraph(doc, c, `SLR: ${policy.slr}%`, { size: 10 });
  writeParagraph(doc, c, `Policy Stance: ${policy.stance}`, { size: 10 });
  writeParagraph(doc, c, `Policy Date: ${policy.policyDate}`, { size: 10 });

  // ===== WHAT IF SCENARIO =====
  writeHeading(doc, c, "What If Scenario Applied");
  writeParagraph(doc, c, `Repo Rate Change: ${scenario.repoChange} bps`, { size: 10 });
  writeParagraph(doc, c, `CRR Change: ${scenario.crrChange} bps`, { size: 10 });
  writeParagraph(doc, c, `SLR Change: ${scenario.slrChange} bps`, { size: 10 });
  writeParagraph(doc, c, `New Stance: ${scenario.newStance}`, { size: 10 });

  // ===== SECTOR IMPACT ANALYSIS =====
  writeHeading(doc, c, "Sector Impact Analysis");
  for (const sec of result.sectors) {
    ensureSpace(doc, c, 24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(17, 24, 39);
    doc.text(s(sec.sectorName), MARGIN_L, c.y);
    c.y += 5;

    // Analyst Verdict label + badge
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90);
    doc.text("Analyst Verdict:", MARGIN_L, c.y);
    drawVerdictBadge(doc, MARGIN_L + 28, c.y, sec.verdict);
    doc.text(`Confidence: ${sec.confidenceScore}%`, MARGIN_L + 75, c.y);
    c.y += 5;

    writeParagraph(doc, c, sec.impactExplanation, { font: "times", size: 11 });
    c.y += 2;
  }

  // ===== MACRO IMPACT SUMMARY =====
  writeHeading(doc, c, "Macro Impact Summary");
  const macros: { title: string; data: { explanation: string; direction: string } }[] = [
    { title: "INR / Currency Impact", data: result.inrImpact },
    { title: "Credit Growth Outlook", data: result.creditGrowthOutlook },
    { title: "Liquidity Impact", data: result.liquidityImpact },
  ];
  for (const m of macros) {
    ensureSpace(doc, c, 16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(17, 24, 39);
    doc.text(s(m.title), MARGIN_L, c.y);
    c.y += 4.5;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(26, 107, 255);
    doc.text(s(`Direction: ${m.data.direction}`), MARGIN_L, c.y);
    c.y += 4;
    writeParagraph(doc, c, m.data.explanation, { font: "times", size: 11 });
    c.y += 2;
  }

  // ===== KEY RISKS =====
  writeHeading(doc, c, "Key Risks");
  for (const r of result.keyRisks) {
    ensureSpace(doc, c, 8);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(220, 38, 38);
    doc.setFontSize(10);
    doc.text("!", MARGIN_L, c.y);
    doc.setFont("times", "normal");
    doc.setTextColor(40);
    doc.setFontSize(11);
    const lines = wrapText(doc, r, CONTENT_W - 6);
    for (let i = 0; i < lines.length; i++) {
      ensureSpace(doc, c, 5);
      doc.text(lines[i], MARGIN_L + 5, c.y);
      c.y += 5;
    }
    c.y += 1;
  }

  // ===== DISCLAIMER =====
  writeHeading(doc, c, "Disclaimer");
  writeParagraph(
    doc,
    c,
    "This report is generated for educational and research purposes only. It does not constitute financial advice. Always consult a qualified financial advisor before making investment decisions.",
    { font: "times", style: "italic", size: 10, color: [90, 90, 90] }
  );

  // ===== HEADERS & FOOTERS =====
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    drawHeaderFooter(doc, i, totalPages);
  }

  doc.save("RBI_Impact_AI_Report.pdf");
}
