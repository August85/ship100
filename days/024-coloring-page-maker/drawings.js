// Hand-drawn line art for Coloring Page Maker. Every drawing lives in a 200×200 box.
// Class "r" = a closed region you can colour (white fill, black outline).
// Class "d" = a detail line (no fill). Class "k" = solid black (eyes, nostrils).
// Order matters: later shapes sit on top of earlier ones.

const R = (tag, attrs) => `<${tag} class="r" ${attrs}/>`;
const D = (d) => `<path class="d" d="${d}"/>`;
const K = (cx, cy, r) => `<circle class="k" cx="${cx}" cy="${cy}" r="${r}"/>`;
const circle = (cx, cy, r) => R("circle", `cx="${cx}" cy="${cy}" r="${r}"`);
const ellipse = (cx, cy, rx, ry) => R("ellipse", `cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"`);
const rect = (x, y, w, h, rx = 0) => R("rect", `x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`);
const poly = (pts) => R("polygon", `points="${pts}"`);
const path = (d) => R("path", `d="${d}"`);

function starPoints(cx, cy, outer, inner, n = 5) {
  const pts = [];
  for (let i = 0; i < n * 2; i++) {
    const rad = i % 2 ? inner : outer;
    const a = -Math.PI / 2 + (i * Math.PI) / n;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(1)},${(cy + rad * Math.sin(a)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function sunRays(cx, cy, r1, r2, n = 8) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    const w = Math.PI / n / 1.8;
    const p = (rad, ang) => `${(cx + rad * Math.cos(ang)).toFixed(1)},${(cy + rad * Math.sin(ang)).toFixed(1)}`;
    out += poly(`${p(r1, a - w)} ${p(r2, a)} ${p(r1, a + w)}`);
  }
  return out;
}

const wheel = (cx, cy, r) => circle(cx, cy, r) + circle(cx, cy, Math.round(r * 0.4));

export const THEMES = [
  {
    id: "animals",
    name: "Animals",
    items: [
      {
        word: "cat",
        svg:
          path("M138 165 C178 168 186 120 165 104 C160 100 154 106 158 111 C172 126 166 152 136 152 Z") +
          ellipse(100, 140, 45, 40) +
          poly("66,64 70,22 98,46") + poly("134,64 130,22 102,46") +
          poly("75,50 76,33 88,44") + poly("125,50 124,33 112,44") +
          circle(100, 80, 38) +
          K(86, 74, 4.5) + K(114, 74, 4.5) +
          poly("94,86 106,86 100,93") +
          D("M100 93 Q100 101 92 101 M100 93 Q100 101 108 101") +
          D("M58 86 L82 91 M58 98 L82 96 M142 86 L118 91 M142 98 L118 96") +
          ellipse(84, 176, 13, 7) + ellipse(116, 176, 13, 7),
      },
      {
        word: "fish",
        svg:
          circle(28, 62, 7) + circle(20, 40, 4.5) +
          path("M78 66 Q100 32 128 70 Z") +
          path("M138 100 L182 66 Q172 100 182 134 Z") +
          ellipse(95, 100, 56, 38) +
          D("M86 76 Q72 100 86 124") +
          D("M104 88 q9 6 0 13 M120 88 q9 6 0 13 M112 104 q9 6 0 13 M128 104 q9 6 0 13") +
          circle(63, 92, 10) + K(65, 92, 4.5) +
          D("M42 108 Q48 113 55 108") +
          path("M90 128 Q100 150 116 132 Z"),
      },
      {
        word: "turtle",
        svg:
          path("M42 122 L22 132 L44 134 Z") +
          ellipse(62, 142, 13, 17) + ellipse(138, 142, 13, 17) +
          ellipse(162, 112, 21, 17) +
          path("M38 130 Q38 58 100 58 Q162 58 162 130 Z") +
          rect(34, 124, 132, 14, 7) +
          poly("82,80 118,80 128,104 100,118 72,104") +
          D("M82 80 L70 64 M118 80 L130 64 M72 104 L42 112 M128 104 L158 112 M100 118 L100 124") +
          K(168, 106, 3.5) + D("M164 118 Q171 122 179 116"),
      },
      {
        word: "owl",
        svg:
          rect(28, 178, 144, 11, 5) +
          poly("54,62 58,24 86,48") + poly("146,62 142,24 114,48") +
          ellipse(100, 110, 56, 68) +
          ellipse(100, 132, 32, 38) +
          D("M86 122 q7 7 14 0 q7 7 14 0 M86 142 q7 7 14 0 q7 7 14 0") +
          path("M50 95 Q36 135 62 165 Q70 125 50 95 Z") + path("M150 95 Q164 135 138 165 Q130 125 150 95 Z") +
          circle(78, 82, 18) + circle(122, 82, 18) + K(80, 83, 7) + K(120, 83, 7) +
          poly("93,100 107,100 100,114") +
          D("M86 172 v14 M94 172 v14 M106 172 v14 M114 172 v14"),
      },
      {
        word: "pig",
        svg:
          poly("62,60 56,26 90,46") + poly("138,60 144,26 110,46") +
          circle(100, 102, 60) +
          circle(64, 122, 9) + circle(136, 122, 9) +
          K(78, 86, 5.5) + K(122, 86, 5.5) +
          ellipse(100, 116, 27, 19) +
          `<ellipse class="k" cx="91" cy="116" rx="4" ry="6"/>` +
          `<ellipse class="k" cx="109" cy="116" rx="4" ry="6"/>` +
          D("M84 144 Q100 153 116 144"),
      },
      {
        word: "snail",
        svg:
          rect(152, 108, 26, 50, 12) +
          rect(24, 145, 152, 22, 11) +
          D("M158 92 L150 64 M172 92 L180 64") + K(150, 62, 5.5) + K(180, 62, 5.5) +
          circle(165, 104, 16) + K(169, 102, 3.5) + D("M160 113 Q166 118 173 112") +
          circle(92, 108, 48) +
          D("M92 108 a6 6 0 0 1 12 0 a12 12 0 0 1 -24 0 a18 18 0 0 1 36 0 a24 24 0 0 1 -48 0 a30 30 0 0 1 60 0"),
      },
    ],
  },
  {
    id: "vehicles",
    name: "Vehicles",
    items: [
      {
        word: "car",
        svg:
          path("M18 132 L18 108 Q18 96 32 96 L54 96 L74 64 L132 64 L156 96 L170 96 Q184 96 184 110 L184 132 Z") +
          poly("79,72 97,72 97,92 64,92") + poly("105,72 128,72 146,92 105,92") +
          D("M101 96 L101 130 M108 106 h12") +
          circle(176, 110, 5) + rect(14, 112, 12, 8, 3) +
          wheel(56, 134, 20) + wheel(148, 134, 20) +
          D("M8 156 H192"),
      },
      {
        word: "bus",
        svg:
          rect(14, 46, 172, 100, 14) +
          rect(24, 60, 28, 30, 4) + rect(60, 60, 28, 30, 4) + rect(96, 60, 28, 30, 4) +
          rect(132, 60, 22, 76, 3) + rect(160, 60, 18, 40, 4) +
          D("M14 108 H132 M143 60 V136") +
          circle(176, 124, 5) +
          wheel(52, 148, 18) + wheel(150, 148, 18) +
          D("M8 168 H192"),
      },
      {
        word: "boat",
        svg:
          rect(96, 18, 7, 114) +
          poly("103,18 128,25 103,33") +
          poly("92,36 92,120 34,120") + poly("108,46 108,120 158,120") +
          path("M22 128 L178 128 L152 166 L48 166 Z") +
          circle(70, 146, 6) + circle(100, 146, 6) + circle(130, 146, 6) +
          D("M10 176 q15 -10 30 0 t30 0 t30 0 t30 0 t30 0 t30 0"),
      },
      {
        word: "train",
        svg:
          circle(62, 30, 10) + circle(82, 18, 8) + circle(100, 9, 6) +
          path("M50 82 L44 44 L76 44 L70 82 Z") +
          rect(28, 80, 86, 54, 10) +
          rect(110, 52, 62, 82, 6) + rect(102, 42, 78, 14, 4) +
          rect(124, 66, 32, 28, 4) +
          poly("28,118 12,140 28,140") +
          rect(22, 132, 156, 10, 4) +
          wheel(55, 148, 17) + wheel(95, 148, 17) + wheel(145, 146, 21) +
          D("M8 172 H192"),
      },
      {
        word: "plane",
        svg:
          path("M136 46 a10 10 0 0 1 14 -10 a14 14 0 0 1 26 4 a9 9 0 0 1 2 18 L141 58 a7 7 0 0 1 -5 -12 Z") +
          poly("88,92 118,92 100,56 84,56") +
          poly("36,102 22,58 58,98") +
          path("M28 104 Q28 88 48 88 L150 88 Q184 92 184 106 Q184 120 150 120 L44 120 Q28 120 28 104 Z") +
          path("M150 94 Q170 96 175 105 L150 105 Z") +
          circle(70, 102, 5) + circle(88, 102, 5) + circle(106, 102, 5) + circle(124, 102, 5) +
          poly("84,112 124,112 98,164 74,164") +
          path("M18 170 a8 8 0 0 1 12 -8 a12 12 0 0 1 22 3 a8 8 0 0 1 0 15 L22 180 a6 6 0 0 1 -4 -10 Z"),
      },
      {
        word: "truck",
        svg:
          rect(14, 54, 112, 82, 5) +
          D("M42 54 V136 M70 54 V136 M98 54 V136") +
          path("M126 78 L160 78 L184 106 L184 136 L126 136 Z") +
          poly("134,87 157,87 173,106 134,106") +
          circle(178, 122, 4) +
          wheel(50, 140, 18) + wheel(156, 140, 18) +
          D("M8 160 H192"),
      },
    ],
  },
  {
    id: "space",
    name: "Space",
    items: [
      {
        word: "rocket",
        svg:
          path("M80 148 Q85 184 100 194 Q115 184 120 148 Z") + path("M90 148 Q95 170 100 176 Q105 170 110 148 Z") +
          path("M72 116 L44 160 L74 150 Z") + path("M128 116 L156 160 L126 150 Z") +
          path("M100 18 Q142 60 130 150 L70 150 Q58 60 100 18 Z") +
          path("M100 18 Q120 36 128 58 L72 58 Q80 36 100 18 Z") +
          circle(100, 94, 17) + D("M90 90 a10 10 0 0 1 8 -8") +
          rect(98, 120, 4, 30) +
          poly(starPoints(32, 46, 12, 5)) + poly(starPoints(170, 92, 10, 4)) + poly(starPoints(36, 130, 8, 3.5)),
      },
      {
        word: "moon",
        svg:
          path("M100 25 A75 75 0 0 0 100 175 A100 100 0 0 1 100 25 Z") +
          D("M44 88 q8 6 16 0") + D("M44 124 q9 9 18 2") +
          poly(starPoints(142, 58, 20, 8)) + poly(starPoints(160, 132, 14, 6)) + poly(starPoints(118, 168, 9, 4)) +
          circle(176, 40, 4) + circle(128, 108, 3),
      },
      {
        word: "star",
        svg:
          poly(starPoints(100, 108, 86, 36)) +
          K(87, 104, 5.5) + K(113, 104, 5.5) +
          D("M89 120 Q100 130 111 120") +
          circle(78, 117, 5) + circle(122, 117, 5),
      },
      {
        word: "planet",
        svg:
          path("M12 108 A88 26 0 0 1 188 108 L170 108 A70 14 0 0 0 30 108 Z") +
          circle(100, 102, 52) +
          D("M54 80 Q100 92 146 80 M50 112 Q100 124 150 112") +
          circle(82, 92, 7) + circle(118, 70, 5) +
          path("M12 108 A88 26 0 0 0 188 108 L170 108 A70 14 0 0 1 30 108 Z") +
          poly(starPoints(30, 40, 11, 4.5)) + poly(starPoints(172, 166, 9, 4)),
      },
      {
        word: "sun",
        svg:
          sunRays(100, 100, 52, 92, 10) +
          circle(100, 100, 48) +
          K(84, 92, 5.5) + K(116, 92, 5.5) +
          D("M82 112 Q100 128 118 112") +
          circle(72, 108, 6) + circle(128, 108, 6),
      },
      {
        word: "ufo",
        svg:
          poly("78,122 122,122 156,190 44,190") +
          D("M100 54 V38") + circle(100, 33, 6) +
          path("M68 98 Q68 54 100 54 Q132 54 132 98 Z") +
          K(91, 80, 4.5) + K(109, 80, 4.5) + D("M93 90 Q100 95 107 90") +
          ellipse(100, 106, 78, 22) +
          D("M30 104 Q100 120 170 104") +
          circle(56, 110, 6) + circle(82, 115, 6) + circle(118, 115, 6) + circle(144, 110, 6) +
          poly(starPoints(28, 42, 10, 4)) + poly(starPoints(172, 50, 12, 5)),
      },
    ],
  },
  {
    id: "food",
    name: "Food",
    items: [
      {
        word: "apple",
        svg:
          path("M100 62 C70 40 28 60 34 112 C40 162 76 182 100 166 C124 182 160 162 166 112 C172 60 130 40 100 62 Z") +
          path("M98 62 Q94 40 104 26 L110 29 Q102 42 104 62 Z") +
          path("M106 46 Q126 24 148 34 Q128 58 106 46 Z") +
          D("M58 92 Q54 112 64 128"),
      },
      {
        word: "carrot",
        svg:
          path("M90 62 Q66 24 80 14 Q96 34 100 58 Z") +
          path("M100 58 Q98 14 112 8 Q118 34 108 58 Z") +
          path("M110 62 Q124 24 142 24 Q134 46 116 64 Z") +
          path("M68 62 Q100 50 132 62 Q122 130 100 188 Q78 130 68 62 Z") +
          D("M80 86 h14 M108 104 h14 M84 126 h12 M104 150 h9"),
      },
      {
        word: "ice cream",
        svg:
          poly("64,100 136,100 100,186") +
          D("M69 110 L114 150 M77 130 L106 170 M131 110 L86 150 M123 130 L94 170") +
          path("M58 102 Q50 50 100 44 Q150 50 142 102 Q132 92 121 102 Q110 92 100 102 Q90 92 79 102 Q68 92 58 102 Z") +
          D("M100 30 Q104 18 113 13") + circle(100, 36, 9),
      },
      {
        word: "pizza",
        svg:
          path("M100 186 L38 50 Q100 30 162 50 Z") +
          path("M38 50 Q100 30 162 50 L156 64 Q100 46 44 64 Z") +
          circle(100, 84, 12) + circle(78, 112, 10) + circle(112, 122, 10) + circle(100, 156, 8) +
          D("M70 80 l6 4 M128 92 l-5 5 M92 136 l6 2"),
      },
      {
        word: "cupcake",
        svg:
          poly("54,110 146,110 130,182 70,182") +
          D("M76 110 L83 182 M100 110 V182 M124 110 L117 182") +
          path("M46 114 Q36 90 62 84 Q58 58 86 62 Q96 38 114 62 Q142 58 138 84 Q164 90 154 114 Z") +
          D("M70 98 l8 -4 M96 80 l4 8 M122 96 l8 3 M112 72 l-6 5 M84 102 l5 5") +
          D("M100 40 Q102 28 110 22") + circle(100, 44, 10),
      },
      {
        word: "banana",
        svg:
          path("M36 60 L32 42 L48 40 L54 56 Z") +
          path("M36 58 Q44 150 140 152 Q168 150 178 134 Q120 140 86 110 Q60 86 56 54 Z") +
          D("M50 72 Q66 128 138 142") +
          path("M178 134 L184 140 L176 144 L172 138 Z"),
      },
    ],
  },
];
