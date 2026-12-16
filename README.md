# Kama Magia Li (כמה מגיע לי)

A Hebrew web app that takes an Israeli employee from "maybe I'm owed a tax refund" to filing the claim and following it to a decision, without paying a commission.

**[Open the app](https://roey216-lgtm.github.io/kama-magia-li/)**. To explore it with fictional data, open the "הנתונים שלי" menu and choose "טעינת דוגמה בדויה".

![Step 2 with fictional data](preview.png)

By Roey Levi.

## The problem

Employers withhold tax month by month, but tax is owed on the whole year. A job change, a gap in work, a new child or a degree can leave an employee overpaying. The money can be claimed for six years, and then the year closes.

The claim itself is free. What stops people is not knowing whether the short form applies to them, which documents they need, or whether asking could end in a bill. Many calculators answer "how much?" and leave the rest to the user.

## The journey

| Step | The question it answers | What the user leaves with |
| --- | --- | --- |
| 1. Fit | Can I use the short form? | A yes, a no with the alternative, or the years it applies to |
| 2. Figures | How much, and why? | An estimate per year, with its gaps stated |
| 3. Documents | What am I missing? | A personal checklist and how to get each item |
| 4. Filing | How do I file? | An order by deadline and a printable summary to copy from |
| 5. Follow-up | What is happening with it? | A status, a log, reminders and what to do if it goes wrong |

The app prepares the user. It does not file anything and has no connection to the Tax Authority.

## Product decisions

- **Fit before figures.** Eleven short questions come first. Someone who needs a full annual return finds out before typing in a salary.
- **Not a blocker, not ignored.** Rent, securities and pensions are allowed on Form 135 but are not calculated here. The user can continue, and every total is marked as partial.
- **"Not sure" is an answer.** It never counts as fine. It lowers the completeness level until the user finds out.
- **No amount without a basis.** Missing or contradictory input gives an explanation, not a number.
- **A debt is never hidden.** A year with tax due is shown in red, left out of the filing plan and comes with a warning not to file yet.
- **No time estimates of our own.** Waiting times are labelled as law, official publication or not guaranteed.

## Architecture

Plain HTML, CSS and JavaScript. There is no framework, build step, server or API key, because nothing here needs one.

| File | Role |
| --- | --- |
| `rules.js` | All yearly tax data and its sources |
| `calc.js` | The calculation, as pure functions |
| `gate.js` | The fit questions and their decision logic |
| `docs.js` | Documents, the conditions for each, and official links |
| `app.js` | State, steps 1 and 2, and the page frame |
| `guide.js` | Steps 3 to 5, saving and loading |

The data flows one way: form, state, `compute()`, screen. `calc.js` and `gate.js` never touch the page, so they can be tested alone.

**To add a tax year,** add one line to `RULES` and one to `SOURCES` in `rules.js`, add a hand-worked value to `calc.test.js`, and add the year to `YEARS` in `app.js`.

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
npm test            # 48 unit tests
npm run test:e2e    # 19 browser tests
```

- **Every tax year** has expected values worked by hand and cross-checked in a separate Python script, not copied from the code.
- **Published examples** are reproduced for monthly tax, discharged soldiers, immigrants, institutional care and the pension ceiling.
- **Invariants** run across the full income range: tax never falls as income rises, and a refund never exceeds the tax paid.
- **Browser tests** cover one and two employers, part-year work, benefits, children, donations, couples, extra income, no refund, tax due, impossible input, a closed year and damaged files.
- **Every step** is checked with axe at 360 and 1200 pixels, along with keyboard use. No manual screen-reader test has been done yet.
- **Any request outside the site** fails the tests.

**Not yet verified:** results have not been compared with the Tax Authority's own simulator, which could not be reached from the test environment. The app asks every user to make that comparison before filing.

## Privacy

- Figures stay in the browser. A content security policy blocks outgoing requests.
- Nothing is stored by default. Saving in the browser is opt-in, and one menu action deletes it.
- Browser storage and exported files are **not encrypted**, and the app says so. Encryption without proper key management would only look safer.
- The app never asks for a name, an ID number or bank details.
- There is no analytics. See below.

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

## Limits

This is an estimate, not tax advice. It is not connected to the Tax Authority.

- Not calculated: business, foreign income, securities, rent, pensions, severance pay, independent pension deposits, indexation and interest.
- Income above the surtax threshold is refused, because a full annual return is required.
- The spouse's calculation covers salary, basic points, children and pension only. A spouse over retirement age or with a disability, or a marriage during the year, can change the result.
- Life insurance is capped at 5% of salary, which can understate the credit.
- The pension credit does not check the insured salary separately.
- The minimum base for the pension credit is left out. It only applies at incomes that already owe no tax.
- The user enters the locality rate and ceiling from the official list.

**For professional review before wider use:** the spouse calculation, the life insurance cap, and points for separated parents.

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

## Roadmap

1. Compare a set of cases with the official simulator and publish the differences.
2. Test with five employees who have never filed, and fix what stops them.
3. A review by a tax adviser.
4. Locality discounts by name and year.
5. Independent pension deposits.
6. Opt-in anonymous measurement.

## Credits

The [Heebo](https://github.com/OdedEzer/heebo) font is used under the SIL Open Font License 1.1.
