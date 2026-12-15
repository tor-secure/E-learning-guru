/** Allow only simple formatting tags produced by the Course Studio editor. */
export function sanitizeStudioHtml(input: string): string {
  if (!input) return "";
  let html = input
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  html = html.replace(/<\/?(?!\/?(?:p|br|div|span|strong|b|em|i|u|ul|ol|li)\b)[^>]+>/gi, "");

  html = html.replace(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi, (_match, _q, doubleStyle, singleStyle) => {
    const style = String(doubleStyle ?? singleStyle ?? "");
    const allowed = style
      .split(";")
      .map((part) => part.trim())
      .filter((part) => /^text-align\s*:\s*(left|center|right|justify)$/i.test(part));
    return allowed.length ? ` style="${allowed.join("; ")}"` : "";
  });

  return html.replace(/\s+>/g, ">").trim();
}
