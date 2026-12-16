// Run: node --test
const test = require("node:test");
const assert = require("node:assert");
const { estimate, taxOn } = require("./calc.js");

const job = (salary, taxPaid = 0, pension = 0) => ({ salary, taxPaid, pension });

test("tax by bracket, worked by hand", () => {
  assert.equal(taxOn(50000), 5000);
  // 8,412 + 15,880 * 14%
  assert.ok(Math.abs(taxOn(100000) - 10635.2) < 0.001);
  // 8,412 + 5,124 + 29,280 * 20%
  assert.ok(Math.abs(taxOn(150000) - 19392) < 0.001);
});

test("two jobs are taxed as one income", () => {
  const r = estimate({ jobs: [job(60000, 3000), job(40000, 4000)], points: 2.25 });
  assert.equal(r.taxOwed, 4101.2); // 10,635.20 - 6,534
  assert.equal(r.refund, 2898.8);
});

test("pension credit stops at the ceiling", () => {
  const r = estimate({ jobs: [job(240000, 0, 16800)], points: 2.25 });
  assert.equal(r.credits.pension, 2851.8); // 35% of 8,148
});

test("donations count only above the minimum", () => {
  const run = (donations) => estimate({ jobs: [job(150000)], points: 2.25, donations });
  assert.equal(run(207).credits.donations, 0);
  assert.equal(run(1000).credits.donations, 350);
});

test("credits never create a refund by themselves", () => {
  const r = estimate({ jobs: [job(30000)], points: 2.75, donations: 1000 });
  assert.equal(r.taxOwed, 0);
  assert.equal(r.refund, 0);
});

test("tax still due is negative", () => {
  assert.equal(estimate({ jobs: [job(100000, 4000)], points: 2.25 }).refund, -101.2);
});

test("unsupported input is refused", () => {
  const error = (jobs) => estimate({ jobs, points: 2.25 }).error;
  assert.equal(error([job(800000)]), "high_income");
  assert.equal(error([job(-1)]), "invalid");
  assert.equal(error([job(NaN)]), "invalid");
  assert.equal(error([job(0)]), "empty");
  assert.equal(error([job(1000, 2000)]), "inconsistent");
});
