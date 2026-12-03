import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, query, orderBy } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";
import { SECTIONS, QUESTIONS, LIK } from "./questions.js";

const app = initializeApp(firebaseConfig), db = getFirestore(app), auth = getAuth(app);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
let responses = [], waitlist = [], tab = "responses";

const show = (id) => ["loading", "login", "dash"].forEach((x) => $(x).classList.toggle("hidden", x !== id));
const when = (r) => (r.createdAt?.toDate ? r.createdAt.toDate().toLocaleString() : "");

function fmt(a, q) {
  const n = "q" + q.id, v = a?.[n];
  if (v == null || (Array.isArray(v) && !v.length)) return "";
  const o = a[n + "_other"];
  return (Array.isArray(v) ? v : [v]).map((x) => (x === "Other" && o ? `Other: ${o}` : String(x))).join(", ");
}

// Auth
$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const err = $("loginErr"), btn = $("loginBtn");
  err.classList.add("hidden"); btn.disabled = true; btn.textContent = "Signing in…";
  try { await signInWithEmailAndPassword(auth, $("em").value.trim(), $("pw").value); }
  catch { err.textContent = "Wrong email or password."; err.classList.remove("hidden"); }
  btn.disabled = false; btn.textContent = "Sign in";
});
$("out").addEventListener("click", () => signOut(auth));

onAuthStateChanged(auth, async (user) => {
  if (!user) { responses = []; waitlist = []; show("login"); return; }
  show("loading");
  try {
    const [r, w] = await Promise.all([
      getDocs(query(collection(db, "responses"), orderBy("createdAt", "desc"))),
      getDocs(query(collection(db, "waitlist"), orderBy("createdAt", "desc")))
    ]);
    responses = r.docs.map((d) => ({ id: d.id, ...d.data() }));
    waitlist = w.docs.map((d) => ({ id: d.id, ...d.data() }));
    $("nResp").textContent = responses.length; $("nWait").textContent = waitlist.length;
    show("dash"); draw();
  } catch (err) {
    console.error(err);
    await signOut(auth);
    show("login");
    $("loginErr").textContent = err.code === "permission-denied" ? "This account is not allowed to view the questionnaire data." : "Could not load data. Check your Firebase setup and try again.";
    $("loginErr").classList.remove("hidden");
  }
});

// Views
document.querySelectorAll(".tab").forEach((b) => b.addEventListener("click", () => { tab = b.dataset.tab; draw(); }));

function draw() {
  document.querySelectorAll(".tab").forEach((b) => {
    const on = b.dataset.tab === tab;
    b.setAttribute("role", "tab"); b.setAttribute("aria-selected", on);
    b.className = "tab px-4 py-2.5 font-semibold whitespace-nowrap border-b-2 -mb-px " + (on ? "border-leaf text-leaf" : "border-transparent text-ink/60");
  });
  $("view").innerHTML = tab === "responses" ? viewResponses() : tab === "summary" ? viewSummary() : viewWaitlist();
  const copy = $("copyEmails");
  if (copy) copy.onclick = async () => { await navigator.clipboard.writeText(waitlist.map((w) => w.email).join(", ")); copy.textContent = "Copied"; };
}

function viewResponses() {
  if (!responses.length) return `<p class="text-ink/60">No responses yet.</p>`;
  return `<div class="space-y-3">${responses.map((r, i) => {
    const a = r.answers || {};
    const head = [fmt(a, QUESTIONS[0]), fmt(a, QUESTIONS[2])].filter(Boolean).join(", ");
    const body = SECTIONS.map((s) => `<div class="mt-6 first:mt-0"><h4 class="font-display text-lg font-bold text-leaf">Section ${s.id}: ${esc(s.title)}</h4><div class="mt-3 space-y-4">${s.qs.map((q) => {
      const v = fmt(a, q);
      return `<div><p class="text-sm text-ink/60">${q.id}. ${esc(q.t)}</p><p class="mt-0.5 whitespace-pre-wrap font-medium">${v ? esc(v) : '<span class="font-normal text-ink/40">No answer</span>'}</p></div>`;
    }).join("")}</div></div>`).join("");
    return `<details class="rounded-2xl border border-ink/10 bg-white"><summary class="cursor-pointer list-none p-4 flex flex-wrap items-center justify-between gap-2"><span class="font-semibold">#${responses.length - i} ${esc(head)}</span><span class="text-sm text-ink/60">${esc(when(r))}</span></summary><div class="border-t border-ink/10 p-5">${body}</div></details>`;
  }).join("")}</div>`;
}

function viewSummary() {
  if (!responses.length) return `<p class="text-ink/60">No responses yet.</p>`;
  const total = responses.length;
  const cards = QUESTIONS.filter((q) => q.type !== "text").map((q) => {
    const opts = q.type === "likert" ? LIK : q.type === "scale" ? ["1", "2", "3", "4", "5"] : q.type === "yesno" ? ["Yes", "No"] : [...q.opts, ...(q.other ? ["Other"] : [])];
    const rows = opts.map((o) => {
      const c = responses.filter((r) => { const v = r.answers?.["q" + q.id]; return Array.isArray(v) ? v.includes(o) : String(v) === o; }).length;
      const p = Math.round((c / total) * 100);
      return `<div class="mt-2"><div class="flex justify-between gap-3 text-sm"><span>${esc(o)}</span><span class="text-ink/60 shrink-0">${c} (${p}%)</span></div><div class="mt-1 h-2 rounded-full bg-ink/10"><div class="h-2 rounded-full bg-sun" style="width:${p}%"></div></div></div>`;
    }).join("");
    return `<div class="rounded-2xl border border-ink/10 bg-white p-5"><p class="font-semibold leading-snug">${q.id}. ${esc(q.t)}</p>${rows}</div>`;
  }).join("");
  return `<p class="mb-4 text-sm text-ink/60">Percentages are of all ${total} responses. Open-ended answers are in the Responses tab.</p><div class="grid gap-4 md:grid-cols-2">${cards}</div>`;
}

function viewWaitlist() {
  if (!waitlist.length) return `<p class="text-ink/60">No emails yet.</p>`;
  return `<button id="copyEmails" class="mb-4 rounded-xl border border-ink/25 px-4 py-2 text-sm font-semibold">Copy all emails</button><div class="overflow-x-auto rounded-2xl border border-ink/10 bg-white"><table class="w-full text-left text-sm"><thead class="bg-mist"><tr><th class="p-3">Email</th><th class="p-3">Joined</th></tr></thead><tbody>${waitlist.map((w) => `<tr class="border-t border-ink/10"><td class="p-3">${esc(w.email)}</td><td class="p-3 text-ink/60">${esc(when(w))}</td></tr>`).join("")}</tbody></table></div>`;
}

// CSV export
$("csv").addEventListener("click", () => {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = ["Response ID", "Submitted", ...QUESTIONS.map((q) => `Q${q.id}`)];
  const rows = responses.map((r) => [r.id, when(r), ...QUESTIONS.map((q) => fmt(r.answers, q))]);
  const csv = [head, ...rows].map((row) => row.map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv" }));
  a.download = "conexa-responses.csv"; a.click();
});
