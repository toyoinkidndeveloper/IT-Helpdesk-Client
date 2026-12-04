import en from "./en";
import id from "./id";
import ja from "./ja";

export type Language = "en" | "id" | "ja";

const translations: Record<Language, any> = { en, id, ja };

function applyParams(
  text: string,
  params?: Record<string, string | number>
): string {
  if (!params) return text;
  let result = text;
  for (const [k, v] of Object.entries(params)) {
    result = result.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
  }
  return result;
}

/**
 * Get a nested translation value by dot-notation key.
 * Supports {placeholder} interpolation.
 */
export function getTranslation(
  lang: Language,
  key: string,
  params?: Record<string, string | number>
): string {
  const keys = key.split(".");

  // 1. Cari pada bahasa yang dipilih
  let value: any = translations[lang] || translations.en;
  for (const k of keys) {
    if (value && typeof value === "object" && k in value) {
      value = value[k];
    } else {
      value = undefined;
      break;
    }
  }

  if (typeof value === "string") {
    return applyParams(value, params);
  }

  // 2. Fallback ke bahasa Inggris jika key belum tersedia di bahasa target
  let fallbackValue: any = translations.en;
  for (const fk of keys) {
    if (
      fallbackValue &&
      typeof fallbackValue === "object" &&
      fk in fallbackValue
    ) {
      fallbackValue = fallbackValue[fk];
    } else {
      return key;
    }
  }

  return typeof fallbackValue === "string"
    ? applyParams(fallbackValue, params)
    : key;
}

export { en, id, ja };