// Zero-dependency standards-compliant PDF 1.4 receipt generator
// Uses Helvetica / Helvetica-Bold (Type1 WinAnsiEncoding) with "Rs." for universal viewer support.

const PAGE_WIDTH = 595.28; // A4 portrait (pt)
const PAGE_HEIGHT = 841.89;
const MARGIN = 44;

function sanitizeText(value) {
  return String(value ?? "")
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapePdfString(value) {
  return sanitizeText(value)
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function formatPdfPrice(amount) {
  const numeric = Number.isFinite(Number(amount)) ? Math.round(Number(amount)) : 0;
  return `Rs. ${numeric.toLocaleString("en-IN")}`;
}

function formatPdfDate(isoString) {
  const date = isoString ? new Date(isoString) : new Date();
  if (Number.isNaN(date.getTime())) return sanitizeText(new Date().toUTCString());
  return sanitizeText(
    date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }),
  );
}

function rgb(r, g, b) {
  return `${(r / 255).toFixed(3)} ${(g / 255).toFixed(3)} ${(b / 255).toFixed(3)}`;
}

function wrapText(text, maxChars) {
  const clean = sanitizeText(text);
  if (!clean) return [];
  if (clean.length <= maxChars) return [clean];

  const words = clean.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length <= maxChars) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? word.slice(0, maxChars) : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

class PdfCanvas {
  constructor() {
    this.commands = [];
  }

