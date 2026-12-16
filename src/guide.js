// Steps 3 to 5, saving and start-up.
const dateText = (d) => d.toLocaleDateString("he-IL", { day: "numeric", month: "long", year: "numeric" });
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const parseDay = (text) => { const [y, m, d] = text.split("-").map(Number); return new Date(y, m - 1, d); };
const localDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shortDay = (d) => `${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`;

function calendarLink(title, day) {
  const stamp = (d) => localDay(d).replaceAll("-", "");
  const q = new URLSearchParams({ action: "TEMPLATE", text: title, dates: stamp(day) + "/" + stamp(addDays(day, 1)) });
  return outLink(`תזכורת ביומן גוגל ל-${shortDay(day)}`, "https://calendar.google.com/calendar/render?" + q, "plain");
}
function copyBox(text, name) {
  const area = h("textarea", { value: text, readOnly: true, rows: text.split("\n").length + 1, ariaLabel: name });
  return h("div", { className: "copy" }, area, h("button", { onclick: async () => {
    try { await navigator.clipboard.writeText(text); say("הטקסט הועתק."); }
    catch { area.focus(); area.select(); say("הטקסט מסומן. אפשר להעתיק אותו עכשיו."); }
  } }, "העתקת הטקסט"));
}
const fold = (id, title, ...kids) => h("details", { id, className: "fold" }, h("summary", {}, title), h("div", {}, ...kids));
const yearTabs = (years, after) => years.length > 1 ? h("div", { className: "tabs", role: "group", ariaLabel: "בחירת שנה" }, years.map((y) =>
  h("button", { id: "year-" + y, ariaPressed: String(y === current), onclick: () => { current = y; draw(); } }, String(y), after?.(y)))) : null;

// ---- step 3: documents ----
const docKey = (d, y) => `${d.id}-${d.once ? "all" : y}`;
const docState = (d, y) => state.docs[docKey(d, y)] ?? "missing";
const docsFor = (y) => DOCS.filter((d) => d.when({ result: now.results[y], data: now.years[y], partial: now.sure[y].reasons, spouse: now.married }));
const docReady = (d, y) => ["got", "na"].includes(docState(d, y));
const missingDocs = (y) => docsFor(y).filter((d) => !docReady(d, y));
function noClaim(title) {
  const checked = now.filled.filter((y) => now.results[y].refund < 1).reverse();
  return [h("h1", { tabIndex: -1 }, title), h("div", { className: "note" },
    h("h2", {}, checked.length ? `ל-${checked.join(", ")} אין החזר, לכן אין מה להגיש` : "קודם בודקים אם יש החזר"),
    p(checked.length ? "זו לא תקלה. השלב הזה נפתח רק לשנה שיש בה החזר. נסו שנה אחרת, במיוחד שנה שבה החלפתם עבודה או עבדתם רק חלק מהזמן." : "ממלאים את הנתונים של שנה אחת לפחות. אם יימצא החזר, תופיע כאן תוכנית אישית."),
    h("button", { onclick: () => go("data") }, checked.length ? "לבדיקת שנה אחרת" : "להזנת נתונים"))];
}

