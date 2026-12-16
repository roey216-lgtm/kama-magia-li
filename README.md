# Kama Magia Li (כמה מגיע לי)

A Hebrew web page that estimates whether an Israeli employee overpaid income tax in 2025.

Enter the annual figures from each Form 106. The page shows the estimated refund or tax due, the steps behind it, and the documents to prepare.

By Roey Levi.

## Use it

Open `index.html` in a browser. There is nothing to install and no API key. The figures stay in the browser.

## What it covers

- Salary from one or more employers, taxed as one income
- Credit points, employee pension contributions and recognized donations
- Salary of up to ₪721,560 a year, where surtax starts

It does not cover investments, rent, self-employment, foreign income, locality discounts or tax deductions. The pension credit is a ceiling-based approximation, because it does not check the insured salary separately.

## How it works

`calc.js` holds the 2025 rules and the calculation. `index.html` is the page. `calc.test.js` checks the calculation against examples worked by hand:

```sh
node --test
```

The credit and ceiling figures were checked in December 2026 against [Kol Zchut on credit points](https://www.kolzchut.org.il/he/נקודת_זיכוי) and [pension credit](https://www.kolzchut.org.il/he/זיכוי_ממס_הכנסה_בגין_הפרשות_לביטוח_פנסיוני).

This is an estimate, not tax advice.
