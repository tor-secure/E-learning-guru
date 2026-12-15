import { sanitizeStudioHtml } from "@/src/learner/sanitize-html";

export { sanitizeStudioHtml };

export function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function SafeHtml({
  html,
  className,
  as: Tag = "div",
}: {
  html: string;
  className?: string;
  as?: "div" | "p" | "span";
}) {
  const clean = sanitizeStudioHtml(html);
  if (!clean) return null;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