  rectFill(x, yTop, w, h, r, g, b) {
    const y = PAGE_HEIGHT - yTop - h;
    this.commands.push(`${rgb(r, g, b)} rg ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  }

  rectStroke(x, yTop, w, h, lineWidth, r, g, b) {
    const y = PAGE_HEIGHT - yTop - h;
    this.commands.push(
      `${lineWidth.toFixed(2)} w ${rgb(r, g, b)} RG ${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`,
    );
  }

  line(x1, y1Top, x2, y2Top, lineWidth, r, g, b) {
    const y1 = PAGE_HEIGHT - y1Top;
    const y2 = PAGE_HEIGHT - y2Top;
    this.commands.push(
      `${lineWidth.toFixed(2)} w ${rgb(r, g, b)} RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`,
    );
  }

  text(str, x, yBaselineTop, size = 10, font = "F1", r = 23, g = 23, b = 23) {
    const y = PAGE_HEIGHT - yBaselineTop;
    this.commands.push(
      `BT /${font} ${size} Tf ${rgb(r, g, b)} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfString(str)}) Tj ET`,
    );
  }

  textRight(str, rightX, yBaselineTop, size = 10, font = "F1", r = 23, g = 23, b = 23) {
    // Approximate width for Helvetica/Helvetica-Bold to keep text cleanly right-aligned
    const factor = font === "F2" ? 0.56 : 0.52;
    const approxWidth = sanitizeText(str).length * size * factor;
    this.text(str, rightX - approxWidth, yBaselineTop, size, font, r, g, b);
  }

  toStream() {
    return this.commands.join("\n");
  }
}

export function buildOrderReceiptPdfBytes(order) {
  const pages = [];
  const startPage = () => {
    const canvas = new PdfCanvas();
    pages.push(canvas);
    return canvas;
  };

  let page = startPage();
  const contentWidth = PAGE_WIDTH - MARGIN * 2;
  const orderCode = sanitizeText(order.order_code || "mumbai000000");
  const statusLabel = sanitizeText(
    order.status ? order.status[0].toUpperCase() + order.status.slice(1) : "Pending",
  );
  const items = Array.isArray(order.items) ? order.items : [];

  // Header band (#171717 + #F7B500 bottom accent)
  page.rectFill(0, 0, PAGE_WIDTH, 108, 23, 23, 23);
  page.rectFill(0, 108, PAGE_WIDTH, 5, 247, 181, 0);

  page.text("MUMBAI MADE", MARGIN, 48, 24, "F2", 247, 181, 0);
  page.text("Bags Manufacturer & Everyday Store", MARGIN, 69, 10.5, "F1", 230, 230, 230);
  page.text("Mumbai, Maharashtra, India", MARGIN, 86, 9.5, "F1", 180, 180, 180);

  page.textRight("BOOKING CONFIRMATION", PAGE_WIDTH - MARGIN, 48, 16, "F2", 255, 255, 255);
  page.textRight(`Order ID: ${orderCode}`, PAGE_WIDTH - MARGIN, 70, 11, "F2", 247, 181, 0);
  page.textRight(`Status: ${statusLabel}`, PAGE_WIDTH - MARGIN, 87, 9.5, "F1", 215, 215, 215);

  // Order & Customer metadata card
  let y = 136;
  const addressLines = wrapText(order.customer_address || "", 52).slice(0, 2);
  const infoHeight = 76 + (addressLines.length > 0 ? addressLines.length * 14 + 6 : 0);

  page.rectFill(MARGIN, y, contentWidth, infoHeight, 250, 250, 250);
  page.rectStroke(MARGIN, y, contentWidth, infoHeight, 0.8, 224, 224, 228);

  const leftCol = MARGIN + 16;
  const rightCol = MARGIN + contentWidth / 2 + 12;

  page.text("ORDER DETAILS", leftCol, y + 20, 8.5, "F2", 140, 140, 145);
  page.text(`Order ID: ${orderCode}`, leftCol, y + 38, 10.5, "F2", 23, 23, 23);
  page.text(`Date: ${formatPdfDate(order.created_at)}`, leftCol, y + 55, 9.5, "F1", 65, 65, 70);
  page.text(`Status: ${statusLabel}`, leftCol, y + 70, 9.5, "F1", 65, 65, 70);

  page.text("CUSTOMER", rightCol, y + 20, 8.5, "F2", 140, 140, 145);
  page.text(
    `Name: ${sanitizeText(order.customer_name || "Customer")}`,
    rightCol,
    y + 38,
    10,
    "F2",
    23,
    23,
    23,
  );
  page.text(
    `Phone: ${sanitizeText(order.customer_phone || "Not provided")}`,
    rightCol,
    y + 55,
    9.5,
    "F1",
    65,
    65,
    70,
  );
  if (addressLines.length > 0) {
    page.text(`Address: ${addressLines[0]}`, rightCol, y + 70, 9, "F1", 65, 65, 70);
    if (addressLines[1]) {
      page.text(addressLines[1], rightCol + 38, y + 84, 9, "F1", 65, 65, 70);
    }
  }

  // Table header helper
  const drawTableHeader = (target, topY) => {
    target.rectFill(MARGIN, topY, contentWidth, 28, 23, 23, 23);
    target.text("#", MARGIN + 10, topY + 18, 9, "F2", 247, 181, 0);
    target.text("ITEM DESCRIPTION", MARGIN + 36, topY + 18, 9, "F2", 255, 255, 255);
    target.textRight("QTY", PAGE_WIDTH - MARGIN - 175, topY + 18, 9, "F2", 255, 255, 255);
    target.textRight("UNIT PRICE", PAGE_WIDTH - MARGIN - 92, topY + 18, 9, "F2", 255, 255, 255);
    target.textRight("SUBTOTAL", PAGE_WIDTH - MARGIN - 10, topY + 18, 9, "F2", 247, 181, 0);
    return topY + 28;
  };

  y += infoHeight + 24;
  page.text("ITEMIZED SUMMARY", MARGIN, y, 9.5, "F2", 23, 23, 23);
  y += 10;
  y = drawTableHeader(page, y);

  // Item rows (with automatic pagination)
  items.forEach((item, index) => {
    const qty = Number(item.quantity) || 1;
    const price = Number(item.price) || 0;
    const subtotal = item.subtotal !== undefined ? Number(item.subtotal) : price * qty;
    const nameLines = wrapText(item.name || "Product", 42).slice(0, 2);
    const rowHeight = Math.max(28, nameLines.length * 14 + 14);

    if (y + rowHeight > PAGE_HEIGHT - 160) {
      page = startPage();
      y = 48;
      page.text(`Mumbai Made - Order ${orderCode} (continued)`, MARGIN, y, 10, "F2", 23, 23, 23);
      y += 14;
      y = drawTableHeader(page, y);
    }

    if (index % 2 === 1) {
      page.rectFill(MARGIN, y, contentWidth, rowHeight, 248, 248, 249);
    }

    const baseLine = y + 18;
    page.text(String(index + 1), MARGIN + 10, baseLine, 9.5, "F1", 90, 90, 96);
    page.text(nameLines[0] || "Product", MARGIN + 36, baseLine, 9.8, "F2", 23, 23, 23);
    if (nameLines[1]) {
      page.text(nameLines[1], MARGIN + 36, baseLine + 13, 9.2, "F1", 70, 70, 76);
    }
    page.textRight(String(qty), PAGE_WIDTH - MARGIN - 175, baseLine, 9.5, "F1", 23, 23, 23);
    page.textRight(formatPdfPrice(price), PAGE_WIDTH - MARGIN - 92, baseLine, 9.5, "F1", 65, 65, 70);
    page.textRight(formatPdfPrice(subtotal), PAGE_WIDTH - MARGIN - 10, baseLine, 9.5, "F2", 23, 23, 23);

    y += rowHeight;
    page.line(MARGIN, y, PAGE_WIDTH - MARGIN, y, 0.5, 226, 226, 230);
  });

  // Totals box
  const totalItems = Number(order.item_count) || items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
  const totalAmount = Number(order.total_amount) || 0;

  y += 18;
  const totalsWidth = 230;
  const totalsX = PAGE_WIDTH - MARGIN - totalsWidth;
  page.rectFill(totalsX, y, totalsWidth, 58, 250, 250, 250);
  page.rectStroke(totalsX, y, totalsWidth, 58, 0.8, 224, 224, 228);

  page.text("Total Items", totalsX + 14, y + 20, 9.5, "F1", 80, 80, 86);
  page.textRight(String(totalItems), totalsX + totalsWidth - 14, y + 20, 9.5, "F2", 23, 23, 23);

  page.rectFill(totalsX, y + 30, totalsWidth, 28, 247, 181, 0);
  page.text("GRAND TOTAL", totalsX + 14, y + 48, 10, "F2", 23, 23, 23);
  page.textRight(
    formatPdfPrice(totalAmount),
    totalsX + totalsWidth - 14,
    y + 48,
    11.5,
    "F2",
    23,
    23,
    23,
  );

  // Thank you note
  page.text("Thank you for shopping with Mumbai Made!", MARGIN, y + 22, 11, "F2", 23, 23, 23);
  page.text(
    "Keep your order ID to track live delivery updates in My Orders.",
    MARGIN,
    y + 39,
    9,
    "F1",
    95,
    95,
    102,
  );

  // Footer across all pages
  pages.forEach((canvas, idx) => {
    const footerY = PAGE_HEIGHT - 38;
    canvas.line(MARGIN, footerY - 12, PAGE_WIDTH - MARGIN, footerY - 12, 0.6, 224, 224, 228);
    canvas.text(
      `Mumbai Made | Booking Confirmation | Order ${orderCode}`,
      MARGIN,
      footerY,
      8.5,
      "F1",
      120,
      120,
      126,
    );
    canvas.textRight(
      `Page ${idx + 1} of ${pages.length}`,
      PAGE_WIDTH - MARGIN,
      footerY,
      8.5,
      "F1",
      120,
      120,
      126,
    );
  });

  // Assemble valid PDF 1.4 object graph with exact xref byte offsets
  const encoder = new TextEncoder();
  const objects = [];
  const addObject = (body) => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObject(""); // placeholder 1
  const pagesId = addObject(""); // placeholder 2
  const fontRegularId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  const fontBoldId = addObject("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

  const pageIds = [];
  for (const canvas of pages) {
    const stream = canvas.toStream();
    const streamLen = encoder.encode(stream).length;
    const contentId = addObject(`<< /Length ${streamLen} >>\nstream\n${stream}\nendstream`);
    const pageId = addObject(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;

  const chunks = [];
  let offset = 0;
  const pushText = (text) => {
    const bytes = encoder.encode(text);
    chunks.push(bytes);
    offset += bytes.length;
  };

  pushText("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");

  const offsets = [0];
  objects.forEach((body, idx) => {
    offsets.push(offset);
    pushText(`${idx + 1} 0 obj\n${body}\nendobj\n`);
  });

  const xrefOffset = offset;
  pushText(`xref\n0 ${objects.length + 1}\n`);
  pushText("0000000000 65535 f \n");
  for (let i = 1; i <= objects.length; i += 1) {
    pushText(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }

  pushText(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`,
  );

  const totalBytes = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const output = new Uint8Array(totalBytes);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.length;
  }

  return output;
}

export function downloadOrderReceiptPdf(order) {
  const bytes = buildOrderReceiptPdfBytes(order);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const safeCode = sanitizeText(order.order_code || "order").replace(/[^a-zA-Z0-9_-]/g, "");
  link.href = url;
  link.download = `${safeCode}-booking-confirmation.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
