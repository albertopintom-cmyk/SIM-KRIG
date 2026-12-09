import assert from "node:assert/strict";
import test from "node:test";
import {
  canCreateProjects,
  canReadAssetTypes,
} from "../lib/projects/authorization.mjs";

const activeProfiles = {
  admin: { role: "admin", is_active: true },
  leader: { role: "leader", is_active: true },
  user: { role: "user", is_active: true },
};

test("Admin may read asset types and create projects", () => {
  assert.equal(canReadAssetTypes(activeProfiles.admin), true);
  assert.equal(canCreateProjects(activeProfiles.admin), true);
});

test("Leader may read asset types and create projects", () => {
  assert.equal(canReadAssetTypes(activeProfiles.leader), true);
  assert.equal(canCreateProjects(activeProfiles.leader), true);
});

test("User may read asset types but cannot create projects", () => {
  assert.equal(canReadAssetTypes(activeProfiles.user), true);
  assert.equal(canCreateProjects(activeProfiles.user), false);
});

test("Missing and inactive profiles cannot access project operations", () => {
  assert.equal(canReadAssetTypes(null), false);
  assert.equal(canCreateProjects(null), false);
  assert.equal(
    canReadAssetTypes({ role: "leader", is_active: false }),
    false,
  );
  assert.equal(
    canCreateProjects({ role: "leader", is_active: false }),
    false,
  );
});
