/**
 * Downloads high-quality, free-to-use Pexels photographs for CropConnect.
 * Usage: node scripts/fetch-pexels.mjs
 * Pexels licence: https://www.pexels.com/license/ (attribution not required,
 * but sources are recorded in public/assets/ATTRIBUTION.md).
 */
import { mkdir, writeFile } from "fs/promises";
import path from "path";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "public", "assets");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

const CROPS = [
  { file: "tomato", query: "tomato", keywords: ["tomato"], exclude: ["soup", "sauce", "ketchup", "salad", "paste", "pizza", "juice", "pasta"] },
  { file: "onion", query: "red onions", keywords: ["onion"], exclude: ["green onion", "spring onion", "soup", "rings"] },
  { file: "potato", query: "potatoes", keywords: ["potato"], exclude: ["chip", "fries", "mash", "roast", "curry"] },
  { file: "carrot", query: "carrots", keywords: ["carrot"], exclude: ["cake", "juice", "salad", "soup"] },
  { file: "cabbage", query: "cabbage", keywords: ["cabbage"], exclude: ["salad", "soup", "roll", "curry"] },
  { file: "cauliflower", query: "cauliflower", keywords: ["cauliflower"], exclude: ["curry", "soup", "roast", "pizza"] },
  { file: "spinach", query: "spinach leaves", keywords: ["spinach"], exclude: ["smoothie", "soup", "salad", "pasta", "curry"] },
  { file: "green-chilli", query: "green chillies", keywords: ["chilli", "chili", "pepper"], exclude: ["sauce", "powder", "curry", "soup"] },
  { file: "brinjal", query: "eggplant", keywords: ["eggplant", "brinjal", "aubergine"], exclude: ["flower", "plant", "garden", "pot", "curry", "dish"] },
  { file: "cucumber", query: "cucumbers", keywords: ["cucumber"], exclude: ["salad", "yogurt", "soup", "sandwich", "juice"] },
  { file: "capsicum", query: "green bell pepper", keywords: ["pepper", "capsicum"], exclude: ["stuffed", "cooked", "salad", "soup"] },
  { file: "beans", query: "green beans", keywords: ["bean"], exclude: ["cooked", "olive", "salad", "curry", "dish"] },
  { file: "ladys-finger", query: "okra", keywords: ["okra", "lady finger", "lady's finger"], exclude: ["curry", "cooked", "soup", "sliced"] },
  { file: "pumpkin", query: "pumpkin vegetable", keywords: ["pumpkin"], exclude: ["halloween", "decor", "autumn", "pie", "soup", "carved"] },
  { file: "mango", query: "ripe mangoes", keywords: ["mango"], exclude: ["juice", "smoothie", "salad", "salsa", "cake"] },
  { file: "banana", query: "bananas", keywords: ["banana"], exclude: ["bread", "cake", "pancake", "smoothie", "chips"] },
  { file: "apple", query: "apples", keywords: ["apple"], exclude: ["pie", "juice", "cake", "cider"] },
  { file: "orange", query: "oranges", keywords: ["orange"], exclude: ["juice", "cake", "salad"] },
  { file: "grapes", query: "grapes", keywords: ["grape"], exclude: ["wine", "juice", "cheese"] },
  { file: "papaya", query: "papaya fruit", keywords: ["papaya"], exclude: ["smoothie", "juice", "salad"] },
  { file: "watermelon", query: "watermelon", keywords: ["watermelon"], exclude: ["juice", "smoothie", "salad"] },
  { file: "pomegranate", query: "pomegranate", keywords: ["pomegranate"], exclude: ["juice", "salad", "wine"] },
  { file: "rice", query: "raw rice grains", keywords: ["rice"], exclude: ["cooked", "curry", "meal", "dish", "sushi"] },
  { file: "wheat", query: "wheat grains", keywords: ["wheat"], exclude: ["bread", "flour", "cake", "field"] },
  { file: "maize", query: "corn cobs", keywords: ["corn", "maize"], exclude: ["popcorn", "grilled", "cooked", "chips"] },
  { file: "ragi", query: "millet seeds", keywords: ["millet", "ragi"], exclude: ["flour", "woman", "field", "cooked"] },
  { file: "jowar", query: "sorghum grain", keywords: ["sorghum", "jowar"], exclude: ["cooked", "dish"] },
  { file: "toor-dal", query: "yellow split peas", keywords: ["pea", "lentil", "dal"], exclude: ["curry", "cooked", "dish", "soup", "meal"] },
  { file: "green-gram", query: "mung beans", keywords: ["mung", "green gram", "bean"], exclude: ["cooked", "sprout", "curry", "dish"] },
  { file: "chickpeas", query: "chickpeas", keywords: ["chickpea", "garbanzo"], exclude: ["salad", "roasted", "curry", "dish", "soup"] }
  // black-gram keeps a verified Wikimedia photo (accurate urad beans).
];

