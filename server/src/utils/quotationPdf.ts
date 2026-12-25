export type QuotationMenuItem =
  | string
  | {
      name?: string;
      description?: string;
      foodCategory?: string;
      image?: string;
    };

export interface QuotationPdfInput {
  bookingId: string;
  issueDate: Date;
  bookingStatus: string;
  paymentStatus: string;
  transactionId?: string;
  eventType: string;
  eventDate: Date;
  eventLocation: string;
  guestCount: number;
  specialRequirements?: string;
  packageName: string;
  packageCategory?: string;
  packageDescription?: string;
  pricePerPerson: number;
  totalAmount: number;
  menuItems?: QuotationMenuItem[];
  customer?: { name?: string; email?: string; phone?: string } | null;
  manager?: { name?: string; email?: string; phone?: string; businessName?: string } | null;
}

const PAGE_WIDTH = 595.28; // A4 pt
const PAGE_HEIGHT = 841.89; // A4 pt
const MARGIN_X = 44;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2;
const BOTTOM_MARGIN = 58;

type FontKey = 'F1' | 'F2'; // F1 = Helvetica, F2 = Helvetica-Bold

function sanitizePdfText(value: unknown): string {
  const raw = String(value ?? '');
  return raw
    .replace(/৳/g, 'BDT ')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '-')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function escapePdfString(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `BDT ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(date: Date, includeTime = false): string {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return 'N/A';
  const options: Intl.DateTimeFormatOptions = includeTime
    ? {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }
    : {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
      };
  return sanitizePdfText(date.toLocaleString('en-US', options));
}

function approximateTextWidth(text: string, fontSize: number, bold = false): number {
  const avgFactor = bold ? 0.56 : 0.51;
  return text.length * fontSize * avgFactor;
}

function wrapText(text: string, maxWidth: number, fontSize: number, bold = false): string[] {
  const cleaned = sanitizePdfText(text);
  if (!cleaned) return [];

  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (approximateTextWidth(candidate, fontSize, bold) <= maxWidth) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = word;
    } else {
      // Break extraordinarily long single tokens safely.
      let chunk = '';
      for (const char of word) {
        if (approximateTextWidth(chunk + char, fontSize, bold) > maxWidth && chunk) {
          lines.push(chunk);
          chunk = char;
        } else {
          chunk += char;
        }
      }
      current = chunk;
    }
  }

  if (current) lines.push(current);
  return lines;
}

function rgb(hex: string): string {
  const clean = hex.replace('#', '');
  const r = (parseInt(clean.slice(0, 2), 16) / 255).toFixed(3);
  const g = (parseInt(clean.slice(2, 4), 16) / 255).toFixed(3);
  const b = (parseInt(clean.slice(4, 6), 16) / 255).toFixed(3);
  return `${r} ${g} ${b}`;
}

class PdfPageBuilder {
  private pages: string[][] = [];
  private current: string[] = [];
  y = PAGE_HEIGHT;

  constructor() {
    this.addPage();
  }

  addPage() {
    this.current = [];
    this.pages.push(this.current);
    this.y = PAGE_HEIGHT - 44;
  }

  ensureSpace(requiredHeight: number) {
    if (this.y - requiredHeight < BOTTOM_MARGIN) {
      this.addPage();
      this.drawContinuationHeader();
    }
  }

  private drawContinuationHeader() {
    this.rect(MARGIN_X, this.y - 2, CONTENT_WIDTH, 1.2, '#EA580C');
    this.text('CaterPro — Catering Quotation (continued)', MARGIN_X, this.y + 8, 9, 'F2', '#9A3412');
    this.y -= 24;
  }

  rect(x: number, y: number, w: number, h: number, fillHex?: string, strokeHex?: string, lineWidth = 0.75) {
    const cmds: string[] = ['q'];
    if (fillHex) cmds.push(`${rgb(fillHex)} rg`);
    if (strokeHex) {
      cmds.push(`${rgb(strokeHex)} RG`);
      cmds.push(`${lineWidth.toFixed(2)} w`);
    }
    cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
    if (fillHex && strokeHex) cmds.push('B');
    else if (fillHex) cmds.push('f');
    else if (strokeHex) cmds.push('S');
    cmds.push('Q');
    this.current.push(cmds.join('\n'));
  }

  line(x1: number, y1: number, x2: number, y2: number, strokeHex = '#E5E7EB', lineWidth = 0.75) {
    this.current.push(
      `q\n${rgb(strokeHex)} RG\n${lineWidth.toFixed(2)} w\n${x1.toFixed(2)} ${y1.toFixed(2)} m\n${x2.toFixed(2)} ${y2.toFixed(2)} l\nS\nQ`,
    );
  }

  text(
    value: string,
    x: number,
    y: number,
    fontSize: number,
    font: FontKey = 'F1',
    colorHex = '#111827',
  ) {
    const safe = escapePdfString(sanitizePdfText(value));
    if (!safe) return;
    this.current.push(
      `BT\n/${font} ${fontSize.toFixed(2)} Tf\n${rgb(colorHex)} rg\n1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm\n(${safe}) Tj\nET`,
    );
  }

  textRight(
    value: string,
    rightX: number,
    y: number,
    fontSize: number,
    font: FontKey = 'F1',
    colorHex = '#111827',
  ) {
    const safe = sanitizePdfText(value);
    const width = approximateTextWidth(safe, fontSize, font === 'F2');
    this.text(safe, rightX - width, y, fontSize, font, colorHex);
  }

  getPages(): string[] {
    const total = this.pages.length;
    return this.pages.map((commands, index) => {
      const footerLines = [
        `q\n${rgb('#E5E7EB')} RG\n0.60 w\n${MARGIN_X.toFixed(2)} 42.00 m\n${(PAGE_WIDTH - MARGIN_X).toFixed(2)} 42.00 l\nS\nQ`,
        `BT\n/F1 8.00 Tf\n${rgb('#6B7280')} rg\n1 0 0 1 ${MARGIN_X.toFixed(2)} 28.00 Tm\n(${escapePdfString('Generated by CaterPro - Catering Service Management Platform')}) Tj\nET`,
        `BT\n/F1 8.00 Tf\n${rgb('#6B7280')} rg\n1 0 0 1 ${(PAGE_WIDTH - MARGIN_X - 52).toFixed(2)} 28.00 Tm\n(${escapePdfString(`Page ${index + 1} of ${total}`)}) Tj\nET`,
      ];
      return [...commands, ...footerLines].join('\n');
    });
  }
}

function compilePdfDocument(contentStreams: string[]): Buffer {
  const objects: string[] = [];
  const addObject = (body: string): number => {
    objects.push(body);
    return objects.length;
  };

  const catalogId = addObject(''); // placeholder 1
  const pagesId = addObject(''); // placeholder 2
  const fontRegularId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  const fontBoldId = addObject('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');

  const pageIds: number[] = [];

  for (const stream of contentStreams) {
    const streamLength = Buffer.byteLength(stream, 'latin1');
    const contentId = addObject(
      `<< /Length ${streamLength} >>\nstream\n${stream}\nendstream`,
    );
    const pageId = addObject(
      `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PAGE_WIDTH.toFixed(2)} ${PAGE_HEIGHT.toFixed(2)}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> >> /Contents ${contentId} 0 R >>`,
    );
    pageIds.push(pageId);
  }

  objects[catalogId - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objects[pagesId - 1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`;

  const chunks: string[] = ['%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'];
  const offsets: number[] = [0];
  let byteOffset = Buffer.byteLength(chunks[0], 'latin1');

  for (let i = 0; i < objects.length; i += 1) {
    offsets.push(byteOffset);
    const objStr = `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    chunks.push(objStr);
    byteOffset += Buffer.byteLength(objStr, 'latin1');
  }

  const xrefOffset = byteOffset;
  chunks.push(`xref\n0 ${objects.length + 1}\n`);
  chunks.push('0000000000 65535 f \n');
  for (let i = 1; i <= objects.length; i += 1) {
    chunks.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  chunks.push(
    `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`,
  );

  return Buffer.from(chunks.join(''), 'latin1');
}

export function generateQuotationPdf(input: QuotationPdfInput): Buffer {
  const doc = new PdfPageBuilder();
  const shortId = input.bookingId.slice(-8).toUpperCase();
  const quoteRef = `QT-${shortId}`;

  // Brand header banner
  const bannerHeight = 82;
  const bannerY = PAGE_HEIGHT - bannerHeight;
  doc.rect(0, bannerY, PAGE_WIDTH, bannerHeight, '#EA580C');
  doc.rect(0, bannerY - 4, PAGE_WIDTH, 4, '#9A3412');

  doc.text('CaterPro', MARGIN_X, bannerY + 46, 24, 'F2', '#FFFFFF');
  doc.text(
    'APPROVED CATERING QUOTATION',
    MARGIN_X,
    bannerY + 24,
    9.5,
    'F2',
    '#FFEDD5',
  );

  doc.textRight(`Quote #: ${quoteRef}`, PAGE_WIDTH - MARGIN_X, bannerY + 50, 11, 'F2', '#FFFFFF');
  doc.textRight(
    `Issued: ${formatDate(input.issueDate)}`,
    PAGE_WIDTH - MARGIN_X,
    bannerY + 34,
    9,
    'F1',
    '#FFEDD5',
  );
  doc.textRight(
    `Status: ${input.bookingStatus.toUpperCase()}`,
    PAGE_WIDTH - MARGIN_X,
    bannerY + 19,
    9,
    'F2',
    '#FFFFFF',
  );

  doc.y = bannerY - 26;

  // Two-column Customer & Catering Manager boxes
  const colGap = 14;
  const colWidth = (CONTENT_WIDTH - colGap) / 2;
  const boxHeight = 84;
  const boxY = doc.y - boxHeight;

  // Customer card
  doc.rect(MARGIN_X, boxY, colWidth, boxHeight, '#F9FAFB', '#E5E7EB');
  doc.text('PREPARED FOR (CUSTOMER)', MARGIN_X + 12, boxY + boxHeight - 18, 7.5, 'F2', '#EA580C');
  doc.text(input.customer?.name || 'Customer', MARGIN_X + 12, boxY + boxHeight - 36, 11, 'F2', '#111827');
  doc.text(input.customer?.email || 'Not provided', MARGIN_X + 12, boxY + boxHeight - 52, 9, 'F1', '#4B5563');
  if (input.customer?.phone) {
    doc.text(input.customer.phone, MARGIN_X + 12, boxY + boxHeight - 66, 9, 'F1', '#4B5563');
  }

  // Manager card
  const rightBoxX = MARGIN_X + colWidth + colGap;
  doc.rect(rightBoxX, boxY, colWidth, boxHeight, '#FFF7ED', '#FED7AA');
  doc.text('CATERING PROVIDER', rightBoxX + 12, boxY + boxHeight - 18, 7.5, 'F2', '#EA580C');
  doc.text(
    input.manager?.businessName || input.manager?.name || 'CaterPro Partner',
    rightBoxX + 12,
    boxY + boxHeight - 36,
    11,
    'F2',
    '#111827',
  );
  doc.text(input.manager?.email || 'Not provided', rightBoxX + 12, boxY + boxHeight - 52, 9, 'F1', '#4B5563');
  if (input.manager?.phone) {
    doc.text(input.manager.phone, rightBoxX + 12, boxY + boxHeight - 66, 9, 'F1', '#4B5563');
  }

  doc.y = boxY - 22;

  // Event Details Section
  doc.text('EVENT DETAILS', MARGIN_X, doc.y, 10, 'F2', '#111827');
  doc.line(MARGIN_X, doc.y - 5, PAGE_WIDTH - MARGIN_X, doc.y - 5, '#EA580C', 1.2);
  doc.y -= 20;

  const eventRows: Array<[string, string, string, string]> = [
    ['Event Type', input.eventType, 'Event Date', formatDate(input.eventDate, true)],
    ['Booking ID', `#${shortId}`, 'Guest Count', `${input.guestCount} guests`],
    ['Booking Status', input.bookingStatus, 'Payment Status', input.paymentStatus],
  ];

  for (const [l1, v1, l2, v2] of eventRows) {
    doc.ensureSpace(20);
    doc.text(l1, MARGIN_X, doc.y, 8.5, 'F2', '#6B7280');
    doc.text(v1, MARGIN_X + 86, doc.y, 9.5, 'F1', '#111827');
    doc.text(l2, MARGIN_X + CONTENT_WIDTH / 2 + 6, doc.y, 8.5, 'F2', '#6B7280');
    doc.text(v2, MARGIN_X + CONTENT_WIDTH / 2 + 94, doc.y, 9.5, 'F1', '#111827');
    doc.y -= 17;
  }

  const locationLines = wrapText(input.eventLocation, CONTENT_WIDTH - 90, 9.5);
  doc.ensureSpace(Math.max(18, locationLines.length * 13 + 8));
  doc.text('Location', MARGIN_X, doc.y, 8.5, 'F2', '#6B7280');
  for (const line of locationLines) {
    doc.text(line, MARGIN_X + 86, doc.y, 9.5, 'F1', '#111827');
    doc.y -= 13;
  }

  if (input.transactionId) {
    doc.y -= 3;
    doc.text('Transaction', MARGIN_X, doc.y, 8.5, 'F2', '#6B7280');
    doc.text(input.transactionId, MARGIN_X + 86, doc.y, 9, 'F1', '#111827');
    doc.y -= 14;
  }

  doc.y -= 12;

  // Package & Pricing Table
  doc.ensureSpace(115);
  doc.text('QUOTATION SUMMARY', MARGIN_X, doc.y, 10, 'F2', '#111827');
  doc.line(MARGIN_X, doc.y - 5, PAGE_WIDTH - MARGIN_X, doc.y - 5, '#EA580C', 1.2);
  doc.y -= 16;

  // Table header
  const tableHeaderH = 24;
  const tableY = doc.y - tableHeaderH;
  doc.rect(MARGIN_X, tableY, CONTENT_WIDTH, tableHeaderH, '#1F2937');
  doc.text('PACKAGE DESCRIPTION', MARGIN_X + 10, tableY + 8, 8.5, 'F2', '#FFFFFF');
  doc.textRight('UNIT PRICE', MARGIN_X + CONTENT_WIDTH - 155, tableY + 8, 8.5, 'F2', '#FFFFFF');
  doc.textRight('GUESTS', MARGIN_X + CONTENT_WIDTH - 92, tableY + 8, 8.5, 'F2', '#FFFFFF');
  doc.textRight('TOTAL', MARGIN_X + CONTENT_WIDTH - 10, tableY + 8, 8.5, 'F2', '#FFFFFF');
  doc.y = tableY;

  const pkgDescLines = input.packageDescription
    ? wrapText(input.packageDescription, 235, 8.2).slice(0, 3)
    : [];
  const rowHeight = Math.max(44, 30 + pkgDescLines.length * 11);
  const rowY = doc.y - rowHeight;
  doc.rect(MARGIN_X, rowY, CONTENT_WIDTH, rowHeight, '#FFFFFF', '#E5E7EB');
  doc.text(
    input.packageCategory ? `${input.packageName} (${input.packageCategory})` : input.packageName,
    MARGIN_X + 10,
    rowY + rowHeight - 16,
    10,
    'F2',
    '#111827',
  );
  let descY = rowY + rowHeight - 29;
  for (const line of pkgDescLines) {
    doc.text(line, MARGIN_X + 10, descY, 8.2, 'F1', '#6B7280');
    descY -= 11;
  }

  const priceRowY = rowY + rowHeight - 18;
  doc.textRight(formatMoney(input.pricePerPerson), MARGIN_X + CONTENT_WIDTH - 155, priceRowY, 9.2, 'F1', '#111827');
  doc.textRight(String(input.guestCount), MARGIN_X + CONTENT_WIDTH - 92, priceRowY, 9.2, 'F1', '#111827');
  doc.textRight(formatMoney(input.totalAmount), MARGIN_X + CONTENT_WIDTH - 10, priceRowY, 9.5, 'F2', '#111827');

  // Grand total bar
  const totalBarH = 34;
  const totalBarY = rowY - totalBarH - 6;
  doc.rect(MARGIN_X + CONTENT_WIDTH - 250, totalBarY, 250, totalBarH, '#FFF7ED', '#FDBA74');
  doc.text('TOTAL QUOTATION AMOUNT', MARGIN_X + CONTENT_WIDTH - 238, totalBarY + 13, 8.2, 'F2', '#9A3412');
  doc.textRight(formatMoney(input.totalAmount), MARGIN_X + CONTENT_WIDTH - 12, totalBarY + 12, 12, 'F2', '#EA580C');

  doc.y = totalBarY - 22;

  // Menu items
  const menuItems = input.menuItems ?? [];
  if (menuItems.length > 0) {
    doc.ensureSpace(44);
    doc.text('INCLUDED MENU ITEMS', MARGIN_X, doc.y, 10, 'F2', '#111827');
    doc.line(MARGIN_X, doc.y - 5, PAGE_WIDTH - MARGIN_X, doc.y - 5, '#EA580C', 1.2);
    doc.y -= 18;

    for (const item of menuItems) {
      if (typeof item === 'string') {
        const lines = wrapText(`- ${item}`, CONTENT_WIDTH - 10, 9.2);
        doc.ensureSpace(lines.length * 13 + 4);
        for (const line of lines) {
          doc.text(line, MARGIN_X + 6, doc.y, 9.2, 'F1', '#374151');
          doc.y -= 13;
        }
      } else if (item && typeof item === 'object') {
        const title = item.foodCategory
          ? `- ${item.name || 'Menu Item'} [${item.foodCategory}]`
          : `- ${item.name || 'Menu Item'}`;
        const descLines = item.description
          ? wrapText(item.description, CONTENT_WIDTH - 28, 8.5)
          : [];
        doc.ensureSpace(14 + descLines.length * 11 + 4);
        doc.text(title, MARGIN_X + 6, doc.y, 9.2, 'F2', '#111827');
        doc.y -= 12.5;
        for (const dLine of descLines) {
          doc.text(dLine, MARGIN_X + 18, doc.y, 8.5, 'F1', '#6B7280');
          doc.y -= 11;
        }
        doc.y -= 2;
      }
    }

    doc.y -= 10;
  }

  // Special requirements
  if (input.specialRequirements?.trim()) {
    const reqLines = wrapText(input.specialRequirements, CONTENT_WIDTH - 24, 9);
    const reqHeight = Math.max(36, 20 + reqLines.length * 12.5);
    doc.ensureSpace(reqHeight + 24);
    doc.text('SPECIAL REQUIREMENTS', MARGIN_X, doc.y, 10, 'F2', '#111827');
    doc.line(MARGIN_X, doc.y - 5, PAGE_WIDTH - MARGIN_X, doc.y - 5, '#EA580C', 1.2);
    doc.y -= 14;
    const reqBoxY = doc.y - reqHeight;
    doc.rect(MARGIN_X, reqBoxY, CONTENT_WIDTH, reqHeight, '#F9FAFB', '#E5E7EB');
    let lineY = reqBoxY + reqHeight - 16;
    for (const line of reqLines) {
      doc.text(line, MARGIN_X + 12, lineY, 9, 'F1', '#374151');
      lineY -= 12.5;
    }
    doc.y = reqBoxY - 18;
  }

  // Terms / Payment Policy note
  doc.ensureSpace(58);
  const noteH = 44;
  const noteY = doc.y - noteH;
  doc.rect(MARGIN_X, noteY, CONTENT_WIDTH, noteH, '#FFF7ED', '#FED7AA');
  doc.text('PAYMENT POLICY & TERMS', MARGIN_X + 12, noteY + noteH - 15, 8.2, 'F2', '#9A3412');
  doc.text(
    'This quotation reflects the fixed package price per person calculated on the CaterPro server.',
    MARGIN_X + 12,
    noteY + noteH - 27,
    8.2,
    'F1',
    '#7C2D12',
  );
  doc.text(
    'Full payment is due once the catering service is marked Completed and is verified via SSLCommerz.',
    MARGIN_X + 12,
    noteY + noteH - 38,
    8.2,
    'F1',
    '#7C2D12',
  );

  return compilePdfDocument(doc.getPages());
}
