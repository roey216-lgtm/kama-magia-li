// Unit tests. Run: npm test
// Expected values are worked by hand or copied from a published example, never from calc.js.
const test = require("node:test");
const assert = require("node:assert");
const { RULES, childPoints } = require("../src/rules.js");
const calc = require("../src/calc.js");
const { QUESTIONS, evaluateGate } = require("../src/gate.js");

const job = (salary, taxPaid = 0, pension = 0) => ({ salary, taxPaid, pension });
const man = { sex: "m" };
const run = (year, data, profile = man) => calc.yearEstimate(year, data, profile);
const credit = (result, id) => result.credits.find((c) => c.id === id)?.value ?? 0;
const near = (a, b) => assert.ok(Math.abs(a - b) < 0.011, `${a} is not ${b}`);
const ALL = [2020, 2021, 2022, 2023, 2024, 2025];

// ---- every tax year ----
const ORACLES = {
  // year: [tax on 150,000, value of 2.25 points, tax on 300,000], all worked by hand
  2020: [20424, 5913, 66453.6], 2021: [20479.2, 5886, 66685.2], 2022: [20251.2, 6021, 65764.8],
  2023: [19735.2, 6345, 63696], 2024: [19392, 6534, 62302.8], 2025: [19392, 6534, 62302.8],
};
for (const y of ALL) {
  test(`${y}: tax and basic credit points`, () => {
    const [tax150, points, tax300] = ORACLES[y];
    near(calc.taxOn(150000, RULES[y]), tax150);
    near(calc.taxOn(300000, RULES[y]), tax300);
    const r = run(y, { jobs: [job(150000, 20000)] });
    near(credit(r, "resident"), points);
    near(r.refund, 20000 - (tax150 - points));
  });
  test(`${y}: invariants across incomes`, () => {
    let last = 0;
    for (let income = 1000; income <= RULES[y].maxIncome; income += 7919) {
      const paid = Math.round(income * 0.2);
      const r = run(y, { jobs: [job(income, paid)] });
      assert.ok(r.taxOwed >= last - 0.01, "tax never falls as income rises");
      assert.ok(r.refund <= paid + 0.001, "a refund never exceeds the tax paid");
      assert.ok(r.taxOwed >= 0);
      last = r.taxOwed;
    }
  });
}
test("brackets rise and end at the income limit", () => {
  for (const rules of Object.values(RULES)) {
    const ceilings = rules.brackets.map(([c]) => c);
    assert.deepEqual(ceilings, [...ceilings].sort((a, b) => a - b));
    assert.equal(ceilings.at(-1), rules.maxIncome);
  }
});

// ---- published examples ----
test("published: 10,000 a month is 1,120 tax, about 575 after 2.25 points", () => {
  near(Math.round(calc.taxOn(120000, RULES[2025]) / 12), 1120);
  near(Math.round(run(2025, { jobs: [job(120000)] }).taxOwed / 12), 575);
});
test("published: soldier discharged in February 2025 gets 4,840 for 2025", () => {
  const profile = { sex: "m", discharge: "2025-02", servicePoints: 2 };
  near(credit(run(2025, { jobs: [job(200000)] }, profile), "service"), 4840);
});
test("published: 60,000 for care on income of 160,000 gives 14,000", () => {
  assert.equal(credit(run(2025, { jobs: [job(160000)], care: 60000 }), "care"), 14000);
});
test("published: immigrant of January 2024 gets 24,684 over 54 months", () => {
  const points = [2024, 2025, 2026, 2027, 2028].map((y) => calc.immigrantPoints("2024-01", y));
  near(points.reduce((a, b) => a + b) * 2904, 24684);
});
test("published: highest pension credit for 2025 is 2,851.80", () => {
  assert.equal(credit(run(2025, { jobs: [job(240000, 0, 16800)] }), "pension"), 2851.8);
});

