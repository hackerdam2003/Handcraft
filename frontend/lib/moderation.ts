const BANNED_PATTERNS: { pattern: RegExp; reason: string }[] = [
  { pattern: /@[a-zA-Z0-9._-]{2,}/i, reason: "Social media handles (@username) are not allowed." },
  { pattern: /(https?:\/\/|www\.|\.[a-z]{2,4}(\/|\b))/i, reason: "External website links are not allowed." },
  {
    pattern: /\b(instagram|insta|ig\b|whatsapp|wa\.me|telegram|t\.me|youtube|yt\b|facebook|fb\b|snapchat|dm\s*me|call\s*me|contact\s*me|ping\s*me)\b/i,
    reason: "Social media names or off-platform contact requests are not allowed.",
  },
  {
    pattern: /(\+?91[\s.-]?)?[6-9](\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d/,
    reason: "Phone numbers are not allowed in listings or profiles.",
  },
];

export function validateCleanText(text: string): { valid: boolean; reason?: string } {
  if (!text) return { valid: true };
  for (const rule of BANNED_PATTERNS) {
    if (rule.pattern.test(text)) {
      return { valid: false, reason: rule.reason };
    }
  }
  return { valid: true };
}

export function validateNoExternalContact(text: string): { ok: boolean; reason?: string } { const r = validateCleanText(text); return { ok: r.valid, reason: r.reason }; }

export function validateNoExternalContact(text: string): { ok: boolean; reason?: string } { const r = validateCleanText(text); return { ok: r.valid, reason: r.reason }; }
