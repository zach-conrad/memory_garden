/**
 *
 * Loads the automated Vitest suite's results for display in the /tests dashboard.
 *
 * The suite itself can't run inside a shipped browser bundle — there's no
 * backend here to spawn it from — so the build emits a JSON summary
 * (see package.json's "test:report" script) that ships as a static asset
 * and gets fetched here. This reflects the last successful build, not a
 * live run of the code currently checked out.
 * @packageDocumentation
 */

interface RawAssertionResult {
  ancestorTitles: string[];
  fullName: string;
  status: "passed" | "failed" | "skipped" | "pending" | "todo";
  title: string;
  duration: number | null;
  failureMessages: string[];
}

interface RawTestResult {
  name: string;
  status: "passed" | "failed";
  assertionResults: RawAssertionResult[];
}

interface RawReport {
  numTotalTests: number;
  numPassedTests: number;
  numFailedTests: number;
  success: boolean;
  startTime: number;
  testResults: RawTestResult[];
}

export interface TestFailure {
  name: string;
  message: string;
}

export interface TestSuiteFile {
  file: string;
  passed: number;
  failed: number;
  failures: TestFailure[];
}

export interface TestReport {
  generatedAt: Date;
  total: number;
  passed: number;
  failed: number;
  success: boolean;
  files: TestSuiteFile[];
}

/** Strips the local/CI filesystem prefix down to a project-relative path. */
function toRelativePath(name: string): string {
  const marker = "/src/";
  const i = name.lastIndexOf(marker);
  return i === -1 ? name : name.slice(i + 1);
}

function summarizeFile(raw: RawTestResult): TestSuiteFile {
  const failures: TestFailure[] = raw.assertionResults
    .filter((a) => a.status === "failed")
    .map((a) => ({ name: a.fullName || a.title, message: a.failureMessages[0] ?? "Failed" }));
  return {
    file: toRelativePath(raw.name),
    passed: raw.assertionResults.filter((a) => a.status === "passed").length,
    failed: failures.length,
    failures,
  };
}

/**
 * Fetches and parses the last build's test-results.json.
 * Returns `null` if no report is available (e.g. running locally without
 * having run `npm run build` / `npm run test:report` first) rather than
 * throwing — the dashboard should say "no report yet," not crash.
 */
export async function fetchTestReport(): Promise<TestReport | null> {
  let res: Response;
  try {
    res = await fetch("/test-results.json", { cache: "no-store" });
  } catch {
    return null;
  }
  if (!res.ok) return null;

  const raw = (await res.json()) as RawReport;
  return {
    generatedAt: new Date(raw.startTime),
    total: raw.numTotalTests,
    passed: raw.numPassedTests,
    failed: raw.numFailedTests,
    success: raw.success,
    files: raw.testResults.map(summarizeFile),
  };
}
