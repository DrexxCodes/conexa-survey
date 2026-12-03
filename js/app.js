import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { SECTIONS, QMAP, LIK } from "./questions.js";

const db = getFirestore(initializeApp(firebaseConfig));
const $ = (id) => document.getElementById(id);
const state = {};
let step = 0, responseId = null;

const pill = (type, name, v, center) => `<label class="cursor-pointer"><input type="${type}" name="${name}" value="${v}" class="peer sr-only"><span class="block rounded-xl border border-ink/20 bg-white px-4 py-2.5 text-[15px] ${center ? "text-center" : ""} transition-colors peer-checked:border-leaf peer-checked:bg-leaf peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-sun peer-focus-visible:ring-offset-2 hover:border-leaf/60">${v}</span></label>`;

function qHTML(q) {
  const n = "q" + q.id;
  let body = "", hint = "";
  if (q.type === "single" || q.type === "multi") {
    const t = q.type === "single" ? "radio" : "checkbox";
    const opts = [...q.opts, ...(q.other ? ["Other"] : [])];
    body = `<div class="flex flex-wrap gap-2">${opts.map((o) => pill(t, n, o)).join("")}</div>`;
    if (q.other) body += `<input type="text" data-other="${n}" maxlength="120" placeholder="Please specify" aria-label="Please specify" class="hidden mt-3 w-full sm:w-80 rounded-xl border border-ink/25 bg-white px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-sun">`;
    if (q.type === "multi") hint = q.max ? `Select up to ${q.max}` : "Select all that apply";
  } else if (q.type === "likert") {
    body = `<div class="grid grid-cols-1 sm:grid-cols-5 gap-2">${LIK.map((o) => pill("radio", n, o, true)).join("")}</div>`;
  } else if (q.type === "scale") {
    body = `<div class="grid grid-cols-5 gap-2">${[1, 2, 3, 4, 5].map((i) => pill("radio", n, i, true)).join("")}</div><div class="mt-2 flex justify-between gap-4 text-sm text-ink/60"><span>1 = ${q.labels[0]}</span><span class="text-right">5 = ${q.labels[4]}</span></div>`;
  } else if (q.type === "yesno") {
    body = `<div class="flex gap-2">${["Yes", "No"].map((o) => pill("radio", n, o, true)).join("")}</div>`;
  } else {
    body = `<textarea data-text="${n}" rows="4" maxlength="1500" class="w-full rounded-xl border border-ink/25 bg-white px-4 py-3 focus:outline-none focus:ring-2 focus:ring-sun" placeholder="Type your answer"></textarea>`;
  }
  return `<fieldset id="w-${n}" class="scroll-mt-28"><legend class="font-display text-xl font-semibold leading-snug mb-1">${q.id}. ${q.t}</legend>${hint ? `<p class="mb-3 text-sm text-ink/60">${hint}</p>` : '<div class="mb-3"></div>'}${body}<p class="err hidden mt-2 text-sm font-medium text-red-700" role="alert"></p></fieldset>`;
}

const showErr = (n, msg) => { const p = document.querySelector(`#w-${n} .err`); p.textContent = msg; p.classList.remove("hidden"); };
const clearErr = (n) => document.querySelector(`#w-${n} .err`)?.classList.add("hidden");

function syncOther(n) {
  const o = document.querySelector(`[data-other="${n}"]`);
  if (!o) return;
  const on = [...document.querySelectorAll(`input[name="${n}"]:checked`)].some((i) => i.value === "Other");
  o.classList.toggle("hidden", !on);
  if (!on) { o.value = ""; delete state[n + "_other"]; }
}

function restore() {
  SECTIONS[step].qs.forEach((q) => {
    const n = "q" + q.id, v = state[n];
    if (v == null) return;
    if (q.type === "text") { document.querySelector(`[data-text="${n}"]`).value = v; return; }
    const vals = (Array.isArray(v) ? v : [v]).map(String);
    document.querySelectorAll(`input[name="${n}"]`).forEach((i) => (i.checked = vals.includes(i.value)));
    syncOther(n);
    const o = document.querySelector(`[data-other="${n}"]`);
    if (o && state[n + "_other"]) o.value = state[n + "_other"];
  });
}

