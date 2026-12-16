// The calculation. Pure functions: no page access, no network, no storage.
if (typeof require !== "undefined") Object.assign(globalThis, require("./rules.js"));

const agorot = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
const total = (list, key) => list.reduce((sum, item) => sum + item[key], 0);

// "2024-03" -> a running month number, so dates can be subtracted.
const monthIndex = (text) => {
  const [y, m] = text.split("-").map(Number);
  return y * 12 + m - 1;
};
// Months of a tax year that fall inside [start, end).
const monthsInYear = (start, end, taxYear) =>
  Math.max(0, Math.min(end, taxYear * 12 + 12) - Math.max(start, taxYear * 12));

function taxOn(income, rules) {
  let tax = 0;
  let floor = 0;
  for (const [ceiling, rate] of rules.brackets) {
    if (income <= floor) break;
    tax += (Math.min(income, ceiling) - floor) * rate;
    floor = ceiling;
  }
  return tax;
}

// ---- credit points ----
function immigrantPoints(arrival, taxYear) {
  const steps = monthIndex(arrival) < 2022 * 12 ? "before2022" : "from2022";
  let start = monthIndex(arrival);
  let points = 0;
  for (const [months, perYear] of IMMIGRANT_STEPS[steps]) {
    points += (monthsInYear(start, start + months, taxYear) * perYear) / 12;
    start += months;
  }
  return points;
}

function familyPoints(profile, taxYear) {
  const { children = [], family = "together", since } = profile;
  const ages = children.map((child) => taxYear - child.born);
  const role = profile.allowance ? "main" : "other";
  const sum = (r) => ages.reduce((n, age) => n + childPoints(age, taxYear, r), 0);
  const months = since ? monthsInYear(monthIndex(since), Infinity, taxYear) : 12;
  const apart = family === "together" ? 0 : months / 12;

  let points = sum(role);
  if (family === "sole" && apart > 0) points = sum("main") + sum("other");
  const hasMinor = ages.some((age) => age >= 0 && age <= 18);
  return { children: points, parent: hasMinor ? apart : 0 };
}

// Years in which a degree gives points. Graduates up to 2022 get one year
// and may choose between two; later graduates get consecutive years.
function degreeOptions(graduated, years) {
  if (!graduated) return [[]];
  if (graduated <= 2022) return [[graduated + 1], [graduated + 2]];
  return [Array.from({ length: years }, (_, i) => graduated + 1 + i)];
}

function pointsFor(profile, taxYear, degreeYears) {
  const family = familyPoints(profile, taxYear);
  const list = [["resident", profile.sex === "f" ? 2.75 : 2.25]];
  list.push(["children", family.children], ["parent", family.parent]);
  list.push(["disabled", 2 * (profile.children || []).filter(
    (c) => c.disabled && c.born <= taxYear).length]);
  if (profile.arrival) list.push(["immigrant", immigrantPoints(profile.arrival, taxYear)]);
  if (profile.discharge) {
    const start = monthIndex(profile.discharge) + 1;
    const share = monthsInYear(start, start + 36, taxYear) / 12;
    list.push(["service", share * profile.servicePoints]);
  }
  if (degreeYears.ba.includes(taxYear)) list.push(["ba", 1]);
  if (degreeYears.ma.includes(taxYear)) list.push(["ma", 0.5]);
  return list.filter(([, points]) => points > 0);
}

// ---- one person, one year ----
// data: { jobs: [{ salary, taxPaid, pension }], benefits, benefitsTax,
//         donations, life, care, areaRate, areaCap }
function yearEstimate(taxYear, data, profile, degreeYears = { ba: [], ma: [] }) {
  const rules = RULES[taxYear];
  if (!rules) return { error: "unsupported_year" };
  const { jobs } = data;
  const { benefits = 0, benefitsTax = 0, donations = 0, life = 0, care = 0 } = data;
  const { areaRate = 0, areaCap = 0 } = data;
  const numbers = [benefits, benefitsTax, donations, life, care, areaRate, areaCap,
    ...jobs.flatMap((j) => [j.salary, j.taxPaid, j.pension])];
  if (!numbers.every((n) => Number.isFinite(n) && n >= 0) || areaRate > 100) {
    return { error: "invalid" };
  }
  const salary = total(jobs, "salary");
  const income = salary + benefits;
  const taxPaid = total(jobs, "taxPaid") + benefitsTax;
  if (jobs.some((j) => j.taxPaid + j.pension > j.salary) || benefitsTax > benefits) {
    return { error: "inconsistent" };
  }
  if (income === 0) return { error: "empty" };
  if (income > rules.maxIncome) return { error: "high_income" };

  const credits = pointsFor(profile, taxYear, degreeYears).map(([id, points]) =>
    ({ id, points: agorot(points), value: points * rules.creditPoint }));
  const add = (id, value) => value > 0 && credits.push({ id, value });

  // Pension and life insurance share one ceiling, set by salary only.
  // Pension is counted first. Life insurance is also held to 5% of salary.
  const ceiling = Math.min(salary, rules.pensionSalaryCap);
  const pensionBase = Math.min(total(jobs, "pension"), ceiling * 0.07);
  add("pension", pensionBase * 0.35);
  add("life", Math.min(life, ceiling * 0.05, ceiling * 0.07 - pensionBase) * 0.25);
  if (donations > rules.donationAbove) add("donations", Math.min(donations, income * 0.3) * 0.35);
  add("area", Math.min(income, areaCap) * (areaRate / 100));

  // Care in an institution replaces the two points of one child. Keep the better.
  const careCredit = Math.max(0, care - income * 0.125) * 0.35;
  const disabled = credits.find((c) => c.id === "disabled");
  const twoPoints = 2 * rules.creditPoint;
  if (careCredit > (disabled ? twoPoints : 0)) {
    if (disabled) { disabled.points -= 2; disabled.value -= twoPoints; }
    add("care", careCredit);
  }

  const beforeCredits = taxOn(income, rules);
  const creditTotal = total(credits, "value");
  const taxOwed = Math.max(0, beforeCredits - creditTotal);
  return {
    income: agorot(income),
    beforeCredits: agorot(beforeCredits),
    credits: credits.filter((c) => c.value > 0).map((c) => ({ ...c, value: agorot(c.value) })),
    unused: agorot(Math.max(0, creditTotal - beforeCredits)),
    taxOwed: agorot(taxOwed),
    taxPaid: agorot(taxPaid),
    refund: agorot(taxPaid - taxOwed), // negative means tax is still due
  };
}

