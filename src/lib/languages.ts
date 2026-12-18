import type { LanguageCode } from "@db/queries/mappers";

export const LANGUAGES: { code: LanguageCode; english: string; native: string }[] = [
  { code: "en", english: "English", native: "English" },
  { code: "hi", english: "Hindi", native: "हिन्दी" },
  { code: "mr", english: "Marathi", native: "मराठी" },
  { code: "ta", english: "Tamil", native: "தமிழ்" },
  { code: "te", english: "Telugu", native: "తెలుగు" },
  { code: "bn", english: "Bengali", native: "বাংলা" },
  { code: "gu", english: "Gujarati", native: "ગુજરાતી" },
  { code: "kn", english: "Kannada", native: "ಕನ್ನಡ" },
];

export const LANGUAGE_CODES = LANGUAGES.map((l) => l.code) as [LanguageCode, ...LanguageCode[]];

export function languageName(code: LanguageCode): string {
  const l = LANGUAGES.find((x) => x.code === code);
  return l ? `${l.native} (${l.english})` : code;
}
