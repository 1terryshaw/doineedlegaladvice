// Replaces an em dash (U+2014) with a comma. The checklist and pricing routes must render
// with none, including copy that layout and footer components pull from config.

export const BEFORE_YOU_SIGN_PATH = "/learn/before-you-sign";

const EM_DASH = String.fromCharCode(8212);

export function replaceEmDash(text: string): string {
  return text.replace(new RegExp(`\\s*${EM_DASH}\\s*`, "g"), ", ");
}

export function stripEmDashForChecklist(text: string, pathname: string | null | undefined): string {
  const current = (pathname ?? "").split("?")[0].replace(/\/+$/, "") || "/";
  if (current !== BEFORE_YOU_SIGN_PATH && current !== "/pricing") return text;
  return replaceEmDash(text);
}
