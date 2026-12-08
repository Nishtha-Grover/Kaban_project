// Hand-written case-insensitive subsequence fuzzy matcher returning { score, indices } or null.
export function fuzzyMatch(query, text) {
  const q = String(query || '').trim().toLowerCase();
  const source = String(text || '');
  const lower = source.toLowerCase();

  if (!q) return { score: 0, indices: [] };

  const indices = [];
  let qi = 0;
  let score = 0;
  let prevMatch = -2;

  for (let i = 0; i < lower.length && qi < q.length; i++) {
    if (lower[i] === q[qi]) {
      indices.push(i);
      score += 1;
      if (i === prevMatch + 1) score += 5;
      if (i === 0 || /[\s\-_/.:]/.test(lower[i - 1])) score += 8;
      if (i < 3) score += 3;
      prevMatch = i;
      qi++;
    } else if (qi > 0) {
      score -= 0.1;
    }
  }

  if (qi < q.length) return null;
  return { score: Number(score.toFixed(2)), indices };
}
