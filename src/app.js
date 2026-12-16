// State, the fit check and the figures. The later steps are in guide.js.
const YEARS = [2025, 2024, 2023, 2022, 2021, 2020];
const $ = (id) => document.getElementById(id);
const today = new Date();

const CREDIT_NAMES = {
  resident: "תושבות בישראל", children: "ילדים", parent: "הורה פרוד או יחיד", disabled: "ילד עם מוגבלות",
  immigrant: "עלייה לישראל", service: "שירות צבאי או לאומי", ba: "תואר ראשון", ma: "תואר שני",
  pension: "הפקדות לפנסיה", life: "ביטוח חיים", donations: "תרומות", area: "יישוב מזכה", care: "החזקת קרוב במוסד",
};
const ERRORS = {
  empty: "עוד לא הוזנו נתונים לשנה הזו.",
  invalid: "אחד הסכומים לא תקין. תקנו את השדה המסומן.",
  inconsistent: "המס והפנסיה גבוהים מהשכר. בדקו שלא החלפתם בין הסכומים.",
  high_income: "ההכנסה עוברת את הסף שמעליו חל מס נוסף. מעל הסף הזה חייבים בדוח שנתי מלא.",
  full_return: "לפי התשובות שלכם, לשנה הזו מגישים דוח מלא בטופס 1301. לכן אין כאן חישוב.",
  spouse_invalid: "אחד הסכומים של בן או בת הזוג לא תקין.",
  spouse_inconsistent: "אצל בן או בת הזוג המס והפנסיה גבוהים מהשכר. בדקו את הסכומים.",
  spouse_high_income: "ההכנסה של בן או בת הזוג עוברת את הסף שמחייב דוח שנתי מלא.",
};
const REASONS = {
  rent: "היתה הכנסה משכירות. המס עליה לא כלול כאן, והוא יכול להקטין את ההחזר.",
  market: "היו רווחים או הפסדים מהשקעות. הם לא כלולים כאן.",
  pensioner: "היתה הכנסה מפנסיה. הפטורים עליה לא כלולים כאן.",
  spouse: "חסרים הנתונים של בן או בת הזוג. הם יכולים להקטין או להגדיל את ההחזר.",
  no_tax: "לא הוזן מס שנוכה, למרות שהשכר לא נמוך. בדקו את שדה 042 בטופס 106.",
  tax_high: "המס שהוזן גבוה אפילו מהמס לפני זיכויים. זה קורה בעבודה שנייה בלי תיאום מס, אבל כדאי לוודא.",
  monthly: "הסכום נראה נמוך לשנה. ודאו שהזנתם סכום שנתי ולא חודשי.",
  degree: "נקודת הזיכוי על התואר ניתנת פעם אחת. ודאו שלא קיבלתם אותה כבר.",
  unreviewed: "החישוב כולל בן או בת זוג, הורה פרוד או ביטוח חיים. יועץ מס עוד לא בדק את החלקים האלה בכלי, אז כדאי לוודא אותם.",
  self_pension: "הפקדתם לפנסיה גם לבד. הזיכוי על כך לא כלול, והוא יכול להגדיל את ההחזר.",
};
const reasonText = (id) => id.startsWith("unsure_")
  ? `לא הייתם בטוחים בשאלה "${QUESTIONS.find((q) => q.id === id.slice(7)).text}" בררו לפני שמגישים.` : REASONS[id];
const LEVELS = { full: ["אומדן לפי כל הנתונים", "ok"], check: ["יש נתון לבדוק", "warn"], partial: ["חישוב חלקי", "warn"] };

// ---- state ----
const newJob = () => ({ salary: "", taxPaid: "", pension: "" });
const newYear = () => ({ jobs: [newJob()], months: "12", benefits: "", benefitsTax: "", donations: "", life: "", selfPension: "",
  care: "", areaRate: "", areaCap: "", spouse: { salary: "", taxPaid: "", pension: "", idle: false } });