// ---- life situations ----
test("one employer, full year, tax withheld correctly: no refund", () => {
  assert.equal(run(2025, { jobs: [job(120000, 6901.2)] }).refund, 0);
});
test("two employers are taxed as one income", () => {
  const r = run(2025, { jobs: [job(60000, 3000), job(40000, 4000)] });
  assert.equal(r.taxOwed, 4101.2);
  assert.equal(r.refund, 2898.8);
});
test("part of the year: full-year points still apply", () => {
  assert.equal(run(2025, { jobs: [job(60000, 3000)] }).refund, 3000);
});
test("unemployment or maternity pay is added to income, and its tax to tax paid", () => {
  const r = run(2025, { jobs: [job(80000, 4000)], benefits: 20000, benefitsTax: 1000 });
  assert.equal(r.taxOwed, 4101.2);
  assert.equal(r.refund, 898.8);
});
test("benefits do not raise the pension ceiling", () => {
  const r = run(2025, { jobs: [job(50000, 0, 5000)], benefits: 60000 });
  assert.equal(credit(r, "pension"), 1225); // 35% of 7% of 50,000
});
test("no tax withheld: no refund", () => {
  assert.equal(run(2025, { jobs: [job(50000)] }).refund, 0);
});
test("credits above the tax are reported, not paid out", () => {
  const r = run(2025, { jobs: [job(30000, 100)] });
  assert.deepEqual([r.taxOwed, r.refund, r.unused], [0, 100, 3534]);
});
test("child points follow age, year and parent", () => {
  const cases = [[0, 2025, "other", 2.5], [0, 2023, "main", 1.5], [1, 2023, "main", 2.5], [2, 2024, "other", 4.5],
    [3, 2025, "main", 3.5], [5, 2021, "other", 2.5], [8, 2021, "other", 0], [8, 2022, "other", 1],
    [15, 2023, "main", 1], [15, 2024, "main", 2], [18, 2025, "main", 0.5], [18, 2025, "other", 0],
    [-1, 2025, "main", 0], [19, 2025, "main", 0]];
  for (const [age, year, role, points] of cases) assert.equal(childPoints(age, year, role), points, `${age} ${year} ${role}`);
});
test("separated parent: one point, part of the first year", () => {
  const profile = { allowance: true, family: "with_me", since: "2024-04", children: [{ born: 2016 }] };
  assert.deepEqual(ALL.slice(3).map((y) => calc.familyPoints(profile, y).parent), [0, 0.75, 1]);
});
test("sole parent gets both sets of child points", () => {
  const profile = { family: "sole", allowance: true, children: [{ born: 2016 }] };
  assert.deepEqual(calc.familyPoints(profile, 2025), { children: 3, parent: 1 });
});
test("immigrants: 8.5 points from 2022, 7.5 before", () => {
  const sum = (date) => Array.from({ length: 9 }, (_, i) => calc.immigrantPoints(date, 2020 + i)).reduce((a, b) => a + b);
  near(sum("2022-01"), 8.5);
  near(sum("2020-01"), 7.5);
});
test("degree up to 2022: the better of two years. From 2023: three in a row", () => {
  const years = { 2021: { jobs: [job(40000, 500)] }, 2022: { jobs: [job(150000, 15000)] } };
  const results = calc.analyze({ sex: "m", ba: 2020 }, years);
  assert.equal(credit(results[2021], "ba"), 0);
  assert.equal(credit(results[2022], "ba"), 2676);
  assert.deepEqual(calc.degreeOptions(2023, 3), [[2024, 2025, 2026]]);
});
test("donations count only above the minimum of that year", () => {
  const value = (y, donations) => credit(run(y, { jobs: [job(150000)], donations }), "donations");
  assert.deepEqual([value(2025, 207), value(2025, 208), value(2022, 195), value(2023, 200)], [0, 72.8, 68.25, 0]);
});
test("life insurance uses what pension left of the ceiling", () => {
  assert.equal(credit(run(2025, { jobs: [job(240000, 0, 16800)], life: 3000 }), "life"), 0);
  assert.equal(credit(run(2025, { jobs: [job(240000, 0, 6000)], life: 3000 }), "life"), 537);
});
test("care or two points for a child, whichever is better", () => {
  const r = run(2025, { jobs: [job(200000)], care: 40000 }, { sex: "m", children: [{ born: 2005, disabled: true }] });
  assert.deepEqual([credit(r, "care"), credit(r, "disabled")], [0, 5808]);
});
test("locality discount stops at its ceiling", () => {
  assert.equal(credit(run(2025, { jobs: [job(200000)], areaRate: 10, areaCap: 150000 }), "area"), 15000);
});

// ---- couples ----
const couple = { sex: "m", allowance: false, children: [], spouse: { sex: "f" } };
test("a spouse's debt reduces the household refund", () => {
  const data = { jobs: [job(100000, 6000)], spouse: { salary: 120000, taxPaid: 4000, pension: 0 } };
  const r = calc.householdYear(2025, data, couple);
  assert.equal(r.ownRefund, 1898.8); // 6,000 - 4,101.20
  assert.equal(r.spouse.refund, -1449.2); // 4,000 - (13,435.20 - 7,986)
  assert.equal(r.refund, 449.6);
});
test("spouse: missing figures make the result partial, not working does not", () => {
  const empty = { salary: 0, taxPaid: 0, pension: 0 };
  const data = { jobs: [job(100000, 6000)], spouse: empty };
  const result = calc.householdYear(2025, data, couple);
  assert.equal(calc.certainty(2025, { data, result, profile: couple }).level, "partial");
  const idle = { jobs: data.jobs, spouse: { ...empty, idle: true } };
  assert.equal(calc.certainty(2025, { data: idle, result: calc.householdYear(2025, idle, couple), profile: couple }).level, "full");
});
test("the spouse gets the other parent's child points", () => {
  const profile = { ...couple, children: [{ born: 2015 }] };
  const r = calc.householdYear(2025, { jobs: [job(150000)], spouse: { salary: 150000, taxPaid: 0, pension: 0 } }, profile);
  assert.deepEqual([credit(r, "children"), credit(r.spouse, "children")], [2904, 5808]);
});

