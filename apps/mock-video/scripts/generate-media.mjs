/**
 * Builds the mock media assets from real apartment stock media (Pexels):
 *  - landscape JPG listing photos for the mock rental portal (3 per listing)
 *  - vertical 1080x1920 H.264 MP4 tour videos with a baked-in, small
 *    red-with-white-outline text overlay, plus JPG posters for RentTok
 *
 * Source photos/clips are downloaded once into a local cache (override with
 * RENTLENS_MEDIA_CACHE) and processed with sharp + ffmpeg-static.
 *
 * Run from the repo root: pnpm --filter @rentlens/mock-video media:build
 * (requires @rentlens/mock-data to be built first).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { PHOTO_IDS, VIDEO_CLIPS, photoUrl, videoDownloadUrl } from "./media-manifest.mjs";
import { renderOverlay } from "./overlay.mjs";

const require = createRequire(import.meta.url);
const sharp = require("sharp");
const ffmpeg = require("ffmpeg-static");
const { PORTAL_LISTINGS, VIDEO_POSTS } = await import("@rentlens/mock-data");

const here = path.dirname(fileURLToPath(import.meta.url));
const appRoot = path.resolve(here, "..");
const repoRoot = path.resolve(appRoot, "../..");

const portalImagesDir = path.join(repoRoot, "apps", "mock-property-portal", "public", "listings");
const videoOutDir = path.join(appRoot, "public", "videos");
const posterOutDir = path.join(appRoot, "public", "posters");
const legacyAssetsDir = path.join(appRoot, "assets");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "rentlens-media-"));
const cacheDir = process.env.RENTLENS_MEDIA_CACHE || path.join(os.tmpdir(), "rentlens-media-cache");
const photoCacheDir = path.join(cacheDir, "photos");
const videoCacheDir = path.join(cacheDir, "videos");

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

for (const dir of [portalImagesDir, videoOutDir, posterOutDir, photoCacheDir, videoCacheDir]) {
  fs.mkdirSync(dir, { recursive: true });
}

async function downloadToCache(url, file) {
  if (fs.existsSync(file) && fs.statSync(file).size > 1000) return file;
  const response = await fetch(url, { headers: { "User-Agent": UA } });
  if (!response.ok || !response.body) {
    throw new Error(`Could not download ${url}: HTTP ${response.status}`);
  }
  const partial = `${file}.part`;
  await pipeline(Readable.fromWeb(response.body), fs.createWriteStream(partial));
  fs.renameSync(partial, file);
  return file;
}

function photoFile(id) {
  return path.join(photoCacheDir, `${id}.jpg`);
}

function videoFile(id) {
  return path.join(videoCacheDir, `${id}.mp4`);
}

// ---------------------------------------------------------------------------
// 1. Rental portal listing photos (landscape JPG, 1200x800)
// ---------------------------------------------------------------------------
const THIRD_PARTY_TYPES = new Set(["house", "townhouse", "cottage"]);
let kitchenIndex = 0;
let exteriorIndex = 0;
let portalImageCount = 0;

for (const [index, listing] of PORTAL_LISTINGS.entries()) {
  const living = PHOTO_IDS.living[index % PHOTO_IDS.living.length];
  const bedroom = PHOTO_IDS.bedroom[index % PHOTO_IDS.bedroom.length];
  const third = THIRD_PARTY_TYPES.has(listing.propertyType)
    ? PHOTO_IDS.exterior[exteriorIndex++ % PHOTO_IDS.exterior.length]
    : PHOTO_IDS.kitchen[kitchenIndex++ % PHOTO_IDS.kitchen.length];
  const photoIds = [living, bedroom, third];

  for (const [imageIndex, id] of photoIds.entries()) {
    const source = await downloadToCache(photoUrl(id), photoFile(id));
    const outPath = path.join(portalImagesDir, `${listing.slug}-${imageIndex + 1}.jpg`);
    await sharp(source)
      .rotate()
      .resize(1200, 800, { fit: "cover", position: "centre" })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(outPath);
    portalImageCount++;

    // Remove the old procedural SVG photo if it is still around.
    fs.rmSync(path.join(portalImagesDir, `${listing.slug}-${imageIndex + 1}.svg`), { force: true });
  }
}
console.log(`Portal listing photos: ${portalImageCount} JPG files written to ${portalImagesDir}`);

// ---------------------------------------------------------------------------
// 2. RentTok tour videos (real vertical footage + overlay -> MP4 + poster)
// ---------------------------------------------------------------------------
const TOTAL_SECONDS = 8;

function buildVideo({ clipPath, startSec, overlayPng, outVideo, outPoster }) {
  const filter = [
    `[0:v]fps=30,scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,setsar=1,trim=duration=${TOTAL_SECONDS},setpts=PTS-STARTPTS[v0]`,
    `[1:v]format=rgba,fade=t=in:st=0.2:d=0.35:alpha=1,fade=t=out:st=7.35:d=0.4:alpha=1[ov]`,
    `[v0][ov]overlay=0:0:shortest=1,format=yuv420p[vout]`,
  ].join(";");

  const args = [
    "-y",
    "-stream_loop",
    "-1",
    "-ss",
    String(startSec),
    "-i",
    clipPath,
    "-framerate",
    "30",
    "-loop",
    "1",
    "-t",
    String(TOTAL_SECONDS),
    "-i",
    overlayPng,
    "-filter_complex",
    filter,
    "-map",
    "[vout]",
    "-t",
    String(TOTAL_SECONDS),
    "-an",
    "-c:v",
    "libx264",
    "-preset",
    "medium",
    "-crf",
    "24",
    "-pix_fmt",
    "yuv420p",
    "-movflags",
    "+faststart",
    "-r",
    "30",
    outVideo,
  ];
  execFileSync(ffmpeg, args, { stdio: "pipe" });
  execFileSync(ffmpeg, ["-y", "-ss", "2", "-i", outVideo, "-frames:v", "1", "-q:v", "2", outPoster], {
    stdio: "pipe",
  });
}

const startedAt = Date.now();
for (const [index, video] of VIDEO_POSTS.entries()) {
  const clip = VIDEO_CLIPS[video.slug];
  if (!clip) throw new Error(`No media clip configured for video slug "${video.slug}"`);

  const clipPath = await downloadToCache(videoDownloadUrl(clip.pexelsId), videoFile(clip.pexelsId));

  const overlaySvg = renderOverlay(video);
  const overlayPng = path.join(tempDir, `${video.slug}-overlay.png`);
  await sharp(Buffer.from(overlaySvg)).png().toFile(overlayPng);

  const outVideo = path.join(videoOutDir, `${video.slug}.mp4`);
  const outPoster = path.join(posterOutDir, `${video.slug}.jpg`);
  buildVideo({ clipPath, startSec: clip.startSec, overlayPng, outVideo, outPoster });

  const sizeKb = (fs.statSync(outVideo).size / 1024).toFixed(0);
  console.log(`[${index + 1}/${VIDEO_POSTS.length}] ${video.slug}.mp4 (${sizeKb} KB) + poster`);
}

// Old procedural scene assets are no longer used.
fs.rmSync(legacyAssetsDir, { recursive: true, force: true });
fs.rmSync(tempDir, { recursive: true, force: true });
console.log(`Done in ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