const EXTRAS = [
  { file: "hero-farmer", dir: "hero", photoId: "30260658", alt: "A joyful farmer in a lush green field harvesting rice, India." },
  { file: "story-1", dir: "people", photoId: "32277759", alt: "Elderly Indian farmer smiling broadly while holding crops in a field." },
  { file: "story-2", dir: "people", photoId: "20238486", alt: "A female farmer standing in a lush field in Nagpur, India, holding harvested crops." },
  { file: "story-3", dir: "people", photoId: "9268303", alt: "An Indian farmer smiles while holding young crops in a green field." },
  { file: "truck-1", dir: "transport", photoId: "29057947", alt: "Vibrant Tata truck on an Indian highway." },
  { file: "truck-2", dir: "transport", photoId: "20922619", alt: "Ashok Leyland truck transporting goods on an Indian highway." },
  { file: "truck-3", dir: "transport", photoId: "29057953", alt: "Colourful Indian truck on a highway." },
  { file: "storage-1", dir: "storage", photoId: "5953713", alt: "Worker in a cold storage facility with shelves of perishable goods." },
  { file: "storage-2", dir: "storage", photoId: "4487382", alt: "Warehouse worker moving stacked boxes in an industrial facility." },
  { file: "storage-3", dir: "storage", photoId: "34221784", alt: "Stacked burlap sacks in a grain warehouse." }
];