function docsScreen() {
  const { claim } = now;
  if (!claim.length) return noClaim("אילו מסמכים צריך?");
  const needed = DOCS.map((d) => [d, claim.filter((y) => docsFor(y).includes(d))]).filter(([, ys]) => ys.length);
  const rows = needed.flatMap(([d, ys]) => (d.once ? [[d, ys[0]]] : ys.map((y) => [d, y])));
  const ready = rows.filter(([d, y]) => docReady(d, y)).length;
  const meter = h("i"); meter.style.width = (ready / rows.length) * 100 + "%";
  const empty = now.open.filter((y) => now.results[y].error === "empty").reverse();
  return [h("h1", { tabIndex: -1 }, "אילו מסמכים חסרים לכם?"), p("הרשימה נבנתה מהתשובות שלכם. מסמנים כל מסמך שהשגתם.", "lead"),
    card(h("b", { id: "docCount" }, ready === rows.length ? "כל המסמכים מוכנים." : `${ready} מתוך ${rows.length} מוכנים`), h("div", { className: "meter", role: "img", ariaLabel: `${ready} מתוך ${rows.length} מסמכים מוכנים` }, meter)),
    empty.length ? h("div", { className: "note" }, `לא מילאתם את ${empty.join(", ")}. אולי יש החזר גם שם.`) : null,
    ...needed.map(([d, ys]) => {
      const left = ys.filter((y) => !docReady(d, y));
      const set = (y, value) => { state.docs[docKey(d, y)] = value; draw(); };
      const pick = (y, text) => {
        const id = `doc-${docKey(d, y)}`;
        const el = h("select", { id, className: docReady(d, y) ? "done" : "", onchange: (e) => set(y, e.target.value) }, DOC_STATUS.filter(([v]) => v !== "na" || !d.must).map(([value, label]) => h("option", { value }, label)));
        el.value = docState(d, y);
        return h("div", { className: "docyear" }, h("label", { htmlFor: id }, text), el);
      };
      return h("article", { className: "card doc" }, h("div", {}, h("div", { className: "head" }, h("h2", {}, d.title), h("span", { className: "badge " + (d.must ? "must" : "") }, d.must ? "חובה" : "לפי המקרה שלכם")),
        p(d.why), fold("how-" + d.id, "איך משיגים", list(d.how), d.link ? outLink(d.link[0], LINKS[d.link[1]]) : null,
          d.message && left.length ? h("div", {}, h("h3", {}, "הודעה מוכנה למעסיק קודם"), copyBox(d.message(left.join(", ")), "הודעה למעסיק")) : null)),
      h("div", {}, d.once ? pick(ys[0], "לכל השנים") : ys.map((y) => pick(y, String(y))),
        !d.once && left.length > 1 ? h("button", { className: "link green", ariaLabel: `${d.title}: סימון כל השנים כהתקבל`, onclick: () => { for (const y of left) state.docs[docKey(d, y)] = "got"; draw(); } }, "הכול התקבל") : null));
    })];
}

