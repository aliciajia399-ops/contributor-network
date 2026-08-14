import assert from "node:assert/strict";
import { cp, mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

const projectRoot = fileURLToPath(new URL("../", import.meta.url));

async function makeWorkspace() {
  const root = await mkdtemp(join(tmpdir(), "contributor-network-"));
  await cp(join(projectRoot, "examples"), join(root, "examples"), { recursive: true });
  await cp(join(projectRoot, "skills"), join(root, "skills"), { recursive: true });
  await cp(join(projectRoot, "bin"), join(root, "bin"), { recursive: true });
  await cp(join(projectRoot, "lib"), join(root, "lib"), { recursive: true });
  return root;
}

function cn(root, ...args) {
  const result = spawnSync(process.execPath, ["bin/cn.mjs", ...args], { cwd: root, encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr || result.stdout);
  return JSON.parse(result.stdout);
}

test("cn keeps raw transcript text out of the public projection while running the lifecycle", async () => {
  const root = await makeWorkspace();
  const init = cn(root, "init", "--no-install");
  assert.equal(init.action, "initialized");

  const draft = cn(root, "ingest", "examples/transcripts/maya-coffee-chat.txt");
  assert.equal(draft.transcript.status, "draft");
  const confirmation = cn(root, "confirm", draft.transcript.id);
  assert.equal(confirmation.transcript.visibility, "kb_private");

  const invite = cn(root, "invite", "Robin Li");
  const accepted = cn(root, "accept-invite", invite.invitation.id);
  assert.equal(accepted.reviewer.role, "reviewer");

  cn(root, "invite-reviewer", "Robin Li", "Jules Park");
  const upgraded = cn(root, "upgrade", "Robin Li");
  assert.equal(upgraded.contributor.role, "contributor");

  const fit = cn(root, "query", "fit", "education hackathons");
  assert.equal(fit.disclosure, "network_anonymous");
  assert.equal(fit.matches[0].signal, "Potential match 1");

  const intro = cn(root, "request-introduction", "Maya Chen", "Explore a learning tool");
  assert.equal(intro.task.disclosure, "paid_action");

  const publicState = await readFile(join(root, "public", "contributor-network-state.json"), "utf8");
  assert.doesNotMatch(publicState, /What are you working on after the hackathon/);
  assert.doesNotMatch(publicState, /privateNotes|localPath|privateObservation|"transcripts"|"events"/);
  const projection = JSON.parse(publicState);
  assert.deepEqual(Object.keys(projection).sort(), ["branches", "contributor", "invitations", "people", "tasks", "updatedAt", "version"]);
  assert.deepEqual(Object.keys(projection.people[0]).sort(), ["assetCount", "id", "invitationStatus", "name", "relation", "role", "tags", "visibility"]);
});

test("cn init copies the checked-out Skill only after explicit confirmation", async () => {
  const root = await makeWorkspace();
  const pending = cn(root, "init");
  assert.equal(pending.action, "confirmation_required");

  const installed = cn(root, "init", "--yes", "--skill-target", "installed-skill");
  assert.equal(installed.skillInstalled, true);
  const skill = await readFile(join(root, "installed-skill", "SKILL.md"), "utf8");
  assert.match(skill, /Manage a Contributor Network relationship graph/);
});
