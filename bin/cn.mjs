#!/usr/bin/env node
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { resolve } from "node:path";
import { spawn } from "node:child_process";
import {
  acceptInvite,
  addEvent,
  anonymousFitCheck,
  confirmTranscript,
  copySkill,
  createInvite,
  createTranscriptDraft,
  ensureState,
  findPerson,
  inviteReviewer,
  requestIntroduction,
  saveState,
  statePaths,
  upgradeContributor,
} from "../lib/network-state.mjs";

const ROOT = process.cwd();
const argv = process.argv.slice(2);
const command = argv[0] ?? "help";

function option(name) {
  const index = argv.indexOf(name);
  return index === -1 ? undefined : argv[index + 1];
}

function flag(name) {
  return argv.includes(name);
}

function write(value) {
  process.stdout.write(`${typeof value === "string" ? value : JSON.stringify(value, null, 2)}\n`);
}

function fail(message) {
  process.stderr.write(`cn: ${message}\n`);
  process.exitCode = 1;
}

function usage() {
  write(`Contributor Network CLI\n\nUsage:\n  cn init [--yes] [--skill-target <dir>] [--no-install]\n  cn ingest <transcript.txt>\n  cn confirm <draft-id>\n  cn invite <person>\n  cn accept-invite <token>\n  cn invite-reviewer <reviewer> <new-person-name>\n  cn upgrade <reviewer>\n  cn query fit <intent>\n  cn request-introduction <person> [purpose]\n  cn status\n  cn open [--url <workspace-url>] [--no-launch]\n\nAll commands write a safe graph projection to public/contributor-network-state.json. Raw transcript text is never copied there.`);
}

function defaultSkillTarget() {
  return resolve(homedir(), ".codex", "skills", "contributor-network");
}

function sourceSkill() {
  return resolve(ROOT, "skills", "contributor-network");
}

async function initialize() {
  const state = await ensureState(ROOT);
  const target = option("--skill-target") ? resolve(ROOT, option("--skill-target")) : defaultSkillTarget();
  const shouldInstall = !flag("--no-install");
  if (shouldInstall && !flag("--yes")) {
    write({
      action: "confirmation_required",
      message: "cn init will install the Contributor Network Skill into your personal Codex Skills directory.",
      source: sourceSkill(),
      target,
      next: "Re-run with --yes after reviewing the package, or use --no-install to only create local demo state.",
    });
    return;
  }
  if (shouldInstall) {
    if (!existsSync(sourceSkill())) throw new Error("The repository Skill package is missing.");
    await mkdir(target, { recursive: true });
    await copySkill(sourceSkill(), target);
    addEvent(state, "skill.installed", "Contributor Network Skill installed from this checked-out version.");
  } else {
    addEvent(state, "workspace.initialized", "Local Contributor Network Demo state initialized without installing the Skill.");
  }
  await saveState(state, ROOT);
  write({ action: "initialized", skillInstalled: shouldInstall, state: statePaths(ROOT).stateFile, projection: statePaths(ROOT).publicProjection });
}

async function ingest() {
  const file = argv[1];
  if (!file) throw new Error("Provide a transcript path: cn ingest examples/transcripts/maya-coffee-chat.txt");
  const state = await ensureState(ROOT);
  const transcript = await createTranscriptDraft(state, file, ROOT);
  await saveState(state, ROOT);
  write({ action: "draft_created", transcript, next: `cn confirm ${transcript.id}` });
}

async function confirm() {
  const draftId = argv[1];
  if (!draftId) throw new Error("Provide a draft transcript id.");
  const state = await ensureState(ROOT);
  const transcript = confirmTranscript(state, draftId);
  await saveState(state, ROOT);
  write({ action: "confirmed", transcript, next: "Choose whether to invite any recorded Sourcer; invitations are never automatic." });
}

