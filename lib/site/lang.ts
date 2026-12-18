import { cookies } from "next/headers";
import { SITE_LANG_COOKIE, type SiteLang } from "@/lib/site/lang-shared";

export * from "@/lib/site/lang-shared";

export async function getSiteLang(): Promise<SiteLang> {
  const value = (await cookies()).get(SITE_LANG_COOKIE)?.value;
  return value === "ta" ? "ta" : "en";
}
