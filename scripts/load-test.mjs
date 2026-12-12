#!/usr/bin/env node
/**
 * P7 Last-48-Hour Deadline Surge Load Harness
 * Usage:
 *   node scripts/load-test.mjs [baseUrl=http://127.0.0.1:3100] [concurrency=12] [requestsPerRoute=40]
 */
const baseUrl = (process.argv[2] || "http://127.0.0.1:3100").replace(/\/$/, "");
const concurrency = Math.max(1, Number.parseInt(process.argv[3] || "12", 10) || 12);
const totalPerBucket = Math.max(10, Number.parseInt(process.argv[4] || "36", 10) || 36);

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx];
}

async function runWave(label, total, workerFn) {
  const latencies = [];
  const statusCounts = {};
  let cursor = 0;

  async function worker() {
    while (true) {
      const idx = cursor++;
      if (idx >= total) return;
      const t0 = performance.now();
      let status = 0;
      try {
        status = await workerFn(idx);
      } catch {
        status = 599;
      }
      latencies.push(performance.now() - t0);
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  latencies.sort((a, b) => a - b);
  return {
    label,
    total,
    p50Ms: Number(percentile(latencies, 50).toFixed(1)),
    p95Ms: Number(percentile(latencies, 95).toFixed(1)),
    maxMs: Number((latencies[latencies.length - 1] ?? 0).toFixed(1)),
    statusCounts,
  };
}

async function main() {
  console.log(`Load test targeting ${baseUrl} (concurrency=${concurrency}, requests=${totalPerBucket}/wave)`);

  const readPublic = await runWave("SSR Public Pages (/, /events, /leaderboard)", totalPerBucket, async (i) => {
    const routes = ["/", "/events", "/leaderboard"];
    const res = await fetch(`${baseUrl}${routes[i % routes.length]}`);
    return res.status;
  });

  const healthWave = await runWave("Uptime Health Check (/api/health)", totalPerBucket, async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    return res.status;
  });

  const orderBurst = await runWave("Registration Order Surge (/api/registrations/order)", totalPerBucket, async (i) => {
    const res = await fetch(`${baseUrl}/api/registrations/order`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": `198.51.100.${(i % 6) + 1}`,
      },
      body: JSON.stringify({
        fullName: `Surge Tester ${i}`,
        dob: "2006-05-14",
        mobile: "9876543210",
        email: "",
        collegeOther: "Surge Test Engineering College",
        department: "CSE",
        yearOfStudy: "3rd Year",
        eventSlugs: ["solo-singing"],
        consentAccepted: true,
        consentVersion: "2027-v1",
      }),
    });
    return res.status;
  });

  const lookupBurst = await runWave("Lookup Brute-Force Guard (/api/lookup)", 12, async () => {
    const res = await fetch(`${baseUrl}/api/lookup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-forwarded-for": "198.51.100.250",
      },
      body: JSON.stringify({
        participantId: "TRACESTONE_27_99999999",
        dob: "2000-01-01",
      }),
    });
    return res.status;
  });

  const report = [readPublic, healthWave, orderBurst, lookupBurst];
  console.log(JSON.stringify(report, null, 2));

  const crashOnPublic = [readPublic, healthWave, lookupBurst].some((r) =>
    Object.keys(r.statusCounts).some((s) => Number(s) >= 500)
  );
  const crashOnOrder = Object.keys(orderBurst.statusCounts).some(
    (s) => Number(s) === 500 || Number(s) === 502 || Number(s) === 504 || Number(s) === 599
  );
  if (crashOnPublic || crashOnOrder) {
    console.error("Load test failed: observed unexpected 5xx/599 error under concurrent surge.");
    process.exit(1);
  }
}

main();
