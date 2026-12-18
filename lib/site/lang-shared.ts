/** Client-safe language constants for the public site (no next/headers). */
export const SITE_LANG_COOKIE = "mlf_site_lang";
export const SITE_LANGS = ["en", "ta"] as const;
export type SiteLang = (typeof SITE_LANGS)[number];

/** A piece of public-site copy in both languages. */
export type Bi = { en: string; ta: string };

export function writeSiteLangCookie(lang: SiteLang) {
  document.cookie = `${SITE_LANG_COOKIE}=${lang}; path=/; max-age=31536000; samesite=lax`;
}
