import { parsePhoneNumberFromString, CountryCode } from 'libphonenumber-js';

type CountryRecord = {
  name: string;
  isoCode: string;
};

const resolveCountryIso = (
  value?: string | null,
  countries?: CountryRecord[]
): CountryCode | undefined => {
  if (!value) return undefined;

  const trimmed = value.toString().trim();
  if (!trimmed) return undefined;

  const upper = trimmed.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper)) {
    return upper as CountryCode;
  }

  const match = countries?.find(
    (country) => country.name.toLowerCase() === trimmed.toLowerCase()
  );

  return match ? (match.isoCode.toUpperCase() as CountryCode) : undefined;
};

const formatNorthAmericanNumber = (digits: string): string => {
  if (digits.length === 10) {
    return `+1${digits}`;
  }

  if (digits.length === 11 && digits.startsWith('1')) {
    return `+${digits}`;
  }

  return digits.startsWith('+') ? digits : `+${digits}`;
};

export const formatPhoneToE164 = (
  rawValue?: string | null,
  country?: string | null,
  countries?: CountryRecord[]
): string => {
  if (!rawValue) return '';

  const trimmed = rawValue.toString().trim();
  if (!trimmed) return '';

  const digitsOnly = trimmed.replace(/[\s().-]/g, '');

  const countryIso = resolveCountryIso(country, countries);

  try {
    const parsedWithCountry = countryIso
      ? parsePhoneNumberFromString(trimmed, countryIso)
      : undefined;

    if (parsedWithCountry?.isValid()) {
      return parsedWithCountry.number;
    }

    const parsedWithoutCountry = parsePhoneNumberFromString(trimmed);
    if (parsedWithoutCountry?.isValid()) {
      return parsedWithoutCountry.number;
    }
  } catch (error) {
    console.warn('Failed to parse phone number, falling back to heuristic formatting.', error);
  }

  if (countryIso && ['US', 'CA'].includes(countryIso) && /\d{10,11}/.test(digitsOnly)) {
    return formatNorthAmericanNumber(digitsOnly.replace(/^\+/, ''));
  }

  if (/^\+\d+$/.test(digitsOnly)) {
    return digitsOnly.startsWith('+') ? digitsOnly : `+${digitsOnly}`;
  }

  if (/^\d+$/.test(digitsOnly)) {
    return `+${digitsOnly}`;
  }

  return trimmed;
};

export const formatPhoneForDisplay = (
  rawValue?: string | null,
  country?: string | null,
  countries?: CountryRecord[]
): string => {
  const e164 = formatPhoneToE164(rawValue, country, countries);
  if (!e164) return '';

  try {
    const parsed = parsePhoneNumberFromString(e164);
    if (parsed?.isValid()) {
      return parsed.formatInternational();
    }
  } catch (error) {
    console.warn('Failed to format phone number for display.', error);
  }

  return e164;
};

export const sanitizePhoneInput = (
  rawValue?: string | null
): string => {
  if (!rawValue) return '';
  return rawValue.toString().replace(/[^\d+]/g, '');
};

export type PhoneFormattingHelpers = {
  formatPhoneToE164: typeof formatPhoneToE164;
  formatPhoneForDisplay: typeof formatPhoneForDisplay;
  sanitizePhoneInput: typeof sanitizePhoneInput;
};
