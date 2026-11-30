// Receiver page: reads the bouquet from the link and plays it back.
// Order: opening line → wrapper → flowers one by one → envelope arrives → seal cracks → letter comes out.

const $ = id => document.getElementById(id);
const sceneEl = $("scene");
const bouquetEl = $("bouquet");
const flowersEl = $("flowers");

// URL-safe base64 -> JSON (mirror of pack() in app.js)
function unpack(code) {
  const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
  const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

function readBouquet() {
  try {
    const data = unpack(location.hash.slice(1));
    const stems = (data.stems || []).filter(([f, s]) => FLOWERS[f] && SLOTS[FLOWERS[f].kind][s]);
    if (!stems.length) return null;
    return { ...data, stems };
  } catch {
    return null;
  }
}

const wait = ms => new Promise(r => setTimeout(r, ms));

// fit the bouquet to the screen height
function fit() {
  const s = innerWidth <= 760
    ? Math.min(1, (innerWidth - 40) / 360, Math.max(0.6, (innerHeight - 290) / 540)) // phones: leave room for the card
    : Math.min(1, Math.max(0.5, (innerHeight - 130) / 540));
  sceneEl.style.setProperty("--s", s.toFixed(3));
}

let run = 0; // lets "Watch again" cancel a playback in progress
let opened = false;

// ---- background music through Spotify's embed controller (player kept out of sight) ----
let controller = null, wantPlay = false;
function setupMusic(song) {
  window.onSpotifyIframeApiReady = api => {
    api.createController($("spotifyEmbed"), { uri: `spotify:${song.replace("/", ":")}`, width: 300, height: 80 }, c => {
      controller = c;
      c.addListener("playback_update", e => $("musicBtn").classList.toggle("is-paused", e.data.isPaused));
      if (wantPlay) c.play();
    });
  };
  const sc = document.createElement("script");
  sc.src = "https://open.spotify.com/embed/iframe-api/v1";
  sc.async = true;
  document.head.append(sc);
  $("musicBtn").addEventListener("click", () => controller?.togglePlay());
}
function startMusic() {
  if (!window.onSpotifyIframeApiReady) return;  // no song in this bouquet
  wantPlay = true;
  $("musicBtn").hidden = false;
  controller?.play();
  // play for one minute, then stop (they can tap the disc to play again)
  setTimeout(() => { wantPlay = false; controller?.pause(); }, 60 * 1000);
}

async function play(b) {
  const id = ++run;
  const alive = () => id === run;

  // reset to the starting state
  $("intro").classList.remove("is-in", "is-up", "is-leaving");
  bouquetEl.classList.remove("has-wrap");
  sceneEl.classList.remove("is-open");
  $("post").classList.remove("is-in");
  $("post").style.height = "";
  $("env").classList.remove("is-cracked", "is-open", "is-out", "is-done");
  $("actions").classList.remove("is-in");
  flowersEl.innerHTML = "";

  // build all stems hidden; back ones (fillers, tall) first, front ones last
  const order = b.stems
    .map(([f, s, r]) => ({ f, s, r, kind: FLOWERS[f].kind, len: SLOTS[FLOWERS[f].kind][s][1] }))
    .sort((a, c) => (a.kind === c.kind ? c.len - a.len : a.kind === "filler" ? -1 : 1));
  const imgs = order.map(st => flowersEl.appendChild(stemImage(st.f, st.s, st.r)));

  await wait(300); if (!alive()) return;
  $("intro").classList.add("is-in");          // 1. "Rajvi sent you something special…"
  if (!opened) {                              //    first time: wait for the Open tap (lets music play)
    await new Promise(r => $("openBtn").addEventListener("click", r, { once: true }));
    opened = true;
    startMusic();
  } else {
    await wait(2600);
  }
  if (!alive()) return;
  // …then it fades out and comes back small at the top (a crossfade stays smooth on phones)
  $("intro").classList.add("is-leaving");
  await wait(450); if (!alive()) return;
  $("openBtn").hidden = true;
  $("intro").classList.add("is-up");
  $("intro").offsetWidth;                     //    apply the new spot before fading back in
  $("intro").classList.remove("is-leaving");
  await wait(500); if (!alive()) return;
  bouquetEl.classList.add("has-wrap");        // 2. wrapper slides up
  await wait(700);

  const gap = Math.max(160, Math.min(320, 3200 / imgs.length)); // whole bouquet in ~3s
  for (const img of imgs) {                   //    flowers rise in one by one
    if (!alive()) return;
    img.classList.add("is-in");
    await wait(gap);
  }

  await wait(700); if (!alive()) return;
  sceneEl.classList.add("is-open");           // 3. bouquet slides over, a sealed envelope arrives…
  $("post").classList.add("is-in");
  await wait(1300); if (!alive()) return;
  $("env").classList.add("is-cracked");       //    …the wax seal cracks…
  await wait(600); if (!alive()) return;
  $("env").classList.add("is-open");          //    …the flap lifts…
  await wait(800); if (!alive()) return;
  $("env").classList.add("is-out");           //    …the letter slides out…
  await wait(1100); if (!alive()) return;
  $("post").style.height = `${$("env").querySelector(".env-slot").offsetHeight + 10}px`;
  $("env").classList.add("is-done");          //    …and the envelope steps away
  await wait(1000); if (!alive()) return;
  $("actions").classList.add("is-in");
}

const bouquet = readBouquet();
if (!bouquet) {
  $("intro").hidden = true;
  sceneEl.hidden = true;
  $("broken").hidden = false;
} else {
  const from = (bouquet.from || "Someone").slice(0, 40);
  $("introName").textContent = from;
  $("cardFrom").textContent = from;
  $("cardNote").textContent = (bouquet.note || "").slice(0, 300);
  if (bouquet.to) { $("cardTo").textContent = String(bouquet.to).slice(0, 40); $("cardDear").hidden = false; }
  document.title = `${from} sent you flowers`;
  // song: only a Spotify item id, so nothing else can be loaded here
  if (/^(track|album|playlist|episode)\/[A-Za-z0-9]{22}$/.test(bouquet.song || "")) setupMusic(bouquet.song);
  // wrapper + ribbon colours (also used by the tag front)
  if (/^#[0-9a-f]{3,8}$/i.test(bouquet.wrap)) document.documentElement.style.setProperty("--wrap", bouquet.wrap);
  if (/^#[0-9a-f]{3,8}$/i.test(bouquet.ribbon)) document.documentElement.style.setProperty("--ribbon", bouquet.ribbon);

  fit();
  addEventListener("resize", fit);
  $("replayBtn").addEventListener("click", () => play(bouquet));
  document.fonts?.ready.then(() => play(bouquet)) ?? play(bouquet);
}
