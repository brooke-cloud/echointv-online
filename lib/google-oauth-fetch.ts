import { ProxyAgent } from "undici";

let cachedProxy: { url: string; agent: ProxyAgent } | null = null;

function getProxyAgent(): ProxyAgent | undefined {
  const proxyUrl = process.env.GOOGLE_OAUTH_PROXY_URL?.trim();
  if (!proxyUrl) return undefined;
  const parsed = new URL(proxyUrl);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("GOOGLE_OAUTH_PROXY_URL must use HTTP or HTTPS.");
  }
  if (!cachedProxy || cachedProxy.url !== proxyUrl) {
    cachedProxy = { url: proxyUrl, agent: new ProxyAgent(proxyUrl) };
  }
  return cachedProxy.agent;
}

export async function googleOAuthFetch(url: string, init: RequestInit, stage: "token" | "userinfo"): Promise<Response> {
  const dispatcher = getProxyAgent();
  try {
    const options: RequestInit & { dispatcher?: ProxyAgent } = {
      ...init,
      signal: init.signal || AbortSignal.timeout(15000),
      ...(dispatcher ? { dispatcher } : {}),
    };
    return await fetch(url, options);
  } catch (error) {
    const cause = error instanceof Error ? (error as Error & { cause?: { code?: string } }).cause : undefined;
    console.error(`[Google OAuth] ${stage} request failed`, {
      reason: error instanceof Error ? error.name : "UnknownError",
      code: cause?.code || "NETWORK_ERROR",
    });
    throw new Error("Google authentication is temporarily unavailable. Please try again later.");
  }
}