function render() {
  const s = SECTIONS[step];
  $("secLabel").textContent = `Section ${s.id}: ${s.title}`;
  $("secCount").textContent = `${step + 1} of ${SECTIONS.length}`;
  $("bar").style.width = ((step + 1) / SECTIONS.length) * 100 + "%";
  $("secTitle").textContent = s.title;
  $("secIntro").textContent = s.intro || "";
  $("qs").innerHTML = s.qs.map(qHTML).join("");
  restore();
  $("back").classList.toggle("invisible", step === 0);
  $("next").textContent = step === SECTIONS.length - 1 ? "Submit answers" : "Next section";
  $("submitErr").classList.add("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("qs").addEventListener("change", (e) => {
  const el = e.target;
  if (!el.name) return;
  const n = el.name, q = QMAP[n];
  const checked = [...document.querySelectorAll(`input[name="${n}"]:checked`)];
  if (q.type === "multi" && q.max && checked.length > q.max) {
    el.checked = false;
    showErr(n, `You can pick up to ${q.max}. Untick one to change your choice.`);
    return;
  }
  const vals = checked.map((i) => i.value);
  state[n] = q.type === "multi" ? vals : q.type === "scale" ? Number(vals[0]) : vals[0];
  syncOther(n);
  clearErr(n);
});

$("qs").addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.text) { const t = el.value.trim(); t ? (state[el.dataset.text] = t) : delete state[el.dataset.text]; clearErr(el.dataset.text); }
  else if (el.dataset.other) { state[el.dataset.other + "_other"] = el.value.trim(); clearErr(el.dataset.other); }
});

function validate() {
  let first = null;
  SECTIONS[step].qs.forEach((q) => {
    const n = "q" + q.id, v = state[n];
    const empty = v == null || (Array.isArray(v) && !v.length);
    const needOther = !empty && q.other && (Array.isArray(v) ? v.includes("Other") : v === "Other") && !state[n + "_other"];
    if (empty || needOther) {
      showErr(n, empty ? (q.type === "text" ? "Write an answer to continue." : "Choose an answer to continue.") : "Tell us what “Other” is.");
      first = first || $("w-" + n);
    }
  });
  if (first) first.scrollIntoView({ behavior: "smooth", block: "center" });
  return !first;
}

async function submit() {
  const b = $("next");
  b.disabled = true; b.textContent = "Sending…";
  try {
    const ref = await addDoc(collection(db, "responses"), { answers: state, consent: true, schema: 1, source: location.hostname, createdAt: serverTimestamp() });
    responseId = ref.id;
    $("form").classList.add("hidden");
    openSheet();
  } catch (err) {
    console.error(err);
    b.disabled = false; b.textContent = "Submit answers";
    $("submitErr").classList.remove("hidden");
  }
}

$("consent").addEventListener("change", (e) => ($("start").disabled = !e.target.checked));
$("start").addEventListener("click", () => { $("intro").classList.add("hidden"); $("form").classList.remove("hidden"); render(); });
$("back").addEventListener("click", () => { if (step > 0) { step--; render(); } });
$("next").addEventListener("click", () => { if (!validate()) return; if (step === SECTIONS.length - 1) submit(); else { step++; render(); } });

// Thank-you sheet
function openSheet() { $("sheet").classList.remove("hidden"); document.body.style.overflow = "hidden"; $("email").focus(); }
function finish() { $("sheet").classList.add("hidden"); document.body.style.overflow = ""; $("done").classList.remove("hidden"); window.scrollTo({ top: 0 }); }
$("skip").addEventListener("click", finish);
$("closeOk").addEventListener("click", finish);

$("emailForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("email"), err = $("emailErr"), btn = $("emailBtn");
  const email = input.value.trim();
  if (!input.checkValidity() || !email) { err.textContent = "Enter a valid email address, like you@business.com."; err.classList.remove("hidden"); return; }
  err.classList.add("hidden"); btn.disabled = true; btn.textContent = "Saving…";
  try {
    await addDoc(collection(db, "waitlist"), { email, responseId, createdAt: serverTimestamp() });
    $("sheetAsk").classList.add("hidden"); $("sheetOk").classList.remove("hidden");
  } catch (e2) {
    console.error(e2);
    err.textContent = "We could not save your email. Check your connection and try again.";
    err.classList.remove("hidden"); btn.disabled = false; btn.textContent = "Give me my 3 free months";
  }
});