const byYear = (make) => Object.fromEntries(YEARS.map((y) => [y, make()]));
const newState = () => ({
  demo: false,
  answers: Object.fromEntries(QUESTIONS.map((q) => [q.id, ""])),
  when: Object.fromEntries(QUESTIONS.map((q) => [q.id, byYear(() => false)])),
  profile: { sex: "", children: [], allowance: "", family: "together", sinceM: "", sinceY: "", arrivalM: "", arrivalY: "",
    dischargeM: "", dischargeY: "", servicePoints: "2", ba: "", ma: "", combat: false, spouseSex: "" },
  extras: { children: false, study: false, service: false, immigrant: false, donations: false, life: false, selfPension: false, area: false, care: false },
  years: byYear(newYear),
  docs: {}, // "106-2024": "got"
  track: byYear(() => ({ status: "none", date: "", ref: "", notes: [] })),
});
let state = newState();
let view = "fit";     // which of the five steps
let part = "me";      // inside step 2: "me" or a year
let current = 2025;   // the year shown in steps 4 and 5
let now = {};         // results of the last calculation, see compute()

// ---- small helpers ----
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key in el) el[key] = value; else el.setAttribute(key, value);
  }
  el.append(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}
const p = (text, cls = "") => h("p", { className: cls }, text);
const list = (items, tag = "ul") => h(tag, {}, items.map((t) => h("li", {}, t)));
const card = (...kids) => h("div", { className: "card" }, ...kids);
const outLink = (text, url, cls = "button") => h("a", { href: url, target: "_blank", rel: "noopener", className: cls }, text, h("span", { className: "sr" }, " (נפתח בחלון חדש)"));
let quiet;
const say = (text) => { // a short message, also read by screen readers
  clearTimeout(quiet);
  $("status").textContent = text;
  quiet = setTimeout(() => { $("status").textContent = ""; }, 6000);
};
const plain = (n) => Math.round(n).toLocaleString("en-US");
const points = (n) => (n === 1 ? "נקודה אחת" : `${n} נקודות`);
const shekel = (n) => "⁦" + plain(n) + "⁩ ש\"ח";
const number = (text) => {
  const clean = String(text).replace(/[,\s₪%]/g, "");
  return clean === "" ? 0 : /^\d+(\.\d+)?$/.test(clean) ? Number(clean) : NaN;
};
const holder = (path) => path.slice(0, -1).reduce((o, k) => o[k], state);
const idOf = (path) => "f-" + path.join("-");

// Binds a control to a place in the state. redraw: the change affects which fields are shown.
function bind(el, path, redraw) {
  const key = path[path.length - 1];
  const box = el.type === "checkbox";
  el.id = idOf(path);
  if (box) el.checked = holder(path)[key]; else el.value = holder(path)[key];
  el.addEventListener(el.tagName === "SELECT" || box ? "change" : "input", () => {
    holder(path)[key] = box ? el.checked : el.value;
    redraw ? draw() : refresh();
  });
  return el;
}
function field(text, path, hint, example) {
  const input = bind(h("input", { inputMode: "decimal", placeholder: example ?? "0", autocomplete: "off" }), path);
  const error = h("span", { className: "error", id: input.id + "-e" });
  const check = () => {
    const bad = Number.isNaN(number(input.value));
    input.setAttribute("aria-invalid", String(bad));
    error.textContent = bad ? "כאן צריך מספר בלבד, למשל 120,000." : "";
  };
  input.setAttribute("aria-describedby", `${input.id}-h ${input.id}-e`);
  input.addEventListener("input", check);
  check();
  return h("div", { className: "field" }, h("label", { htmlFor: input.id }, text), input,
    h("span", { className: "hint", id: input.id + "-h" }, hint ?? ""), error);
}
function select(text, path, options, { redraw, hint, hideLabel } = {}) {
  const el = bind(h("select", {}, options.map(([value, label]) => h("option", { value }, label))), path, redraw);
  return h("div", { className: "field" }, h("label", { htmlFor: el.id, className: hideLabel ? "sr" : "" }, text), el, hint ? h("span", { className: "hint" }, hint) : null);
}
const check = (text, path, redraw) => h("label", { className: "check" }, bind(h("input", { type: "checkbox" }), path, redraw), h("span", {}, text));
const span = (from, to) => Array.from({ length: from - to + 1 }, (_, i) => [String(from - i), String(from - i)]);
const MONTHS = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const monthYear = (text, key, from, to) => h("fieldset", { className: "pair" }, h("legend", {}, text),
  select("חודש", ["profile", key + "M"], [["", "חודש"], ...MONTHS.map((m, i) => [String(i + 1), m])], { hideLabel: true }),
  select("שנה", ["profile", key + "Y"], [["", "שנה"], ...span(from, to)], { hideLabel: true }));

