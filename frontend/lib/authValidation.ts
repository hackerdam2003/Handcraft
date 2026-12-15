export interface PasswordCheck {
  score: number; // 0..4
  label: string;
  color: string;
  hasLength: boolean;
  hasUpper: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  isStrong: boolean;
}

export function checkPasswordStrength(password: string): PasswordCheck {
  const hasLength = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecial = /[^A-Za-z0-9]/.test(password);
  const score = [hasLength, hasUpper, hasNumber, hasSpecial].filter(Boolean).length;

  let label = "Weak";
  let color = "bg-rose-500";
  if (score === 2) {
    label = "Fair";
    color = "bg-amber-500";
  } else if (score === 3) {
    label = "Good";
    color = "bg-sky-500";
  } else if (score === 4) {
    label = "Strong";
    color = "bg-emerald-500";
  }

  return {
    score,
    label,
    color,
    hasLength,
    hasUpper,
    hasNumber,
    hasSpecial,
    isStrong: hasLength && hasUpper && hasNumber && hasSpecial,
  };
}

export function validateFullName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 2) return "Please enter your full name (at least 2 letters).";
  if (!/[A-Za-z]/.test(trimmed)) return "Name must contain letters (not just numbers).";
  return null;
}

export function validateEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "Please enter a valid email address (e.g. name@gmail.com).";
  }
  return null;
}

export function validateIndianPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return "Please enter a valid 10-digit Indian mobile number.";
  }
  return null;
}

export function friendlyAuthError(raw: string): string {
  const m = (raw || "").toLowerCase();
  if (m.includes("rate limit")) {
    return "Too many email requests in a short time. Please wait a few minutes or use Google Sign In.";
  }
  if (m.includes("unsupported provider") || m.includes("not enabled")) {
    return "Google Sign In is being enabled by the site admin. Please use Email Sign In for now.";
  }
  if (m.includes("invalid login credentials")) {
    return "Incorrect email or password. Please double-check and try again.";
  }
  if (m.includes("email not confirmed")) {
    return "Please confirm your email from your inbox before signing in.";
  }
  return raw || "Could not complete authentication.";
}