async function invite() {
  const ref = argv[1];
  if (!ref) throw new Error("Provide a Sourcer name or id.");
  const state = await ensureState(ROOT);
  const invitation = createInvite(state, findPerson(state, ref));
  await saveState(state, ROOT);
  write({ action: "invite_created", invitation, next: `cn accept-invite ${invitation.id}` });
}

async function accept() {
  const token = argv[1];
  if (!token) throw new Error("Provide an invitation token.");
  const state = await ensureState(ROOT);
  const reviewer = acceptInvite(state, token);
  await saveState(state, ROOT);
  write({ action: "reviewer_accepted", reviewer, next: `cn invite-reviewer "${reviewer.name}" "A new friend"` });
}

async function inviteNewReviewer() {
  const reviewerRef = argv[1];
  const name = argv.slice(2).join(" ");
  if (!reviewerRef || !name) throw new Error("Provide the Reviewer and their new friend’s name.");
  const state = await ensureState(ROOT);
  const person = inviteReviewer(state, findPerson(state, reviewerRef), name);
  await saveState(state, ROOT);
  write({ action: "upgrade_path_created", person, next: `cn upgrade "${reviewerRef}"` });
}

async function upgrade() {
  const ref = argv[1];
  if (!ref) throw new Error("Provide an eligible Reviewer name or id.");
  const state = await ensureState(ROOT);
  const contributor = upgradeContributor(state, findPerson(state, ref));
  await saveState(state, ROOT);
  write({ action: "contributor_upgraded", contributor });
}

async function fitCheck() {
  const intent = argv.slice(2).join(" ");
  if (!intent) throw new Error("Provide an intent: cn query fit education hackathons");
  const state = await ensureState(ROOT);
  const matches = anonymousFitCheck(state, intent);
  await saveState(state, ROOT);
  write({ action: "fit_check_complete", intent, disclosure: "network_anonymous", matches });
}

async function introduction() {
  const ref = argv[1];
  const purpose = argv.slice(2).join(" ") || undefined;
  if (!ref) throw new Error("Provide a person name or id.");
  const state = await ensureState(ROOT);
  const task = requestIntroduction(state, findPerson(state, ref), purpose);
  await saveState(state, ROOT);
  write({ action: "introduction_requested", task, note: "No contact details were disclosed; the task awaits owner approval." });
}

async function status() {
  const state = await ensureState(ROOT);
  write({
    contributor: state.contributor,
    people: state.people.map((person) => ({ id: person.id, name: person.name, role: person.role, invitationStatus: person.invitationStatus })),
    transcripts: state.transcripts.map((transcript) => ({ id: transcript.id, filename: transcript.filename, status: transcript.status, visibility: transcript.visibility })),
    openTasks: state.tasks.filter((task) => task.status !== "completed"),
    projection: statePaths(ROOT).publicProjection,
  });
}

function launch(url) {
  const target = url ?? "http://localhost:3000";
  if (flag("--no-launch")) return write({ action: "workspace_url", url: target });
  const [binary, args] = process.platform === "darwin"
    ? ["open", [target]]
    : process.platform === "win32"
      ? ["cmd", ["/c", "start", "", target]]
      : ["xdg-open", [target]];
  const child = spawn(binary, args, { detached: true, stdio: "ignore" });
  child.unref();
  write({ action: "workspace_opening", url: target });
}

try {
  switch (command) {
    case "init": await initialize(); break;
    case "ingest": await ingest(); break;
    case "confirm": await confirm(); break;
    case "invite": await invite(); break;
    case "accept-invite": await accept(); break;
    case "invite-reviewer": await inviteNewReviewer(); break;
    case "upgrade": await upgrade(); break;
    case "query": if (argv[1] !== "fit") throw new Error("Only 'cn query fit <intent>' is available in v0.1."); await fitCheck(); break;
    case "request-introduction": await introduction(); break;
    case "status": await status(); break;
    case "open": launch(option("--url")); break;
    case "help": case "--help": case "-h": usage(); break;
    default: usage(); process.exitCode = 1;
  }
} catch (error) {
  fail(error instanceof Error ? error.message : String(error));
}
