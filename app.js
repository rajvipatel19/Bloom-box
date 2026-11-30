// Bloom Box — bouquet builder
// Flowers are dropped into pre-designed "slots" so the bouquet always looks arranged.

// FLOWERS, SLOTS and stemImage() live in bouquet-data.js (shared with view.html)

const PIVOT = { x: 180, y: 500 }; // where all stems meet, inside the wrapper
const BOX_W = 360;                 // bouquet box width in design pixels

const bouquetEl = document.getElementById("bouquet");
const flowersEl = document.getElementById("flowers");
const countEl = document.getElementById("count");
const toastEl = document.getElementById("toast");

// what's in the bouquet: { flower, kind, slot, el }
const placed = [];
const state = { wrap: "#efe3d3", ribbon: "#87563e", plain: false };

function bloomPoint(kind, slotIndex, flower) {
  const [deg, len] = SLOTS[kind][slotIndex];
  const r = FLOWERS[flower].h * len * 0.82;
  const a = (deg * Math.PI) / 180;
  return { x: PIVOT.x + Math.sin(a) * r, y: PIVOT.y - Math.cos(a) * r };
}

function freeSlots(kind) {
  const used = new Set(placed.filter(p => p.kind === kind).map(p => p.slot));
  return SLOTS[kind].map((_, i) => i).filter(i => !used.has(i));
}

// pick the free slot whose bloom lands closest to where it was dropped
function pickSlot(flower, at) {
  const { kind } = FLOWERS[flower];
  const free = freeSlots(kind);
  if (!free.length) return null;
  if (!at) return free[0];
  let best = free[0], bestD = Infinity;
  for (const i of free) {
    const p = bloomPoint(kind, i, flower);
    const d = (p.x - at.x) ** 2 + (p.y - at.y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function addFlower(flower, at) {
  const { kind, h } = FLOWERS[flower];
  const slot = pickSlot(flower, at);
  if (slot === null) {
    toast(kind === "main" ? "No room for more flowers" : "No room for more fillers");
    return;
  }
  const [deg, len] = SLOTS[kind][slot];
  const jitter = (Math.random() - 0.5) * 4;

  const img = stemImage(flower, slot, deg + jitter);
  img.title = "Tap or drag out to remove";

  const item = { flower, kind, slot, el: img };
  // tap = remove; drag = lift it out (drop back in to move it, drop outside to remove)
  img.addEventListener("pointerdown", e => startDrag(e, flower, {
    onTap: () => removeFlower(item),
    onLift: () => removeFlower(item),
  }));
  placed.push(item);
  flowersEl.appendChild(img);
  update();
}

function removeFlower(item) {
  const i = placed.indexOf(item);
  if (i === -1) return;
  placed.splice(i, 1);
  item.el.classList.add("is-leaving");
  item.el.addEventListener("animationend", () => item.el.remove(), { once: true });
  update();
}

function update() {
  const n = placed.length;
  if (countEl) countEl.textContent = n ? `${n} stem${n === 1 ? "" : "s"}` : "Your bouquet is waiting";
  bouquetEl.classList.toggle("has-flowers", n > 0);
}

let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add("is-on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("is-on"), 1800);
}

document.getElementById("clearBtn")?.addEventListener("click", () => {
  [...placed].forEach(removeFlower);
});

// screen point -> bouquet design coordinates (handles the mobile scale-down)
function toBouquet(clientX, clientY) {
  const r = bouquetEl.getBoundingClientRect();
  const s = BOX_W / r.width;
  return { x: (clientX - r.left) * s, y: (clientY - r.top) * s, inside:
    clientX >= r.left - 40 && clientX <= r.right + 40 && clientY >= r.top - 40 && clientY <= r.bottom };
}

// ---- dragging (pointer events work for mouse and touch) ----
// onTap: pointer released without moving. onLift: drag actually started.
function startDrag(e, flower, { onTap, onLift } = {}) {
  if (e.button !== 0) return;
  e.preventDefault();
  const start = { x: e.clientX, y: e.clientY };
  let ghost = null;
  let lastX = e.clientX;

  const move = ev => {
    if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
      ghost = document.createElement("img");
      ghost.src = `images/${flower}.webp`;
      ghost.className = "drag-ghost";
      document.body.appendChild(ghost);
      document.body.classList.add("is-dragging");
      onLift?.();
    }
    if (ghost) {
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      // swings a little with the hand, like a real stem being carried
      const swing = Math.max(-14, Math.min(14, (ev.clientX - lastX) * 1.2));
      ghost.style.rotate = `${-8 + swing}deg`;
      lastX = ev.clientX;
      bouquetEl.classList.toggle("is-over", toBouquet(ev.clientX, ev.clientY).inside);
    }
  };

  const up = ev => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", up);
    bouquetEl.classList.remove("is-over");
    document.body.classList.remove("is-dragging");
    if (!ghost) { onTap?.(); return; }
    ghost.remove();
    if (ev.type === "pointercancel") return;
    const p = toBouquet(ev.clientX, ev.clientY);
    if (p.inside) addFlower(flower, p);
  };

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", up);
}

document.querySelectorAll(".stem").forEach(stem => {
  const flower = stem.dataset.flower;
  stem.addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); addFlower(flower); }
  });
  stem.addEventListener("pointerdown", e => startDrag(e, flower, { onTap: () => addFlower(flower) }));
});

