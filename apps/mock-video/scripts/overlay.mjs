/**
 * Renders the baked-in text overlay for a mock video tour as an SVG.
 *
 * Styled after the rental TikToks people actually post: medium-sized red text
 * with a white outline and a soft shadow, centred in short lines — facts at
 * the top, location below it, rent in the middle and features/availability
 * underneath. It must stay small enough that the real apartment footage is
 * still the star of the video.
 */

const WIDTH = 1080;
const HEIGHT = 1920;
const MAX_TEXT_WIDTH = 900;
const RED = "#ff2b2b";
const WHITE = "#ffffff";

function escapeXml(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

/** Rough width estimate for bold Arial — good enough for wrapping short overlay lines. */
function textWidth(text, fontSize) {
  return text.length * fontSize * 0.56;
}

function wrapWords(text, fontSize, maxWidth = MAX_TEXT_WIDTH) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && textWidth(candidate, fontSize) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function wrapFeatures(text, fontSize) {
  const parts = text
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);
  const lines = [];
  let current = "";
  for (const part of parts) {
    const candidate = current ? `${current} · ${part}` : part;
    if (current && textWidth(candidate, fontSize) > MAX_TEXT_WIDTH) {
      lines.push(current);
      current = part;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function locationLines(text) {
  const segments = text
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (segments.length <= 1) return [text];
  // Short location lines stay on one line; longer ones read better split over two, like a real address.
  if (text.length <= 22) return [text];
  const lines = [];
  for (const segment of segments) {
    const last = lines[lines.length - 1];
    if (last && `${last}, ${segment}`.length <= 22) {
      lines[lines.length - 1] = `${last}, ${segment}`;
    } else {
      lines.push(segment);
    }
  }
  return lines;
}

function overlayText({ text, x, y, fontSize, strokeWidth, anchor = "middle", opacity = 1 }) {
  const shared = `text-anchor="${anchor}" font-family="Arial, 'Segoe UI', Helvetica, sans-serif" font-size="${fontSize}" font-weight="700" letter-spacing="0.5"`;
  const content = escapeXml(text);
  return `
    <text ${shared} x="${x + 4}" y="${y + 5}" fill="#000000" fill-opacity="${0.4 * opacity}" stroke="#000000" stroke-opacity="${0.4 * opacity}" stroke-width="${strokeWidth}" stroke-linejoin="round">${content}</text>
    <text ${shared} x="${x}" y="${y}" fill="${RED}" stroke="${WHITE}" stroke-width="${strokeWidth}" stroke-linejoin="round" paint-order="stroke fill">${content}</text>`;
}

export function renderOverlay(video) {
  const lines = video.onScreenText ?? [];
  const location = lines[0] ?? "";
  const facts = lines[1] ?? "";
  const priceLine = lines[2] ?? "";
  const featuresLine = lines[3] ?? "";
  const availability = lines[4] ?? "";

  const elements = [];

  // 1. Facts (beds / baths / size) — top, like "2bedrooms/2bathrooms" in a real rental TikTok.
  let y = 300;
  for (const line of wrapWords(facts, 64)) {
    elements.push(overlayText({ text: line, x: WIDTH / 2, y, fontSize: 64, strokeWidth: 12 }));
    y += 78;
  }

  // 2. Location — centred, two lines if long (e.g. "CAPE TOWN CBD," / "WESTERN CAPE").
  y = Math.max(y + 130, 580);
  for (const line of locationLines(location)) {
    elements.push(overlayText({ text: line, x: WIDTH / 2, y, fontSize: 62, strokeWidth: 12 }));
    y += 76;
  }

  // 3. Rent — slightly larger, centred mid-frame.
  y = Math.max(y + 200, 990);
  elements.push(overlayText({ text: priceLine, x: WIDTH / 2, y, fontSize: 88, strokeWidth: 15 }));
  y += 140;

  // 4. Feature chips as plain " · " lines — small and tidy.
  for (const line of wrapFeatures(featuresLine, 48)) {
    elements.push(overlayText({ text: line, x: WIDTH / 2, y, fontSize: 48, strokeWidth: 10 }));
    y += 66;
  }

  // 5. Availability.
  if (availability) {
    y += 56;
    elements.push(overlayText({ text: availability, x: WIDTH / 2, y, fontSize: 46, strokeWidth: 10 }));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
    ${elements.join("")}
  </svg>`;
}
