#!/usr/bin/env node
/**
 * Resolve role-aware `.tmpl` auth files for local `npm run dev`.
 * Defaults match provisionAuth fallback roles: admin + user.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const roles = ["admin", "user"];

const tokens = {
  ROLE_LIST_TS_UNION: roles.map((r) => `'${r}'`).join(" | "),
  ROLE_LIST_RUNTIME: `[${roles.map((r) => `'${r}'`).join(", ")}]`,
  DEFAULT_ROLE: "user",
  FIRST_USER_ROLE: "admin",
};

const templates = [
  "pages/api/auth/signup.ts.tmpl",
  "lib/authorize.ts.tmpl",
  "types/next-auth.d.ts.tmpl",
];

function substitute(content) {
  let next = content;
  for (const [key, value] of Object.entries(tokens)) {
    next = next.split(`{{${key}}}`).join(value);
  }
  return next;
}

for (const tmplPath of templates) {
  const src = join(root, tmplPath);
  const dest = join(root, tmplPath.slice(0, -".tmpl".length));
  const raw = readFileSync(src, "utf-8");
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, substitute(raw), "utf-8");
  console.log(`[auth:local] wrote ${dest.replace(root + "/", "")}`);
}
