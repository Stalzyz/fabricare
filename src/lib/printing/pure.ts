import QRCode from "qrcode";

export interface ReceiptLineItem {
  serviceName: string;
  garmentType: string;
  quantity: number;
  unitPaise: number;
  totalPaise: number;
}

export interface ReceiptData {
  orgName: string;
  locationName: string;
  locationCode: string;
  address?: string | null;
  gstNumber?: string | null;
  phone?: string | null;
  receiptHeader?: string | null;
  receiptFooter?: string | null;
  invoiceNumber: string;
  orderNumber: string;
  createdAt: Date;
  promisedAt?: Date | null;
  customerName: string;
  customerMobile: string;
  lines: ReceiptLineItem[];
  subtotalPaise: number;
  expressSurchargePaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
  paidPaise: number;
  balancePaise: number;
  paymentMethod?: string | null;
}

export interface GarmentTagData {
  tagCode: string;
  orderNumber: string;
  garmentType: string;
  serviceKey: string;
  serviceName?: string;
  customerName: string;
  customerMobileMasked: string;
  qrPayload: string;
  promisedAt?: Date | null;
  isExpress?: boolean;
  colour?: string | null;
  brand?: string | null;
  declaredDamage?: string | null;
  specialNotes?: string | null;
}

const rupees = (p: number) => `Rs ${(p / 100).toFixed(2)}`;

/** Formats a two-column thermal line with left and right text aligned */
export function formatThermalLine(left: string, right: string, width = 42): string {
  const r = right.trim();
  const availableLeft = width - r.length - 1;
  const l = left.length > availableLeft ? left.slice(0, availableLeft) : left;
  const spaces = Math.max(1, width - l.length - r.length);
  return `${l}${" ".repeat(spaces)}${r}`;
}

/** Centers a single line of text */
export function formatCenter(text: string, width = 42): string {
  const t = text.trim();
  if (t.length >= width) return t.slice(0, width);
  const leftPad = Math.floor((width - t.length) / 2);
  const rightPad = width - t.length - leftPad;
  return `${" ".repeat(leftPad)}${t}${" ".repeat(rightPad)}`;
}

/** Formats divider rule */
export function formatDivider(char = "-", width = 42): string {
  return char.repeat(width);
}

/** Generates formatted plain text for standard ESC/POS or thermal serial printers */
export function buildThermalReceiptText(data: ReceiptData, width = 42): string {
  const lines: string[] = [];

  // Header
  lines.push(formatCenter(data.orgName.toUpperCase(), width));
  lines.push(formatCenter(data.locationName, width));
  if (data.address) lines.push(formatCenter(data.address, width));
  if (data.phone) lines.push(formatCenter(`Tel: ${data.phone}`, width));
  if (data.gstNumber) lines.push(formatCenter(`GSTIN: ${data.gstNumber}`, width));
  if (data.receiptHeader) lines.push(formatCenter(data.receiptHeader, width));

  lines.push(formatDivider("=", width));
  lines.push(formatThermalLine(`INVOICE: ${data.invoiceNumber}`, data.createdAt.toLocaleDateString(), width));
  lines.push(formatThermalLine(`ORDER: ${data.orderNumber}`, data.createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), width));
  lines.push(formatThermalLine(`CUSTOMER: ${data.customerName}`, data.customerMobile, width));
  if (data.promisedAt) {
    lines.push(formatThermalLine("READY BY:", new Date(data.promisedAt).toLocaleDateString(), width));
  }

  lines.push(formatDivider("-", width));
  lines.push(formatThermalLine("ITEM / SERVICE", "QTY   AMOUNT", width));
  lines.push(formatDivider("-", width));

  for (const item of data.lines) {
    const itemDesc = `${item.garmentType} (${item.serviceName})`;
    const priceDesc = `${item.quantity} x ${(item.unitPaise / 100).toFixed(0)}  ${(item.totalPaise / 100).toFixed(2)}`;
    lines.push(formatThermalLine(itemDesc, priceDesc, width));
  }

  lines.push(formatDivider("-", width));
  lines.push(formatThermalLine("Subtotal:", rupees(data.subtotalPaise), width));
  if (data.expressSurchargePaise > 0) {
    lines.push(formatThermalLine("Express Surcharge:", rupees(data.expressSurchargePaise), width));
  }
  if (data.discountPaise > 0) {
    lines.push(formatThermalLine("Discount:", `-${rupees(data.discountPaise)}`, width));
  }
  if (data.taxPaise > 0) {
    lines.push(formatThermalLine("GST (Tax):", rupees(data.taxPaise), width));
  }

  lines.push(formatDivider("=", width));
  lines.push(formatThermalLine("NET TOTAL:", rupees(data.totalPaise), width));
  lines.push(formatThermalLine("PAID:", rupees(data.paidPaise), width));
  lines.push(formatThermalLine("BALANCE DUE:", rupees(data.balancePaise), width));
  if (data.paymentMethod) {
    lines.push(formatThermalLine("Payment Method:", data.paymentMethod, width));
  }

  lines.push(formatDivider("-", width));
  if (data.receiptFooter) {
    lines.push(formatCenter(data.receiptFooter, width));
  }
  lines.push(formatCenter("Thank you for your business!", width));

  return lines.join("\n");
}

/** Generates base64 QR Data URL for display or thermal printing */
export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 140,
  });
}

/** Generates raw SVG QR code string */
export async function generateQrSvg(text: string): Promise<string> {
  return QRCode.toString(text, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 1,
    width: 120,
  });
}

/**
 * Builds raw ESC/POS binary command buffer for direct IP/USB/Bluetooth thermal printing.
 */
export function buildEscPosReceipt(data: ReceiptData): Uint8Array {
  const ESC = 0x1b;
  const GS = 0x1d;

  const text = buildThermalReceiptText(data, 42);
  const encoder = new TextEncoder();
  const textBytes = encoder.encode(text);

  const init = [ESC, 0x40]; // ESC @ - Initialize
  const boldOn = [ESC, 0x45, 1]; // ESC E 1 - Turn on emphasized mode
  const boldOff = [ESC, 0x45, 0];
  const lineFeed = [0x0a, 0x0a, 0x0a, 0x0a]; // 4 blank lines before cut
  const cut = [GS, 0x56, 66, 0]; // GS V 66 0 - Partial cut

  return new Uint8Array([
    ...init,
    ...boldOn,
    ...encoder.encode(formatCenter(data.orgName.toUpperCase(), 42) + "\n"),
    ...boldOff,
    ...textBytes,
    ...lineFeed,
    ...cut,
  ]);
}
