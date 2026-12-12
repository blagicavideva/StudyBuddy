export function safeNext(input: unknown): string {
  if (
    typeof input !== "string" ||
    input.length > 2000 ||
    !input.startsWith("/") ||
    input.startsWith("//") ||
    input.includes("\\")
  )
    return "/dashboard";
  const url = new URL(input, "https://studybuddy.local");
  if (
    url.origin !== "https://studybuddy.local" ||
    !/^\/(join|groups|library|calendar|profile|settings|dashboard)(\/|$)/.test(url.pathname)
  )
    return "/dashboard";
  return url.pathname + url.search;
}
