import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { publicSnapshot } from "../../scripts/product/public-content.mjs";

const fixture = () =>
  JSON.parse(
    readFileSync(new URL("../content/seed.json", import.meta.url), "utf8")
  );

test("public snapshot excludes unpublished records and private fields at each level", () => {
  const source = fixture();
  const secret = "NEVER_INCLUDE_IN_PUBLIC_SNAPSHOT";
  Object.defineProperty(source, "profile", {
    enumerable: true,
    get() {
      throw new Error("Legacy profile must not be read");
    },
  });
  source.projects[0].privateNote = secret;
  source.projects[0].draft = { title: secret };
  source.projects[0].translations.en.privateNote = secret;
  source.projects[0].translations.other = { title: secret };
  source.projects[0].source = secret;
  source.projects.push({ ...source.projects[0], id: secret, published: false });
  const snapshot = publicSnapshot(source);
  assert.equal(snapshot.projects.length, source.projects.length - 1);
  assert.equal(JSON.stringify(snapshot).includes(secret), false);
  assert.equal(snapshot.projects[0].id, "aipm");
  assert.deepEqual(Object.keys(snapshot), ["projects"]);
  assert.deepEqual(
    snapshot.projects.filter((item) => item.featured).map((item) => item.id),
    ["aipm", "videonote", "agentero"]
  );
  assert.equal(
    snapshot.projects.find((item) => item.id === "multica").featured,
    false
  );
});

test("published seed keeps all projects and only non-personal destinations", () => {
  const source = fixture();
  assert.equal("profile" in source, false);
  const { projects } = publicSnapshot(source);
  assert.equal(projects.length, 16);
  assert.equal(
    /yincan|@|npub1|个人主页|my public profile/i.test(JSON.stringify(source)),
    false
  );
  assert.deepEqual(projects.map((item) => item.repository).filter(Boolean), [
    "https://github.com/AI-PM-Wiki/AIPM",
    "https://github.com/poco-ai/Agentero",
    "https://github.com/multica-ai/multica",
  ]);
  assert.deepEqual(projects.map((item) => item.website).filter(Boolean), [
    "https://aipm.ac/",
    "https://agentero.app",
    "https://multica.ai",
    "https://jobmap.nvc.ac",
    "https://hoobnn.github.io/fanfan/",
  ]);
});

test("old account links are omitted even when encoded in a query", () => {
  const source = fixture();
  const project = source.projects[0];
  project.repository = "https://github.com/YinCan/example";
  project.website = "https://example.org/?by=Yin%63an";
  project.video = "https://example.org/?email=test%40example.org";
  const [result] = publicSnapshot(source).projects;
  assert.equal(result.repository, "");
  assert.equal(result.website, "");
  assert.equal(result.video, "");
  assert.ok(project.repository);
});

test("private and malformed project fields stop export without logging their values", () => {
  for (const [field, value, reason] of [
    ["technology", ["TypeScript", "test@example.org"], /PRIVATE_PROJECT_TEXT/],
    ["technology", ["npub1" + "a".repeat(58)], /PRIVATE_PROJECT_TEXT/],
    ["technology", [{ name: "private" }], /INVALID_PUBLIC_CONTENT/],
    ["repository", "https://untrusted@example.org/", /INVALID_PUBLIC_URL/],
    ["video", "file:///private/", /INVALID_PUBLIC_URL/],
    ["website", "https://", /INVALID_PUBLIC_URL/],
    ["id", "YinCan", /PRIVATE_PROJECT_TEXT/],
  ]) {
    const source = fixture();
    source.projects[0][field] = value;
    assert.throws(() => publicSnapshot(source), reason);
  }
  const source = fixture();
  source.projects[0].translations.zh.detail = "test@example.org";
  assert.throws(() => publicSnapshot(source), {
    message: "PRIVATE_PROJECT_TEXT",
  });
});

test("public snapshot refuses unpublished local media references", () => {
  const source = fixture();
  source.projects[0].imageId = "local-runtime-image";
  assert.throws(() => publicSnapshot(source), /Publish media explicitly/);
});
