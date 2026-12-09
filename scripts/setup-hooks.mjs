#!/usr/bin/env node
/**
 * Points git at the repository's hooks after `npm install`.
 *
 * Silently does nothing outside a checkout (CI images that copy the tree,
 * tarballs), so it is safe in a `prepare` script.
 */
import { execFileSync } from "node:child_process";

try {
  execFileSync("git", ["rev-parse", "--git-dir"], { stdio: "ignore" });
  execFileSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "inherit" });
  console.log("git hooks: .githooks");
} catch {
  // Not a git checkout — nothing to install.
}
