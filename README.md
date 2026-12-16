# כמה מגיע לי · Kama Magia Li

A free Hebrew web app that helps employees in Israel check whether they are owed a tax refund, and claim it themselves.

### [Open the app](https://roey216-lgtm.github.io/kama-magia-li/)

[![The app with fictional data](docs/preview.png)](https://roey216-lgtm.github.io/kama-magia-li/)

<div dir="rtl">

### בעברית, בקצרה

האתר בודק אם מגיע לכם החזר מס על השנים 2020 עד 2025, אומר אילו מסמכים חסרים ומסביר איך מגישים לבד. בלי עמלה, בלי הרשמה, והנתונים נשארים אצלכם בדפדפן.

זו גרסת ניסיון. התוצאה היא אומדן ולא ייעוץ מס, והאתר לא קשור לרשות המסים.

**רק רוצים להציץ?** פתחו למעלה את "הנתונים שלי" ובחרו "טעינת דוגמה בדויה".

**משהו לא ברור?** הכי פשוט לכתוב בתיבה שבתחתית האתר ולשלוח בוואטסאפ למי ששלח לכם את הקישור. יש לכם חשבון בגיט? [אפשר לכתוב כאן](https://github.com/roey216-lgtm/kama-magia-li/issues/new/choose). זה פומבי, אז בלי סכומים ופרטים אישיים.

</div>

## Why I built it

Employers withhold tax month by month, but tax is owed on the whole year. Change jobs, take a break or finish a degree, and you may have overpaid. The money can be claimed for six years, and then it is gone.

Claiming is free. What stops people is not knowing whether the short form applies to them, which documents they need, or whether asking could end in a bill. Many calculators answer "how much?" and stop there.

## What it does

| Step | The question it answers | What the user leaves with |
| --- | --- | --- |
| 1. Fit | Can I use the short form? | A yes, a no with the alternative, or the years it applies to |
| 2. Figures | How much, and why? | An estimate per year, with its gaps stated |
| 3. Documents | What am I missing? | A personal checklist and how to get each item |
| 4. Filing | How do I file? | An order by deadline and a printable summary to copy from |
| 5. Follow-up | What is happening with it? | A status, a log, reminders and what to do if it goes wrong |

The app prepares the user. It does not file anything.

## Product decisions

- **Fit before figures.** Eleven short questions come first. Someone who needs a full annual return finds out before typing in a salary.
- **Not a blocker, not ignored.** Rent, securities and pensions are allowed on Form 135 but are not calculated here. The user can continue, and every total is marked as partial.
- **"Not sure" is an answer.** It never counts as fine. It lowers the completeness level until the user finds out.
- **No amount without a basis.** Missing or contradictory input gives an explanation, not a number.
- **A debt is never hidden.** A year with tax due is shown in red, left out of the filing plan and comes with a warning not to file yet.
- **No time estimates of our own.** Waiting times are labelled as law, official publication or not guaranteed.

## Under the hood

Plain HTML, CSS and JavaScript, with no server, framework or API key.

| Folder | What is in it |
| --- | --- |
| [`src`](src) | Tax rules by year, the calculation, the fit check and the pages |
| [`tests`](tests) | 49 unit tests and 21 browser tests |
| [`docs`](docs) | [How it works](docs/how-it-works.md): architecture, calculation, testing and sources |

```sh
npm install
npx playwright install chromium
npm test
npm run test:e2e
```

## Privacy

- Figures stay in the browser. A content security policy blocks outgoing requests.
- Nothing is stored by default. Saving in the browser is opt-in, and one menu action deletes it.
- Browser storage and exported files are **not encrypted**, and the app says so. Encryption without proper key management would only look safer.
- The app never asks for a name, an ID number or bank details.
- There is no analytics.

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

## Status and roadmap

This is a trial version. Results have not yet been compared with the Tax Authority's own simulator, and no tax adviser has reviewed the tool.

1. Test with employees who have never filed, and fix what stops them.
2. Compare a set of cases with the official simulator and publish the differences.
3. A review by a tax adviser.
4. Locality discounts by name, and independent pension deposits.

Found a mistake? [Open an issue](https://github.com/roey216-lgtm/kama-magia-li/issues), without personal details.

## Credits

Built by Roey Levi with Claude as a coding partner. A personal project, not connected to my employer. The [Heebo](https://github.com/OdedEzer/heebo) and [Frank Ruhl Libre](https://github.com/fontef/frankruhllibre) fonts are used under the SIL Open Font License 1.1.

See the [changelog](CHANGELOG.md) for what changed.
