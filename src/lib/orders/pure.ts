// Pure order helpers (no DB) so they are unit-testable.

export function formatOrderNumber(locationCode: string, date: Date, seq: number): string {
  const yy = String(date.getUTCFullYear()).slice(-2);
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${locationCode}-${yy}${mm}-${String(seq).padStart(4, "0")}`;
}

export function periodOf(date: Date): string {
  return formatOrderNumber("X", date, 0).split("-")[1];
}

/** Tag code printed on the garment: unique, readable, scannable. */
export function garmentTagCode(orderNumber: string, index: number): string {
  return `${orderNumber}-G${String(index).padStart(2, "0")}`;
}

export interface TagPayload {
  o: string; // order id
  g: string; // garment id
  l: string; // origin location id
  t: string; // tag code
}

/** String stored in the QR / barcode. */
export function encodeTag(p: TagPayload): string {
  return `DC1|${p.o}|${p.g}|${p.l}|${p.t}`;
}

export function decodeTag(s: string): TagPayload | null {
  const parts = s.split("|");
  if (parts.length !== 5 || parts[0] !== "DC1") return null;
  return { o: parts[1], g: parts[2], l: parts[3], t: parts[4] };
}

export interface LineInput {
  serviceKey: string;
  garmentType: string;
  quantity: number;
}

export type PriceLookup = (serviceKey: string, garmentType: string) => number | undefined;

/** Location override wins; falls back to the default list. */
export function makePriceLookup(
  override: Map<string, number> | undefined,
  base: Map<string, number>
): PriceLookup {
  return (s, g) => override?.get(`${s}|${g}`) ?? base.get(`${s}|${g}`);
}

export interface Totals {
  lines: { serviceKey: string; garmentType: string; quantity: number; unitPaise: number; totalPaise: number }[];
  subtotalPaise: number;
  expressSurchargePaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
}

export class PriceMissingError extends Error {
  constructor(public serviceKey: string, public garmentType: string) {
    super(`No price for ${serviceKey} / ${garmentType}`);
  }
}

/** All money in integer paise. Tax is exclusive GST applied after discount. */
export function computeTotals(
  lines: LineInput[],
  lookup: PriceLookup,
  opts: { express?: boolean; expressPercent?: number; discountPaise?: number; gstPercent?: number } = {}
): Totals {
  const priced = lines.map((l) => {
    const unit = lookup(l.serviceKey, l.garmentType);
    if (unit === undefined) throw new PriceMissingError(l.serviceKey, l.garmentType);
    return { ...l, unitPaise: unit, totalPaise: unit * l.quantity };
  });
  const subtotal = priced.reduce((a, l) => a + l.totalPaise, 0);
  const surcharge = opts.express ? Math.round((subtotal * (opts.expressPercent ?? 50)) / 100) : 0;
  const discount = Math.min(opts.discountPaise ?? 0, subtotal + surcharge);
  const taxable = subtotal + surcharge - discount;
  const tax = Math.round((taxable * (opts.gstPercent ?? 0)) / 100);
  return {
    lines: priced,
    subtotalPaise: subtotal,
    expressSurchargePaise: surcharge,
    discountPaise: discount,
    taxPaise: tax,
    totalPaise: taxable + tax,
  };
}

/** Revenue stays with the origin; money taken elsewhere creates a settlement. */
export function settlementFor(paymentLocationId: string, originLocationId: string, amountPaise: number) {
  if (paymentLocationId === originLocationId) return null;
  return { fromLocationId: paymentLocationId, toLocationId: originLocationId, amountPaise };
}
