// Tax refund estimate for Israeli employees, tax year 2025.
// Amounts are annual, in shekels. Pure functions, no network.

const RULES_2025 = {
  brackets: [
    [84120, 0.10],
    [120720, 0.14],
    [193800, 0.20],
    [269280, 0.31],
    [560280, 0.35],
    [721560, 0.47],
  ],
  maxIncome: 721560, // surtax starts here, so the estimate stops
  creditPoint: 2904,
  pension: { rate: 0.35, share: 0.07, salaryCap: 116400 },
  donation: { rate: 0.35, above: 207, share: 0.30, cap: 10354816 },
};

const agorot = (n) => Math.round(n * 100) / 100;
const total = (list, key) => list.reduce((sum, item) => sum + item[key], 0);

function taxOn(income, rules = RULES_2025) {
  let tax = 0;
  let floor = 0;
  for (const [ceiling, rate] of rules.brackets) {
    if (income <= floor) break;
    tax += (Math.min(income, ceiling) - floor) * rate;
    floor = ceiling;
  }
  return tax;
}

// jobs: [{ salary, taxPaid, pension }]
function estimate({ jobs, points, donations = 0 }, rules = RULES_2025) {
  const numbers = [points, donations, ...jobs.flatMap((j) => [j.salary, j.taxPaid, j.pension])];
  if (!numbers.every((n) => Number.isFinite(n) && n >= 0)) return { error: "invalid" };

  const income = total(jobs, "salary");
  const taxPaid = total(jobs, "taxPaid");
  if (income === 0) return { error: "empty" };
  if (income > rules.maxIncome) return { error: "high_income" };
  if (jobs.some((j) => j.taxPaid + j.pension > j.salary)) return { error: "inconsistent" };

  const { pension, donation } = rules;
  const pensionBase = Math.min(
    total(jobs, "pension"),
    Math.min(income, pension.salaryCap) * pension.share,
  );
  const donationBase =
    donations > donation.above ? Math.min(donations, income * donation.share, donation.cap) : 0;

  const beforeCredits = taxOn(income, rules);
  let left = beforeCredits;
  // Credits can bring the tax down to zero, never below it.
  const use = (credit) => {
    const used = Math.min(left, credit);
    left -= used;
    return agorot(used);
  };
  const credits = {
    points: use(points * rules.creditPoint),
    pension: use(pensionBase * pension.rate),
    donations: use(donationBase * donation.rate),
  };
  return {
    income: agorot(income),
    beforeCredits: agorot(beforeCredits),
    credits,
    taxOwed: agorot(left),
    taxPaid: agorot(taxPaid),
    refund: agorot(taxPaid - left), // negative means tax is still due
  };
}

if (typeof module !== "undefined") module.exports = { estimate, taxOn, RULES_2025 };