// ---- from the form to the calculation ----
function compute() {
  const { profile: f, extras: x, answers } = state;
  const gate = evaluateGate(answers, state.when, YEARS);
  const date = (key) => f[key + "M"] && f[key + "Y"] ? f[key + "Y"] + "-" + f[key + "M"] : undefined;
  const separated = x.children && f.family !== "together" && date("since");
  const married = answers.spouse === "yes";
  const profile = {
    sex: f.sex, allowance: f.allowance === "yes", family: separated ? f.family : "together", since: separated || undefined,
    children: x.children ? f.children.filter((c) => c.born).map((c) => ({ born: Number(c.born), disabled: c.disabled })) : [],
    ba: x.study ? Number(f.ba) : 0, ma: x.study ? Number(f.ma) : 0, arrival: x.immigrant ? date("arrival") : undefined,
    discharge: x.service ? date("discharge") : undefined, servicePoints: Number(f.servicePoints),
    spouse: married ? { sex: f.spouseSex || (f.sex === "f" ? "m" : "f") } : undefined,
  };
  const read = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "boolean" ? v : number(v)]));
  const years = Object.fromEntries(YEARS.map((y) => {
    const s = state.years[y];
    const on = (flag, key) => (flag ? number(s[key]) : 0);
    return [y, { jobs: s.jobs.map(read), months: Number(s.months), benefits: on(answers.benefits === "yes", "benefits"),
      benefitsTax: on(answers.benefits === "yes", "benefitsTax"), donations: on(x.donations, "donations"), life: on(x.life, "life"),
      selfPension: on(x.selfPension, "selfPension"), care: on(x.care, "care"), areaRate: on(x.area, "areaRate"), areaCap: on(x.area, "areaCap"),
      spouse: married ? read(s.spouse) : undefined }];
  }));
  const results = analyze(profile, years, gate.blocked);
  const sure = Object.fromEntries(YEARS.map((y) => [y,
    certainty(y, { data: years[y], result: results[y], profile, partial: gate.partial[y] })]));
  const open = YEARS.filter((y) => daysToClaim(y, today) >= 0);
  const claim = open.filter((y) => !results[y].error && results[y].refund >= 1).reverse(); // oldest first
  const filled = YEARS.filter((y) => !results[y].error);
  now = { gate, profile, years, results, sure, open, claim, filled, married, total: claim.reduce((n, y) => n + results[y].refund, 0) };
}

