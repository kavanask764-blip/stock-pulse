/**
 * Downloads openly licensed photographs from Wikimedia Commons and records
 * attribution. Run: npm run images
 */
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "assets");
const CROPS = path.join(OUT, "crops");
const headers = { "User-Agent": "CropConnect/1.0 (educational marketplace project; contact: local)" };

const crops = [
  ["tomato", "tomato fruit", "tomato"],
  ["onion", "onion vegetable", "onion"],
  ["potato", "potato vegetable", "potato"],
  ["carrot", "carrot vegetable", "carrot"],
  ["cabbage", "cabbage vegetable", "cabbage"],
  ["cauliflower", "cauliflower vegetable", "cauliflower"],
  ["spinach", "fresh spinach leaves", "spinach"],
  ["green-chilli", "green chilli pepper", "chilli"],
  ["brinjal", "brinjal eggplant", "brinjal"],
  ["cucumber", "cucumber vegetable", "cucumber"],
  ["capsicum", "capsicum bell pepper", "capsicum"],
  ["beans", "green beans vegetable", "bean"],
  ["ladys-finger", "okra lady finger vegetable", "okra"],
  ["pumpkin", "pumpkin vegetable", "pumpkin"],
  ["mango", "mango fruit", "mango"],
  ["banana", "banana fruit", "banana"],
  ["apple", "apple fruit", "apple"],
  ["orange", "orange fruit", "orange"],
  ["grapes", "grapes fruit", "grape"],
  ["papaya", "papaya fruit", "papaya"],
  ["watermelon", "watermelon fruit", "watermelon"],
  ["pomegranate", "pomegranate fruit", "pomegranate"],
  ["rice", "rice grains", "rice"],
  ["wheat", "wheat grains", "wheat"],
  ["maize", "maize corn grains", "maize"],
  ["ragi", "finger millet ragi", "ragi"],
  ["jowar", "sorghum jowar grain", "sorghum"],
  ["toor-dal", "pigeon pea toor dal", "pigeon pea"],
  ["green-gram", "mung bean green gram", "mung"],
  ["chickpeas", "chickpea grains", "chickpea"],
  ["black-gram", "black gram urad dal", "black gram"]
];

const extras = [
  { file: "hero-farmer", query: "Indian farmer field", keywords: ["indian farmer", "farmer"], dir: "hero", exclude: ["american", "reservation", "paiute", "portrait"] },
  { file: "story-1", query: "Indian farmer portrait", keywords: ["farmer", "indian"], dir: "people", exclude: ["american", "reservation"] },
  { file: "story-2", query: "Indian woman farmer field", keywords: ["farmer", "woman"], dir: "people", exclude: ["american", "reservation"] },
  { file: "story-3", query: "Indian farmer harvest crops", keywords: ["farmer", "harvest"], dir: "people", exclude: ["american", "reservation"] },
  { file: "truck-1", query: "Tata truck India", keywords: ["truck"], dir: "transport", exclude: ["toy", "drawing"] },
  { file: "truck-2", query: "truck highway India", keywords: ["truck"], dir: "transport", exclude: ["toy", "drawing"] },
  { file: "truck-3", query: "refrigerated truck", keywords: ["truck", "refrigerated"], dir: "transport", exclude: ["toy", "drawing"] },
  { file: "storage-1", query: "cold storage warehouse", keywords: ["cold storage", "warehouse"], dir: "storage", exclude: ["prisoner", "war", "demolition"] },
  { file: "storage-2", query: "warehouse interior", keywords: ["warehouse"], dir: "storage", exclude: ["prisoner", "war", "demolition"] },
  { file: "storage-3", query: "grain storage silo", keywords: ["silo", "grain", "storage"], dir: "storage", exclude: ["prisoner", "war", "demolition"] }
];

const BAD_WORDS = [
  "cooked", "soup", "curry", "salad", "pizza", "cake", "bread", "sauce", "juice",
  "illustration", "drawing", "diagram", "map", "logo", "chart", "poster", "stamp",
  "toy", "model", "cartoon", "painting", "label", "sign", "menu"
];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url, attempt = 0) {
  const response = await fetch(url, { headers });
  if (!response.ok) {
    if (attempt < 4) {
      await sleep(1500 * (attempt + 1));
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`HTTP ${response.status} for ${url}`);
  }
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    if (attempt < 4) {
      await sleep(2000 * (attempt + 1));
      return fetchJson(url, attempt + 1);
    }
    throw new Error(`Invalid JSON from ${url}: ${text.slice(0, 80)}`);
  }
}

