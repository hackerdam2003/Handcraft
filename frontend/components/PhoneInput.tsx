"use client";

export const COUNTRY_CODES = [
  { code: "+91", label: "🇮🇳 +91 (IN)" },
  { code: "+1", label: "🇺🇸 +1 (US/CA)" },
  { code: "+44", label: "🇬🇧 +44 (UK)" },
  { code: "+81", label: "🇯🇵 +81 (JP)" },
  { code: "+61", label: "🇦🇺 +61 (AU)" },
  { code: "+65", label: "🇸🇬 +65 (SG)" },
  { code: "+971", label: "🇦🇪 +971 (UAE)" },
  { code: "+49", label: "🇩🇪 +49 (DE)" },
  { code: "+33", label: "🇫🇷 +33 (FR)" },
  { code: "+82", label: "🇰🇷 +82 (KR)" },
  { code: "+63", label: "🇵🇭 +63 (PH)" },
  { code: "+62", label: "🇮🇩 +62 (ID)" },
  { code: "+55", label: "🇧🇷 +55 (BR)" },
  { code: "+60", label: "🇲🇾 +60 (MY)" },
  { code: "+977", label: "🇳🇵 +977 (NP)" },
  { code: "+880", label: "🇧🇩 +880 (BD)" },
];

export function splitIntlPhone(raw?: string | null): { code: string; number: string } {
  const s = (raw || "").trim();
  if (!s) return { code: "+91", number: "" };
  const matched = COUNTRY_CODES.find((c) => s.startsWith(c.code));
  if (matched) {
    return {
      code: matched.code,
      number: s.slice(matched.code.length).replace(/\D/g, ""),
    };
  }
  const digits = s.replace(/\D/g, "");
  return { code: "+91", number: digits };
}

export function isValidIntlPhone(raw?: string | null): boolean {
  const { number } = splitIntlPhone(raw);
  return number.length >= 7 && number.length <= 15;
}

export default function PhoneInput({
  value,
  onChange,
  required = false,
  placeholder = "Phone number",
  className = "",
}: {
  value: string;
  onChange: (fullPhone: string) => void;
  required?: boolean;
  placeholder?: string;
  className?: string;
}) {
  const { code, number } = splitIntlPhone(value);

  return (
    <div className={`flex gap-2 ${className}`}>
      <select
        aria-label="Country code"
        data-sfx="tab"
        value={code}
        onChange={(e) => onChange(number ? `${e.target.value} ${number}` : e.target.value)}
        className="sakura-input rounded-xl px-2.5 py-2.5 text-xs font-bold shrink-0 max-w-[125px]"
      >
        {COUNTRY_CODES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
      </select>
      <input
        required={required}
        type="tel"
        inputMode="numeric"
        maxLength={15}
        value={number}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, "");
          onChange(digits ? `${code} ${digits}` : "");
        }}
        placeholder={placeholder}
        className="sakura-input flex-1 min-w-0 rounded-xl px-3.5 py-2.5 text-sm"
      />
    </div>
  );
}
