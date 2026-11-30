// Build a standalone installed-screen delivery in /tmp, not the live preview project.
import { cp, readFile, writeFile, mkdir, mkdtemp, symlink, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const staging = await mkdtemp(path.join(tmpdir(), "kejasure-installed-screens-"));
for (const file of ["src", "index.html", "package.json", "vite.config.ts", "tailwind.config.ts", "postcss.config.js", "tsconfig.json", "tsconfig.app.json", "tsconfig.node.json"]) {
  await cp(path.join(root, file), path.join(staging, file), { recursive: true });
}
await symlink(path.join(root, "node_modules"), path.join(staging, "node_modules"), "dir");
await mkdir(path.join(staging, "public", "assets"), { recursive: true });
for (const file of ["favicon.png", "placeholder.svg"]) await cp(path.join(root, "public", file), path.join(staging, "public", "assets", file));
// Only public client configuration is allowed in a recipient-inspectable app.
const env = await readFile(path.join(root, ".env"), "utf8");
await writeFile(path.join(staging, ".env"), env.split(/\r?\n/).filter(line => /^VITE_SUPABASE_(URL|PUBLISHABLE_KEY|PROJECT_ID)=/.test(line)).join("\n"));

async function walk(folder) {
  const files = [];
  for (const entry of await readdir(folder, { withFileTypes: true })) {
    const filename = path.join(folder, entry.name);
    files.push(...(entry.isDirectory() ? await walk(filename) : [filename]));
  }
  return files;
}
// Resolve hosted asset pointers into local media for the installed app.
for (const filename of await walk(path.join(staging, "src"))) {
  if (filename.endsWith(".asset.json")) {
    const pointer = JSON.parse(await readFile(filename, "utf8"));
    const url = new URL(pointer.url, "https://kejasureapp.lovable.app");
    const response = await fetch(url);
    if (!response.ok || !(response.headers.get("content-type") ?? "").startsWith("image/")) throw new Error(`Could not package media: ${path.basename(filename)}`);
    const name = path.basename(filename, ".asset.json");
    await writeFile(path.join(staging, "public", "assets", name), Buffer.from(await response.arrayBuffer()));
    pointer.url = `/assets/${name}`;
    await writeFile(filename, JSON.stringify(pointer));
  } else if (/\.(tsx?|css)$/.test(filename)) {
    let source = await readFile(filename, "utf8");
    source = source.replaceAll('"/placeholder.svg"', '"/assets/placeholder.svg"');
    if (filename.endsWith("index.css")) source = source.replace(/^@import url\([^\n]*\);\s*\n/m, "");
    await writeFile(filename, source);
  }
}
let html = await readFile(path.join(staging, "index.html"), "utf8");
html = html.replace('href="/favicon.png"', 'href="/assets/favicon.png"')
  .replace(/\s*<meta[^>]*(?:name="author"|name="twitter:site"|property="og:image"|name="twitter:image")[^>]*>/g, "")
  .replace(/\s*<!-- TODO:[^>]*-->/g, "");
await writeFile(path.join(staging, "index.html"), html);
await new Promise((resolve, reject) => {
  const process = spawn(globalThis.process.execPath, [path.join(root, "node_modules/vite/bin/vite.js"), "build", "--mode", "desktop"], { cwd: staging, stdio: "inherit" });
  process.on("error", reject);
  process.on("exit", code => code === 0 ? resolve() : reject(new Error(`Desktop export failed: ${code}`)));
});
const delivery = path.join(staging, "dist");
const entries = await readdir(delivery);
if (entries.some(entry => entry !== "index.html" && entry !== "assets")) throw new Error("Unexpected export files");
console.log(`DESKTOP_EXPORT=${delivery}`);