import { createHash, randomUUID } from "node:crypto";
import { cp, mkdir, readFile, writeFile } from "node:fs/promises";
import { basename, dirname, resolve } from "node:path";

export const STATE_VERSION = 1;

export function statePaths(root = process.cwd()) {
  const privateDir = resolve(root, ".contributor-network");
  return {
    privateDir,
    stateFile: resolve(privateDir, "state.json"),
    publicProjection: resolve(root, "public", "contributor-network-state.json"),
    seedFile: resolve(root, "examples", "seed-network.json"),
  };
}

export async function ensureState(root = process.cwd()) {
  const paths = statePaths(root);
  await mkdir(paths.privateDir, { recursive: true });
  try {
    return await readState(root);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
    const seed = JSON.parse(await readFile(paths.seedFile, "utf8"));
    await saveState(seed, root);
    return seed;
  }
}

export async function readState(root = process.cwd()) {
  const { stateFile } = statePaths(root);
  return JSON.parse(await readFile(stateFile, "utf8"));
}

export async function saveState(state, root = process.cwd()) {
  const paths = statePaths(root);
  const updated = {
    ...state,
    version: STATE_VERSION,
    updatedAt: new Date().toISOString(),
  };
  await mkdir(dirname(paths.stateFile), { recursive: true });
  await mkdir(dirname(paths.publicProjection), { recursive: true });
  await writeFile(paths.stateFile, `${JSON.stringify(updated, null, 2)}\n`, "utf8");
  await writeFile(paths.publicProjection, `${JSON.stringify(publicProjection(updated), null, 2)}\n`, "utf8");
  return updated;
}

export function publicProjection(state) {
  return {
    version: state.version,
    updatedAt: state.updatedAt,
    // This is an allow-list, not a redaction pass. Browser consumers receive a
    // relationship shape only; transcripts, evidence, notes and event detail
    // remain in the local state file and must be accessed through Codex policy.
    contributor: {
      id: state.contributor.id,
      name: state.contributor.name,
      role: state.contributor.role,
    },
    people: state.people.map((person) => {
      return {
        id: person.id,
        name: person.name,
        role: person.role,
        relation: person.relation,
        visibility: person.visibility,
        invitationStatus: person.invitationStatus,
        assetCount: person.assetCount,
        tags: person.tags,
      };
    }),
    branches: state.branches.map((branch) => {
      return {
        id: branch.id,
        ownerContributorId: branch.ownerContributorId,
        personId: branch.personId,
        relationshipRole: branch.relationshipRole,
        visibility: branch.visibility,
      };
    }),
    invitations: state.invitations.map((invitation) => ({
      id: invitation.id,
      personId: invitation.personId,
      status: invitation.status,
      scope: invitation.scope,
      createdAt: invitation.createdAt,
    })),
    tasks: state.tasks.map((task) => ({
      id: task.id,
      type: task.type,
      status: task.status,
      targetPersonId: task.targetPersonId,
      disclosure: task.disclosure,
      createdAt: task.createdAt,
    })),
  };
}

export function id(prefix) {
  return `${prefix}_${randomUUID().replaceAll("-", "").slice(0, 12)}`;
}

export function addEvent(state, type, summary, audience = "contributor") {
  state.events ??= [];
  state.events.unshift({
    id: id("evt"),
    type,
    summary,
    audience,
    createdAt: new Date().toISOString(),
  });
}

export function findPerson(state, ref) {
  const normalized = String(ref).toLowerCase();
  const person = state.people.find(
    (entry) => entry.id === ref || entry.name.toLowerCase() === normalized,
  );
  if (!person) throw new Error(`No person matches "${ref}".`);
  return person;
}

export async function createTranscriptDraft(state, file, root = process.cwd()) {
  const absolute = resolve(root, file);
  const body = await readFile(absolute, "utf8");
  const transcript = {
    id: id("trn"),
    filename: basename(file),
    hash: createHash("sha256").update(body).digest("hex"),
    status: "draft",
    source: "local_codex",
    visibility: "local_private",
    localPath: absolute,
    createdAt: new Date().toISOString(),
    note: "Raw text remains local until the Contributor confirms publishing.",
  };
  state.transcripts.push(transcript);
  addEvent(state, "transcript.draft", `Prepared ${transcript.filename}; awaiting Contributor confirmation.`);
  return transcript;
}

