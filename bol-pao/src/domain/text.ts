export function normalise(text: string): string {
  return text
    // NFC gives one spelling for Devanagari nukta letters (ड़ as one character or ड + ़).
    .normalize("NFC")
    // Chandrabindu (ँ) and anusvara (ं) are interchangeable spellings of the nasal sound: "चाँद" / "चांद".
    .replace(/\u0901/g, "\u0902")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokens(text: string): string[] {
  const clean = normalise(text);
  return clean ? clean.split(" ") : [];
}

export function containsPhrase(haystack: string, phrase: string): boolean {
  const p = normalise(phrase);
  return p.length > 0 && ` ${normalise(haystack)} `.includes(` ${p} `);
}

export function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row.push(Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost));
    }
    prev = row;
  }
  return prev[b.length];
}
