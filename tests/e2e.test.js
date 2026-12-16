// Browser tests of the whole journey. Setup: npm install && npx playwright install chromium
// Run: npm run test:e2e
const test = require("node:test");
const assert = require("node:assert");
const http = require("node:http");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { chromium } = require("playwright");
const AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const IDS = ["employed", "jobs", "benefits", "spouse", "rent", "market", "pensioner", "business", "abroad", "special", "required"];
const ROOT = path.join(__dirname, "..");
let server, browser, base;

test.before(async () => {
  server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
    if (!fs.existsSync(file)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": TYPES[path.extname(file)] ?? "text/plain" });
    res.end(fs.readFileSync(file));
  });
  await new Promise((done) => server.listen(0, done));
  base = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
test.after(async () => { await browser.close(); server.close(); });

// Opens the page on a fixed date and fails the test on any page error or outside request.
async function open(t, { date = "2026-12-16T10:00:00", width = 1200 } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 850 }, acceptDownloads: true, bypassCSP: false });
  const page = await context.newPage();
  await page.clock.setFixedTime(new Date(date));
  const problems = [];
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("console", (m) => problems.push("console: " + m.text()));
  page.on("request", (r) => { if (!r.url().startsWith(base) && !r.url().startsWith("blob:")) problems.push("outside: " + r.url()); });
  t.after(async () => { await context.close(); assert.deepEqual(problems, []); });
  await page.goto(base);
  return page;
}
async function fit(page, yes = {}) {
  for (const id of IDS) await page.check(`#q-${id}-${yes[id] ?? (id === "employed" ? "yes" : "no")}`, { force: true });
}
async function toData(page, yes, sex = "m") {
  await fit(page, yes);
  await page.click("#next");
  await page.selectOption("#f-profile-sex", sex);
}
async function job(page, y, i, salary, tax, pension = "") {
  await page.click(`#part-${y}`);
  await page.fill(`#f-years-${y}-jobs-${i}-salary`, salary);
  await page.fill(`#f-years-${y}-jobs-${i}-taxPaid`, tax);
  await page.fill(`#f-years-${y}-jobs-${i}-pension`, pension);
}
const amount = async (page) => Number((await page.innerText("#result .amount")).replace(/[^\d]/g, ""));
const text = (page, sel = "#screen") => page.innerText(sel);

test("one employer: from the fit check to a recorded payment", async (t) => {
  const page = await open(t);
  assert.ok(await page.isDisabled("#go-data"));
  await toData(page);
  await job(page, 2025, 0, "100,000", "6000");
  assert.equal(await amount(page), 1899);
  await page.click("#next");
  assert.match(await text(page, "#docCount"), /0 מתוך 2/);
  await page.selectOption("#doc-106-2025", "got");
  await page.selectOption("#doc-bank-all", "got");
  assert.match(await text(page, "#docCount"), /כל המסמכים מוכנים/);
  await page.click("#next");
  assert.match(await text(page), /כל המסמכים מוכנים, ואין נתון שסומן לבדיקה/);
  assert.match(await text(page, "#sheet"), /100,000/);
  await page.click("#next");
  await page.selectOption("#f-track-2025-status", "filed");
  await page.fill("#f-track-2025-date", "2026-12-16");
  await page.fill("#f-track-2025-ref", "12345");
  await page.fill("#note", "התקבל אישור");
  await page.keyboard.press("Enter");
  assert.match(await text(page, ".log"), /התקבל אישור/);
  await page.click("#ask summary");
  assert.match(await page.inputValue("#ask textarea"), /16\.12\.2026[\s\S]*12345/);
  await page.selectOption("#f-track-2025-status", "paid");
  assert.match(await text(page, "#todo"), /סיימתם/);
});

test("two employers and changing jobs: both forms, form 161", async (t) => {
  const page = await open(t);
  await toData(page, { jobs: "yes" });
  await job(page, 2025, 0, "60000", "3000");
  await job(page, 2025, 1, "40000", "4000");
  assert.equal(await amount(page), 2899);
  await page.click("#next");
  assert.match(await text(page), /טופס 161/);
});

