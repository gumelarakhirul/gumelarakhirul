#!/usr/bin/env node
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { loadConfig, readFlag, repositoryRoot } from "./lib/config.mjs";
import { generateHeroAssets } from "./lib/hero.mjs";

function xml(value){ return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'); }

function render(config, mobile, dark) {
  const w = mobile ? 640 : 1120, h = mobile ? 390 : 320;
  const bg = dark ? '#071526' : '#EEF5FA', panel = dark ? '#102842' : '#FFFFFF';
  const fg = dark ? '#F4F9FF' : '#10243B', muted = dark ? '#9BB7D1' : '#45637B', accent = dark ? '#50E5D2' : '#007B83';
  const {name, headline, affiliation} = config.profile;
  const points = [[0,0],[66,-56],[66,56],[137,-98],[137,0],[137,98],[208,-52],[208,52],[272,0]];
  const edges = [[0,1],[0,2],[1,3],[1,4],[2,4],[2,5],[3,6],[4,6],[4,7],[5,7],[6,8],[7,8]];
  const network = `<g transform="translate(${mobile? 205:780} ${mobile? 286:160}) scale(${mobile? .62:1.02})" stroke="${accent}">${edges.map(([a,b])=>`<path d="M${points[a].join(' ')} L${points[b].join(' ')}" stroke-width="2" opacity=".48"/>`).join('')}${points.map(([x,y],i)=>`<circle cx="${x}" cy="${y}" r="${i===4?11:7}" fill="${i===4?accent:panel}" stroke-width="3"/>`).join('')}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${xml(name)} — ${xml(headline)}"><title>${xml(name)} — ${xml(headline)}</title><defs><pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="${accent}" stroke-width=".6" opacity=".14"/></pattern></defs><rect width="${w}" height="${h}" rx="22" fill="${bg}"/><rect x="12" y="12" width="${w-24}" height="${h-24}" rx="15" fill="${panel}"/><rect x="12" y="12" width="${w-24}" height="${h-24}" rx="15" fill="url(#grid)"/><path d="M${mobile?32:42} 34h60" stroke="${accent}" stroke-width="5" stroke-linecap="round"/><g font-family="Arial, Helvetica, sans-serif"><text x="${mobile?32:42}" y="${mobile?70:82}" font-size="15" letter-spacing="2" font-weight="700" fill="${accent}">AI ENGINEERING PORTFOLIO</text><text x="${mobile?32:42}" y="${mobile?116:137}" font-size="${mobile?30:39}" font-weight="700" fill="${fg}">${xml(name)}</text><text x="${mobile?32:42}" y="${mobile?158:188}" font-size="${mobile?28:35}" font-weight="700" fill="${accent}">${xml(headline)}</text><text x="${mobile?32:42}" y="${mobile?189:225}" font-size="${mobile?16:19}" fill="${muted}">Machine Learning · Computer Vision · NLP</text><text x="${mobile?32:42}" y="${mobile?216:266}" font-size="${mobile?14:17}" fill="${muted}">${xml(affiliation)} · Applied AI &amp; software engineering</text></g>${network}</svg>`;
}

async function generateAbstract(config, outputDirectory) {
  const variants = { desktopDark: [false,true], desktopLight: [false,false], mobileDark: [true,true], mobileLight: [true,false] };
  const documents = Object.fromEntries(Object.entries(variants).map(([key,args]) => [key,render(config,...args)]));
  const version = createHash("sha256").update(JSON.stringify(documents)).digest("hex").slice(0,8);
  const assets = {};
  await mkdir(outputDirectory,{recursive:true});
  for (const [key,svg] of Object.entries(documents)) {
    const file = `ai-engineering-${version}-${key}.svg`;
    assets[key] = file;
    await writeFile(resolve(outputDirectory,file),svg);
  }
  const manifest = {generator:"ai-engineering-v1",version,assets};
  await writeFile(resolve(outputDirectory,"manifest.json"),JSON.stringify(manifest,null,2)+"\n");
  return manifest;
}

try {
  const config = await loadConfig(readFlag("--config"));
  const source = readFlag("--source");
  const outputDirectory = resolve(repositoryRoot,"assets/hero");
  const manifest = source ? await generateHeroAssets({config,sourcePath:resolve(source),outputDirectory}) : await generateAbstract(config,outputDirectory);
  console.log("Generated four hero assets (version " + manifest.version + ").");
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