// ---- step 1: fit ----
function fitScreen() {
  const ask = (q, i) => {
    const answer = state.answers[q.id];
    const name = "q-" + q.id;
    const set = (value) => { state.answers[q.id] = value; if (q.id === "jobs" && value === "yes") addSecondJob(); draw(); };
    const needYears = answer === "yes" && (q.kind === "stop" || q.kind === "partial");
    return h("fieldset", { className: "question" }, h("legend", {}, `${i + 1}. ${q.text}`), q.hint ? h("span", { className: "hint" }, q.hint) : null,
      h("div", { className: "choices" }, [["yes", "כן"], ["no", "לא"], ["unsure", "לא בטוח"]].filter(([v]) => v !== "unsure" || q.kind !== "must").map(([value, text]) =>
        h("label", {}, h("input", { type: "radio", name, id: `${name}-${value}`, value, checked: answer === value, onchange: () => set(value) }), h("span", {}, text)))),
      answer === "yes" && q.yes ? h("p", { className: "answer" }, q.yes) : null,
      answer === "unsure" ? h("p", { className: "answer" }, "אפשר להמשיך, אבל צריך לברר את זה לפני שמגישים. נזכיר לכם.") : null,
      needYears ? h("div", { className: "chips", role: "group", ariaLabel: "באילו שנים?" }, h("span", { className: "hint" }, "באילו שנים? אם לא תסמנו, נניח שבכולן."),
        [...YEARS].reverse().map((y) => h("label", {}, bind(h("input", { type: "checkbox" }), ["when", q.id, y], true), h("span", {}, String(y))))) : null);
  };
  return [h("h1", { tabIndex: -1 }, "האם אפשר להגיש בקשה להחזר מס לבד?"),
    p("עונים על כמה שאלות קצרות. בסוף תדעו אם הטופס הקצר, טופס 135, מתאים לכם. אם יש החזר וכמה, נבדוק רק בשלב הבא.", "lead"),
    ...QUESTIONS.map(ask), h("div", { id: "verdict", role: "status" }, verdict())];
}
function verdict() {
  const { gate } = now;
  const why = [...new Set(Object.values(gate.blocked).flat())].map((id) => QUESTIONS.find((q) => q.id === id).yes);
  const blockedYears = Object.keys(gate.blocked).join(", ");
  const full = [outLink("לדוח השנתי, טופס 1301", LINKS.form1301), " ", outLink("למדריך של רשות המסים", LINKS.guide)];
  if (gate.status === "no_salary") return h("div", { className: "note stop" }, h("h2", {}, "הכלי הזה לא מתאים לכם"), p("הוא נבנה לשכירים בלבד. אם שילמתם מס על הכנסה אחרת, אפשר לברר ברשות המסים."), outLink("לתנאים של טופס 135", LINKS.form135));
  if (gate.status === "stop") return h("div", { className: "note stop" }, h("h2", {}, "הטופס הקצר לא מתאים לכם"), list(why),
    p("זה לא אומר שלא מגיע לכם החזר. זה אומר שמבקשים אותו בדוח השנתי המלא. אם זו הפעם הראשונה, כדאי להיעזר ביועץ מס או ברואה חשבון."), ...full);
  if (gate.status === "open") return h("div", { className: "note" }, gate.open.length === 1 ? "נשארה שאלה אחת." : `נשארו ${gate.open.length} שאלות.`);
  return h("div", { className: "note ok" }, h("h2", {}, gate.status === "some" ? `הטופס הקצר מתאים לשנים ${[...gate.left].reverse().join(", ")}` : "לפי התשובות, הטופס הקצר מתאים לכם"),
    p("עדיין לא ידוע אם מגיע לכם החזר. זה תלוי בנתונים של כל שנה."),
    gate.status === "some" ? h("div", {}, p(`לשנים ${blockedYears} צריך דוח מלא:`), list(why), ...full) : null,
    gate.unsure.length ? p("סימנתם \"לא בטוח\" בחלק מהשאלות. התוצאות יסומנו כחלקיות עד שתבררו.") : null);
}
function addSecondJob() {
  for (const y of YEARS) if (state.years[y].jobs.length === 1 && Object.values(state.years[y].jobs[0]).every((v) => v === "")) state.years[y].jobs.push(newJob());
}

