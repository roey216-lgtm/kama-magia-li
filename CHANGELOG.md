# Changelog

## 3.3.0 (December 2026)

- **Changed:** A softer look: green-white page, white cards, one teal, rounded corners and Heebo throughout.
- **Added:** A logo beside the name on every step, and a matching icon and share image.
- **Changed:** The README is in Hebrew and much shorter.

## 3.2.0 (December 2026)

- **Added:** A feedback box on every step. The message includes the step and never the figures. The user sends it by WhatsApp, as a GitHub issue, or copies it.
- **Changed:** A plainer design in navy and one blue. The fit check reads as a table on wide screens.

## 3.1.0 (December 2026)

Changes from the first real use.

- **Fixed:** The pension field now names its number on Form 106. The first user could not find it.
- **Fixed:** A year with no refund now says so in the documents, filing and follow-up steps. They looked broken before.
- **Added:** Parts that no tax adviser has reviewed yet are flagged in the result.
- **Changed:** A calmer design, with a serif for headings and sums, and lines in place of cards.
- **Changed:** The repository is arranged in folders, and the README is shorter.

## 3.0.1 (December 2026)

- **Fixed:** Returning visitors could get a blank page, because the browser mixed cached files from an older version with new ones. Script and style links now carry a version number. Raise it in `index.html` with every release.

## 3.0.0 (December 2026)

An audit of version 2 led to this release.

### Calculation

- **Changed:** National Insurance benefits have their own fields. Version 2 asked users to enter them as another employer, which wrongly raised the pension ceiling.
- **Added:** A spouse's income. A couple files one return, so one spouse's tax due now reduces the household refund.
- **Added:** A completeness level for every result: full, needs a check, or partial, with the reasons.
- **Added:** Warnings for likely input errors, such as a monthly amount in a yearly field.
- **Changed:** No amount is shown until the credit-point basis is known, or for a year that needs a full annual return.
- **Unchanged:** Brackets, credit points, child points, service, immigration, degree and donation rules. They were checked again and no error was found.

### Product

- **Added:** A fit check before any figures are requested. It separates what rules out Form 135 from what is allowed but not calculated here, by year.
- **Changed:** Rent and securities no longer look like a reason to stop. The Tax Authority allows them on Form 135.
- **Added:** Document statuses, the reason for each document, and whether it is mandatory.
- **Added:** A printable summary for each year.
- **Added:** Claim tracking with nine statuses, a reference number and an update log.
- **Changed:** Waiting times are split into law, official publications and what is not guaranteed.
- **Removed:** Claims that relied only on commercial websites, such as average commission and the time each step takes.

### Privacy and quality

- **Added:** A content security policy that blocks outgoing requests, and a self-hosted font.
- **Fixed:** Opening a saved file could drop an answer. Found by the new browser tests.
- **Fixed:** Credit lines could show as raw text, and pages could overflow on phones. Both were found before release.
- **Added:** Browser tests of the whole journey, with automated accessibility checks.

Files saved in version 2 keep their figures. The fit check and document statuses start again.

## 2.0.0 (December 2026)

Six tax years, personal credit points, a document list and a filing guide.

## 1.0.0 (December 2026)

A refund calculator for 2025.
