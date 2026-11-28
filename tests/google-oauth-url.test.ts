import assert from "node:assert/strict";
import { after, test } from "node:test";
import { getGoogleCallbackUrl, getGoogleOAuthOrigin, safeGoogleReturnPath } from "../lib/google-oauth-url";

const previousOAuthBase = process.env.GOOGLE_OAUTH_BASE_URL;
const previousSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
after(() => {
  if (previousOAuthBase === undefined) delete process.env.GOOGLE_OAUTH_BASE_URL;
  else process.env.GOOGLE_OAUTH_BASE_URL = previousOAuthBase;
  if (previousSiteUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
  else process.env.NEXT_PUBLIC_SITE_URL = previousSiteUrl;
});

test("local OAuth uses the localhost callback even when the site URL is production", () => {
  process.env.NEXT_PUBLIC_SITE_URL = "https://www.echointv.shop";
  process.env.GOOGLE_OAUTH_BASE_URL = "http://localhost:3000";
  const origin = getGoogleOAuthOrigin(new Request("http://localhost:3000/api/auth/google"));
  assert.equal(getGoogleCallbackUrl(origin), "http://localhost:3000/api/auth/google/callback");
});

test("production OAuth stays on the production origin", () => {
  delete process.env.GOOGLE_OAUTH_BASE_URL;
  process.env.NEXT_PUBLIC_SITE_URL = "https://www.echointv.shop";
  const origin = getGoogleOAuthOrigin(new Request("https://www.echointv.shop/api/auth/google"));
  assert.equal(getGoogleCallbackUrl(origin), "https://www.echointv.shop/api/auth/google/callback");
});

test("a local request cannot use a production OAuth origin", () => {
  process.env.GOOGLE_OAUTH_BASE_URL = "https://www.echointv.shop";
  assert.throws(() => getGoogleOAuthOrigin(new Request("http://localhost:3000/api/auth/google")));
});

test("the post-login path cannot leave the current origin", () => {
  assert.equal(safeGoogleReturnPath("/profile"), "/profile");
  assert.equal(safeGoogleReturnPath("//evil.example/path"), "/");
  assert.equal(safeGoogleReturnPath("/\\evil.example"), "/");
  assert.equal(safeGoogleReturnPath("https://evil.example"), "/");
  assert.equal(safeGoogleReturnPath({}), "/");
});
