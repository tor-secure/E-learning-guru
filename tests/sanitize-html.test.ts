import { describe, expect, it } from "vitest";

import { sanitizeStudioHtml } from "../src/learner/sanitize-html";

describe("sanitizeStudioHtml", () => {
  it("strips scripts, iframes, event handlers, and disallowed tags", () => {
    const dirty =
      `<p onclick="alert(1)">Hi</p>` +
      `<script>alert(1)</script>` +
      `<iframe src="https://evil.test"></iframe>` +
      `<img src="x" onerror="alert(1)">` +
      `<a href="javascript:alert(1)">link</a>`;
    const clean = sanitizeStudioHtml(dirty);
    expect(clean).toContain("<p>Hi</p>");
    expect(clean).toContain("link");
    expect(clean).not.toMatch(/script|iframe|onclick|onerror|javascript|<img|<a\b/i);
  });

  it("keeps allowed formatting and text alignment", () => {
    const html = `<p style="text-align: center; color: red"><strong>Bold</strong></p><ul><li>One</li></ul>`;
    const clean = sanitizeStudioHtml(html);
    expect(clean).toContain('style="text-align: center"');
    expect(clean).toContain("<strong>Bold</strong>");
    expect(clean).toContain("<ul><li>One</li></ul>");
    expect(clean).not.toContain("color");
  });

  it("returns an empty string for empty input", () => {
    expect(sanitizeStudioHtml("")).toBe("");
  });
});