// ---- bad input and limits ----
test("unsupported or impossible input is refused", () => {
  const error = (data, y = 2025) => run(y, { jobs: [job(100000)], ...data }).error;
  assert.equal(error({ jobs: [job(800000)] }), "high_income");
  assert.equal(error({ jobs: [job(-1)] }), "invalid");
  assert.equal(error({ donations: NaN }), "invalid");
  assert.equal(error({ areaRate: 101 }), "invalid");
  assert.equal(error({ jobs: [job(0)] }), "empty");
  assert.equal(error({ jobs: [job(1000, 2000)] }), "inconsistent");
  assert.equal(error({ benefits: 100, benefitsTax: 200 }), "inconsistent");
  assert.equal(error({}, 2019), "unsupported_year");
});
test("certainty: parts no tax adviser has reviewed are flagged", () => {
  const data = { jobs: [job(240000, 30000, 6000)], life: 3000 };
  assert.deepEqual(calc.certainty(2025, { data, result: run(2025, data), profile: man }).reasons, ["unreviewed"]);
});
test("certainty: suspicious figures ask for a check", () => {
  const level = (data, partial) => calc.certainty(2025, { data, result: run(2025, data), profile: man, partial });
  assert.equal(level({ jobs: [job(120000, 8000)] }).level, "full");
  assert.deepEqual(level({ jobs: [job(10000, 600)] }).reasons, ["monthly"]);
  assert.deepEqual(level({ jobs: [job(120000, 50000)] }).reasons, ["tax_high"]);
  assert.deepEqual(level({ jobs: [job(200000)] }).reasons, ["no_tax"]);
  assert.equal(level({ jobs: [job(120000, 8000)] }, ["rent"]).level, "partial");
});
test("claim window: the last day counts, the next day does not", () => {
  assert.equal(calc.daysToClaim(2020, new Date(2026, 11, 16)), 15);
  assert.equal(calc.daysToClaim(2020, new Date(2026, 11, 31, 23, 59)), 0);
  assert.equal(calc.daysToClaim(2020, new Date(2027, 0, 1)), -1);
  assert.equal(calc.daysToClaim(2021, new Date(2027, 11, 31)), 0);
});

// ---- fit check ----
const no = Object.fromEntries(QUESTIONS.map((q) => [q.id, "no"]));
const gate = (answers, when = {}) => evaluateGate({ ...no, employed: "yes", ...answers }, when, ALL);
test("gate: plain employee goes ahead", () => assert.equal(gate({}).status, "go"));
test("gate: never employed stops", () => assert.equal(gate({ employed: "no" }).status, "no_salary"));
test("gate: rent and securities do not rule out form 135", () => {
  const g = gate({ rent: "yes", market: "yes" }, { rent: { 2024: true } });
  assert.equal(g.status, "go");
  assert.deepEqual([g.partial[2024], g.partial[2023]], [["rent", "market"], ["market"]]);
});
test("gate: a business blocks only its own years", () => {
  const g = gate({ business: "yes" }, { business: { 2022: true, 2023: true } });
  assert.equal(g.status, "some");
  assert.deepEqual(g.left, [2020, 2021, 2024, 2025]);
});
test("gate: foreign income with no year marked blocks all", () => assert.equal(gate({ abroad: "yes" }).status, "stop"));
test("gate: not sure is never treated as fine", () => {
  const g = gate({ business: "unsure" });
  assert.deepEqual(g.partial[2025], ["unsure_business"]);
});
test("gate: unanswered questions keep it open", () => assert.equal(gate({ rent: "" }).status, "open"));
test("a blocked year has no estimate", () => {
  const years = { 2024: { jobs: [job(100000, 9000)] }, 2025: { jobs: [job(100000, 9000)] } };
  const results = calc.analyze(man, years, { 2024: ["business"] });
  assert.equal(results[2024].error, "full_return");
  assert.ok(results[2025].refund > 0);
});
