#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadConfig, readFlag, repositoryRoot } from "./lib/config.mjs";
import { generateHeroAssets } from "./lib/hero.mjs";

// Retain the original animated ASCII portrait and console layout.
// The four archival SVGs are already committed; no private source image is needed.
const originalAssets = {
  desktopDark: "agent-console-bce841e0-dark.svg",
  desktopLight: "agent-console-bce841e0-light.svg",
  mobileDark: "agent-console-bce841e0-mobile-dark.svg",
  mobileLight: "agent-console-bce841e0-mobile-light.svg"
};

function xml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

async function restoreAnimatedConsole(config, outputDirectory) {
  const documents = {};
  for (const [key, file] of Object.entries(originalAssets)) {
    const original = await readFile(resolve(outputDirectory, file), "utf8");
    const svg = original
      .replaceAll("Aspiring Data Scientist &amp; Software Engineer", xml(config.profile.headline))
      .replaceAll(">Data Science<", ">" + xml(config.research.primary) + "<")
      .replaceAll(">Applied Machine Learning<", ">" + xml(config.research.direction) + "<")
      .replaceAll("Data pipelines / models / applications", xml(config.research.themes))
      .replaceAll("SYSTEM.INFO / DATA.SCIENCE", "SYSTEM.INFO / AI.ENGINEERING")
      .replaceAll("DATA SCIENCE / DATA ENGINEERING / SOFTWARE ENGINEERING", "AI ENGINEERING / MACHINE LEARNING / INTELLIGENT SYSTEMS");
    if (!svg.startsWith("<svg") || !svg.endsWith("</svg>") || !svg.includes(xml(config.profile.headline))) {
      throw new Error("Could not adapt archived hero: " + file);
    }
    documents[key] = svg;
  }
  const version = createHash("sha256").update(JSON.stringify(documents)).digest("hex").slice(0, 8);
  const assets = {};
  for (const [key, svg] of Object.entries(documents)) {
    const suffix = originalAssets[key].replace("agent-console-bce841e0-", "");
    const file = "agent-console-ai-" + version + "-" + suffix;
    await writeFile(resolve(outputDirectory, file), svg);
    assets[key] = file;
  }
  const manifest = { generator: "agent-console-ai-v1", version, assets };
  await writeFile(resolve(outputDirectory, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  return manifest;
}

try {
  const config = await loadConfig(readFlag("--config"));
  const source = readFlag("--source");
  const outputDirectory = resolve(repositoryRoot, "assets/hero");
  const manifest = source
    ? await generateHeroAssets({ config, sourcePath: resolve(source), outputDirectory })
    : await restoreAnimatedConsole(config, outputDirectory);
  console.log("Generated four hero assets (version " + manifest.version + ").");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