test("part of the year, unemployment or maternity pay: added to income, document requested", async (t) => {
  const page = await open(t);
  await toData(page, { benefits: "yes" }, "f");
  await job(page, 2024, 0, "80000", "4000");
  await page.selectOption("#f-years-2024-months", "8");
  await page.fill("#f-years-2024-benefits", "20000");
  await page.fill("#f-years-2024-benefitsTax", "1000");
  assert.equal(await amount(page), 2351); // 5,000 - (10,635.20 - 2.75 * 2,904)
  await page.click("#next");
  assert.match(await text(page), /אישור שנתי מביטוח לאומי/);
});

test("children, donations and an independent pension deposit", async (t) => {
  const page = await open(t);
  await toData(page);
  await page.check("#f-extras-children");
  await page.click("#add-child");
  await page.selectOption("#f-profile-children-0-born", "2022");
  await page.selectOption("#f-profile-allowance", "no");
  await page.check("#f-extras-donations");
  await page.check("#f-extras-selfPension");
  await job(page, 2025, 0, "150000", "12000");
  await page.fill("#f-years-2025-donations", "1000");
  await page.fill("#f-years-2025-selfPension", "5000");
  assert.equal(await amount(page), 9656); // 12,000 - (19,392 - 6,534 - 10,164 - 350)
  assert.match(await text(page, "#result"), /יש נתון לבדוק/);
  await page.click("#next");
  for (const name of [/קבלות על תרומות/, /אישור על הפקדה עצמאית/]) assert.match(await text(page), name);
});

test("couple: both incomes count, missing figures are called out", async (t) => {
  const page = await open(t);
  await toData(page, { spouse: "yes" });
  await job(page, 2025, 0, "100000", "6000");
  assert.match(await text(page, "#result"), /חישוב חלקי/);
  await page.fill("#f-years-2025-spouse-salary", "120000");
  await page.fill("#f-years-2025-spouse-taxPaid", "4000");
  assert.equal(await amount(page), 450);
  await page.check("#f-years-2025-spouse-idle");
  assert.equal(await amount(page), 1899);
});

test("extra income: rent makes the result partial, a business blocks its year", async (t) => {
  const page = await open(t);
  await fit(page, { rent: "yes", business: "yes" });
  await page.check("#f-when-business-2023", { force: true });
  assert.match(await text(page, "#verdict"), /2020, 2021, 2022, 2024, 2025/);
  await page.click("#next");
  await page.selectOption("#f-profile-sex", "m");
  await job(page, 2025, 0, "100000", "6000");
  assert.match(await text(page, "#result"), /חישוב חלקי/);
  assert.match(await text(page, "#summary"), /חישוב חלקי/);
  await page.click("#part-2023");
  assert.match(await text(page), /טופס 1301/);
  assert.equal(await page.locator("#result").count(), 0);
});

test("not a fit: the path stops and explains the alternative", async (t) => {
  const page = await open(t);
  await fit(page, { abroad: "yes" });
  assert.match(await text(page, "#verdict"), /הטופס הקצר לא מתאים לכם/);
  assert.ok(await page.isHidden("#next"));
  assert.ok(await page.isDisabled("#go-data"));
  await page.check("#q-employed-no", { force: true });
  assert.match(await text(page, "#verdict"), /הכלי הזה לא מתאים/);
});

test("no tax withheld, no refund, tax due: never shown as a refund", async (t) => {
  const page = await open(t);
  await toData(page);
  await job(page, 2025, 0, "50000", "0");
  assert.match(await text(page, "#result"), /לא ירד לכם מס/);
  assert.ok(await page.isDisabled("#next"));
  await job(page, 2025, 0, "100000", "4000");
  assert.match(await text(page, "#result"), /מס משוער להשלמה[\s\S]*אל תגישו בקשה/);
  assert.ok(await page.isDisabled("#next"));
  await page.click("#go-docs");
  assert.match(await text(page), /ל-2025 אין החזר, לכן אין מה להגיש/);
});

