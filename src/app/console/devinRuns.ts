import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

export interface DevinRun {
  skillId: string;
  startedAt: string | null;
  sourceUrl: string | null;
  prUrl: string | null;
  sessionUrl: string | null;
  commit: string | null;
  reviewedBy: string | null;
  files: { path: string; added: number }[];
  tests: { passed: number; total: number } | null;
}

const text = (file: string) => readFile(file, "utf8").catch(() => "");
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

function filesIn(patch: string): DevinRun["files"] {
  const files: DevinRun["files"] = [];
  for (const line of patch.split("\n")) {
    if (line.startsWith("+++ b/")) files.push({ path: line.slice(6), added: 0 });
    else if (line.startsWith("+") && !line.startsWith("+++") && files.length) files[files.length - 1].added++;
  }
  return files;
}

// FAKE: the Devin run is not live on stage. These are the files saved from the real run in devin/<skillId>/.
export async function loadDevinRuns(): Promise<DevinRun[]> {
  const root = path.join(process.cwd(), "devin");
  const dirs = await readdir(root, { withFileTypes: true }).catch(() => []);
  const runs: DevinRun[] = [];
  for (const d of dirs) {
    if (!d.isDirectory()) continue;
    const run = JSON.parse((await text(path.join(root, d.name, "run.json"))) || "null") as Record<string, unknown> | null;
    if (!run) continue;
    const tests = (await text(path.join(root, d.name, "test-output.txt"))).match(/Tests\s+(\d+) passed \((\d+)\)/);
    runs.push({
      skillId: d.name,
      startedAt: str(run.startedAt),
      sourceUrl: str(run.sourceUrl),
      prUrl: str(run.prUrl),
      sessionUrl: str(run.sessionUrl),
      commit: str(run.commit),
      reviewedBy: str(run.reviewedBy),
      files: filesIn(await text(path.join(root, d.name, "diff.patch"))),
      tests: tests ? { passed: Number(tests[1]), total: Number(tests[2]) } : null,
    });
  }
  return runs;
}
