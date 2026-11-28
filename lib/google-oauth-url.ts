const CALLBACK_PATH = "/api/auth/google/callback";

export function getGoogleOAuthOrigin(request: Request): string {
  const configured = process.env.GOOGLE_OAUTH_BASE_URL || process.env.NEXT_PUBLIC_SITE_URL;
  if (!configured) throw new Error("Google OAuth base URL is not configured.");

  const base = new URL(configured);
  if (base.pathname !== "/" || base.search || base.hash || base.username || base.password) {
    throw new Error("Google OAuth base URL must be an origin without a path or credentials.");
  }
  if (base.protocol !== "https:" && !(base.protocol === "http:" && base.hostname === "localhost")) {
    throw new Error("Google OAuth requires HTTPS, except for localhost.");
  }
  if (new URL(request.url).origin !== base.origin) {
    throw new Error("Google OAuth request origin does not match the configured environment.");
  }
  return base.origin;
}

export function getGoogleCallbackUrl(origin: string): string {
  return `${origin}${CALLBACK_PATH}`;
}

export function safeGoogleReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || /[\\\u0000-\u001f\u007f]/u.test(value)) return "/";
  return value;
}
