const BANNED_RULES = [
  /@[a-zA-Z0-9._-]{2,}/i,
  /(https?:\/\/|www\.|\.[a-z]{2,4}(\/|\b))/i,
  /\b(instagram|insta|ig\b|whatsapp|wa\.me|telegram|t\.me|youtube|yt\b|facebook|fb\b|snapchat|dm\s*me|call\s*me)\b/i,
  /(\+?91[\s.-]?)?[6-9](\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d(\s|-|\.|_)*\d/,
];

export function hasBlockedContactInfo(text = "") {
  return BANNED_RULES.some((regex) => regex.test(text));
}
