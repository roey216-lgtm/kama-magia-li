// Fit check: can this person use the short form (135), and for which years?
// Based on the Tax Authority's 2025 guide, pages 3-7.
//   stop    - the year needs a full annual return (form 1301)
//   partial - the short form is allowed, but this tool does not calculate it
//   info    - changes what we ask for later
const QUESTIONS = [
  { id: "employed", kind: "must", text: "הייתם שכירים לפחות באחת מהשנים 2020 עד 2025?",
    hint: "כלומר קיבלתם תלוש שכר, גם אם רק לחודש אחד." },
  { id: "jobs", kind: "info", text: "היו לכם כמה מעסיקים באותה שנה?", hint: "במקביל או אחד אחרי השני.",
    yes: "נבקש טופס 106 מכל מעסיק. זו אחת הסיבות הנפוצות להחזר." },
  { id: "benefits", kind: "info", text: "קיבלתם דמי אבטלה, דמי לידה, תגמולי מילואים או דמי פגיעה?",
    yes: "התשלומים האלה חייבים במס, ולכן נוסיף אותם לחישוב." },
  { id: "spouse", kind: "info", text: "יש לכם בן או בת זוג נשואים?", hint: "לפי הרישום במשרד הפנים.",
    yes: "זוג נשוי מגיש בדרך כלל בקשה אחת, עם ההכנסות של שניכם." },
  { id: "rent", kind: "partial", text: "קיבלתם שכר דירה מדירה או מנכס?",
    yes: "אפשר להשתמש בטופס 135, אבל הכלי לא מחשב מס על שכירות. התוצאה תסומן כחלקית. שכירות מעל התקרה השנתית מחייבת דוח מלא." },
  { id: "market", kind: "partial", text: "היו לכם רווחים או הפסדים ממניות, קרנות או ריבית?",
    yes: "אפשר להשתמש בטופס 135, אבל הכלי לא מחשב אותם. התוצאה תסומן כחלקית." },
  { id: "pensioner", kind: "partial", text: "קיבלתם פנסיה ממקום עבודה או מקרן פנסיה?",
    yes: "אפשר להשתמש בטופס 135, אבל על פנסיה יש פטורים שהכלי לא מחשב. התוצאה תסומן כחלקית." },
  { id: "business", kind: "stop", text: "היה לכם עסק, או שהייתם עצמאים?", hint: "גם עוסק פטור ועוסק זעיר.",
    yes: "מי שהיה לו עסק מגיש דוח מלא בטופס 1301, לא בטופס 135." },
  { id: "abroad", kind: "stop", text: "היו לכם הכנסות מחוץ לישראל?", hint: "שכר, ריבית, דיבידנד או שכירות מחו\"ל.",
    yes: "טופס 135 לא מתאים למי שיש לו הכנסה מחו\"ל." },
  { id: "special", kind: "stop", text: "אחד מאלה נכון לגביכם?",
    hint: "בעלי שליטה בחברה, חברי קיבוץ, הכנסה מנאמנות, פריסת פיצויים, או רווח ממכירת נכס או השקעה לא סחירה.",
    yes: "במקרים האלה מגישים דוח מלא בטופס 1301." },
  { id: "required", kind: "stop", text: "רשות המסים דרשה מכם להגיש דוח שנתי?",
    yes: "מי שחייב בדוח שנתי מגיש טופס 1301." },
];

// answers: { rent: "yes" | "no" | "unsure" | "" }
// when: { rent: { 2023: true } }; no year marked means every year.
function evaluateGate(answers, when, years) {
  const blocked = {};
  const partial = Object.fromEntries(years.map((y) => [y, []]));
  const open = QUESTIONS.filter((q) => !answers[q.id]).map((q) => q.id);
  const unsure = QUESTIONS.filter((q) => answers[q.id] === "unsure").map((q) => q.id);
  for (const q of QUESTIONS) {
    if (q.kind !== "stop" && q.kind !== "partial") continue;
    const marked = years.filter((y) => when[q.id]?.[y]);
    const hit = marked.length ? marked : years;
    if (answers[q.id] === "yes" && q.kind === "stop") for (const y of hit) (blocked[y] ||= []).push(q.id);
    if (answers[q.id] === "yes" && q.kind === "partial") for (const y of hit) partial[y].push(q.id);
    if (answers[q.id] === "unsure") for (const y of years) partial[y].push("unsure_" + q.id);
  }
  const left = years.filter((y) => !blocked[y]);
  let status = "go";
  if (answers.employed === "no") status = "no_salary";
  else if (!left.length) status = "stop";
  else if (open.length) status = "open";
  else if (left.length < years.length) status = "some";
  return { status, blocked, partial, open, unsure, left: answers.employed === "no" ? [] : left };
}

if (typeof module !== "undefined") module.exports = { QUESTIONS, evaluateGate };
