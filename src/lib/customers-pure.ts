// Duplicate detection helpers (pure).

function norm(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
}

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length][b.length];
}

/** 0..1 similarity between two names. */
export function nameSimilarity(a: string, b: string): number {
  const x = norm(a), y = norm(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
}

export interface CandidateCustomer {
  id: string;
  name: string;
  mobile: string;
  alternateMobile?: string | null;
}

/** Possible duplicates to warn about (exact mobile is blocked by the unique index). */
export function findPossibleDuplicates(
  input: { name: string; mobile: string; alternateMobile?: string | null },
  existing: CandidateCustomer[],
  threshold = 0.8
): CandidateCustomer[] {
  return existing.filter((c) => {
    if (c.mobile === input.mobile) return false;
    const sharesNumber =
      (input.alternateMobile && (c.mobile === input.alternateMobile || c.alternateMobile === input.alternateMobile)) ||
      (c.alternateMobile && c.alternateMobile === input.mobile);
    return sharesNumber || nameSimilarity(c.name, input.name) >= threshold;
  });
}