// ---- wrapper colour ----
document.querySelectorAll(".swatch").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".swatch").forEach(b => b.classList.toggle("is-active", b === btn));
    state.wrap = getComputedStyle(btn).getPropertyValue("--c").trim();
    state.ribbon = btn.dataset.ribbon;
    bouquetEl.style.setProperty("--wrap", state.wrap);
    bouquetEl.style.setProperty("--ribbon", state.ribbon);
    state.plain = btn.hasAttribute("data-plain");   // plain paper, no leaf print
    bouquetEl.classList.toggle("is-plain", state.plain);
  });
});

// used later when sending: a compact description of the bouquet
window.getBouquet = () => ({
  wrap: state.wrap,
  ribbon: state.ribbon,
  plain: state.plain,
  stems: placed.map(p => ({ f: p.flower, s: p.slot, r: parseFloat(p.el.style.rotate) })),
});

// ---- scale the bouquet so the whole page fits the screen height ----
const workbench = document.querySelector(".workbench");
function fitBouquet() {
  let s;
  if (innerWidth <= 760) {
    s = Math.min(1, (innerWidth - 32) / 360);       // phones: fit the width, page scrolls
  } else {
    const top = workbench.getBoundingClientRect().top + scrollY;
    const sent = document.getElementById("sentActions");
    const extra = sent && !sent.hidden ? sent.offsetHeight + 18 : 0; // room for the buttons above the bouquet
    s = (innerHeight - top - 16 - extra) / 540;      // laptops: fit what's left of the height
  }
  workbench.style.setProperty("--s", Math.max(0.5, Math.min(1, s)).toFixed(3));
}
addEventListener("resize", fitBouquet);
document.fonts?.ready.then(fitBouquet);
fitBouquet();

// ---- note tag: validation + packing the bouquet ----
const form = document.getElementById("noteForm");
const toEl = document.getElementById("toEmail");
const fromEl = document.getElementById("fromName");
const dearEl = document.getElementById("dearName");
const noteEl = document.getElementById("noteText");
const noteCount = document.getElementById("noteCount");
const faces = [...form.querySelectorAll(".tag-face[data-step]")];
const stepDots = [...form.querySelectorAll(".steps li")];
const doneFace = form.querySelector(".tag-face--done");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// the red underline sits on the label for inputs, on the textarea itself for the note
const errorBox = el => (el === noteEl ? el : el.closest(".tag-line, .letter-line, .letter-sign, .soundtrack"));

noteEl.addEventListener("input", () => {
  const n = noteEl.value.length;
  noteCount.textContent = `${n} / 300`;
  noteCount.classList.toggle("is-near", n > 270);
});
[toEl, fromEl, noteEl].forEach(el =>
  el.addEventListener("input", () => errorBox(el).classList.remove("is-error")));