test("tax withheld exactly right: says so, and offers to check for a missing credit", async (t) => {
  const page = await open(t);
  await toData(page);
  await job(page, 2025, 0, "120000", "6901");
  assert.match(await text(page, "#result"), /לא נמצא החזר ל-2025[\s\S]*תואם/);
  assert.match(await text(page, "#nextHint"), /אין מה להגיש/);
  await page.click("text=לבדוק אם חסר זיכוי");
  assert.ok(await page.isVisible("#f-extras-children"));
});

test("impossible figures: marked field, no amount", async (t) => {
  const page = await open(t);
  await toData(page);
  await job(page, 2025, 0, "abc", "5000");
  assert.equal(await page.getAttribute("#f-years-2025-jobs-0-salary", "aria-invalid"), "true");
  assert.equal(await page.locator("#result .amount").count(), 0);
  await job(page, 2025, 0, "5000", "100000");
  assert.match(await text(page, "#result"), /גבוהים מהשכר/);
  await job(page, 2025, 0, "10000", "500");
  assert.match(await text(page, "#result"), /ולא חודשי/);
});

test("closed year: no entry, no refund counted", async (t) => {
  const page = await open(t, { date: "2027-01-01T10:00:00" });
  await toData(page);
  await page.click("#part-2020");
  assert.match(await text(page), /המועד לבקש החזר על 2020 עבר/);
  assert.ok(await page.isHidden("#urgent"));
});
test("the deadline notice counts down to the last day", async (t) => {
  const page = await open(t, { date: "2026-12-31T23:00:00" });
  assert.match(await text(page, "#urgent"), /היום הוא היום האחרון לבקש החזר על 2020/);
});

test("the year summary prints alone, on one page", async (t) => {
  const page = await open(t);
  await page.click(".menu summary");
  await page.click("#demo");
  await page.click("#go-file");
  await page.emulateMedia({ media: "print" });
  assert.ok(await page.isVisible("#sheet"));
  for (const hidden of ["#summary", "#steps", "footer", "#print"]) assert.ok(await page.isHidden(hidden), hidden);
  const pdf = (await page.pdf({ format: "A4" })).toString("latin1");
  assert.equal(pdf.match(/\/Type\s*\/Page[^s]/g).length, 1);
});

test("feedback carries the words and the step, never the figures", async (t) => {
  const page = await open(t);
  await toData(page);
  await job(page, 2025, 0, "123456", "6543");
  await page.fill("#talk", "לא הבנתי את הפנסיה & עוד");
  for (const id of ["#talkApp", "#talkGit"]) {
    const url = new URL(await page.getAttribute(id, "href"));
    const body = url.searchParams.get("text") ?? url.searchParams.get("body");
    assert.match(body, /הייתי בשלב: נתונים[\s\S]*לא הבנתי את הפנסיה & עוד/);
    assert.doesNotMatch(body, /123|654/);
  }
});

