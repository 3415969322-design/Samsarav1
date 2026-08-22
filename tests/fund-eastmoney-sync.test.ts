import assert from "node:assert/strict";
import test from "node:test";

process.env.DATABASE_URL ??= "postgresql://test:test@localhost:5432/samsara_test";

async function parser() {
  const syncLibrary = await import("../src/lib/funds/eastmoney-sync");
  return syncLibrary.parseEastmoneyNavRows;
}

test("parses valid Eastmoney NAV rows", async () => {
  const parseEastmoneyNavRows = await parser();
  const result = parseEastmoneyNavRows([
    { DWJZ: "1.2803", FSRQ: "2026-08-11", JZZZL: "-0.77", LJJZ: "1.2803" },
  ]);

  assert.equal(result.length, 1);
  assert.equal(result[0].tradeDate.toISOString(), "2026-08-11T00:00:00.000Z");
  assert.equal(result[0].unitNav, "1.2803");
  assert.equal(result[0].dailyReturnPct, "-0.77");
});

test("ignores malformed Eastmoney NAV rows", async () => {
  const parseEastmoneyNavRows = await parser();
  const result = parseEastmoneyNavRows([
    { DWJZ: "", FSRQ: "2026-08-11" },
    { DWJZ: "1.2", FSRQ: "not-a-date" },
    null,
  ]);

  assert.deepEqual(result, []);
});
