const PREFIX: Record<string, string> = { PICKUP_POINT: "PP", FACTORY: "FA" };

/** City/area slug -> 3 letters, e.g. "Coimbatore" -> "COI". */
export function citySlug(city: string): string {
  const s = city.normalize("NFKD").replace(/[^A-Za-z]/g, "").toUpperCase();
  return (s.slice(0, 3) || "LOC").padEnd(3, "X");
}

/** Next code given the codes already used with the same type+city prefix. */
export function nextLocationCode(
  type: "PICKUP_POINT" | "FACTORY",
  city: string,
  existingCodes: string[]
): string {
  const base = `${PREFIX[type]}-${citySlug(city)}-`;
  let max = 0;
  for (const c of existingCodes) {
    if (c.startsWith(base)) {
      const n = parseInt(c.slice(base.length), 10);
      if (!Number.isNaN(n)) max = Math.max(max, n);
    }
  }
  return `${base}${String(max + 1).padStart(2, "0")}`;
}
