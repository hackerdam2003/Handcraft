const RULES = [
  { p: /@[a-zA-Z0-9._-]{2,}/i, r: "Social handles (@username) are not allowed." },
  { p: /(https?:\/\/|www\.|\.[a-z]{2,4}(\/|\b))/i, r: "External links are not allowed." },
  {
    p: /\b(instagram|insta|ig|whatsapp|wa\.me|telegram|t\.me|youtube|facebook|snapchat|dm\s*me|call\s*me|contact\s*me|ping\s*me)\b/i,
    r: "Off-platform contact requests are not allowed.",
  },
  { p: /(\+?91[\s.-]?)?[6-9]([\s._-]*\d){9}/, r: "Phone numbers are not allowed." },
];

export function validateCleanText(t: string): { valid: boolean; reason?: string } {
  if (!t) return { valid: true };
  for (const x of RULES) {
    if (x.p.test(t)) return { valid: false, reason: x.r };
  }
  return { valid: true };
}

export function validateNoExternalContact(t: string): { ok: boolean; reason?: string } {
  const r = validateCleanText(t);
  return { ok: r.valid, reason: r.reason };
}