// ---- step 4: filing ----
function sheetText(y) {
  const r = now.results[y], d = now.years[y];
  return [`סיכום לשנת ${y}`, ...d.jobs.map((j, i) => `מעסיק ${i + 1}: שכר ${plain(j.salary)}, מס ${plain(j.taxPaid)}, פנסיה ${plain(j.pension)}`),
    d.benefits ? `ביטוח לאומי: ${plain(d.benefits)}, מס ${plain(d.benefitsTax)}` : "",
    r.spouse ? `בן או בת הזוג: שכר ${plain(d.spouse.salary)}, מס ${plain(d.spouse.taxPaid)}, פנסיה ${plain(d.spouse.pension)}` : "",
    d.donations ? `תרומות: ${plain(d.donations)}` : "", d.life ? `ביטוח חיים: ${plain(d.life)}` : "", d.selfPension ? `הפקדה עצמאית לפנסיה: ${plain(d.selfPension)}` : "",
    ...r.credits.filter((c) => c.points).map((c) => `${CREDIT_NAMES[c.id]}: ${points(c.points)}`),
    `החזר משוער: ${plain(r.refund)} ש"ח (${LEVELS[now.sure[y].level][0]})`].filter(Boolean).join("\n");
}
function sheet(y) {
  const r = now.results[y], d = now.years[y];
  const row = (...cells) => h("tr", {}, cells.map((c, i) => h(i ? "td" : "th", i ? {} : { scope: "row" }, c)));
  return h("div", { id: "sheet", className: "card sheet" }, h("h2", {}, `סיכום לשנת ${y}`),
    h("table", {}, h("thead", {}, h("tr", {}, ["מקור", "שכר (158 או 172)", "מס (042)", "פנסיה"].map((t) => h("th", { scope: "col" }, t)))),
      h("tbody", {}, d.jobs.map((j, i) => row(`מעסיק ${i + 1}`, plain(j.salary), plain(j.taxPaid), plain(j.pension))),
        d.benefits ? row("ביטוח לאומי", plain(d.benefits), plain(d.benefitsTax), "–") : null,
        r.spouse ? row("בן או בת הזוג", plain(d.spouse.salary), plain(d.spouse.taxPaid), plain(d.spouse.pension)) : null)),
    h("div", { className: "grid two" }, h("div", {}, h("h3", {}, "זיכויים לבקש"), list([...r.credits.map((c) => CREDIT_NAMES[c.id] + (c.points ? `: ${points(c.points)}` : "")),
      ...(d.donations ? [`סכום התרומות: ${plain(d.donations)}`] : []), ...(d.life ? [`סכום ביטוח החיים: ${plain(d.life)}`] : []), ...(d.selfPension ? [`הפקדה עצמאית לפנסיה: ${plain(d.selfPension)}`] : [])])),
    h("div", {}, h("h3", {}, "מסמכים לצרף"), list(docsFor(y).filter((x) => docState(x, y) !== "na").map((x) => x.title + (docState(x, y) === "got" ? " – יש" : " – חסר"))))),
    h("p", {}, h("b", {}, `החזר משוער: ${shekel(r.refund)} `), badge(now.sure[y].level)),
    p(`המועד האחרון להגשה: ${dateText(lastDay(y))}. הסכום הוא אומדן, והוא לא נרשם בבקשה.`, "hint"));
}
function fileScreen() {
  const { claim, results, sure } = now;
  if (!claim.length) return noClaim("איך מגישים?");
  if (!claim.includes(current)) current = claim[0];
  const left = missingDocs(current), reasons = sure[current].reasons;
  const plan = h("ol", { className: "plan" }, claim.map((y) => {
    const n = missingDocs(y).length, last = lastDay(y);
    return h("li", {}, h("b", {}, String(y)), h("span", { className: "good" }, shekel(results[y].refund)),
      h("span", {}, state.track[y].status !== "none" ? "הוגש" : n ? (n === 1 ? "חסר מסמך אחד" : `חסרים ${n} מסמכים`) : "מוכן להגשה"), h("span", {}, "עד " + dateText(last)),
      state.track[y].status === "none" ? calendarLink(`להגיש בקשה להחזר מס על ${y}`, daysToClaim(y, today) > 45 ? addDays(last, -45) : addDays(today, 1)) : h("span"));
  }));
  const step = (title, ...kids) => h("li", {}, h("h3", {}, title), ...kids);
  return [h("h1", { tabIndex: -1 }, "איך מגישים את הבקשה?"), p("מגישים באתר של רשות המסים. אנחנו מכינים אתכם, אבל לא שולחים שום דבר במקומכם.", "lead"),
    card(h("h2", {}, "הסדר המומלץ"), plan, p("מתחילים מהשנה הישנה ביותר, כי היא הראשונה שנסגרת. לכל שנה מגישים בקשה נפרדת.", "hint")),
    h("h2", {}, `הכנה לשנת ${current}`), yearTabs(claim),
    left.length || reasons.length ? h("div", { className: "note warn" }, h("b", {}, "לפני שמגישים:"), list([...left.map((d) => `חסר: ${d.title}`), ...reasons.map(reasonText)])) : h("div", { className: "note ok" }, "כל המסמכים מוכנים, ואין נתון שסומן לבדיקה."),
    sheet(current),
    h("div", { className: "actions" }, h("button", { id: "print", hidden: Boolean(window.claude?.use), onclick: () => window.print() }, "הדפסה או שמירה כקובץ"),
      h("button", { onclick: () => saveFile(`sikum-${current}.txt`, sheetText(current)) }, "הורדה כטקסט")), fold("copy", "גרסה להעתקה", copyBox(sheetText(current), `סיכום לשנת ${current}`)),
    h("h2", {}, "ההגשה באתר רשות המסים"),
    h("ol", { className: "steps card" },
      step("משווים לסימולטור הרשמי", p("מזינים את אותם נתונים בסימולטור של רשות המסים. לא צריך להזדהות. אם התוצאה רחוקה מהאומדן שכאן, עוצרים ובודקים."), outLink("לסימולטור הרשמי", LINKS.simulator)),
      step("פותחים תיק להחזר מס", p("נכנסים למערכת ומזדהים. התיק נועד רק לקבלת בקשות להחזר. הוא לא הופך אתכם לעצמאים, והשירות חינם."), outLink("למערכת ההגשה", LINKS.apply)),
      step("עונים על שאלות ההתאמה", p("המערכת בודקת אם אתם עומדים בתנאים. עונים לפי אותה שנה.")),
      step("מעתיקים את הנתונים", p("משתמשים בסיכום שלמעלה, ובודקים כל מספר מול טופס 106."), now.married ? p("זוג נשוי שמגיש יחד רושם את ההכנסות של שניכם.") : null),
      step("מצרפים מסמכים ושולחים", p("מצרפים סריקות ברורות. לפני השליחה בודקים את מספר החשבון ואת הכתובת במרשם האוכלוסין, כי לשם נשלחת ההחלטה.")),
      step("שומרים הוכחה", p("שומרים את אישור השליחה, ורושמים בשלב הבא את התאריך ואת מספר האסמכתא."))),
    fold("paper", "לא מצליחים להגיש באינטרנט?", list(["מדפיסים את טופס 135 של אותה שנה וממלאים לפי ההסברים שבו.", "שולחים במערכת הפניות, או מגישים במשרד מס הכנסה.", "במשרד מביאים עותק נוסף ומבקשים עליו חותמת."]), outLink("לטפסים ולהסברים", LINKS.form135), " ", outLink("למערכת הפניות", LINKS.inquiry)),
    fold("pro", "מתי כדאי לפנות לבעל מקצוע?", list(["יצא מס להשלמה ולא ברור למה.", "היו פיצויים, אופציות, מכירת נכס, עסק או הכנסה מחו\"ל.", "קיבלתם דרישת תשלום או החלטה שאתם לא מבינים."]))];
}

