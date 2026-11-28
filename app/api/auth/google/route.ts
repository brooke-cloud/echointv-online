// app/api/auth/google/route.ts

import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { getGoogleCallbackUrl, getGoogleOAuthOrigin, safeGoogleReturnPath } from "@/lib/google-oauth-url";

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  let siteUrl: string;
  try {
    siteUrl = getGoogleOAuthOrigin(request);
  } catch (error) {
    console.error("Google OAuth configuration error:", error);
    return NextResponse.json({ error: "Google login is not configured for this site." }, { status: 500 });
  }
  const redirectUri = getGoogleCallbackUrl(siteUrl);

  if (!clientId) {
    return NextResponse.json({ error: "Google Client ID 未配置" }, { status: 500 });
  }

  // 构造 Google 官方授权跳转链接
  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", clientId);
  googleAuthUrl.searchParams.set("redirect_uri", redirectUri);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("prompt", "select_account");
  const state = randomBytes(24).toString("base64url");
  googleAuthUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(googleAuthUrl.toString());
  response.cookies.set("echo_google_oauth_state", JSON.stringify({ state, returnTo: safeGoogleReturnPath(new URL(request.url).searchParams.get("redirect")) }), {
    httpOnly: true,
    secure: siteUrl.startsWith("https:"),
    sameSite: "lax",
    path: "/api/auth/google/callback",
    maxAge: 600,
  });
  return response;
}
