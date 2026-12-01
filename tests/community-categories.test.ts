import assert from "node:assert/strict";
import { COMMUNITY_CATEGORIES, COMMUNITY_CATEGORY_LABELS, isCommunityCategory } from "../lib/community-categories";

assert.equal(COMMUNITY_CATEGORIES.length, 6);
assert.equal(new Set(COMMUNITY_CATEGORIES).size, 6);
for (const category of COMMUNITY_CATEGORIES) {
  assert.equal(isCommunityCategory(category), true);
  assert.ok(COMMUNITY_CATEGORY_LABELS[category].en);
  assert.ok(COMMUNITY_CATEGORY_LABELS[category].zh);
}
assert.equal(isCommunityCategory("CUSTOM_CATEGORY"), false);
assert.equal(isCommunityCategory(null), false);
assert.equal(isCommunityCategory(""), false);
