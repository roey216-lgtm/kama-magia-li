# כמה מגיע לי · Kama Magia Li

A free Hebrew web app that helps employees in Israel check whether they are owed a tax refund, and claim it themselves.

### [Open the app](https://roey216-lgtm.github.io/kama-magia-li/)

[![The app with fictional data](docs/preview.png)](https://roey216-lgtm.github.io/kama-magia-li/)

<div dir="rtl">

### היי לכולם

קצת פטפטת, אבל אקצר. האתר בודק אם מס הכנסה חייב לכם כסף על 2020 עד 2025, אומר מה חסר ומסביר איך מגישים לבד. בלי עמלה ובלי הרשמה, והכול נשאר אצלכם בדפדפן.

זה עדיין בניסיונות. התוצאה היא אומדן ולא ייעוץ מס, ואין לי קשר לרשות המסים.

רק רוצים להציץ? פתחו למעלה "הנתונים שלי" ובחרו "טעינת דוגמה בדויה".

משהו לא ברור? הכי פשוט לכתוב בתיבה שבתחתית האתר ולשלוח בוואטסאפ למי ששלח לכם את הקישור. יש לכם חשבון בגיט? [אפשר לכתוב כאן](https://github.com/roey216-lgtm/kama-magia-li/issues/new/choose). זה פומבי, אז בלי סכומים ופרטים אישיים.

</div>

## Why I built it

Employers withhold tax month by month, but tax is owed on the whole year. Change jobs, take a break or finish a degree, and you may have overpaid. The money can be claimed for six years, and then it is gone.

Claiming is free. What stops people is not knowing whether the short form applies to them, which documents they need, or whether asking could end in a bill. Many calculators answer "how much?" and stop there.

## What it does

Five steps, in order: a short check of whether the quick refund form fits you, an estimate per year, a list of the documents you still need, a plan for filing, and a place to follow up. It prepares you. It files nothing.

## How it thinks

- It asks eleven questions first, so someone who must file a full annual return finds out before typing a salary.
- "Not sure" is never treated as fine. The result says what is still open.
- If the input is missing or contradicts itself, you get an explanation instead of a number.
- If you owe tax for a year, it says so in red and keeps that year out of the filing plan.
- Waiting times are marked as law, official publication or not guaranteed. It makes none up.

## Under the hood

Plain HTML, CSS and JavaScript. No server, no framework, no API key. [How it works](docs/how-it-works.md) has the details, and the [changelog](CHANGELOG.md) has the history.

```sh
npm install
npx playwright install chromium
npm test
npm run test:e2e
```

## Privacy

Your figures never leave the browser, and nothing is saved unless you choose to. Saved data is not encrypted.

## Limits

An estimate, not tax advice. A personal project, not connected to the Tax Authority or to my employer. Not yet compared with the official simulator. It skips business income, foreign income, securities, rent and severance pay, and the spouse calculation has not been reviewed by a tax adviser.

Found a mistake? [Open an issue](https://github.com/roey216-lgtm/kama-magia-li/issues), without personal details.
