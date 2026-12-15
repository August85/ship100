// A made-up checkout service log (no real data). `withIncident` adds the one new error to find.

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

export function sampleLog({ withIncident = true, seed = 7, lines = 260 } = {}) {
  const r = rng(seed);
  const pick = (a) => a[Math.floor(r() * a.length)];
  const hex = (n) => Array.from({ length: n }, () => "0123456789abcdef"[Math.floor(r() * 16)]).join("");
  const id = () => 10000 + Math.floor(r() * 89999);
  let t = Date.UTC(2026, 11, 15, 6, 0, 0);
  const out = [];
  const stamp = () => new Date((t += 200 + Math.floor(r() * 1800))).toISOString();
  const log = (lvl, msg) => out.push(`${stamp()} ${lvl.padEnd(5)} ${msg}`);
  const incidentAt = Math.floor(lines * 0.78);

  for (let i = 0; i < lines; i++) {
    const x = r();
    const req = `req-${hex(6)}`;
    if (x < 0.34) log("INFO", `[${req}] GET /api/cart/${id()} 200 in ${20 + Math.floor(r() * 90)}ms`);
    else if (x < 0.52) log("INFO", `[${req}] POST /api/checkout user=${id()} items=${1 + Math.floor(r() * 6)} total=${(r() * 300).toFixed(2)}`);
    else if (x < 0.66) log("DEBUG", `cache hit key=cart:${id()} ttl=${pick([60, 120, 300])}s`);
    else if (x < 0.75) log("DEBUG", `cache miss key=price:${hex(10)}`);
    else if (x < 0.83) log("INFO", `payment authorized order=${id()} provider=${pick(["stripe", "adyen"])} amount=${(r() * 300).toFixed(2)}`);
    else if (x < 0.9) log("WARN", `slow query ${pick(["SELECT * FROM carts WHERE id = $1", "UPDATE orders SET status = $1 WHERE id = $2"])} took ${400 + Math.floor(r() * 900)}ms`);
    else if (x < 0.95) log("ERROR", `upstream timeout calling inventory-svc at 10.0.${Math.floor(r() * 9)}.${10 + Math.floor(r() * 200)}:8080 after 3000ms (attempt ${1 + Math.floor(r() * 3)}/3)`);
    else if (x < 0.98) log("WARN", `retrying job ${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)} in ${pick([1, 2, 4, 8])}s`);
    else log("INFO", `health check ok pod=checkout-7d9f8c-${hex(5)} uptime=${Math.floor(r() * 9000)}s`);

    if (withIncident && i === incidentAt) {
      log("ERROR", `[${req}] unhandled error in POST /api/checkout: TypeError: Cannot read properties of undefined (reading 'plan')`);
      out.push("    at applyDiscount (/srv/app/pricing.js:88:31)");
      out.push("    at checkout (/srv/app/routes/checkout.js:142:9)");
      out.push("    at process.processTicksAndRejections (node:internal/process/task_queues:95:5)");
    }
  }
  return out.join("\n");
}
