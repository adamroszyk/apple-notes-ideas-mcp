import { cpSync, mkdirSync, rmSync, chmodSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const appName = "Apple Notes Ideas.app";
const buildDir = join(root, "build");
const appPath = join(buildDir, appName);
const contents = join(appPath, "Contents");
const macosDir = join(contents, "MacOS");
const resources = join(contents, "Resources");
const serverDir = join(resources, "server");

console.log("Building macOS app bundle...\n");

execSync("npm run build", { cwd: root, stdio: "inherit" });

rmSync(buildDir, { recursive: true, force: true });
mkdirSync(macosDir, { recursive: true });
mkdirSync(serverDir, { recursive: true });

cpSync(join(root, "macos", "Info.plist"), join(contents, "Info.plist"));
cpSync(dist, serverDir, { recursive: true });

for (const script of ["Apple Notes Ideas", "mcp-server"]) {
  const src = join(root, "macos", script);
  const dest = join(macosDir, script);
  cpSync(src, dest);
  chmodSync(dest, 0o755);
}

const readmeDest = join(resources, "README-setup.txt");
writeFileSync(
  readmeDest,
  `Apple Notes Ideas — macOS App

1. Drag this app to /Applications
2. Double-click to run the setup guide
3. Restart Cursor and enable MCP server "apple-notes-ideas"

MCP launcher (for Cursor):
  ${join(macosDir, "mcp-server")}

Support: see README in the GitHub repository.
`,
  "utf8",
);

console.log(`\nBuilt: ${appPath}`);
console.log("\nNext steps:");
console.log(`  open "${buildDir}"`);
console.log(`  cp -R "${appPath}" /Applications/`);
console.log("  Double-click the app to run setup\n");