// ---- step 2: figures ----
function dataScreen() {
  const tabs = h("div", { className: "tabs", role: "group", ariaLabel: "בחירת חלק" }, [["me", "עליכם"], ...YEARS.map((y) => [y, String(y)])].map(([id, text]) =>
    h("button", { id: "part-" + id, ariaPressed: String(part === id), onclick: () => { part = id; if (id !== "me") current = id; draw(); } }, text,
      id !== "me" && !now.results[id].error ? h("span", { className: "dot", title: "הוזנו נתונים" }, h("span", { className: "sr" }, " הוזנו נתונים")) : null)));
  return part === "me" ? [h("h1", { tabIndex: -1 }, "מה נכון לגביכם?"), p("הפרטים האלה קובעים את נקודות הזיכוי, כלומר כמה מס יורד לכם. ממלאים פעם אחת לכל השנים.", "lead"), tabs, ...meForm()]
    : [h("h1", { tabIndex: -1 }, `כמה הרווחתם ב-${part}, וכמה מס ירד?`), p("מעתיקים מטופס 106. אפשר למלא רק את השנים שיש לכם.", "lead"), tabs, ...yearForm(part)];
}
function meForm() {
  const f = state.profile, x = state.extras;
  const extra = (id, text, ...kids) => h("div", { className: "extra" }, check(text, ["extras", id], true), x[id] && kids.length ? h("div", { className: "inner" }, kids) : null);
  const kids = f.children.map((c, i) => h("div", { className: "row" }, select(`ילד ${i + 1}: שנת לידה`, ["profile", "children", i, "born"], [["", "בחירה"], ...span(2025, 1960)]),
    check("ילד עם מוגבלות, לפי הכללים של רשות המסים", ["profile", "children", i, "disabled"]),
    h("button", { className: "link", ariaLabel: `הסרת ילד ${i + 1}`, onclick: () => { f.children.splice(i, 1); draw(); } }, "הסרה")));
  return [card(h("div", { className: "grid" },
    select("מין, לפי הרישום במשרד הפנים", ["profile", "sex"], [["", "בחירה"], ["m", "גבר"], ["f", "אישה"]], { hint: "נשים מקבלות חצי נקודה נוספת." }),
    now.married ? select("מין בן או בת הזוג", ["profile", "spouseSex"], [["", "בחירה"], ["m", "גבר"], ["f", "אישה"]]) : null)),
  h("h2", {}, "סמנו כל מה שנכון לפחות באחת השנים"),
  card(
    extra("children", "יש לנו ילדים", ...kids, h("button", { id: "add-child", onclick: () => { f.children.push({ born: "", disabled: false }); draw(); } }, f.children.length ? "הוספת ילד" : "הוספת ילד ראשון"),
      h("div", { className: "grid" }, select("מי מקבל את קצבת הילדים?", ["profile", "allowance"], [["", "בחירה"], ["yes", "אני"], ["no", "ההורה השני"]], { hint: "בדרך כלל האם." }),
        select("מצב ההורים", ["profile", "family"], [["together", "חיים יחד"], ["with_me", "פרודים, הילדים גרים איתי"], ["away", "פרודים, הילדים לא גרים איתי ואני משתתף בכלכלתם"], ["sole", "ההורה השני נפטר או לא רשום"]], { redraw: true }),
        f.family === "together" ? null : monthYear("ממתי?", "since", 2025, 1990))),
    extra("study", "סיימתי תואר ראשון או שני", h("div", { className: "grid" },
      select("שנת סיום תואר ראשון", ["profile", "ba"], [["", "אין"], ...span(2025, 2018)]), select("שנת סיום תואר שני", ["profile", "ma"], [["", "אין"], ...span(2025, 2018)])),
      p("מי שסיים עד 2022 מקבל את הזיכוי לשנה אחת. אם כבר ניצלתם אותו, אל תסמנו.", "hint")),
    extra("service", "השתחררתי מצה\"ל או סיימתי שירות לאומי, או ששירתתי כלוחם במילואים", h("div", { className: "grid" }, monthYear("מועד סיום השירות הסדיר", "discharge", 2025, 2016),
      select("כמה זמן שירתתם?", ["profile", "servicePoints"], [["2", "שירות מלא"], ["1", "פחות, אבל שנה לפחות"]], { hint: "מלא: 23 חודשים לגבר, 22 לאישה, 24 בשירות לאומי." })),
      check("שירתתי כלוחם במילואים 30 ימים או יותר ב-2025", ["profile", "combat"])),
    extra("immigrant", "עליתי לישראל מאז 2016", monthYear("מועד העלייה", "arrival", 2025, 2016), p("שירות סדיר, לימודים ושהות ארוכה בחו\"ל יכולים לשנות את התקופה. הכלי לא מחשב את השינוי.", "hint")),
    extra("donations", "תרמתי לעמותות"), extra("life", "אני משלם על ביטוח חיים, למשל למשכנתה"), extra("selfPension", "הפקדתי לפנסיה לבד, לא דרך המשכורת"),
    extra("area", "גרתי ביישוב שמזכה בהנחה במס"), extra("care", "שילמתי על מוסד לקרוב משפחה עם מוגבלות קשה"))];
}
function yearForm(y) {
  const base = ["years", y], data = state.years[y], x = state.extras;
  if (now.gate.blocked[y]) return [h("div", { className: "note stop" }, p(ERRORS.full_return), outLink("לדוח השנתי, טופס 1301", LINKS.form1301))];
  if (daysToClaim(y, today) < 0) return [h("div", { className: "note stop" }, `המועד לבקש החזר על ${y} עבר.`)];
  const jobs = data.jobs.map((_, i) => card(h("div", { className: "head" }, h("h2", {}, data.jobs.length > 1 ? `מעסיק ${i + 1}` : "המעסיק"),
    data.jobs.length > 1 ? h("button", { className: "link", ariaLabel: `הסרת מעסיק ${i + 1}`, onclick: () => { data.jobs.splice(i, 1); draw(); } }, "הסרה") : null),
  h("div", { className: "grid" }, field("כמה הרווחתם ברוטו בשנה?", [...base, "jobs", i, "salary"], "טופס 106, שדה 158 או 172.", "120,000"),
    field("כמה מס הכנסה ירד?", [...base, "jobs", i, "taxPaid"], "שדה 042. לא ביטוח לאומי ולא מס בריאות.", "9,500"),
    field("כמה ירד לכם לפנסיה?", [...base, "jobs", i, "pension"], "שדה 086/045, הפקדות העובד. לא החלק של המעסיק.", "7,200"))));
  const more = [];
  if (state.answers.benefits === "yes") more.push(field("תשלומים מביטוח לאומי", [...base, "benefits"], "אבטלה, לידה, פגיעה, ומילואים שלא מופיעים בטופס 106. בלי מענק לידה."), field("מס שירד מהתשלומים", [...base, "benefitsTax"], "מופיע באישור השנתי."));
  if (x.donations) more.push(field("תרומות עם קבלה לפי סעיף 46", [...base, "donations"], `נספרות רק מעל ${RULES[y].donationAbove} ש"ח בשנה.`));
  if (x.life) more.push(field("תשלום על ביטוח חיים", [...base, "life"], "בלי ביטוח מבנה ובלי ביטוח בריאות."));
  if (x.selfPension) more.push(field("הפקדה עצמאית לפנסיה", [...base, "selfPension"], "לא נכנסת לחישוב. נזכיר לצרף אישור."));
  if (x.area) more.push(field("אחוז ההנחה ביישוב", [...base, "areaRate"], "לפי הרשימה הרשמית של אותה שנה. גרתם חלק מהשנה? הזינו אחוז יחסי."), field("תקרת ההכנסה להנחה", [...base, "areaCap"], "מופיעה ליד שם היישוב ברשימה."));
  if (x.care) more.push(field("תשלום למוסד", [...base, "care"], "הסכום השנתי ששילמתם בעצמכם."));
  const spouse = now.married ? card(h("h2", {}, "בן או בת הזוג"), check("לא היתה לו או לה הכנסה בשנה הזו", [...base, "spouse", "idle"], true),
    data.spouse.idle ? null : h("div", { className: "grid" }, field("ברוטו שנתי, מכל המעסיקים", [...base, "spouse", "salary"], "חיבור של שדה 158 או 172 מכל טופסי 106."),
      field("מס הכנסה שירד", [...base, "spouse", "taxPaid"], "שדה 042."), field("הפקדת עובד לפנסיה", [...base, "spouse", "pension"], "שדה 086/045.")),
    p("אצל בן או בת הזוג נספרות רק נקודות בסיס ונקודות על ילדים. תארים, תרומות וכדומה לא כלולים.", "hint")) : null;
  return [h("details", { className: "help" }, h("summary", {}, "איפה משיגים טופס 106?"), h("div", {}, list(DOCS[0].how), outLink("לאזור האישי ברשות המסים", LINKS.area))),
    h("div", { className: "split" }, h("div", {}, ...jobs, h("button", { id: "add-job", onclick: () => { data.jobs.push(newJob()); draw(); } }, "הוספת מעסיק"),
      card(select("כמה חודשים עבדתם השנה?", [...base, "months"], span(12, 1), { hint: "עוזר לבדוק את הסכומים. נקודות הזיכוי ניתנות לכל השנה." }), more.length ? h("div", { className: "grid" }, more) : null), spouse),
    h("div", { id: "result", className: "card result", role: "region", ariaLabel: `תוצאה לשנת ${y}` }, resultCard(y)))];
}
function resultCard(y) {
  const r = now.results[y], sure = now.sure[y];
  if (r.error) return h("div", {}, h("h2", {}, `התוצאה ל-${y}`), p(ERRORS[r.error]));
  if (!state.profile.sex) return h("div", {}, h("h2", {}, `התוצאה ל-${y}`), p("חסר פרט אחד: המין לפי הרישום. בלעדיו אי אפשר לחשב את נקודות הזיכוי."), h("button", { onclick: () => { part = "me"; draw(); } }, "להשלמת הפרט"));
  const back = r.refund >= 1, due = r.refund <= -1;
  const line = (text, value, cls = "") => [h("dt", { className: cls }, text), h("dd", { className: cls }, value)];
  const table = (x, name) => h("dl", {}, name ? line(name, "", "sum") : null, line("מס לפני זיכויים", shekel(x.beforeCredits)),
    x.credits.map((c) => line(CREDIT_NAMES[c.id] + (c.points ? ` (${points(c.points)})` : ""), shekel(-c.value))),
    x.unused >= 1 ? line("זיכוי שלא נוצל", shekel(x.unused)) : null, line("המס שהייתם צריכים לשלם", shekel(x.taxOwed), "sum"), line("המס שירד בפועל", shekel(x.taxPaid)));
  return h("div", {}, h("h2", {}, back ? `החזר משוער ל-${y}` : due ? `מס משוער להשלמה ל-${y}` : `לא נמצא החזר ל-${y}`),
    h("div", { className: "amount " + (back ? "good" : due ? "bad" : "") }, shekel(Math.abs(r.refund))), badge(sure.level),
    sure.reasons.length ? list(sure.reasons.map(reasonText)) : null,
    r.taxPaid === 0 ? p("לא ירד לכם מס, ולכן אין מה להחזיר.") : null,
    !back && !due && r.taxPaid > 0 ? h("div", {}, p("המס שירד לכם תואם למס שהייתם צריכים לשלם. אין מה להגיש לשנה הזו, אלא אם חסר כאן זיכוי שמגיע לכם."),
      h("button", { onclick: () => { part = "me"; go("data"); } }, "לבדוק אם חסר זיכוי")) : null,
    due ? p("אל תגישו בקשה לשנה הזו לפני שהבנתם למה חסר מס. ההגשה יכולה להסתיים בדרישת תשלום.") : null,
    h("details", { open: true }, h("summary", {}, "איך הגענו לסכום"), table(r, r.spouse ? "שלכם" : ""), r.spouse ? table(r.spouse, "של בן או בת הזוג") : null),
    p("אומדן, לא כולל הצמדה וריבית. הסכום הסופי נקבע ברשות המסים.", "hint"));
}
const badge = (level) => LEVELS[level] ? h("span", { className: "badge " + LEVELS[level][1] }, LEVELS[level][0]) : null;

