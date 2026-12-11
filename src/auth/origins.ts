/** Origins allowed to call Better Auth (must include production + local). */
export function authTrustedOrigins() {
  const origins = new Set<string>(["http://localhost:3000", "http://127.0.0.1:3000"]);

  for (const raw of [
    process.env.BETTER_AUTH_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.APP_URL,
    ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? "").split(","),
  ]) {
    const value = String(raw || "").trim();
    if (!value) continue;
    try {
      origins.add(new URL(value).origin);
    } catch {
      if (value.startsWith("http://") || value.startsWith("https://")) {
        origins.add(value.replace(/\/$/, ""));
      }
    }
  }

  return [...origins];
}

export function authBaseURL() {
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const app = process.env.NEXT_PUBLIC_APP_URL?.trim() || process.env.APP_URL?.trim();
  if (app) return app.replace(/\/$/, "");
  return "http://localhost:3000";
}