// JSON -> URL-safe base64 (works with emoji and any language)
function pack(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj));
  let bin = "";
  bytes.forEach(b => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// show the problems (red underline + toast); returns true when all good
function check(problems) {
  problems.forEach(([el]) => el && errorBox(el).classList.add("is-error"));
  if (!problems.length) return true;
  toast(problems[0][1]);
  problems.find(([el]) => el)?.[0].focus();
  return false;
}

function noteProblems() {
  const p = [];
  if (!placed.length) p.push([null, "Add at least one flower first"]);
  if (!fromEl.value.trim()) p.push([fromEl, "Add your name"]);
  if (!noteEl.value.trim()) p.push([noteEl, "Write a little note"]);
  return p;
}

// 1 flowers -> 2 letter + song -> 3 share
function goStep(n) {
  if (n > 1 && !placed.length) { toast("Add at least one flower first"); n = 1; }
  if (n > 2 && !check(noteProblems())) n = Math.min(n, 2);
  faces.forEach(f => (f.hidden = f.dataset.step !== String(n)));
  doneFace.hidden = true;
  document.getElementById("sentActions").hidden = true;
  stepDots.forEach((d, i) => d.classList.toggle("is-on", i === n - 1));
  document.body.dataset.step = n;           // hides the flower picker after step 1
  fitBouquet();
  form.querySelector(`[data-step="${n}"] input, [data-step="${n}"] textarea, [data-step="${n}"] .send-btn`)?.focus();
}
// "Let's wrap it": paper closes round the stems, ribbon ties, then on to the note
const toNoteBtn = document.getElementById("toNoteBtn");
toNoteBtn.addEventListener("click", async () => {
  if (!placed.length) return goStep(2);          // goStep shows the "add a flower" hint
  toNoteBtn.disabled = true;
  document.body.classList.add("is-wrapping");
  const fast = matchMedia("(prefers-reduced-motion: reduce)").matches;
  await new Promise(r => setTimeout(r, fast ? 50 : 1700));
  goStep(2);
  document.body.classList.remove("is-wrapping");
  toNoteBtn.disabled = false;
});

// ---- step 2 (part 2): optional Spotify song ----
const songEl = document.getElementById("songLink");
const songHelp = document.getElementById("songHelp");
const songPreview = document.getElementById("songPreview");
const toShareBtn = document.getElementById("toShareBtn");
const pickBtn = document.getElementById("pickBtn");
// a few love songs (R&B + country) for "Choose for me"
const PICKS = [
  ["track/6shRGWCtBUOPFLFTTqXZIC", "Upside Down · Jack Johnson"],
  ["track/4KqBoq7MoDJeVsvUHTjXCM", "Sweet Pea · Amos Lee"],
  ["track/60ZGteAEtPCnGE6zevgUcd", "Mountain Sound · Of Monsters and Men"],
  ["track/7yq4Qj7cqayVTp3FF9CWbm", "Riptide · Vance Joy"],
  ["track/14AyWf6y7KlWWLfAjdKMKI", "Ophelia · The Lumineers"],
  ["track/44stBEuK7DXOyfoyuNndpn", "Stolen Dance · Milky Chance"],
  ["track/41yIvlFgvGwxq8qTqAR7eG", "Bloom · The Paper Kites"],
  ["track/0W4Kpfp1w2xkY3PrV714B7", "Ho Hey · The Lumineers"],
];
let pickQueue = [];
let song = ""; // e.g. "track/4uLU6hMCjMI75M1A2tKUQC"

// open.spotify.com/(intl-xx/)track/ID  or  spotify:track:ID
function parseSpotify(text) {
  const m = text.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]{22})/)
        || text.match(/^spotify:(track|album|playlist|episode):([A-Za-z0-9]{22})$/);
  return m ? `${m[1]}/${m[2]}` : "";
}

