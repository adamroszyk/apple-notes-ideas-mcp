#!/usr/bin/env node
/**
 * Seed a fresh local project with Cursor MCP config, rules, and SEED.md.
 *
 * Usage:
 *   node scripts/seed-project.mjs /path/to/new-project
 *   node scripts/seed-project.mjs /path/to/new-project --mcp /path/to/apple-notes-mcp
 */

import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templateDir = join(repoRoot, "seed", "template");
const seedDoc = join(repoRoot, "seed", "SEED.md");

function printHelp() {
  console.log(`
Apple Notes Ideas — project seed installer

Usage:
  npm run seed -- <target-project-dir> [--mcp <mcp-repo-root>]

Examples:
  npm run seed -- ~/Projects/notes-test-project
  npm run seed -- ./my-fresh-app --mcp "${repoRoot}"

Environment:
  APPLE_NOTES_MCP_ROOT   Override MCP repo path

Creates:
  .cursor/mcp.json
  .cursor/rules/apple-notes-ideas.mdc
  SEED.md                (single reference — prompts, checklist, troubleshooting)

See seed/SEED.md in the MCP repo for full documentation.
`);
}

function parseArgs(argv) {
  const args = argv.slice(2);
  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
    process.exit(0);
  }

  let mcpRoot = process.env.APPLE_NOTES_MCP_ROOT ?? repoRoot;
  const positional = [];

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--mcp") {
      mcpRoot = args[i + 1] ?? repoRoot;
      i++;
      continue;
    }
    if (!args[i].startsWith("-")) {
      positional.push(args[i]);
    }
  }

  const target = positional[0];
  if (!target) {
    printHelp();
    process.exit(1);
  }

  return {
    target: resolve(target),
    mcpRoot: resolve(mcpRoot),
  };
}

function copyDir(src, dest) {
  mkdirSync(dest, { recursive: true });
  cpSync(src, dest, { recursive: true, force: true });
  console.log(`  wrote: ${dest}/`);
}

function replacePlaceholders(content, vars) {
  let out = content;
  for (const [key, value] of Object.entries(vars)) {
    out = out.split(key).join(value);
  }
  return out;
}

function main() {
  const { target, mcpRoot } = parseArgs(process.argv);
  const serverEntry = join(mcpRoot, "dist", "index.js");

  if (!existsSync(serverEntry)) {
    console.error(`\nError: MCP server not built at:\n  ${serverEntry}\n\nRun in MCP repo:\n  npm install && npm run build\n`);
    process.exit(1);
  }

  if (!existsSync(seedDoc)) {
    console.error(`Seed doc missing: ${seedDoc}`);
    process.exit(1);
  }

  console.log(`\nSeeding project: ${target}`);
  console.log(`MCP repo:         ${mcpRoot}`);
  console.log(`MCP entry:        ${serverEntry}\n`);

  mkdirSync(target, { recursive: true });

  const vars = {
    __MCP_SERVER_ENTRY__: serverEntry,
    __MCP_PACKAGE_ROOT__: mcpRoot,
    __SEEDED_AT__: new Date().toISOString(),
  };

  const mcpTemplate = readFileSync(join(templateDir, ".cursor", "mcp.json"), "utf8");
  const mcpOut = join(target, ".cursor", "mcp.json");
  mkdirSync(dirname(mcpOut), { recursive: true });
  writeFileSync(mcpOut, replacePlaceholders(mcpTemplate, vars) + "\n", "utf8");
  console.log(`  wrote: ${mcpOut}`);

  copyDir(join(templateDir, ".cursor", "rules"), join(target, ".cursor", "rules"));

  const seedContent =
    readFileSync(seedDoc, "utf8") +
    `\n---\n\n_Seeded from: ${mcpRoot}_  \n_Seeded at: ${vars.__SEEDED_AT__}_\n`;
  writeFileSync(join(target, "SEED.md"), seedContent, "utf8");
  console.log(`  wrote: ${join(target, "SEED.md")}`);

  const gitignorePath = join(target, ".gitignore");
  if (!existsSync(gitignorePath)) {
    writeFileSync(gitignorePath, "# Apple Notes seed\n", "utf8");
    console.log(`  wrote: ${gitignorePath}`);
  }

  console.log(`
Done. Next steps:

  cd "${target}"
  cursor .

  1. Restart / reload Cursor
  2. Settings → MCP → enable apple-notes-ideas
  3. Open SEED.md → paste the Smoke test prompt into chat
`);
}

main();