// ---- step 5: follow-up ----
const TRACK = [
  ["none", "טרם הוגש", "מגישים לפי השלב הקודם, ואז חוזרים לכאן."],
  ["filed", "הוגש", "שומרים את אישור ההגשה. אם אין תשובה, בודקים באזור האישי."],
  ["docs", "ממתין למסמכים", "שולחים רק את מה שביקשו, עם מספר האסמכתא, ושומרים אישור."],
  ["review", "בטיפול רשות המסים", "אין מה לעשות כרגע. אפשר לבדוק באזור האישי או לשלוח פנייה."],
  ["assessed", "התקבלה שומה", "משווים כל שורה לסיכום שלכם. לא מסכימים? אפשר להגיש השגה בתוך 30 יום מקבלת ההודעה."],
  ["approved", "אושר החזר", "הכסף אמור להיכנס לחשבון שרשמתם. אם הסכום קטן יותר, בודקים אם קוזז חוב."],
  ["paid", "ההחזר הועבר", "סיימתם עם השנה הזו. שומרים את המסמכים."],
  ["rejected", "נדחה", "קוראים את הנימוק. חסר מסמך? משלימים. לא מסכימים? אפשר להגיש השגה בתוך 30 יום מקבלת ההודעה."],
  ["unclear", "נדרש בירור", "שולחים פנייה לרשות המסים ורושמים כאן מה ענו."],
];
function trackScreen() {
  const years = [...new Set([...now.claim, ...YEARS.filter((y) => state.track[y].status !== "none")])].sort((a, b) => a - b);
  if (!years.length) return noClaim("מה קורה אחרי ההגשה?");
  if (!years.includes(current)) current = years[0];
  const y = current, t = state.track[y], info = TRACK.find(([id]) => id === t.status);
  const filed = t.date ? parseDay(t.date) : null, later = filed && addDays(filed, 90);
  const date = bind(h("input", { type: "date", max: localDay(today) }), ["track", y, "date"], true);
  const ref = bind(h("input", { autocomplete: "off" }), ["track", y, "ref"]);
  const note = h("input", { id: "note", autocomplete: "off", maxLength: 300 });
  const addNote = () => { if (note.value.trim()) { t.notes.push({ date: localDay(today), text: note.value.trim() }); draw(); $("note").focus(); } };
  const got = now.results[y].error ? [] : docsFor(y).filter((d) => docState(d, y) === "got").map((d) => d.title);
  const message = `שלום,\nהגשתי בקשה להחזר מס לשנת ${y}${filed ? ` בתאריך ${shortDay(filed)}` : ""}.${t.ref ? `\nמספר אסמכתא: ${t.ref}` : ""}\nאשמח לדעת מה מצב הטיפול, ואם חסר מסמך.\nתודה,\n___`;
  return [h("h1", { tabIndex: -1 }, "מה קורה עם הבקשה?"), p("רושמים כאן כל עדכון. המעקב ידני, והכלי לא מחובר לרשות המסים.", "lead"),
    yearTabs(years, (x) => h("small", {}, " " + TRACK.find(([id]) => id === state.track[x].status)[1])),
    card(h("div", { className: "grid" }, select(`מצב הבקשה ל-${y}`, ["track", y, "status"], TRACK.map(([id, text]) => [id, text]), { redraw: true }),
      h("div", { className: "field" }, h("label", { htmlFor: date.id }, "תאריך ההגשה"), date), h("div", { className: "field" }, h("label", { htmlFor: ref.id }, "מספר אסמכתא, אם יש"), ref)),
    h("div", { className: "note", id: "todo" }, h("b", {}, "עכשיו: "), info[2]),
    t.status !== "none" && !filed ? p("חסר תאריך הגשה. איתו נוכל להציע תזכורת.", "hint") : null,
    later && ["filed", "review", "docs"].includes(t.status) ? h("p", {}, later > today ? "אפשר לקבוע בדיקה ל-90 יום אחרי ההגשה. " : "עברו יותר מ-90 יום מההגשה. אפשר לשלוח פנייה. ", later > today ? calendarLink(`לבדוק את החזר המס על ${y}`, later) : null) : null),
    card(h("h2", {}, "יומן עדכונים"), t.notes.length ? h("ul", { className: "log" }, t.notes.map((n, i) => h("li", {}, h("b", {}, shortDay(parseDay(n.date)) + " "), n.text, " ", h("button", { className: "link", ariaLabel: `מחיקת העדכון: ${n.text}`, onclick: () => { t.notes.splice(i, 1); draw(); } }, "מחיקה")))) : p("עוד אין עדכונים.", "hint"),
      h("form", { className: "row", onsubmit: (e) => { e.preventDefault(); addNote(); } }, h("div", { className: "field" }, h("label", { htmlFor: "note" }, "מה התחדש?"), note, h("span", { className: "hint" }, "בלי מספר זהות וחשבון בנק.")), h("button", { type: "submit" }, "הוספה")),
      got.length ? fold("sent", `מסמכים שסימנתם שהתקבלו ל-${y}`, list(got)) : null),
    fold("ask", "פנייה מוכנה לרשות המסים", copyBox(message, "פנייה לרשות המסים"), outLink("למערכת הפניות", LINKS.inquiry), " ", outLink("לאזור האישי", LINKS.areaInfo)),
    h("h2", {}, "כמה זמן זה לוקח?"),
    h("div", { className: "grid" }, card(h("h3", {}, "מה החוק קובע"), p("למי שלא חייב בדוח שנתי: בתוך שנה מיום השומה, או בתוך שנתיים מסוף שנת המס, לפי המאוחר. להחזר מתווספות הצמדה וריבית.")),
      card(h("h3", {}, "מה רשות המסים מפרסמת"), p("המדריך הרשמי מזכיר 90 יום, אבל רק למי שחייב בדוח שנתי. לא מצאנו זמן טיפול שהרשות מתחייבת אליו בטופס 135.")),
      card(h("h3", {}, "מה שלא מובטח"), p("בקשות מסוימות מסתיימות מהר יותר, אבל אי אפשר להסתמך על זה. אל תתכננו הוצאה לפי הכסף הזה."))),
    h("h2", {}, "אם משהו משתבש"),
    fold("late", "אין תשובה", list(["בודקים באזור האישי אם יש הודעה או שומה.", "שולחים את הפנייה המוכנה ורושמים את התאריך.", "אפשר גם להתקשר: 4954* או 02-5656400."])),
    fold("less", "קיבלנו פחות ממה שחישבנו", list(["משווים את הודעת השומה לסיכום משלב 4, שורה אחרי שורה.", "מחפשים מעסיק, נקודה או תרומה שלא נכללו.", "בודקים אם חלק מהסכום קוזז מול חוב."])),
    fold("no", "הבקשה נדחתה, או שיצא חוב", list(["קוראים את הנימוק ורושמים מתי קיבלתם את ההודעה.", "אם חסר מסמך או נפלה טעות, מבקשים תיקון ומצרפים הוכחה.", "השגה על שומה מגישים בכתב ועם נימוקים, בתוך 30 יום מקבלת ההודעה. כאן כדאי להתייעץ.", "לא מתעלמים מדרישת תשלום, כי החוב גדל עם הזמן."])),
    fold("offset", "ההחזר קוזז מול חוב", list(["לפי חוק קיזוז מסים, אפשר לקזז החזר מול חוב מס סופי, כלומר חוב שכבר אי אפשר להשיג או לערער עליו.", "מבקשים פירוט: איזה חוב, לאיזו שנה ומאיזה סכום.", "החוב לא מוכר לכם? פונים לרשות המסים לפני שמוותרים."])),
    card(h("h2", {}, "שלא יקרה שוב"), list(["מעדכנים טופס 101 אצל המעסיק בכל שינוי: ילד, תואר, שחרור או מעבר דירה.", "עובדים בשני מקומות? עושים תיאום מס.",
      ...(state.extras.service && state.profile.combat ? ["שירתתם כלוחמים במילואים ב-2025? הנקודות ניתנות בשנת המס 2026, לא ב-2025. מעדכנים את המעסיק."] : [])]))];
}