// ---- frame around the steps ----
const VIEWS = [["fit", "התאמה"], ["data", "נתונים"], ["docs", "מסמכים"], ["file", "הגשה"], ["track", "מעקב"]];
const SCREENS = { fit: fitScreen, data: dataScreen, docs: () => docsScreen(), file: () => fileScreen(), track: () => trackScreen() };
const canGo = (id) => id === "fit" || ["go", "some"].includes(now.gate.status);
const at = () => VIEWS.findIndex(([id]) => id === view);

function drawFrame() {
  const i = at();
  $("steps").replaceChildren(h("div", { className: "bar" }, VIEWS.map(([id, text], n) => {
    const b = h("button", { id: "go-" + id, className: n < i ? "past" : "", disabled: !canGo(id), onclick: () => go(id) }, h("b", {}, String(n + 1)), h("span", {}, text));
    if (id === view) b.setAttribute("aria-current", "step");
    return b;
  })));
  $("demoNote").hidden = !state.demo;
  const year = [...YEARS].reverse().find((y) => daysToClaim(y, today) >= 0);
  const days = year ? daysToClaim(year, today) : Infinity;
  $("urgent").hidden = days > 120;
  if (days <= 120) $("urgent").textContent = `${days === 0 ? "היום הוא היום האחרון" : days === 1 ? "נשאר יום אחד" : `נשארו ${days} ימים`} לבקש החזר על ${year}. המועד האחרון הוא 31.12.${year + 6}.`;
  drawSummary();
  drawTurn();
}
function drawSummary() {
  const { filled, claim, results, sure, total } = now;
  $("summary").hidden = !["data", "file"].includes(view) || !filled.length || !state.profile.sex;
  if ($("summary").hidden) return;
  const partial = claim.some((y) => sure[y].level === "partial");
  const due = now.open.filter((y) => !results[y].error && results[y].refund <= -1).reverse();
  const top = Math.max(1, ...YEARS.map((y) => Math.abs(results[y].refund || 0)));
  $("summary").replaceChildren(h("div", {}, h("div", {}, partial ? "סך ההחזר המשוער, חישוב חלקי" : "סך ההחזר המשוער"), h("div", { className: "big" }, shekel(total)),
    p(claim.length ? `מ-${claim.length === 1 ? "שנה אחת" : claim.length + " שנים"}. אומדן בלבד.` : "לא נמצא החזר בשנים שמילאתם."),
    due.length ? p(`ב-${due.join(", ")} יצא מס להשלמה. הוא לא מקוזז כאן.`) : null),
  h("div", { className: "bars" }, [...YEARS].reverse().map((y) => {
    const { error, refund } = results[y];
    const bar = h("i"); bar.style.height = error ? "2px" : Math.max(2, (Math.abs(refund) / top) * 64) + "px";
    const text = error ? "–" : refund <= -1 ? "חוב " + plain(-refund) : plain(refund);
    return h("button", { id: "bar-" + y, className: error ? "none" : refund <= -1 ? "due" : "", ariaLabel: `${y}: ${error ? "אין נתונים" : text}`, onclick: () => { part = y; current = y; go("data"); } }, h("b", {}, text), bar, h("span", {}, String(y)));
  })));
}
function drawTurn() {
  const i = at(), { gate, claim, filled } = now;
  $("prev").hidden = i === 0;
  const inMe = view === "data" && part === "me";
  const texts = { fit: "להזנת הנתונים", data: inMe ? "להזנת השכר" : "למסמכים", docs: "להכנת ההגשה", file: "למעקב אחרי ההגשה" };
  const hints = {
    fit: !canGo("data") ? (gate.status === "open" ? "עונים על כל השאלות כדי להמשיך." : "") : "",
    data: inMe ? "" : claim.length ? "אפשר למלא עוד שנים, או להמשיך למסמכים." : filled.length ? "אין החזר בשנים שמילאתם, ולכן אין מה להגיש. נסו שנה אחרת." : "ממלאים לפחות שנה אחת כדי להמשיך.",
  };
  $("next").hidden = i === VIEWS.length - 1 || (view === "fit" && !canGo("data") && gate.status !== "open");
  $("next").textContent = texts[view] ?? "";
  $("next").disabled = (view === "fit" && !canGo("data")) || (view === "data" && !inMe && !claim.length);
  $("nextHint").textContent = hints[view] ?? "";
}