async function search(query) {
  const url =
    "https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrsearch=" +
    encodeURIComponent(query) +
    "&gsrnamespace=6&gsrlimit=12&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1400&format=json&origin=*";
  const json = await fetchJson(url);
  const pages = Object.values(json.query?.pages || {});
  return pages
    .map((page) => {
      const info = page.imageinfo?.[0];
      if (!info) return null;
      return {
        title: page.title ?? "",
        url: info.thumburl || info.url,
        mime: info.mime,
        width: info.width,
        height: info.height,
        artist: String(info.extmetadata?.Artist?.value || "Unknown")
          .replace(/<[^>]+>/g, "")
          .replace(/\s+/g, " ")
          .trim(),
        license: info.extmetadata?.LicenseShortName?.value || "See source",
        source: info.descriptionurl || ""
      };
    })
    .filter(Boolean);
}

function score(result, keywords, exclude = []) {
  const title = result.title.toLowerCase();
  if (result.mime !== "image/jpeg") return -1000;
  if (result.width < 700 || result.height < 450) return -1000;
  const ratio = result.width / result.height;
  if (ratio < 0.55 || ratio > 2.8) return -1000;
  if (BAD_WORDS.some((word) => title.includes(word))) return -50;
  if (exclude.some((word) => title.includes(word))) return -100;
  let points = 0;
  for (const keyword of keywords) if (title.includes(keyword.toLowerCase())) points += 6;
  if (title.length < 70) points += 1;
  if (ratio >= 1.1 && ratio <= 1.9) points += 2;
  if (result.width >= 1200) points += 1;
  return points;
}

async function download(result, filePath) {
  const response = await fetch(result.url, { headers });
  if (!response.ok) throw new Error(`Image download failed: ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 5000) throw new Error("Downloaded image is too small");
  await writeFile(filePath, buffer);
}

async function processItem(item, dir) {
  const targetDir = path.join(OUT, dir);
  await mkdir(targetDir, { recursive: true });
  const results = await search(item.query);
  const ranked = results
    .map((result) => ({ result, points: score(result, item.keywords, item.exclude) }))
    .filter((entry) => entry.points > 0)
    .sort((a, b) => b.points - a.points);
  if (!ranked.length) {
    console.warn(`! No suitable image for ${item.file} (${item.query})`);
    return null;
  }
  const chosen = ranked[0].result;
  const relative = path.join(dir, `${item.file}.jpg`).replace(/\\/g, "/");
  await download(chosen, path.join(targetDir, `${item.file}.jpg`));
  console.log(`✓ ${relative} ← ${chosen.title}`);
  return {
    file: `/assets/${relative}`,
    title: chosen.title.replace(/^File:/, ""),
    artist: chosen.artist,
    license: chosen.license,
    source: chosen.source,
    query: item.query
  };
}

await mkdir(CROPS, { recursive: true });
const attribution = [];

for (const [file, query, keyword] of crops) {
  try {
    const meta = await processItem({ file, query, keywords: [keyword, file.replace(/-/g, " ")], dir: "crops" }, "crops");
    if (meta) attribution.push(meta);
  } catch (error) {
    console.warn(`! ${file}: ${error.message}`);
  }
  await sleep(900);
}

for (const extra of extras) {
  try {
    const meta = await processItem(extra, extra.dir);
    if (meta) attribution.push(meta);
  } catch (error) {
    console.warn(`! ${extra.file}: ${error.message}`);
  }
  await sleep(900);
}

await writeFile(
  path.join(OUT, "attribution.json"),
  JSON.stringify({ generatedAt: new Date().toISOString(), source: "Wikimedia Commons", images: attribution }, null, 2)
);

const lines = [
  "# Image attributions",
  "",
  "Photographs are downloaded from Wikimedia Commons under their respective open licences.",
  "If an image is replaced, update this file.",
  "",
  ...attribution.map(
    (item) =>
      `- **${item.file}** — ${item.title}. By ${item.artist || "Unknown"}. ${item.license}. [Source](${item.source})`
  )
];
await writeFile(path.join(OUT, "ATTRIBUTION.md"), lines.join("\n"));

console.log(`\nDone: ${attribution.length} images. Attribution written to public/assets/ATTRIBUTION.md`);
