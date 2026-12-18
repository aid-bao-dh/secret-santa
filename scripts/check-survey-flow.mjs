import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { constants } from "node:fs";
import { cp, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const dir = await mkdtemp(join(tmpdir(), "secret-santa-check-"));
let child;
try {
  for (const file of ["src", "package.json", "tsconfig.json", "next.config.ts"]) {
    await cp(join(root, file), join(dir, file), { recursive: true });
  }
  await cp(join(root, "node_modules"), join(dir, "node_modules"), { recursive: true, mode: constants.COPYFILE_FICLONE, verbatimSymlinks: true });
  await mkdir(join(dir, "data"));
  const credentials = { email: "one@example.test", phoneLast4: "0012" };
  await writeFile(join(dir, "data/secret_santa.json"), JSON.stringify({
    users: [
      { id: "one", name: "One", department: "A", questions: [], ...credentials },
      { id: "two", name: "Two", department: "B", questions: [], email: "two@example.test", phoneLast4: "0034" },
    ],
    matches: [],
  }));
  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  const password = "local-integration-check-only";
  child = spawn(process.execPath, [join(dir, "node_modules/next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: dir,
    env: { ...process.env, MONGODB_URI: process.argv.includes("--offline") ? "mongodb://127.0.0.1:1/survey_check" : "", ADMIN_PASSWORD: password, NEXT_TELEMETRY_DISABLED: "1" },
    stdio: ["ignore", "inherit", "inherit"],
  });
  const origin = `http://127.0.0.1:${port}`;
  const get = (path) => fetch(`${origin}${path}`, { redirect: "manual", signal: AbortSignal.timeout(60_000) });
  const post = (path, body, admin = false) => fetch(`${origin}${path}`, {
    method: "POST", signal: AbortSignal.timeout(60_000),
    headers: { "Content-Type": "application/json", ...(admin && { Authorization: `Bearer ${password}` }) },
    body: JSON.stringify(body),
  });
  let ready = false;
  for (let attempt = 0; attempt < 100 && child.exitCode === null; attempt++) {
    const response = await get("/api/admin/settings").catch(() => null);
    if (response && (response.ok || (process.argv.includes("--offline") && response.status === 500))) { ready = true; break; }
    await setTimeout(150);
  }
  assert.ok(ready, "Next.js did not start");

  if (process.argv.includes("--offline")) {
    const startedAt = performance.now();
    const homeHtml = await (await get("/")).text();
    assert.ok(performance.now() - startedAt >= 10_000, "MongoDB error shown before retry window elapsed");
    assert.match(homeHtml, /Tạm thời không tải được lịch sự kiện/);
    assert.match(homeHtml, /Thử lại/);
    for (let attempt = 0; attempt < 2; attempt++) {
      const html = await (await get("/survey")).text();
      assert.match(html, /Tạm thời không tải được khảo sát/);
      assert.match(html, /Thử lại/);
      assert.doesNotMatch(html, /<input|Ban tổ chức chưa bật khảo sát/);
    }
    assert.equal((await post("/api/survey", credentials)).status, 503);
    console.log("MongoDB outage: retry available before entering credentials; no JSON fallback.");
    } else {
  const settings = "/api/admin/settings";
  const match = "/api/admin/match";
  const survey = "/api/survey";
  const reveal = "/api/auth/reveal";
  const time = (offset) => new Date(Date.now() + offset).toISOString();
  const questions = ["Màu yêu thích?", "Món yêu thích?"];
  assert.match(await (await get("/")).text(), /Ban tổ chức chưa công bố giờ mở thiệp/);
  assert.equal((await post(reveal, credentials)).status, 403);
  assert.equal((await post(settings, { surveyQuestions: ["Trùng", "Trùng"] }, true)).status, 400);
  assert.equal((await post(settings, { surveyDeadline: time(7_200_000), revealDate: time(3_600_000) }, true)).status, 400);
  assert.equal((await post(settings, { revealDate: time(7_200_000), surveyDeadline: "" }, true)).status, 200);
  assert.match(await (await get("/")).text(), /href="\/survey"/);
  const disabledSurvey = await (await get("/survey")).text();
  assert.match(disabledSurvey, /Ban tổ chức chưa bật khảo sát/);
  assert.doesNotMatch(disabledSurvey, /<input/);
  const surveyDeadline = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 19);
  const savedSettings = await post(settings, { surveyQuestions: questions, surveyDeadline }, true);
  assert.equal(savedSettings.status, 200);
  assert.equal((await savedSettings.json()).settings.surveyDeadline, surveyDeadline);
  assert.equal((await (await get(settings)).json()).settings.surveyDeadline, surveyDeadline);
  const rejected = await post(settings, { surveyDeadline: time(10_800_000) }, true);
  assert.equal(rejected.status, 400);
  assert.match((await rejected.json()).message, /sau hạn khảo sát/);
  assert.equal((await (await get(settings)).json()).settings.surveyDeadline, surveyDeadline);
  const lobby = await (await get("/")).text();
  assert.match(lobby, /href="\/survey"/);
  const surveyPage = await get("/survey");
  assert.equal(surveyPage.status, 200);
  const surveyHtml = await surveyPage.text();
  assert.match(surveyHtml, /Mở khảo sát/);
  assert.match(surveyHtml, /Hạn chốt:/);
  for (const path of ["/event", "/mission"]) {
    const response = await get(path);
    assert.equal(response.status, 307);
    assert.equal(response.headers.get("location"), "/");
  }
  assert.equal((await post(reveal, credentials)).status, 403);
  assert.equal((await post(survey, { ...credentials, phoneLast4: "9999" })).status, 401);
  assert.equal((await post(match, {}, true)).status, 409);
  assert.deepEqual((await (await post(survey, credentials)).json()).questions, questions);
  assert.equal((await post(survey, { ...credentials, questions, answers: ["Đỏ", " "] })).status, 400);
  assert.equal((await post(survey, { ...credentials, questions, answers: ["Đỏ", "Phở"] })).status, 200);
  assert.deepEqual((await (await post(survey, credentials)).json()).answers, ["Đỏ", "Phở"]);
  const dashboard = await (await fetch(`${origin}/api/admin/data`, { headers: { Authorization: `Bearer ${password}` } })).json();
  assert.ok(dashboard.users.find((user) => user.email === credentials.email).surveySubmittedAt);
  assert.equal((await post(settings, { surveyQuestions: [questions[0], "Đồ uống?"] }, true)).status, 200);
  assert.equal((await post(survey, { ...credentials, questions, answers: ["Xanh", "Phở"] })).status, 409);
  const revised = (await (await post(survey, credentials)).json());
  assert.deepEqual(revised.answers, ["Đỏ", ""]);
  assert.equal((await post(survey, { ...credentials, questions: revised.questions, answers: ["Xanh", "Trà"] })).status, 200);
  assert.equal((await post(settings, { surveyDeadline: time(-7_200_000) }, true)).status, 200);
  const expired = await post(survey, credentials);
  assert.equal(expired.status, 403);
  assert.match((await expired.json()).message, /Đã hết hạn/);
  assert.match(await (await get("/survey")).text(), /Đã hết hạn gửi câu trả lời khảo sát/);
  assert.match(await (await get("/")).text(), /href="\/survey"/);
  assert.equal((await post(match, {}, true)).status, 200);
  const readMatches = async () => (await (await fetch(`${origin}/api/admin/data`, {
    headers: { Authorization: `Bearer ${password}` },
  })).json()).matches;
  const beforeHints = await readMatches();
  const targetMatch = beforeHints.find(({ recipientEmail }) => recipientEmail === credentials.email);
  const hintParams = new URLSearchParams({ email: credentials.email, id: targetMatch.id });
  const updateHints = (admin = true) => fetch(`${origin}${match}?${hintParams}`, {
    method: "PATCH", headers: admin ? { Authorization: `Bearer ${password}` } : {},
  });
  assert.equal((await updateHints(false)).status, 401);
  assert.equal((await updateHints()).status, 409);
  assert.deepEqual(await readMatches(), beforeHints);
  const lateUser = { email: "two@example.test", phoneLast4: "0034" };
  assert.equal((await post(settings, { surveyDeadline: time(3_600_000) }, true)).status, 200);
  assert.equal((await post(survey, { ...lateUser, questions: revised.questions, answers: ["Tím", "Cà phê"] })).status, 200);
  assert.equal((await post(settings, { surveyDeadline: time(-7_200_000) }, true)).status, 200);
  const hintsResponse = await updateHints();
  assert.equal(hintsResponse.status, 200);
  const { hints } = await hintsResponse.json();
  assert.deepEqual(new Set(hints), new Set(["Màu yêu thích?: Tím", "Đồ uống?: Cà phê"]));
  assert.deepEqual(await readMatches(), beforeHints.map((item) => item.id === targetMatch.id ? { ...item, hints } : item));
  assert.equal((await post(reveal, credentials)).status, 403);
  assert.equal((await post(settings, { revealDate: time(-3_600_000) }, true)).status, 200);
  const result = await (await post(reveal, { email: "two@example.test", phoneLast4: "0034" })).json();
  assert.equal(result.giftRecipient.name, "One");
  assert.deepEqual(new Set(result.santaHints), new Set(["Màu yêu thích?: Xanh", "Đồ uống?: Trà"]));
  const remove = (query, admin = true) => fetch(`${origin}/api/admin/users${query}`, {
    method: "DELETE", signal: AbortSignal.timeout(60_000),
    headers: admin ? { Authorization: `Bearer ${password}` } : {},
  });
  const target = `?${new URLSearchParams({ email: credentials.email })}`;
  assert.equal((await remove(target, false)).status, 401);
  assert.equal((await remove(target)).status, 409);
  assert.equal((await remove("")).status, 400);
  assert.equal((await post(reveal, credentials)).status, 200);
  const edit = (body, admin = true, query = target) => fetch(`${origin}/api/admin/users${query}`, {
    method: "PATCH", signal: AbortSignal.timeout(60_000),
    headers: { "Content-Type": "application/json", ...(admin && { Authorization: `Bearer ${password}` }) },
    body: JSON.stringify(body),
  });
  assert.equal((await edit({ name: "Updated" }, false)).status, 401);
  assert.equal((await edit({ email: "changed@example.test" })).status, 400);
  assert.equal((await edit({ phoneLast4: "123" })).status, 400);
  assert.equal((await edit({ avatar: "/avatars/../private.jpg" })).status, 400);
  assert.equal((await edit({ name: "Missing" }, true, "?email=missing@example.test")).status, 404);
  const profile = { name: "Updated", department: "C", phoneLast4: "0007", avatar: "https://example.test/photo.jpg" };
  assert.deepEqual((await (await edit(profile)).json()).profile, profile);
  const updated = await (await post(reveal, { email: "two@example.test", phoneLast4: "0034" })).json();
  assert.equal(updated.giftRecipient.name, profile.name);
  assert.equal(updated.giftRecipient.department, profile.department);
  assert.equal(updated.giftRecipient.avatar, profile.avatar);
  assert.deepEqual(updated.giftRecipient.questions.map(({ answer }) => answer), ["Xanh", "Trà"]);
  const ownReveal = await (await post(reveal, { ...credentials, phoneLast4: profile.phoneLast4 })).json();
  assert.equal(ownReveal.wasViewedBefore, true);
  assert.deepEqual(ownReveal.santaHints, hints);
  assert.equal((await edit({ avatar: "" })).status, 200);
  const deletedMatches = await fetch(`${origin}${match}`, { method: "DELETE", headers: { Authorization: `Bearer ${password}` } });
  assert.equal(deletedMatches.status, 200);
  assert.equal((await remove(target)).status, 200);
  assert.equal((await remove(target)).status, 404);
  const remaining = await (await fetch(`${origin}/api/admin/data`, { headers: { Authorization: `Bearer ${password}` } })).json();
  assert.deepEqual(remaining.users.map(({ email }) => email), ["two@example.test"]);
  console.log("Survey flow passed: lobby, deadline, question changes, matching, reveal, participant deletion.");
  }
} finally {
  if (child && child.exitCode === null) {
    child.kill();
    await once(child, "exit");
  }
  await rm(dir, { recursive: true, force: true });
}
