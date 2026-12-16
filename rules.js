// All yearly tax data lives here. Annual amounts in shekels.
// To add a tax year: add one line to RULES, then one oracle to calc.test.js.
// Sources are listed per year in SOURCES and in README.md.
const RULES_CHECKED = "2026-12-16";
const CLAIM_YEARS = 6; // Income Tax Ordinance, section 160

const RATES = [0.10, 0.14, 0.20, 0.31, 0.35, 0.47];

const year = (ceilings, creditPoint, pensionMonthlyCap, donationAbove) => ({
  brackets: ceilings.map((ceiling, i) => [ceiling, RATES[i]]),
  maxIncome: ceilings[5], // surtax starts here, so the estimate stops
  creditPoint,
  pensionSalaryCap: pensionMonthlyCap * 12,
  donationAbove,
});

const RULES = {
  2020: year([75960, 108960, 174960, 243120, 505920, 651600], 2628, 8800, 190),
  2021: year([75480, 108360, 173880, 241680, 502920, 647640], 2616, 8700, 190),
  2022: year([77400, 110880, 178080, 247440, 514920, 663240], 2676, 8900, 190),
  2023: year([81480, 116760, 187440, 260520, 542160, 698280], 2820, 9400, 200),
  2024: year([84120, 120720, 193800, 269280, 560280, 721560], 2904, 9700, 207),
  2025: year([84120, 120720, 193800, 269280, 560280, 721560], 2904, 9700, 207),
};

const SOURCES = {
  2020: "https://www.kolzchut.org.il/he/מדרגות_מס_הכנסה_-_נתוני_עבר",
  2021: "https://www.kolzchut.org.il/he/מדרגות_מס_הכנסה_-_נתוני_עבר",
  2022: "https://www.gov.il/BlobFolder/generalpage/income-tax-annual-deductions-booklet/en/generalInformation_income-tax-yearly-deductions-booklet_yearly-deductions-booklet-2022.pdf",
  2023: "https://www.kolzchut.org.il/he/מדרגות_מס_הכנסה_-_נתוני_עבר",
  2024: "https://www.gov.il/BlobFolder/generalpage/income-tax-annual-deductions-booklet/he/generalInformation_income-tax-yearly-deductions-booklet_yearly-deductions-booklet-2024.pdf",
  2025: "https://www.gov.il/BlobFolder/generalpage/income-tax-guide-knowyourright/he/Guides_IncomeTax_da-2025.pdf",
};

// Credit points for one child, by the age reached during the tax year.
// "main" is the parent who receives the child allowance.
function childPoints(age, taxYear, role) {
  const main = role === "main";
  const extra = taxYear >= 2024;
  if (age < 0 || age > 18) return 0;
  if (age === 0) return extra ? 2.5 : 1.5;
  if (age <= 2) return extra ? 4.5 : 2.5;
  if (age === 3) return extra ? 3.5 : 2.5;
  if (age <= 5) return 2.5;
  if (age === 18) return main ? 0.5 : 0;
  const raised = extra || (taxYear >= 2022 && age <= 12);
  return (main ? 1 : 0) + (raised ? 1 : 0);
}

// New immigrants: [months, points per year], counted from the month of arrival.
const IMMIGRANT_STEPS = {
  before2022: [[18, 3], [12, 2], [12, 1]],
  from2022: [[12, 1], [18, 3], [12, 2], [12, 1]],
};

if (typeof module !== "undefined") module.exports = { RULES, SOURCES, RULES_CHECKED, CLAIM_YEARS, childPoints, IMMIGRANT_STEPS };
