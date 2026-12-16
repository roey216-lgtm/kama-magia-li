# How it works

The details behind [Kama Magia Li](../README.md).

## Architecture

Plain HTML, CSS and JavaScript. There is no framework, build step, server or API key, because nothing here needs one.

| File | Role |
| --- | --- |
| `src/rules.js` | All yearly tax data and its sources |
| `src/calc.js` | The calculation, as pure functions |
| `src/gate.js` | The fit questions and their decision logic |
| `src/docs.js` | Documents, the conditions for each, and official links |
| `src/app.js` | State, steps 1 and 2, and the page frame |
| `src/guide.js` | Steps 3 to 5, saving and loading |

The data flows one way: form, state, `compute()`, screen. `calc.js` and `gate.js` never touch the page, so they can be tested alone.

**To add a tax year,** add one line to `RULES` and one to `SOURCES` in `src/rules.js`, add a hand-worked value to `tests/calc.test.js`, and add the year to `YEARS` in `src/app.js`.

## The calculation

For each year and each spouse:

1. Add up salaries and taxable National Insurance benefits.
2. Apply that year's brackets.
3. Subtract credits: points for personal circumstances, pension, life insurance, donations, locality and institutional care. Credits stop at zero tax.
4. Compare the result with the tax actually withheld. Add the spouses together, because they file one return.

Degree points for people who graduated by 2022 can be used in one of two years. The app tries both and keeps the better one.

Each result carries a completeness level:

- **Full:** everything the app asks for was provided. It is still an estimate.
- **Needs a check:** a figure looks unusual, or a credit is known to be left out.
- **Partial:** some income is not in the calculation, or an answer is uncertain.

## Testing

```sh
npm install
npx playwright install chromium
npm test            # 49 unit tests
npm run test:e2e    # 20 browser tests
```

- **Every tax year** has expected values worked by hand and cross-checked in a separate Python script, not copied from the code.
- **Published examples** are reproduced for monthly tax, discharged soldiers, immigrants, institutional care and the pension ceiling.
- **Invariants** run across the full income range: tax never falls as income rises, and a refund never exceeds the tax paid.
- **Browser tests** cover one and two employers, part-year work, benefits, children, donations, couples, extra income, no refund, tax due, impossible input, a closed year and damaged files.
- **Every step** is checked with axe at 360 and 1200 pixels, along with keyboard use. No manual screen-reader test has been done yet.
- **Any request outside the site** fails the tests.

**Not yet verified:** results have not been compared with the Tax Authority's own simulator, which could not be reached from the test environment. The app asks every user to make that comparison before filing.

## Measuring success

No usage data is collected, so there are no usage figures to report. If measurement is added, it would be opt-in, with anonymous step events only and never amounts, years, answers or free text.

| Question | Measure |
| --- | --- |
| Do people start and finish the fit check? | Started, completed, outcome type |
| Where do they leave? | Drop-off per step, median time to complete |
| Is the form clear? | Share of fields that show an error |
| Does it work? | Reached documents, reached filing, self-reported filing |
| Was it worth it? | One-question satisfaction rating |

The main measure would be **self-reported filings out of completed fit checks**. It needs a small collection endpoint and a consent screen, which is why it is on the roadmap rather than half-built here.

## Sources

Checked in December 2026. Official sources were preferred.

| Topic | Source |
| --- | --- |
| Form 135, who may use it, deadlines, filing | [Tax Authority service page](https://www.gov.il/he/service/itc135), [2025 guide, pages 3 to 9](https://www.gov.il/BlobFolder/generalpage/income-tax-guide-knowyourright/he/Guides_IncomeTax_da-2025.pdf) |
| Credit points, benefits, 2025 ceilings | [2025 guide](https://www.gov.il/BlobFolder/generalpage/income-tax-guide-knowyourright/he/Guides_IncomeTax_da-2025.pdf) |
| Brackets and ceilings, 2022 and 2024 | [2022 booklet](https://www.gov.il/BlobFolder/generalpage/income-tax-annual-deductions-booklet/en/generalInformation_income-tax-yearly-deductions-booklet_yearly-deductions-booklet-2022.pdf), [2024 booklet](https://www.gov.il/BlobFolder/generalpage/income-tax-annual-deductions-booklet/he/generalInformation_income-tax-yearly-deductions-booklet_yearly-deductions-booklet-2024.pdf) |
| Degree points | [Tax Authority, Form 119](https://www.gov.il/he/service/itc119) |
| Brackets 2020, 2021 and 2023, child points before 2024 | [Kol Zchut brackets](https://www.kolzchut.org.il/he/מדרגות_מס_הכנסה_-_נתוני_עבר), [Kol Zchut child points](https://www.kolzchut.org.il/he/נקודות_זיכוי_ממס_הכנסה_להורים_לילדים_בגיל_17-6) |
| Offsetting a refund against a debt | Tax Offset Law 1980, section 2, [as quoted in a court ruling](https://www.capitax.co.il/Attachments/61989-11-20.pdf) |
| 30 days to object | Income Tax Ordinance, section 150, [as reported by Bizportal](https://www.bizportal.co.il/guides/news/article/20050901) |

**Conflict found:** the press often quotes 90 days for a refund. The official guide gives that limit to people who must file an annual return. For others it is one year from the assessment, or two years from the end of the tax year, whichever is later. The app shows both and promises neither.
