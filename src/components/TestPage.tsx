/**
* 
* Displays the application's production health check dashboard.
*
* Provides authorized testers and administrators with a live view of application
* health, allowing them to monitor system status and run
* diagnostic checks.
* @packageDocumentation
*/

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useUserRole } from "../hooks/useUserRole";
import { runHealthChecks, type CheckResult } from "../lib/healthChecks";
import { fetchTestReport, type TestReport } from "../lib/testReport";
import { LoadingScreen } from "./LoadingScreen";

const REFRESH_INTERVAL_S = 60;

/** Live production health-check dashboard, gated to admins and testers. */
export function TestPage() {
  const { user } = useAuth();
  const { canAccessTests, loading: checkingRole } = useUserRole();
  const [results, setResults] = useState<CheckResult[]>([]);
  const [running, setRunning] = useState(false);
  const [lastRun, setLastRun] = useState<Date | null>(null);
  const [secondsUntilNext, setSecondsUntilNext] = useState(REFRESH_INTERVAL_S);
  const [report, setReport] = useState<TestReport | null | undefined>(undefined);

  const run = useCallback(async () => {
    if (!user) return;
    setRunning(true);
    const next = await runHealthChecks(user.id);
    setResults(next);
    setLastRun(new Date());
    setRunning(false);
    setSecondsUntilNext(REFRESH_INTERVAL_S);
  }, [user]);

  useEffect(() => {
    if (!canAccessTests || !user) return;
    run();
    const interval = setInterval(run, REFRESH_INTERVAL_S * 1000);
    return () => clearInterval(interval);
  }, [canAccessTests, user, run]);

  useEffect(() => {
    if (!canAccessTests) return;
    const tick = setInterval(() => {
      setSecondsUntilNext((s) => (s <= 1 ? REFRESH_INTERVAL_S : s - 1));
    }, 1000);
    return () => clearInterval(tick);
  }, [canAccessTests]);

  // The automated Vitest suite runs at build time (see package.json's
  // "test:report" script) and ships its results as a static file — it
  // can't run live inside this browser bundle, so this reflects the last
  // build rather than the code currently checked out.
  useEffect(() => {
    if (!canAccessTests) return;
    let cancelled = false;
    fetchTestReport().then((r) => {
      if (!cancelled) setReport(r);
    });
    return () => {
      cancelled = true;
    };
  }, [canAccessTests]);

  if (checkingRole) return <LoadingScreen />;

  if (!canAccessTests) {
    return (
      <div className="restricted">
        <div className="restricted__card">
          <span className="restricted__icon" aria-hidden="true">
            🔒
          </span>
          <h1>This patch is off-limits</h1>
          <p>You don&rsquo;t have tester or admin access, so there&rsquo;s nothing to check here.</p>
          <a className="btn btn--primary" href="/">
            Back to the garden
          </a>
        </div>
      </div>
    );
  }

  const failing = results.filter((r) => r.status === "fail").length;
  const overall = results.length === 0 ? "pending" : failing === 0 ? "ok" : "bad";

  return (
    <div className="admin-page">
      <header className="admin-page__header">
        <div>
          <p className="admin-page__eyebrow">Diagnostics</p>
          <h1>Production health checks</h1>
        </div>
        <a className="admin-page__back" href="/">
          ← Back to the garden
        </a>
      </header>

      <div className="test-page__summary">
        <span className={`test-page__status test-page__status--${overall}`}>
          {results.length === 0
            ? "Running first check…"
            : failing === 0
              ? "All systems normal"
              : `${failing} ${failing === 1 ? "check" : "checks"} failing`}
        </span>
        <span className="test-page__meta">
          {lastRun && `Last run ${lastRun.toLocaleTimeString()} · `}
          {running ? "Running…" : `Next run in ${secondsUntilNext}s`}
        </span>
        <button type="button" className="btn" onClick={run} disabled={running}>
          {running ? "Running…" : "Run now"}
        </button>
      </div>

      <ul className="test-page__list">
        {results.map((r) => (
          <li key={r.name} className={`test-page__item test-page__item--${r.status}`}>
            <span className="test-page__icon" aria-hidden="true">
              {r.status === "pass" ? "✓" : "✗"}
            </span>
            <div className="test-page__item-body">
              <p className="test-page__name">{r.name}</p>
              <p className="test-page__detail">{r.detail}</p>
            </div>
            <span className="test-page__duration">{r.durationMs}ms</span>
          </li>
        ))}
      </ul>

      <h2 className="test-page__section-heading">Automated test suite</h2>

      {report === undefined ? (
        <p className="test-page__empty">Loading last build's results…</p>
      ) : report === null ? (
        <p className="test-page__empty">
          No test report available yet — it's generated by <code>npm run build</code> (or{" "}
          <code>npm run test:report</code>) and ships as a static file alongside the app.
        </p>
      ) : (
        <>
          <div className="test-page__summary">
            <span
              className={`test-page__status test-page__status--${report.success ? "ok" : "bad"}`}
            >
              {report.success
                ? `All ${report.total} tests passing`
                : `${report.failed} of ${report.total} tests failing`}
            </span>
            <span className="test-page__meta">
              From the build generated {report.generatedAt.toLocaleString()}
            </span>
          </div>

          <ul className="test-page__list">
            {report.files.map((f) => (
              <li
                key={f.file}
                className={`test-page__item test-page__item--${f.failed === 0 ? "pass" : "fail"}`}
              >
                <span className="test-page__icon" aria-hidden="true">
                  {f.failed === 0 ? "✓" : "✗"}
                </span>
                <div className="test-page__item-body">
                  <p className="test-page__name">{f.file}</p>
                  <p className="test-page__detail">
                    {f.passed} passed{f.failed > 0 ? `, ${f.failed} failed` : ""}
                  </p>
                  {f.failures.map((failure) => (
                    <p key={failure.name} className="test-page__detail test-page__detail--fail">
                      {failure.name}: {failure.message}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
