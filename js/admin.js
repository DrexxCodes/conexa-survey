import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, getDocs, getCountFromServer, query, orderBy, limit, startAfter } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { firebaseConfig } from "./firebase-config.js";
import { SECTIONS, QUESTIONS, LIK } from "./questions.js";
import { fmt, when, buildPdf } from "./pdf.js";

const PAGE = 20;
const app = initializeApp(firebaseConfig), db = getFirestore(app), auth = getAuth(app);
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let responses = [], waitlist = [], tab = "responses";
let lastDoc = null, hasMore = true, loading = false, total = 0, rendered = 0, io = null;

const show = (id) => ["loading", "login", "dash"].forEach((x) => $(x).classList.toggle("hidden", x !== id));
const numOf = (i) => Math.max(total - i, responses.length - i);

// Paged loading
async function loadMore(n = PAGE) {
  if (loading || !hasMore) return;
  loading = true;
  try {
    const q = query(collection(db, "responses"), orderBy("createdAt", "desc"), ...(lastDoc ? [startAfter(lastDoc)] : []), limit(n));
    const snap = await getDocs(q);
    responses.push(...snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    if (snap.docs.length) lastDoc = snap.docs[snap.docs.length - 1];
    hasMore = snap.docs.length === n;
  } finally { loading = false; }
}
async function loadAll() { while (hasMore) await loadMore(100); }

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
  io?.disconnect(); io = null;
  responses = []; waitlist = []; lastDoc = null; hasMore = true; rendered = 0; total = 0;
  if (!user) { show("login"); return; }
  show("loading");
  try {
    await loadMore(PAGE);
    const w = await getDocs(query(collection(db, "waitlist"), orderBy("createdAt", "desc")));
    waitlist = w.docs.map((d) => ({ id: d.id, ...d.data() }));
    try { total = (await getCountFromServer(collection(db, "responses"))).data().count; } catch { total = responses.length; }
    $("nResp").textContent = total; $("nWait").textContent = waitlist.length;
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

async function draw() {
  io?.disconnect(); io = null; rendered = 0;
  document.querySelectorAll(".tab").forEach((b) => {
    const on = b.dataset.tab === tab;
    b.setAttribute("role", "tab"); b.setAttribute("aria-selected", on);
    b.className = "tab px-4 py-2.5 font-semibold whitespace-nowrap border-b-2 -mb-px " + (on ? "border-leaf text-leaf" : "border-transparent text-ink/60");
  });
  const view = $("view");
  if (tab === "responses") {
    view.innerHTML = `<div id="list" class="space-y-3"></div><p id="sentinel" class="py-8 text-center text-sm text-ink/50"></p>`;
    appendCards(); watch();
  } else if (tab === "summary") {
    if (hasMore) {
      view.innerHTML = `<p class="text-ink/60">Loading all responses for the summary…</p>`;
      try { await loadAll(); } catch { view.innerHTML = `<p class="text-red-700">Could not load all responses. Try again.</p>`; return; }
      if (tab !== "summary") return;
    }
    view.innerHTML = viewSummary();
  } else {
    view.innerHTML = viewWaitlist();
    const copy = $("copyEmails");
    if (copy) copy.onclick = async () => { await navigator.clipboard.writeText(waitlist.map((w) => w.email).join(", ")); copy.textContent = "Copied"; };
  }
}

function card(r, i) {
  const a = r.answers || {};
  const head = [fmt(a, QUESTIONS[0]), fmt(a, QUESTIONS[2])].filter(Boolean).join(", ");
  const body = SECTIONS.map((s) => `<div class="mt-6"><h4 class="font-display text-lg font-bold text-leaf">Section ${s.id}: ${esc(s.title)}</h4><div class="mt-3 space-y-4">${s.qs.map((q) => {
    const v = fmt(a, q);
    return `<div><p class="text-sm text-ink/60">${q.id}. ${esc(q.t)}</p><p class="mt-0.5 whitespace-pre-wrap font-medium">${v ? esc(v) : '<span class="font-normal text-ink/40">No answer</span>'}</p></div>`;
  }).join("")}</div></div>`).join("");
  return `<details class="rounded-2xl border border-ink/10 bg-white"><summary class="cursor-pointer list-none p-4 flex flex-wrap items-center justify-between gap-2"><span class="font-semibold">#${numOf(i)} ${esc(head)}</span><span class="text-sm text-ink/60">${esc(when(r))}</span></summary><div class="border-t border-ink/10 p-5"><button data-pdf="${i}" class="rounded-xl border border-leaf px-4 py-2 text-sm font-semibold text-leaf hover:bg-mist">Export this response as PDF</button>${body}</div></details>`;
}

function appendCards() {
  const list = $("list");
  if (!list) return;
  list.insertAdjacentHTML("beforeend", responses.slice(rendered).map((r, k) => card(r, rendered + k)).join(""));
  rendered = responses.length;
  setSentinel();
}
function setSentinel() {
  const s = $("sentinel");
  if (s) s.textContent = hasMore ? "Scroll for more" : responses.length ? `All ${responses.length} responses loaded` : "No responses yet.";
}
function watch() {
  const s = $("sentinel");
  if (!s || !hasMore) return;
  io = new IntersectionObserver(async (entries) => {
    if (!entries[0].isIntersecting || loading || !hasMore) return;
    s.textContent = "Loading more…";
    try { await loadMore(PAGE); appendCards(); }
    catch (err) { console.error(err); s.textContent = "Could not load more. Retrying…"; }
    io.unobserve(s);
    if (hasMore) setTimeout(() => io && io.observe(s), 300); // re-check in case the sentinel is still on screen
  }, { rootMargin: "600px" });
  io.observe(s);
}

function viewSummary() {
  if (!responses.length) return `<p class="text-ink/60">No responses yet.</p>`;
  const n = responses.length;
  const cards = QUESTIONS.filter((q) => q.type !== "text").map((q) => {
    const opts = q.type === "likert" ? LIK : q.type === "scale" ? ["1", "2", "3", "4", "5"] : q.type === "yesno" ? ["Yes", "No"] : [...q.opts, ...(q.other ? ["Other"] : [])];
    const rows = opts.map((o) => {
      const c = responses.filter((r) => { const v = r.answers?.["q" + q.id]; return Array.isArray(v) ? v.includes(o) : String(v) === o; }).length;
      const p = Math.round((c / n) * 100);
      return `<div class="mt-2"><div class="flex justify-between gap-3 text-sm"><span>${esc(o)}</span><span class="text-ink/60 shrink-0">${c} (${p}%)</span></div><div class="mt-1 h-2 rounded-full bg-ink/10"><div class="h-2 rounded-full bg-sun" style="width:${p}%"></div></div></div>`;
    }).join("");
    return `<div class="rounded-2xl border border-ink/10 bg-white p-5"><p class="font-semibold leading-snug">${q.id}. ${esc(q.t)}</p>${rows}</div>`;
  }).join("");
  return `<p class="mb-4 text-sm text-ink/60">Percentages are of all ${n} responses. Open-ended answers are in the Responses tab.</p><div class="grid gap-4 md:grid-cols-2">${cards}</div>`;
}

function viewWaitlist() {
  if (!waitlist.length) return `<p class="text-ink/60">No emails yet.</p>`;
  return `<button id="copyEmails" class="mb-4 rounded-xl border border-ink/25 px-4 py-2 text-sm font-semibold">Copy all emails</button><div class="overflow-x-auto rounded-2xl border border-ink/10 bg-white"><table class="w-full text-left text-sm"><thead class="bg-mist"><tr><th class="p-3">Email</th><th class="p-3">Joined</th></tr></thead><tbody>${waitlist.map((w) => `<tr class="border-t border-ink/10"><td class="p-3">${esc(w.email)}</td><td class="p-3 text-ink/60">${esc(when(w))}</td></tr>`).join("")}</tbody></table></div>`;
}

// PDF export
$("view").addEventListener("click", (e) => {
  const b = e.target.closest("[data-pdf]");
  if (!b) return;
  const i = Number(b.dataset.pdf), n = numOf(i);
  try { buildPdf([{ r: responses[i], n }], true).save(`conexa-response-${n}.pdf`); }
  catch (err) { console.error(err); alert("Could not create the PDF. Please try again."); }
});

$("pdfAll").addEventListener("click", async () => {
  const b = $("pdfAll"), label = b.textContent;
  b.disabled = true; b.textContent = "Preparing PDF…";
  try {
    await loadAll();
    if (tab === "responses") appendCards();
    if (!responses.length) { alert("There are no responses to export yet."); return; }
    buildPdf(responses.map((r, i) => ({ r, n: numOf(i) })), false).save("conexa-responses.pdf");
  } catch (err) { console.error(err); alert("Could not create the PDF. Please try again."); }
  finally { b.disabled = false; b.textContent = label; }
});