songEl.addEventListener("input", () => {
  const text = songEl.value.trim();
  // a picked song shows its name in the box; anything typed is read as a Spotify link
  const found = text && text === songEl.dataset.label ? songEl.dataset.pick : parseSpotify(text);
  const bad = text && !found;
  errorBox(songEl).classList.toggle("is-error", bad);
  songHelp.classList.toggle("is-error", bad);
  songHelp.hidden = !bad;
  songHelp.textContent = !bad ? ""
    : /spotify\.link|spoti\.fi/.test(text) ? "Short links don't work here. Open it in Spotify first, then copy the song link."
    : "That isn't a Spotify song link.";
  document.getElementById("soundtrack").classList.toggle("has-song", Boolean(found));
  if (found === song) return;
  song = found;
  songPreview.hidden = !song;
  songPreview.innerHTML = song
    ? `<iframe src="https://open.spotify.com/embed/${song}?utm_source=generator" allow="encrypted-media" loading="lazy" title="Song preview"></iframe>`
    : "";
});

// shuffle through the picks; each tap gives a different song until all have played
pickBtn.addEventListener("click", () => {
  if (!pickQueue.length) {
    pickQueue = PICKS.filter(([id]) => id !== song).sort(() => Math.random() - 0.5);
  }
  const [id, label] = pickQueue.shift();
  songEl.dataset.pick = id;
  songEl.dataset.label = label;
  songEl.value = label;
  songEl.dispatchEvent(new Event("input"));
  document.getElementById("pickLabel").textContent = "Shuffle";
  pickBtn.classList.remove("is-spun"); void pickBtn.offsetWidth; pickBtn.classList.add("is-spun");
});

toShareBtn.addEventListener("click", () => {
  if (songEl.value.trim() && !song) { songEl.focus(); return toast("Fix the song link, or clear it to skip"); }
  goStep(3);
});

form.querySelectorAll("[data-go]").forEach(b =>
  b.addEventListener("click", () => goStep(Number(b.dataset.go))));

// everything the receiver's page needs to rebuild this bouquet (their email is not included)
function makeLink() {
  const b = window.getBouquet();
  const code = pack({
    v: 1,
    from: fromEl.value.trim(),
    ...(dearEl.value.trim() && { to: dearEl.value.trim().slice(0, 40) }),
    note: noteEl.value.trim(),
    wrap: b.wrap,
    ribbon: b.ribbon,
    ...(b.plain && { plain: 1 }),
    stems: b.stems.map(st => [st.f, st.s, Math.round(st.r * 10) / 10]),
    ...(song && { song }),
  });
  // on Vercel, always share the main address (not a one-off deploy address, which strangers can't open)
  const base = location.hostname.endsWith(".vercel.app") ? "https://bloombox-eight.vercel.app/" : location.href;
  return new URL(`view.html#${code}`, base).href;
}

// ---- short links: the bouquet is saved on the server and shared as /b/abc1234 ----
// Falls back to the long link if saving isn't possible (e.g. running on this computer).
const shortCache = new Map();
function shortLink(long) {
  if (!shortCache.has(long)) {
    const code = long.slice(long.indexOf("#") + 1);
    const p = fetch("api/save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code }) })
      .then(r => (r.ok ? r.json() : Promise.reject()))
      .then(d => d.url || long)
      .catch(() => { shortCache.delete(long); return long; });
    shortCache.set(long, p);
  }
  return shortCache.get(long);
}

// ---- step 3a: copy a one-line message to share anywhere ----
const copyBtn = document.getElementById("copyBtn");
copyBtn.addEventListener("click", async () => {
  if (!check(noteProblems())) return goStep(2);
  const from = fromEl.value.trim();
  const text = shortLink(makeLink()).then(url => `${from} sent you flowers 💐 ${url}`);
  copyBtn.textContent = "Copying…";
  try {
    // passing the promise keeps Safari happy while the short link is being made
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": text.then(t => new Blob([t], { type: "text/plain" })) })]);
  } catch {
    const t = await text;
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      // older browsers: copy through a hidden text box
      const box = Object.assign(document.createElement("textarea"), { value: t });
      document.body.append(box); box.select(); document.execCommand("copy"); box.remove();
    }
  }
  toast("Copied! Paste it in WhatsApp, Instagram or a text.");
  // show "See what they'll see" + "Make a new bouquet" above the flowers
  const doneLink = document.getElementById("doneLink");
  doneLink.href = makeLink();
  shortLink(doneLink.href).then(url => (doneLink.href = url));
  const sent = document.getElementById("sentActions");
  if (sent.hidden) { sent.hidden = false; fitBouquet(); }
  copyBtn.textContent = "Copied ✓";
  setTimeout(() => (copyBtn.textContent = "Copy link"), 2200);
});

