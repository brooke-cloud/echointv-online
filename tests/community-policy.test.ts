import assert from "node:assert/strict";
import { isCommunityAdmin, validCommunityText } from "../lib/community-policy";

assert.equal(isCommunityAdmin(null), false);
assert.equal(isCommunityAdmin({ role: "USER", email: "user@example.com" }), false);
assert.equal(isCommunityAdmin({ role: "ADMIN", email: "user@example.com" }), true);
assert.equal(isCommunityAdmin({ role: "USER", email: "shihaoy74@gmail.com" }), true);
assert.equal(validCommunityText("", 2, 3000), false);
assert.equal(validCommunityText("  ", 2, 3000), false);
assert.equal(validCommunityText("hi", 2, 3000), true);
assert.equal(validCommunityText("x".repeat(3001), 2, 3000), false);
console.log("community policy tests passed");
