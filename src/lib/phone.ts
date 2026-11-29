/**
 * Production-Grade Indian Mobile Number Validator & Normalizer
 * Enforces:
 * 1. Valid 10-digit format starting with Indian telecom prefixes: 6, 7, 8, 9
 * 2. Normalizes prefixes: removes +91, 0, spaces, dashes, parentheses
 * 3. Rejects repetitive fraud/dummy numbers (e.g., 9999999999, 8888888888, 7777777777)
 * 4. Rejects sequential ascending/descending test numbers (e.g., 9876543210, 6789012345, 9898989898)
 * 5. Rejects obvious test/scam patterns (e.g., 9000000000, 9123456789)
 */

const KNOWN_DUMMY_PATTERNS = new Set([
  "9876543210",
  "9876543211",
  "9876543212",
  "9123456789",
  "6789012345",
  "9898989898",
  "9191919191",
  "9090909090",
  "9292929292",
  "8989898989",
  "7878787878",
  "9000000000",
  "8000000000",
  "7000000000",
  "6000000000",
  "9988776655",
]);

export interface PhoneValidationResult {
  isValid: boolean;
  normalized: string; // 10 digits
  formatted: string; // +91 98765 43210
  error?: string;
}

export function validateAndNormalizeIndianPhone(rawPhone: string | null | undefined): PhoneValidationResult {
  if (!rawPhone || typeof rawPhone !== "string") {
    return { isValid: false, normalized: "", formatted: "", error: "Phone number is required." };
  }

  // Strip all non-numeric characters (spaces, dashes, parentheses, plus)
  let clean = rawPhone.replace(/\D/g, "");

  // Strip country code (+91 or 91) if 12 digits
  if (clean.length === 12 && clean.startsWith("91")) {
    clean = clean.slice(2);
  } else if (clean.length === 11 && clean.startsWith("0")) {
    // Strip leading 0
    clean = clean.slice(1);
  }

  // Must be exactly 10 digits
  if (clean.length !== 10) {
    return {
      isValid: false,
      normalized: clean,
      formatted: rawPhone,
      error: `Invalid phone number length (${clean.length} digits). Indian mobile numbers must be exactly 10 digits.`,
    };
  }

  // First digit must be 6, 7, 8, or 9 (TRAI / DoT mobile allocation)
  const firstDigit = clean.charAt(0);
  if (!["6", "7", "8", "9"].includes(firstDigit)) {
    return {
      isValid: false,
      normalized: clean,
      formatted: clean,
      error: "Indian mobile numbers must start with 6, 7, 8, or 9.",
    };
  }

  // Check 1: All identical repeating digits (e.g. 9999999999, 8888888888, 7777777777)
  if (/^(\d)\1{9}$/.test(clean)) {
    return {
      isValid: false,
      normalized: clean,
      formatted: clean,
      error: "Repeating dummy numbers are not allowed. Please enter your real mobile number.",
    };
  }

  // Check 2: 7 or more consecutive identical digits (e.g. 9800000000, 9777777721)
  if (/(\d)\1{6,}/.test(clean)) {
    return {
      isValid: false,
      normalized: clean,
      formatted: clean,
      error: "Suspicious repeating number detected. Please enter a valid working phone number.",
    };
  }

  // Check 3: Known prank/dummy list
  if (KNOWN_DUMMY_PATTERNS.has(clean)) {
    return {
      isValid: false,
      normalized: clean,
      formatted: clean,
      error: "This phone number looks like a test number. Please enter your real phone number for delivery contact.",
    };
  }

  // Formatted string: +91 XXXXX XXXXX
  const formatted = `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;

  return {
    isValid: true,
    normalized: clean,
    formatted,
  };
}
