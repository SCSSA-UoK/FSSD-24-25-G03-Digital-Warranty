const ALLOWED_PHONE_CHARS_REGEX = /^[0-9+\-().\s]+$/;
const SRI_LANKA_PHONE_REGEX = /^(?:0|\+94|0094|94)[1-9]\d{8}$/;

export const SRI_LANKA_PHONE_PLACEHOLDER = '7XXXXXXXX';
export const SRI_LANKA_PHONE_MAX_LENGTH = 9;

export const SRI_LANKA_PHONE_ERROR =
  'Please enter a valid 9-digit Sri Lankan phone number after +94 (e.g. +94 75 980 8277).';

/**
 * Extracts up to 9 Sri Lankan national subscriber digits from any user input or stored value
 * (e.g. "0771234567", "+94 75 980 8277", "0094759808277", or "759808277" -> "759808277").
 */
export const extractSriLankaNationalDigits = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed) return '';

  const allDigits = trimmed.replace(/\D/g, '');
  let national = allDigits;

  if (trimmed.startsWith('+94')) {
    national = trimmed.slice(3).replace(/\D/g, '');
  } else if (trimmed.startsWith('0094')) {
    national = trimmed.slice(4).replace(/\D/g, '');
  } else if (allDigits.startsWith('94') && allDigits.length > 9) {
    national = allDigits.slice(2);
  }

  // Strip leading trunk zero if pasted/typed (e.g. 0771234567 -> 771234567)
  national = national.replace(/^0+/, '');

  return national.slice(0, SRI_LANKA_PHONE_MAX_LENGTH);
};

/**
 * Formats 9 Sri Lankan national digits into "+94 XX XXX XXXX",
 * or "+94 <digits>" while incomplete, or "" when empty.
 */
export const formatFromNationalDigits = (nationalDigits: string): string => {
  if (!nationalDigits) return '';
  if (nationalDigits.length === SRI_LANKA_PHONE_MAX_LENGTH) {
    return `+94 ${nationalDigits.slice(0, 2)} ${nationalDigits.slice(2, 5)} ${nationalDigits.slice(5)}`;
  }
  return `+94 ${nationalDigits}`;
};

export const formatSriLankaPhone = (value: string): string => {
  const trimmed = value.trim();
  if (!trimmed || !ALLOWED_PHONE_CHARS_REGEX.test(trimmed)) {
    return trimmed;
  }
  const normalized = trimmed.replace(/[\s\-().]/g, '');
  if (!SRI_LANKA_PHONE_REGEX.test(normalized)) {
    return trimmed;
  }
  const national = extractSriLankaNationalDigits(trimmed);
  if (national.length !== SRI_LANKA_PHONE_MAX_LENGTH) {
    return trimmed;
  }
  return formatFromNationalDigits(national);
};

export const isValidSriLankaPhone = (value: string): boolean => {
  const trimmed = value.trim();
  if (!trimmed || !ALLOWED_PHONE_CHARS_REGEX.test(trimmed)) {
    return false;
  }
  const normalized = trimmed.replace(/[\s\-().]/g, '');
  return SRI_LANKA_PHONE_REGEX.test(normalized);
};

export const validateSriLankaPhone = (
  value: string,
  options?: { required?: boolean; requiredMessage?: string }
): string => {
  const trimmed = value.trim();
  if (!trimmed) {
    return options?.required ? options.requiredMessage || 'Phone number is required.' : '';
  }
  return isValidSriLankaPhone(trimmed) ? '' : SRI_LANKA_PHONE_ERROR;
};