const BAD = [
  "soup", "curry", "salad", "pizza", "cake", "bread", "sauce", "juice", "cooked",
  "roasted", "pickled", "dish", "meal", "thali", "illustration", "drawing", "toy",
  "candy", "sticker", "logo", "chart", "menu", "restaurant", "breakfast"
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function searchPexels(query) {
  const response = await fetch(`https://www.pexels.com/search/${encodeURIComponent(query)}/`, {
    headers: { "User-Agent": UA }
  });
  if (!response.ok) throw new Error(`Pexels search failed: ${response.status}`);
  const html = await response.text();
  const regex = /"image":\{"small":"[^"]+","medium":"[^"]+","large":"([^"]+)"[^}]*\},"alt":"([^"]*)"/g;
  const results = [];
  let match;
  const seen = new Set();
  while ((match = regex.exec(html))) {
    const url = match[1].replace(/\\u0026/g, "&");
    const id = url.match(/photos\/(\d+)/)?.[1];
    const alt = match[2];
    if (!id || seen.has(id)) continue;
    seen.add(id);
    results.push({ url, id, alt });
  }
  return results;
}

async function download(url, target) {
  const response = await fetch(url, { headers: { "User-Agent": UA } });
  if (!response.ok) throw new Error(`Download failed ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 5000) throw new Error("Image too small");
  await writeFile(target, buffer);
}

function pick(results, keywords, exclude = []) {
  const ranked = results
    .map((result) => {
      const alt = result.alt.toLowerCase();
      if (BAD.some((word) => alt.includes(word))) return null;
      if (exclude.some((word) => alt.includes(word))) return null;
      const keywordHits = keywords.filter((word) => alt.includes(word)).length;
      if (!keywordHits) return null;
      let score = keywordHits * 8;
      if (alt.includes("fresh")) score += 3;
      if (alt.includes("raw") || alt.includes("uncooked")) score += 3;
      if (alt.includes("organic")) score += 2;
      if (alt.includes("market")) score += 2;
      if (alt.includes("close-up") || alt.includes("close up")) score += 2;
      if (alt.includes("hand") || alt.includes("holding")) score -= 1;
      return { ...result, score, alt };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);
  return ranked[0] ?? null;
}

async function pexelsPhoto(id, width = 1400) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=${width}`;
}

async function ensureDirs() {
  for (const dir of ["crops", "hero", "people", "transport", "storage"]) {
    await mkdir(path.join(OUT, dir), { recursive: true });
  }
}

async function main() {
  await ensureDirs();

  // Back up the Wikimedia attribution generated earlier, if present.
  try {
    const fs = await import("fs/promises");
    await fs.copyFile(path.join(OUT, "ATTRIBUTION.md"), path.join(OUT, "ATTRIBUTION-wikimedia.md"));
  } catch {
    /* no previous file */
  }

  const downloaded = [];
  const usedIds = new Set();

  for (const crop of CROPS) {
    try {
      const results = await searchPexels(crop.query);
      const chosen = pick(results, crop.keywords, crop.exclude);
      if (!chosen) {
        console.warn(`! No Pexels match for ${crop.file} (${crop.query})`);
        continue;
      }
      usedIds.add(chosen.id);
      const url = await pexelsPhoto(chosen.id, 1200);
      await download(url, path.join(OUT, "crops", `${crop.file}.jpg`));
      downloaded.push({
        file: `/assets/crops/${crop.file}.jpg`,
        alt: chosen.alt,
        photoId: chosen.id,
        query: crop.query,
        source: `https://www.pexels.com/photo/${chosen.id}/`,
        provider: "Pexels"
      });
      console.log(`✓ crops/${crop.file}.jpg — ${chosen.alt.slice(0, 80)}`);
    } catch (error) {
      console.warn(`! ${crop.file}: ${error.message}`);
    }
    await sleep(700);
  }

  for (const extra of EXTRAS) {
    try {
      const url = await pexelsPhoto(extra.photoId, 1600);
      await download(url, path.join(OUT, extra.dir, `${extra.file}.jpg`));
      downloaded.push({
        file: `/assets/${extra.dir}/${extra.file}.jpg`,
        alt: extra.alt,
        photoId: extra.photoId,
        query: extra.photoId,
        source: `https://www.pexels.com/photo/${extra.photoId}/`,
        provider: "Pexels"
      });
      console.log(`✓ ${extra.dir}/${extra.file}.jpg`);
    } catch (error) {
      console.warn(`! ${extra.file}: ${error.message}`);
    }
    await sleep(300);
  }

  const lines = [
    "# Image attributions",
    "",
    "Crop and lifestyle photographs are from [Pexels](https://www.pexels.com/license/) (free to use, attribution appreciated).",
    "The black gram image and any images listed in `ATTRIBUTION-wikimedia.md` come from Wikimedia Commons under open licences.",
    "",
    "| File | Description | Source |",
    "| --- | --- | --- |",
    ...downloaded.map((item) => `| \`${item.file}\` | ${item.alt.replace(/\|/g, "-")} | [Pexels #${item.photoId}](${item.source}) |`)
  ];
  await writeFile(path.join(OUT, "ATTRIBUTION.md"), lines.join("\n"));
  await writeFile(
    path.join(OUT, "attribution.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), images: downloaded }, null, 2)
  );
  console.log(`\nDone: ${downloaded.length} Pexels images. Attribution written.`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
