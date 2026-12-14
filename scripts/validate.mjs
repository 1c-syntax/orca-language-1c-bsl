// Validates orca-plugin.json and the contributed syntax files against the
// limits documented in Orca's docs/reference/plugin-syntax.md.
// Usage: node scripts/validate.mjs [path-to-orca-plugin.json]
import { readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = dirname(fileURLToPath(import.meta.url));
const manifestPath = resolve(
  process.cwd(),
  process.argv[2] ?? join(scriptDir, "..", "orca-plugin.json"),
);
const root = dirname(manifestPath);
const errors = [];
const MiB = 1024 * 1024;

const fail = (msg) => errors.push(msg);
const readJson = (p) => JSON.parse(readFileSync(p, "utf8"));

let manifest;
try {
  manifest = readJson(manifestPath);
} catch (e) {
  fail(`manifest is not valid JSON: ${e.message}`);
  console.error(errors.join("\n"));
  process.exit(1);
}

// --- manifest fields ---
if (manifest.manifestVersion !== 2) fail("manifestVersion must be 2");
for (const f of ["id", "publisher", "name", "version", "description", "license", "repository"]) {
  if (typeof manifest[f] !== "string" || !manifest[f]) fail(`missing or empty field: ${f}`);
}
if (!/^\d+\.\d+\.\d+$/.test(manifest.version ?? "")) fail("version must be semver (X.Y.Z)");
if (!["data", "declarative", "sandboxed-ui", "trusted-worker"].includes(manifest.execution)) {
  fail("execution must be one of data | declarative | sandboxed-ui | trusted-worker");
}
if (!/^\^?>=?\d/.test(manifest.engines?.orca ?? "")) fail("engines.orca is required");

// --- reserved names (onorca.dev listing policy) ---
const reserved = ["orca", "official", "anthropic", "openai", "github", "stablyai"];
if (reserved.some((r) => manifest.id.startsWith(r))) fail(`id is reserved for official plugins: ${manifest.id}`);
if (reserved.some((r) => manifest.publisher.startsWith(r))) fail(`publisher is reserved: ${manifest.publisher}`);
if (/^orca\b/i.test(manifest.name)) fail("display name must not start with the word Orca");
if (/official orca/i.test(manifest.name)) fail('display name must not say "Official Orca"');

// --- syntaxes ---
const syntaxes = manifest.contributes?.syntaxes;
if (!Array.isArray(syntaxes) || syntaxes.length === 0) fail("contributes.syntaxes must be a non-empty array");
if (syntaxes.length > 16) fail("a plugin can contribute at most 16 syntaxes");

const scopeNames = new Set(syntaxes.map((s) => s.scopeName).filter(Boolean));
for (const s of syntaxes) {
  const label = s.id ?? "(no id)";
  for (const f of ["id", "title", "scopeName", "path"]) {
    if (typeof s[f] !== "string" || !s[f]) fail(`syntax ${label}: missing or empty field: ${f}`);
  }
  if (s.extensions.length === 0 && s.filenames.length === 0) {
    fail(`syntax ${label}: must declare extensions or filenames`);
  }
  for (const e of s.extensions ?? []) {
    if (!e.startsWith(".")) fail(`syntax ${label}: extension must start with a dot: ${e}`);
  }

  const grammarPath = join(root, s.path);
  const grammarSize = statSync(grammarPath).size;
  if (grammarSize > MiB) fail(`syntax ${label}: grammar exceeds 1 MiB`);
  const grammar = readJson(grammarPath);
  if (grammar.scopeName !== s.scopeName) {
    fail(`syntax ${label}: grammar scopeName ${grammar.scopeName} != manifest scopeName ${s.scopeName}`);
  }

  // includes must resolve inside the plugin (#repository, $self, $base or a
  // scope contributed by the same plugin)
  const includes = [];
  const walk = (node) => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === "object") {
      for (const [k, v] of Object.entries(node)) {
        if (k === "include" && typeof v === "string") includes.push(v);
        else walk(v);
      }
    }
  };
  walk(grammar);
  for (const inc of includes) {
    if (inc.startsWith("#") || inc === "$self" || inc === "$base") continue;
    if (!scopeNames.has(inc)) {
      fail(`syntax ${label}: include of scope outside the plugin must be allowed explicitly: ${inc}`);
    }
  }

  if (s.configuration) {
    const configPath = join(root, s.configuration);
    if (statSync(configPath).size > 64 * 1024) fail(`syntax ${label}: configuration exceeds 64 KiB`);
    const config = readJson(configPath);
    const markers = [];
    if (config.comments) for (const v of Object.values(config.comments)) markers.push(v);
    for (const pair of [...(config.brackets ?? []), ...(config.autoClosingPairs ?? []), ...(config.surroundingPairs ?? [])]) {
      const open = pair.open ?? pair[0];
      const close = pair.close ?? pair[1];
      if (open.length > 8 || close.length > 8) fail(`syntax ${label}: pair longer than 8 characters: ${open}${close}`);
    }
    if (config.folding?.markers) {
      markers.push(config.folding.markers.start, config.folding.markers.end);
    }
    for (const m of markers.filter(Boolean)) {
      if (m.includes("\n") || m.includes("\r")) fail(`syntax ${label}: marker must be on one line`);
    }
  }
}

if (errors.length) {
  console.error(`validate: ${errors.length} error(s):\n- ${errors.join("\n- ")}`);
  process.exit(1);
}
console.log(`validate: OK (${syntaxes.length} syntaxes)`);
