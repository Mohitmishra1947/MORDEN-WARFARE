import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const backupDir = path.join(root, ".api-backup-for-pages");

let movedApi = false;

try {
  // Static export (output: "export") does not include server-side POST API routes.
  // Temporarily move src/app/api aside during the GitHub Pages build and restore afterwards.
  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(backupDir)) {
      fs.rmSync(backupDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, backupDir);
    movedApi = true;
  }

  execSync("npx next build", {
    stdio: "inherit",
    env: {
      ...process.env,
      GITHUB_PAGES: "true",
    },
  });

  // Ensure GitHub Pages serves _next/ static files without Jekyll filtering
  const outNoJekyll = path.join(root, "out", ".nojekyll");
  fs.writeFileSync(outNoJekyll, "");
} finally {
  if (movedApi && fs.existsSync(backupDir)) {
    fs.renameSync(backupDir, apiDir);
  }
}