export function confirmTranscript(state, transcriptRef) {
  const transcript = state.transcripts.find((entry) => entry.id === transcriptRef);
  if (!transcript) throw new Error(`No transcript draft matches "${transcriptRef}".`);
  if (transcript.status !== "draft") throw new Error("Only draft transcripts can be confirmed.");
  transcript.status = "confirmed";
  transcript.visibility = "kb_private";
  transcript.confirmedAt = new Date().toISOString();
  addEvent(state, "transcript.confirmed", `${transcript.filename} is approved for private knowledge-base processing.`);
  return transcript;
}

export function createInvite(state, person) {
  if (person.role !== "sourcer") throw new Error("Only a Sourcer can receive a Reviewer invitation.");
  const token = id("invite");
  const invitation = {
    id: token,
    personId: person.id,
    status: "pending",
    scope: ["self_review", "self_description"],
    createdAt: new Date().toISOString(),
  };
  state.invitations.push(invitation);
  person.invitationStatus = "pending";
  addEvent(state, "reviewer.invited", `Prepared an optional Reviewer invitation for ${person.name}.`);
  return invitation;
}

export function acceptInvite(state, token) {
  const invitation = state.invitations.find((entry) => entry.id === token);
  if (!invitation) throw new Error(`No invitation matches "${token}".`);
  if (invitation.status !== "pending") throw new Error("Only a pending invitation can be accepted.");
  const person = findPerson(state, invitation.personId);
  invitation.status = "accepted";
  invitation.acceptedAt = new Date().toISOString();
  person.role = "reviewer";
  person.invitationStatus = "accepted";
  person.reviewerAccess = ["self_review", "self_description", "own_branch"];
  addEvent(state, "reviewer.accepted", `${person.name} accepted the invitation and can review their permitted branch.`);
  return person;
}

export function inviteReviewer(state, reviewer, name) {
  if (reviewer.role !== "reviewer") throw new Error("Only a Reviewer can create an upgrade-eligible invitation.");
  const person = {
    id: id("prs"),
    name,
    role: "sourcer",
    relation: `Introduced by ${reviewer.name}`,
    visibility: "local_private",
    invitationStatus: "pending",
    assetCount: 0,
    tags: ["new relation"],
  };
  state.people.push(person);
  state.branches.push({
    id: id("brn"),
    ownerContributorId: state.contributor.id,
    personId: person.id,
    relationshipRole: "sourcer",
    sponsorReviewerId: reviewer.id,
    visibility: "local_private",
    privateObservation: "New branch introduced by a Reviewer; pending acceptance.",
  });
  reviewer.upgradeEligible = true;
  addEvent(state, "reviewer.invite_new", `${reviewer.name} created a new Reviewer path for ${name}; upgrade eligibility is now available.`);
  return person;
}

export function upgradeContributor(state, person) {
  if (person.role !== "reviewer" || !person.upgradeEligible) {
    throw new Error("A Reviewer needs an accepted contribution path before upgrading.");
  }
  person.role = "contributor";
  person.networkAccess = "independent";
  person.upgradedAt = new Date().toISOString();
  addEvent(state, "contributor.upgraded", `${person.name} is now a Contributor with their own controlled network access.`);
  return person;
}

export function requestIntroduction(state, person, purpose = "Explore a possible collaboration") {
  const task = {
    id: id("task"),
    type: "introduction.request",
    status: "awaiting_owner",
    targetPersonId: person.id,
    disclosure: "paid_action",
    purpose,
    createdAt: new Date().toISOString(),
  };
  state.tasks.unshift(task);
  addEvent(state, "introduction.request", `A paid interest check for ${person.name} is awaiting the target owner’s approval.`, "network");
  return task;
}

export function anonymousFitCheck(state, query) {
  const matches = state.people
    .filter((person) => person.role !== "sourcer")
    .filter((person) => person.tags?.some((tag) => query.toLowerCase().includes(tag.toLowerCase())) || person.tags?.length)
    .slice(0, 3)
    .map((person, index) => ({
      signal: `Potential match ${index + 1}`,
      reason: person.tags?.slice(0, 2).join(" · ") || "A permitted interest signal",
      confidence: 88 - index * 9,
      disclosure: "network_anonymous",
    }));
  addEvent(state, "discovery.fit_check", `Anonymous fit check completed for: ${query}`, "network");
  return matches;
}

export async function copySkill(source, target) {
  await mkdir(dirname(target), { recursive: true });
  await cp(source, target, { recursive: true, force: true });
}