// draw(): rebuild the screen. refresh(): only the results, so typing is not interrupted.
function draw() {
  compute();
  if (!canGo(view)) view = "fit";
  const focus = document.activeElement?.id;
  const open = new Set([...$("screen").querySelectorAll("details[open]")].map((d) => d.id).filter(Boolean));
  $("screen").replaceChildren(h("div", { className: "stack" }, SCREENS[view]()));
  for (const d of $("screen").querySelectorAll("details[id]")) if (open.has(d.id)) d.open = true;
  drawFrame();
  if (focus && document.activeElement?.id !== focus) $(focus)?.focus({ preventScroll: true });
  remember();
}
function refresh() {
  compute();
  if ($("result")) $("result").replaceChildren(resultCard(part));
  if ($("verdict")) $("verdict").replaceChildren(verdict());
  drawFrame();
  remember();
}
function go(id) {
  view = id;
  draw();
  if (view !== id) return;
  window.scrollTo(0, 0);
  $("screen").querySelector("h1")?.focus({ preventScroll: true });
}
$("next").onclick = () => {
  if (view === "data" && part === "me") { part = now.gate.left.includes(current) ? current : now.gate.left[0]; return go("data"); }
  go(VIEWS[at() + 1][0]);
};
$("prev").onclick = () => {
  if (view === "data" && part !== "me") { part = "me"; return go("data"); }
  go(VIEWS[at() - 1][0]);
};
