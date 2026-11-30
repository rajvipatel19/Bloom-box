// Shared by the builder (index.html) and the receiver page (view.html).
// Flowers are placed into pre-designed "slots" so a bouquet always looks arranged.

const FLOWERS = {
  rose:          { kind: "main",   h: 290 },
  sunflower:     { kind: "main",   h: 300 },
  lily:          { kind: "main",   h: 300 },
  "white-rose": { kind: "main", h: 290 },
  "babys-breath": { kind: "filler", h: 260 },
  eucalyptus:    { kind: "filler", h: 320 },
  lavender:      { kind: "filler", h: 330 },
  fern:          { kind: "filler", h: 300 },
};

// Each slot: angle (deg, 0 = straight up) and length (1 = full height).
// Listed in the order they fill up when you just tap.
const SLOTS = {
  main: [
    [0, 1.0], [-15, .94], [15, .94], [-7, .8], [7, .8], [-28, .86], [28, .86],
    [0, .72], [-20, .74], [20, .74], [-38, .78], [38, .78],
  ],
  filler: [
    [-9, 1.1], [9, 1.1], [-23, 1.04], [23, 1.04], [0, 1.15], [-35, .98], [35, .98],
    [-46, .9], [46, .9], [-16, .9], [16, .9],
  ],
};

// Build the <img> for one stem sitting in a slot. It pivots from the stem end (see .placed in CSS).
function stemImage(flower, slot, rotate) {
  const { kind, h } = FLOWERS[flower];
  const [, len] = SLOTS[kind][slot];
  const img = document.createElement("img");
  img.className = "placed";
  img.src = `images/${flower}.webp`;
  img.alt = flower.replace("-", " ");
  img.draggable = false;
  img.style.height = `${Math.round(h * len)}px`;
  img.style.rotate = `${rotate}deg`;
  img.style.zIndex = (kind === "main" ? 20 : 5) + Math.round((1.2 - len) * 10);
  return img;
}