test("save, open, remember, wipe", async (t) => {
  const page = await open(t);
  await toData(page);
  await job(page, 2025, 0, "100000", "6000");
  assert.equal(await page.evaluate(() => localStorage.length), 0, "nothing is stored unless asked");
  await page.click(".menu summary");
  const [download] = await Promise.all([page.waitForEvent("download"), page.click("#save")]);
  const file = path.join(os.tmpdir(), "kama-e2e.json");
  await download.saveAs(file);
  await page.click(".menu summary");
  await page.check("#remember");
  await page.reload();
  await page.click("#go-data");
  await page.click("#part-2025");
  assert.equal(await amount(page), 1899);
  await page.click(".menu summary");
  await page.click("#wipe");
  assert.equal(await page.evaluate(() => localStorage.length), 1, "the first press only asks");
  await page.click("#wipe");
  assert.equal(await page.evaluate(() => localStorage.length), 0);
  assert.ok(await page.isDisabled("#go-data"));
  await page.setInputFiles("#file", file);
  await page.waitForSelector("#part-2025");
  await page.click("#part-2025");
  assert.equal(await amount(page), 1899);
});
test("a file saved in version 2 keeps its figures", async (t) => {
  const page = await open(t);
  const old = { profile: { sex: "m", children: [{ born: "2022", disabled: false }], allowance: "no" }, years: { 2025: { jobs: [{ salary: "150000", taxPaid: "12000", pension: "" }], donations: "1000" } }, done: {}, filed: {}, checks: {} };
  await page.setInputFiles("#file", { name: "v2.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(old)) });
  await page.waitForFunction(() => document.getElementById("status").textContent.includes("נפתח"));
  await toData(page);
  await page.click("#part-2025");
  assert.equal(await amount(page), 9656);
});
test("a damaged or hostile file cannot break or inject into the page", async (t) => {
  const page = await open(t);
  const send = (body) => page.setInputFiles("#file", { name: "x.json", mimeType: "application/json", buffer: Buffer.from(body) });
  for (const body of ["not json", "null", "[]", "{}"]) {
    await send(body);
    await page.waitForFunction(() => document.getElementById("status").textContent.includes("אי אפשר לפתוח"));
  }
  const answers = Object.fromEntries(IDS.map((id) => [id, id === "employed" ? "yes" : "no"]));
  await send(JSON.stringify({ answers, profile: 5, years: { 2025: { jobs: [null, { salary: "<img src=x onerror=alert(1)>" }] } }, docs: { "__proto__": "got", "x<b>": "got" },
    track: { 2025: { status: "filed", date: "bad", notes: [{ date: "2026-01-01", text: "<b>hi</b>" }] } } }));
  await page.waitForSelector("#go-track:not([disabled])");
  await page.click("#go-track");
  assert.match(await text(page, ".log"), /<b>hi<\/b>/);
  assert.equal(await page.locator("#screen img").count(), 0);
});

test("going back keeps the figures, the demo is marked and never stored", async (t) => {
  const page = await open(t);
  await page.click(".menu summary");
  await page.check("#remember");
  await page.click("#demo");
  assert.ok(await page.isVisible("#demoNote"));
  assert.doesNotMatch(await page.evaluate(() => localStorage.getItem("kama-magia-li") ?? ""), /204000/);
  for (const id of ["docs", "file", "track", "fit"]) await page.click(`#go-${id}`);
  await page.click("#go-data");
  assert.equal(await page.inputValue("#f-years-2025-jobs-0-salary"), "120000");
  await page.click("#endDemo");
  assert.ok(await page.isHidden("#demoNote"));
});

test("keyboard: the first question can be answered and focus moves with the step", async (t) => {
  const page = await open(t);
  await page.focus("#q-employed-yes");
  await page.keyboard.press("Space");
  assert.ok(await page.isChecked("#q-employed-yes"));
  assert.equal(await page.evaluate(() => document.activeElement.id), "q-employed-yes");
  await fit(page);
  await page.focus("#next");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1");
});

for (const width of [360, 1200]) {
  test(`accessibility and layout at ${width}px, every step`, async (t) => {
    const page = await open(t, { width });
    const check = async (name) => {
      const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(wide <= 0, `${name} is ${wide}px too wide`);
      await page.evaluate(AXE);
      const found = await page.evaluate(() => axe.run({ runOnly: ["wcag2a", "wcag2aa", "wcag21aa", "best-practice"] }));
      assert.deepEqual(found.violations.map((v) => `${name}: ${v.id} ${v.nodes[0].html.slice(0, 120)}`), []);
      assert.doesNotMatch(await text(page, "body"), /undefined|null|NaN|\[object/);
    };
    await check("fit");
    await page.click(".menu summary");
    await page.click("#demo");
    await check("year");
    await page.click("#part-me");
    await check("me");
    for (const id of ["docs", "file", "track"]) { await page.click(`#go-${id}`); await check(id); }
  });
}