// ---- saving ----
async function saveFile(filename, data) {
  if (window.claude?.use) { // inside a Claude artifact, plain downloads are blocked
    try {
      const downloads = await window.claude.use("downloads");
      if (downloads) await downloads.save({ filename, data }); else say("אי אפשר לשמור קובץ בתצוגה הזו.");
    } catch { say("הקובץ לא נשמר."); }
    return;
  }
  const url = URL.createObjectURL(new Blob([data], { type: "text/plain;charset=utf-8" }));
  h("a", { href: url, download: filename }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
// Copies only known fields of the expected type, so a damaged file cannot break the page.
const BLANKS = { jobs: newJob, children: () => ({ born: "", disabled: false }), notes: () => ({ date: "", text: "" }) };
function merge(base, input) {
  for (const key of Object.keys(base)) {
    const value = input?.[key];
    if (Array.isArray(base[key])) { if (Array.isArray(value)) base[key] = value.slice(0, 50).map((v) => merge(BLANKS[key](), v)); }
    else if (base[key] !== null && typeof base[key] === "object") merge(base[key], value);
    else if (typeof value === typeof base[key]) base[key] = value;
  }
  return base;
}
const isDay = (text) => /^\d{4}-\d\d-\d\d$/.test(text);
function restore(input) {
  if (!input || typeof input !== "object" || !input.years) throw new Error("not a saved file");
  const next = merge(newState(), input);
  if (!input.extras) { // saved by version 2, which had no switches
    const f = next.profile, any = (key) => YEARS.some((y) => next.years[y][key]);
    next.extras = { children: f.children.length > 0, study: Boolean(f.ba || f.ma), service: Boolean(f.dischargeY || f.combat), immigrant: Boolean(f.arrivalY),
      donations: any("donations"), life: any("life"), selfPension: false, area: any("areaRate"), care: any("care") };
  }
  const statuses = DOC_STATUS.map(([id]) => id);
  for (const [key, value] of Object.entries(input.docs ?? {})) if (/^[a-z0-9]+-(20\d\d|all)$/.test(key) && statuses.includes(value)) next.docs[key] = value;
  for (const q of QUESTIONS) if (!["", "yes", "no", "unsure"].includes(next.answers[q.id])) next.answers[q.id] = "";
  for (const y of YEARS) {
    const t = next.track[y];
    if (!next.years[y].jobs.length) next.years[y].jobs = [newJob()];
    if (!isDay(t.date)) t.date = "";
    if (!TRACK.some(([id]) => id === t.status)) t.status = "none";
    t.notes = t.notes.filter((n) => isDay(n.date) && n.text);
  }
  state = next;
}
// Saved in this browser only, and only when the user asks for it.
const STORE = "kama-magia-li";
function remember() {
  try {
    if ($("remember").checked && !state.demo) localStorage.setItem(STORE, JSON.stringify(state));
    else if (!$("remember").checked) localStorage.removeItem(STORE);
  } catch { /* storage is blocked: the page works without it */ }
}
function reset() { state = newState(); view = "fit"; part = "me"; current = 2025; draw(); }

function loadDemo() {
  state = newState();
  state.demo = true;
  for (const q of QUESTIONS) state.answers[q.id] = ["employed", "jobs", "benefits"].includes(q.id) ? "yes" : "no";
  Object.assign(state.profile, { sex: "m", children: [{ born: "2022", disabled: false }], allowance: "no", ba: "2023" });
  Object.assign(state.extras, { children: true, study: true, donations: true });
  const fill = (y, jobs, more = {}) => Object.assign(state.years[y], { jobs: jobs.map(([salary, taxPaid, pension]) => ({ salary, taxPaid, pension })) }, more);
  fill(2020, [["78000", "4900", "4680"]], { months: "9", benefits: "18000", benefitsTax: "1000" });
  fill(2021, [["132000", "9300", "7308"]]);
  fill(2022, [["80000", "5200", "4800"], ["70000", "8900", "4200"]], { months: "11" });
  fill(2023, [["186000", "14800", "7896"]], { donations: "1200" });
  fill(2024, [["204000", "15900", "8148"]], { donations: "1500" });
  fill(2025, [["120000", "9800", "6000"], ["110000", "13200", "2100"]], { months: "11" });
  part = 2025; current = 2025;
  go("data");
  say("נטענו נתונים בדויים.");
}

const closeMenu = () => { document.querySelector(".menu").open = false; };
$("demo").onclick = () => { closeMenu(); loadDemo(); };
$("endDemo").onclick = () => { reset(); say("הדוגמה נמחקה."); };
$("remember").onchange = () => { remember(); say($("remember").checked ? "הנתונים יישמרו בדפדפן הזה." : "הנתונים לא יישמרו יותר."); };
$("save").onclick = () => { closeMenu(); saveFile("kama-magia-li.json", JSON.stringify(state)); };
$("load").onclick = () => $("file").click();
$("file").onchange = async (event) => {
  const [file] = event.target.files;
  event.target.value = "";
  if (!file) return;
  try { restore(JSON.parse(await file.text())); closeMenu(); view = "data"; draw(); say("הקובץ נפתח."); }
  catch { say("אי אפשר לפתוח את הקובץ. בחרו קובץ שנשמר מהאתר הזה."); }
};
let sureWipe = false; // the first press asks, the second deletes
$("wipe").onclick = () => {
  if (!sureWipe) { sureWipe = true; $("wipe").textContent = "למחוק הכול? לחצו שוב"; setTimeout(() => { sureWipe = false; $("wipe").textContent = "מחיקת כל הנתונים"; }, 5000); return; }
  sureWipe = false; $("wipe").textContent = "מחיקת כל הנתונים"; $("remember").checked = false; closeMenu(); reset(); say("כל הנתונים נמחקו.");
};

$("about").append(list(["עסק, הכנסה מחו\"ל, שוק הון, שכירות, פנסיה ופיצויי פרישה.", "זיכוי על הפקדה עצמאית לפנסיה.", "בן או בת זוג מעל גיל פרישה או עם נכות, ונישואין באמצע השנה.", "הנחת יישוב לפי שם היישוב. את האחוז והתקרה מזינים לבד.", "הצמדה וריבית על ההחזר."]),
  p(`הכללים נבדקו ב-${shortDay(parseDay(RULES_CHECKED))}. המקורות לפי שנה:`), h("p", {}, YEARS.flatMap((y) => [outLink(String(y), SOURCES[y], "plain"), " "])));

// Feedback: builds a message from what the person wrote and the step they were on. Never their figures.
function talkText() {
  const step = VIEWS.find(([id]) => id === view)[1];
  return `משוב על "כמה מגיע לי"\nהייתי בשלב: ${step}\n\n${$("talk").value.trim()}`;
}
function updateTalk() {
  $("talkApp").href = "https://wa.me/?text=" + encodeURIComponent(talkText());
  $("talkGit").href = "https://github.com/roey216-lgtm/kama-magia-li/issues/new?" + new URLSearchParams({ title: "משוב על האתר", body: talkText() });
}
$("talk").oninput = updateTalk;
for (const id of ["talkApp", "talkGit"]) $(id).addEventListener("pointerdown", updateTalk);
for (const id of ["talkApp", "talkGit"]) $(id).addEventListener("focus", updateTalk);
$("talkCopy").onclick = async () => {
  try { await navigator.clipboard.writeText(talkText()); say("ההודעה הועתקה."); }
  catch { $("talk").select(); say("הטקסט מסומן. אפשר להעתיק אותו עכשיו."); }
};

function start(saved) {
  try {
    const stored = localStorage.getItem(STORE);
    if (stored) { $("remember").checked = true; restore(JSON.parse(stored)); }
  } catch { /* nothing usable was saved */ }
  try {
    if (saved?.state) {
      restore(saved.state);
      view = VIEWS.some(([id]) => id === saved.view) ? saved.view : "fit";
      part = YEARS.includes(saved.part) ? saved.part : "me";
      current = YEARS.includes(saved.current) ? saved.current : 2025;
    }
  } catch { /* an older version of the page */ }
  draw();
  updateTalk();
}
// Keeps the form when a new version of the artifact loads. Not used elsewhere.
const hot = window.claude?.hot;
hot?.snapshot(() => ({ state, view, part, current }));
if (hot?.ready) hot.ready(start); else start(hot?.data);