// ---- sealing animation: letter slides in, flap closes, wax seal pressed, off it flies ----
const sealScene = document.getElementById("sealScene");
const sendEnv = document.getElementById("sendEnv");
const sealCaption = document.getElementById("sealCaption");
const pause = ms => new Promise(r => setTimeout(r, ms));

async function sealEnvelope() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const dear = dearEl.value.trim();
  document.getElementById("sealDear").textContent = dear ? `Dear ${dear},` : "For you,";
  const note = noteEl.value.trim();
  document.getElementById("sealNote").textContent = note.length > 120 ? note.slice(0, 118) + "…" : note;
  sendEnv.className = "env no-seal is-open is-out";
  sealCaption.classList.remove("is-in");
  sealScene.hidden = false;
  await pause(600);
  sendEnv.classList.remove("is-out");      // letter slides in
  await pause(950);
  sendEnv.classList.remove("is-open");     // flap folds down
  await pause(800);
  sendEnv.classList.remove("no-seal");     // wax seal pressed on
  sendEnv.classList.add("is-stamped");
  await pause(350);
  sealCaption.classList.add("is-in");
  await pause(1200);
  sendEnv.classList.add("is-flying");      // and away it goes
  sealCaption.classList.remove("is-in");
  await pause(900);
  sealScene.hidden = true;
}

// ---- step 3b: send by email ----
form.addEventListener("submit", async e => {
  e.preventDefault();
  const to = toEl.value.trim();
  const from = fromEl.value.trim();

  if (!check(noteProblems())) return goStep(2);
  if (!check(EMAIL_RE.test(to) ? [] : [[toEl, to ? "That email doesn't look right" : "Who is it for? Add their email"]])) return;

  const link = makeLink();
  window.lastSend = { to, link };

  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;
  sendBtn.textContent = "Sending…";

  // send and play the sealing animation at the same time; carry on when both are done
  const sending = (async () => {
    const r = await fetch("api/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ to, from, link: await shortLink(link) }),
    });
    if (r.status === 404) {
      // running on this computer without the email server: show the link instead
      return "Email works once the site is online. For now, open your bouquet here:";
    }
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || "The email couldn't be sent. Please try again.");
    return `Your flowers are on their way to ${to}.`;
  })();
  const [result] = await Promise.allSettled([sending, sealEnvelope()]);
  sendBtn.disabled = false;
  sendBtn.textContent = "Send by email";
  if (result.status === "rejected") {
    toast(result.reason?.message || "Couldn't reach the server. Check your connection.");
    return;
  }
  const message = result.value;

  document.getElementById("doneTitle").textContent = message.startsWith("Your") ? "Sent!" : "Bouquet packed!";
  document.getElementById("doneText").textContent = message;
  const doneLink = document.getElementById("doneLink");
  doneLink.href = link;
  faces.forEach(f => (f.hidden = true));
  doneFace.hidden = false;
  document.getElementById("sentActions").hidden = false;
  fitBouquet();
});

// start fresh: back to the empty home page
document.getElementById("editBtn").addEventListener("click", () => {
  location.href = location.pathname;
});

// handwritten name labels that show on hover
document.querySelectorAll(".stem").forEach(li => {
  const tag = document.createElement("span");
  tag.className = "stem-name";
  tag.textContent = li.getAttribute("aria-label");
  tag.setAttribute("aria-hidden", "true");
  li.appendChild(tag);
});

// start with an empty card every time (browsers like to refill fields after a reload)
addEventListener("pageshow", () => {
  [dearEl, noteEl, fromEl, songEl, toEl].forEach(el => (el.value = ""));
  noteEl.dispatchEvent(new Event("input"));
  songEl.dispatchEvent(new Event("input"));
  document.getElementById("pickLabel").textContent = "Choose for me";
});
