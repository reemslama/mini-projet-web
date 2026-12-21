#!/usr/bin/env node
/**
 * Generate Arène interface designs with the Google Stitch SDK.
 *
 * Reads docs/Design/stitch/stitch-prompt.md, prepends the design brief (Part 1)
 * to each selected screen prompt (Part 2), generates the screen, and writes
 * <slug>.html + <slug>.png to docs/Design/stitch/output/.
 *
 * Usage:
 *   node generate.mjs landing challenge-list     # selected screens
 *   node generate.mjs --list                     # list available slugs
 *   node generate.mjs --all                      # every screen (slow: minutes each)
 *
 * Requires STITCH_API_KEY in the environment.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stitch } from '@google/stitch-sdk';

const HERE = dirname(fileURLToPath(import.meta.url));
const PROMPT_FILE = join(HERE, '../../Frontend/docs/Design/stitch/stitch-prompt.md');
const OUTPUT_DIR = join(HERE, '../../Frontend/docs/Design/stitch/output');

async function loadPrompts() {
  const raw = await readFile(PROMPT_FILE, 'utf8');
  const marker = /^## screen: (\S+)[^\n]*\n/gm;
  const matches = [...raw.matchAll(marker)];
  if (matches.length === 0) throw new Error(`No "## screen:" sections in ${PROMPT_FILE}`);

  const brief = raw.slice(0, matches[0].index).trim();
  const screens = new Map();
  for (let i = 0; i < matches.length; i++) {
    const slug = matches[i][1];
    const start = matches[i].index + matches[i][0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index : raw.length;
    screens.set(slug, raw.slice(start, end).trim());
  }
  return { brief, screens };
}

/** getHtml()/getImage() return signed download URLs in this SDK build. */
async function resolveContent(value) {
  if (typeof value === 'string' && /^https?:\/\//.test(value)) {
    let res = await fetch(value);
    if (!res.ok && process.env.STITCH_API_KEY) {
      res = await fetch(value, { headers: { 'X-Goog-Api-Key': process.env.STITCH_API_KEY } });
    }
    if (!res.ok) throw new Error(`Download failed: ${res.status}`);
    const raw = Buffer.from(await res.arrayBuffer());
    // Stitch file URLs return JSON of the shape { dataString, imageMetadata }.
    if (raw[0] === 0x7b) {
      try {
        const json = JSON.parse(raw.toString('utf8'));
        if (typeof json.dataString === 'string') {
          if (json.imageMetadata?.mimeType) return Buffer.from(json.dataString, 'base64');
          return Buffer.from(json.dataString, 'utf8');
        }
      } catch { /* not JSON - treat as raw content */ }
    }
    return raw;
  }
  if (value instanceof Uint8Array) return Buffer.from(value);
  if (typeof value === 'string') return Buffer.from(value);
  throw new Error(`Unexpected artifact type: ${typeof value}`);
}

async function main() {
  const args = process.argv.slice(2);
  const { brief, screens } = await loadPrompts();

  if (args.includes('--list')) {
    for (const slug of screens.keys()) console.log(slug);
    return;
  }

  const selected = args.includes('--all') ? [...screens.keys()] : args;
  if (selected.length === 0) {
    console.error('Pass screen slugs, --all, or --list. Slugs:');
    for (const slug of screens.keys()) console.error(`  ${slug}`);
    process.exit(1);
  }
  const unknown = selected.filter(s => !screens.has(s));
  if (unknown.length) {
    console.error(`Unknown slugs: ${unknown.join(', ')}`);
    process.exit(1);
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  const project = await stitch.createProject();
  console.log(`Stitch project: ${project.id}`);

  const failures = [];
  for (const slug of selected) {
    const prompt = `${brief}\n\n---\n\n# Screen: ${slug}\n\n${screens.get(slug)}`;
    const started = Date.now();
    process.stdout.write(`[${slug}] generating... `);
    try {
      const screen = await project.generate(prompt, 'DESKTOP');
      const html = await resolveContent(await screen.getHtml());
      await writeFile(join(OUTPUT_DIR, `${slug}.html`), html);
      try {
        const png = await resolveContent(await screen.getImage());
        await writeFile(join(OUTPUT_DIR, `${slug}.png`), png);
      } catch (err) {
        console.warn(`(screenshot skipped: ${err.message})`);
      }
      console.log(`done in ${Math.round((Date.now() - started) / 1000)}s -> output/${slug}.html`);
    } catch (err) {
      failures.push(slug);
      console.log(`FAILED: ${err.message}`);
    }
  }

  console.log(`\n${selected.length - failures.length}/${selected.length} screens generated -> ${OUTPUT_DIR}`);
  if (failures.length) {
    console.error(`Failed: ${failures.join(', ')} (Stitch docs: connection errors may still succeed later - retry these slugs)`);
    process.exitCode = 1;
  }
  await stitch.close?.();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
