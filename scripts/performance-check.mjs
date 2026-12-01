#!/usr/bin/env node

const baseValue = process.env.FRONTEND_PERF_BASE_URL?.trim();
if (!baseValue) {
  console.error('Set FRONTEND_PERF_BASE_URL to the frontend staging origin.');
  process.exit(2);
}

let base;
try {
  base = new URL(baseValue);
} catch {
  console.error('FRONTEND_PERF_BASE_URL must be a valid absolute URL.');
  process.exit(2);
}

const productionHosts = new Set([
  '2xpredict.com',
  'www.2xpredict.com',
]);
if (
  productionHosts.has(base.hostname.toLowerCase()) &&
  process.env.PERF_TEST_ALLOW_PRODUCTION !== 'true'
) {
  console.error(
    'Refusing to performance-test the production domain. Use staging or explicitly set PERF_TEST_ALLOW_PRODUCTION=true after approval.',
  );
  process.exit(2);
}

const parseIntEnv = (name, fallback, min, max) => {
  const raw = process.env[name];
  const value = raw === undefined ? fallback : Number(raw);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}.`);
  }
  return value;
};

const parseNumberEnv = (name, fallback, min, max) => {
  const raw = process.env[name];
  const value = raw === undefined ? fallback : Number(raw);
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${name} must be a number between ${min} and ${max}.`);
  }
  return value;
};

const parsePaths = () => {
  const raw = process.env.FRONTEND_PERF_PATHS?.trim() || '/';
  const paths = raw.split(',').map((value) => value.trim()).filter(Boolean);
  if (!paths.length || paths.some((path) => !path.startsWith('/') || path.startsWith('//'))) {
    throw new Error('FRONTEND_PERF_PATHS must be comma-separated paths beginning with one slash.');
  }
  return [...new Set(paths)];
};

let paths;
let requestsPerPath;
let concurrency;
let p95Limit;
let errorRateLimit;
try {
  paths = parsePaths();
  requestsPerPath = parseIntEnv('FRONTEND_PERF_REQUESTS', 10, 1, 50);
  concurrency = parseIntEnv('FRONTEND_PERF_CONCURRENCY', 2, 1, 5);
  p95Limit = parseNumberEnv('PERF_MAX_P95_MS', 2500, 100, 30000);
  errorRateLimit = parseNumberEnv('PERF_MAX_ERROR_RATE', 0, 0, 1);
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
}

const timeoutMs = 15000;
const results = [];

function percentile(values, fraction) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return Number(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1)].toFixed(1));
}

async function measure(path) {
  const url = new URL(path, base);
  const timings = [];
  const statusCounts = {};
  const failures = [];
  let bytes = 0;
  let cursor = 0;
  const startedAt = performance.now();

  async function worker() {
    while (true) {
      const index = cursor++;
      if (index >= requestsPerPath) return;
      const requestStarted = performance.now();
      try {
        const response = await fetch(url, {
          method: 'GET',
          headers: { accept: 'text/html,application/xhtml+xml' },
          redirect: 'follow',
          signal: AbortSignal.timeout(timeoutMs),
        });
        const body = await response.arrayBuffer();
        const elapsed = performance.now() - requestStarted;
        timings.push(elapsed);
        bytes += body.byteLength;
        statusCounts[response.status] = (statusCounts[response.status] ?? 0) + 1;
        if (!response.ok) failures.push(`request ${index + 1}: HTTP ${response.status}`);
      } catch (error) {
        failures.push(`request ${index + 1}: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  const totalMs = performance.now() - startedAt;
  const failed = failures.length;
  const completed = timings.length;
  const errorRate = requestsPerPath ? failed / requestsPerPath : 1;
  const p95 = percentile(timings, 0.95);
  const passed = failed === 0 && p95 !== null && p95 <= p95Limit && errorRate <= errorRateLimit;

  return {
    path,
    url: url.toString(),
    requests: requestsPerPath,
    concurrency,
    completed,
    failed,
    statusCounts,
    totalDurationMs: Number(totalMs.toFixed(1)),
    requestsPerSecond: Number((completed / (totalMs / 1000)).toFixed(2)),
    latencyMs: {
      min: timings.length ? Number(Math.min(...timings).toFixed(1)) : null,
      average: timings.length
        ? Number((timings.reduce((sum, value) => sum + value, 0) / timings.length).toFixed(1))
        : null,
      p50: percentile(timings, 0.5),
      p95,
      max: timings.length ? Number(Math.max(...timings).toFixed(1)) : null,
    },
    averageResponseBytes: completed ? Math.round(bytes / completed) : null,
    thresholds: {
      maxP95Ms: p95Limit,
      maxErrorRate: errorRateLimit,
    },
    passed,
    failures: failures.slice(0, 10),
  };
}

for (const path of paths) {
  console.log(`Testing frontend ${path} ...`);
  results.push(await measure(path));
}

const report = {
  target: base.origin,
  generatedAt: new Date().toISOString(),
  mode: 'bounded GET-only staging performance check',
  results,
  passed: results.every((result) => result.passed),
};

console.log(JSON.stringify(report, null, 2));

if (!report.passed) {
  process.exitCode = 1;
}
