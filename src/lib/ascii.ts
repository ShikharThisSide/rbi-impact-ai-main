// ASCII sanitizer for jsPDF
export function sanitizeAscii(input: string): string {
  if (!input) return "";
  return input
    .replace(/\u20B9|₹/g, "Rs.")
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .replace(/[\u2022\u00B7]/g, "*")
    .replace(/[^\x00-\x7F]/g, "");
}
