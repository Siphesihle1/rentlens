/**
 * Records the end-to-end RentLens flow in a real browser:
 *   login → type a rental brief → AI interpretation → review → save profile →
 *   search results (collected listings from both sources) → refresh collector
 *
 * Output: docs/recordings/phase-2-flow.mp4 (override with FLOW_VIDEO_OUT).
 * Requires the web app (:3000), API (:4000) and both mock platforms (:4100/:4200)
 * to be running, and a working Fireworks API key for live AI parsing.
 *
 * Run from the repo root: pnpm flow:video
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const repoRoot = path.resolve(appRoot, "../..");
const requireFromVideoApp = createRequire(path.join(repoRoot, "apps", "mock-video", "package.json"));
const ffmpeg = requireFromVideoApp("ffmpeg-static");

const baseUrl = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const apiUrl = process.env.API_URL ?? "http://localhost:4000/graphql";
const outFile = process.env.FLOW_VIDEO_OUT || path.join(repoRoot, "docs", "recordings", "phase-2-flow.mp4");

const BRIEF =
  "I'm looking for a 2-bedroom apartment or townhouse within 10 km of Midrand, under R11 000 per month. I need a balcony or private garden, and I want to avoid maintenance complaints. A pool and fibre would be nice.";

function resolveChromium() {
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE) return process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  const cache = process.env.PLAYWRIGHT_BROWSERS_PATH ?? path.join(os.homedir(), "AppData", "Local", "ms-playwright");
  try {
    const dirs = fs
      .readdirSync(cache)
      .filter((dir) => dir.startsWith("chromium-"))
      .sort()
      .reverse();
    for (const dir of dirs) {
      for (const sub of ["chrome-win64", "chrome-win"]) {
        const candidate = path.join(cache, dir, sub, "chrome.exe");
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  } catch {
    // fall through to Playwright's default browser resolution
  }
  return undefined;
}

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function smoothScroll(page, totalDelta, steps = 12, stepDelay = 45) {
  const step = totalDelta / steps;
  for (let index = 0; index < steps; index++) {
    await page.mouse.wheel(0, step);
    await pause(stepDelay);
  }
}

async function cleanupProfile(profileId) {
  if (!profileId) return;
  try {
    const login = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: `mutation($input: LoginInput!) { login(input: $input) { token } }`,
        variables: { input: { email: "demo@rentlens.co.za", password: "RentLens2026" } },
      }),
    }).then((response) => response.json());
    const token = login?.data?.login?.token;
    if (!token) return;
    await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        query: `mutation($id: ID!) { deleteSearchProfile(id: $id) { ok } }`,
        variables: { id: profileId },
      }),
    });
    console.log(`Cleaned up demo profile ${profileId}`);
  } catch (error) {
    console.warn(`Could not clean up demo profile ${profileId}:`, error.message);
  }
}

const videoDir = fs.mkdtempSync(path.join(os.tmpdir(), "rentlens-flow-"));
const browser = await chromium.launch({ executablePath: resolveChromium() });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } },
});
const page = await context.newPage();
page.setDefaultTimeout(60_000);

let profileId = null;

try {
  // 1. Sign in with the demo account
  await page.goto(`${baseUrl}/login`, { waitUntil: "networkidle" });
  await pause(900);
  await page.getByRole("button", { name: /Explore with the demo account/i }).click();
  await page.waitForURL("**/dashboard");
  await pause(1400);

  // 2. Start a new search profile
  await page
    .getByRole("link", { name: /New search profile/i })
    .first()
    .click();
  await page.waitForURL("**/dashboard/profiles/new");
  await pause(900);

  // 3. Type the rental brief like a real user
  const briefInput = page.locator("#brief");
  await briefInput.click();
  await briefInput.pressSequentially(BRIEF, { delay: 16 });
  await pause(600);

  // 4. Ask the AI to interpret it
  await page.getByRole("button", { name: /Interpret with AI/i }).click();
  await pause(700);
  await page.getByRole("heading", { name: "Review & confirm your profile" }).waitFor({ timeout: 60_000 });
  await pause(1600);

  const profileName = await page.locator("#profile-name").inputValue();

  // 5. Review the interpretation and editable profile
  await smoothScroll(page, 760);
  await pause(1800);
  await smoothScroll(page, 820);
  await pause(1500);
  const saveButton = page.getByRole("button", { name: /Confirm & save profile/i });
  await saveButton.scrollIntoViewIfNeeded();
  await pause(1000);
  await saveButton.click();
  await page.waitForURL("**/dashboard?created=*");
  profileId = new URL(page.url()).searchParams.get("created");
  await pause(1800);

  // 6. Open Search results and pick the profile we just created
  await page
    .getByRole("link", { name: /Search results/i })
    .first()
    .click();
  await page.waitForURL("**/dashboard/search");
  await page.getByRole("heading", { name: "Sources & coverage" }).waitFor();
  await pause(1300);

  const escapedName = profileName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  await page
    .getByRole("button", { name: new RegExp(escapedName) })
    .first()
    .click();
  await page.getByRole("heading", { name: /[1-9]\d* listings? in your areas & budget/i }).waitFor();
  await pause(1500);

  // 7. Scroll through the collected listings (property portal + video tour cards)
  await smoothScroll(page, 520);
  await pause(1800);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }));
  await pause(2200);

  // 8. Trigger the collector refresh and show the reloaded results
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await pause(1000);
  await page.getByRole("button", { name: /Refresh listings/i }).click();
  await page
    .getByText(/Listings refreshed/i)
    .first()
    .waitFor({ timeout: 30_000 });
  await pause(1600);
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }));
  await pause(2400);
} finally {
  await context.close();
  await browser.close();
  await cleanupProfile(profileId);
}

const recorded = fs
  .readdirSync(videoDir)
  .filter((file) => file.endsWith(".webm"))
  .map((file) => path.join(videoDir, file))
  .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];

if (!recorded) throw new Error("Playwright did not produce a video recording");

fs.mkdirSync(path.dirname(outFile), { recursive: true });
execFileSync(
  ffmpeg,
  [
    "-y",
    "-i",
    recorded,
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "23",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-an",
    outFile,
  ],
  { stdio: "pipe" },
);
fs.rmSync(videoDir, { recursive: true, force: true });
const sizeMb = (fs.statSync(outFile).size / 1024 / 1024).toFixed(1);
console.log(`Flow video saved to ${outFile} (${sizeMb} MB)`);