// ---- household ----
// A couple files one return, so one spouse's debt reduces the other's refund.
function spouseProfile(profile) {
  return { sex: profile.spouse.sex, allowance: !profile.allowance, family: "together",
    children: (profile.children || []).map(({ born }) => ({ born })) };
}

function householdYear(taxYear, data, profile, degreeYears) {
  const own = yearEstimate(taxYear, data, profile, degreeYears);
  if (own.error || !data.spouse || data.spouse.idle) return own;
  const { salary, taxPaid, pension } = data.spouse;
  const spouse = yearEstimate(taxYear, { jobs: [{ salary, taxPaid, pension }] }, spouseProfile(profile));
  if (spouse.error === "empty") return { ...own, missing: ["spouse"] };
  if (spouse.error) return { error: "spouse_" + spouse.error };
  return { ...own, ownRefund: own.refund, spouse, refund: agorot(own.refund + spouse.refund) };
}

// All years together. Tries each permitted degree year and keeps the best.
// blocked: { 2023: true } marks years that need a full annual return.
function analyze(profile, years, blocked = {}) {
  let best = null;
  for (const ba of degreeOptions(profile.ba, 3)) {
    for (const ma of degreeOptions(profile.ma, 2)) {
      const results = {};
      for (const y of Object.keys(years).map(Number)) {
        results[y] = blocked[y] ? { error: "full_return" } : householdYear(y, years[y], profile, { ba, ma });
      }
      const valid = Object.values(results).filter((r) => !r.error);
      const sum = agorot(total(valid, "refund"));
      if (!best || sum > best.sum) best = { results, sum };
    }
  }
  return best.results;
}

// ---- how complete is the answer ----
// "partial": something that changes the tax is not in the calculation.
// "check": the figures are in, but one of them deserves a second look.
// "full": nothing known is missing. It is still an estimate.
function certainty(taxYear, { data, result, profile, partial = [] }) {
  if (result.error) return { level: "none", reasons: [] };
  const missing = [...partial, ...(result.missing || [])];
  const check = [];
  const salary = total(data.jobs, "salary");
  const months = data.months || 12;
  if (data.jobs.some((j) => j.salary > 0 && j.taxPaid === 0) && salary / months > 8000) check.push("no_tax");
  if (result.taxPaid > result.beforeCredits) check.push("tax_high");
  if (salary > 0 && salary / months < 2500) check.push("monthly");
  if (profile.ba && profile.ba <= 2022 && result.credits.some((c) => c.id === "ba")) check.push("degree");
  else if (profile.ma && profile.ma <= 2022 && result.credits.some((c) => c.id === "ma")) check.push("degree");
  if (data.selfPension > 0) check.push("self_pension");
  if (result.spouse || result.credits.some((c) => ["parent", "life"].includes(c.id))) check.push("unreviewed");
  return { level: missing.length ? "partial" : check.length ? "check" : "full", reasons: [...missing, ...check] };
}

// A refund can be requested until the end of the sixth year after the tax year.
const lastDay = (taxYear) => new Date(taxYear + CLAIM_YEARS, 11, 31);
function daysToClaim(taxYear, today) {
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((lastDay(taxYear) - day) / 86400000);
}

if (typeof module !== "undefined") {
  module.exports = { taxOn, yearEstimate, householdYear, analyze, certainty, familyPoints,
    immigrantPoints, degreeOptions, pointsFor, daysToClaim, lastDay };
}
