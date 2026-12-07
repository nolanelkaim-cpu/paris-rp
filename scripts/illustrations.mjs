/**
 * Génère les illustrations originales du site (public/images/*.svg).
 * Elles servent de visuels de départ : remplacez-les par vos captures de jeu
 * depuis l'administration. Relancer : node scripts/illustrations.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../public/images/', import.meta.url));
mkdirSync(out, { recursive: true });

let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const between = (a, b) => Math.round(a + rand() * (b - a));

const rect = (x, y, w, h, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const circle = (cx, cy, r, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
const path = (d, fill, extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;

const defs = `<defs>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#080B12"/><stop offset=".55" stop-color="#182543"/><stop offset=".85" stop-color="#4a2c49"/><stop offset="1" stop-color="#8a3a3d"/></linearGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26213a"/><stop offset="1" stop-color="#080B12"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></radialGradient>
<radialGradient id="redglow"><stop offset="0" stop-color="#D71920" stop-opacity=".7"/><stop offset="1" stop-color="#D71920" stop-opacity="0"/></radialGradient>
<radialGradient id="blueglow"><stop offset="0" stop-color="#4f8cff" stop-opacity=".75"/><stop offset="1" stop-color="#4f8cff" stop-opacity="0"/></radialGradient>
</defs>`;

const sky = (w, h) => {
  let s = rect(0, 0, w, h, 'url(#sky)');
  for (let i = 0; i < w / 18; i++) s += circle(between(0, w), between(0, h * 0.45), rand() < 0.1 ? 1.6 : 0.9, '#fff', `opacity="${(0.2 + rand() * 0.6).toFixed(2)}"`);
  return s;
};

/** Immeuble haussmannien : façade, balcons filants, toit en zinc et cheminées. */
const building = (x, base, w, h, tone = '#151a29', roof = '#0f1320', lit = 0.4) => {
  const top = base - h;
  const rh = Math.min(46, h * 0.22);
  let s = '';
  for (let i = 0; i < between(1, 3); i++) {
    const cx = x + between(14, Math.max(15, w - 24));
    s += rect(cx, top - rh - 18, 9, 22, roof) + rect(cx - 2, top - rh - 21, 13, 4, '#3a2630');
  }
  s += path(`M${x} ${top}L${x + 12} ${top - rh}H${x + w - 12}L${x + w} ${top}Z`, roof);
  s += rect(x, top, w, h, tone);
  const cols = Math.max(2, Math.floor((w - 12) / 24));
  const gap = (w - 12) / cols;
  for (let c = 0; c < cols; c++) {
    const wx = Math.round(x + 6 + c * gap + gap / 2 - 4);
    if (c % 2 === 0) s += path(`M${wx - 1} ${top - 6}v-${rh * 0.45}l5 -5l5 5v${rh * 0.45}Z`, rand() < lit ? '#f2b66d' : '#262d42');
    for (let y = top + 12; y < base - 24; y += 30) {
      const on = rand() < lit;
      s += rect(wx, y, 8, 17, on ? (rand() < 0.3 ? '#ffe3b0' : '#e9a35c') : '#262d42', on ? `opacity="${(0.65 + rand() * 0.35).toFixed(2)}"` : '');
    }
  }
  for (const y of [top + 31, top + 91]) if (y < base - 20) s += rect(x, y, w, 3, '#05070c', 'opacity=".8"');
  s += rect(x, top, w, 3, '#2c3348');
  return s;
};

const skyline = (from, to, base, min, max, tone, roof, lit) => {
  let s = '';
  for (let x = from; x < to; ) {
    const w = between(70, 150);
    s += building(x, base, w, between(min, max), tone, roof, lit);
    x += w + between(0, 6);
  }
  return s;
};

/** Tour Eiffel stylisée, dessinée à partir de son sommet. */
const eiffel = (cx, base, h, color = '#e8a765') => {
  const y = (t) => +(base - h * t).toFixed(1);
  const x = (v) => +(cx + v * h).toFixed(1);
  const side = (d) => `M${x(0.27 * d)} ${y(0)}C${x(0.19 * d)} ${y(0.07)} ${x(0.14 * d)} ${y(0.13)} ${x(0.12 * d)} ${y(0.2)}L${x(0.065 * d)} ${y(0.42)}C${x(0.04 * d)} ${y(0.55)} ${x(0.018 * d)} ${y(0.72)} ${x(0.012 * d)} ${y(0.9)}`;
  let s = circle(cx, y(0.35), h * 0.5, 'url(#glow)', 'opacity=".55"');
  s += `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-width="${h * 0.008}">`;
  s += `<path d="${side(1)}"/><path d="${side(-1)}"/>`;
  s += `<path d="M${x(-0.17)} ${y(0)}Q${cx} ${y(0.24)} ${x(0.17)} ${y(0)}"/>`;
  const half = (t) => (t < 0.2 ? 0.27 - (t / 0.2) * 0.15 : t < 0.42 ? 0.12 - ((t - 0.2) / 0.22) * 0.055 : 0.065 - ((t - 0.42) / 0.48) * 0.053);
  s += `<g stroke-width="${h * 0.0028}" opacity=".75">`;
  for (let t = 0.2; t < 0.86; t += 0.045) {
    const n = Math.min(0.9, t + 0.045);
    s += `<path d="M${x(-half(t))} ${y(t)}L${x(half(n))} ${y(n)}M${x(half(t))} ${y(t)}L${x(-half(n))} ${y(n)}M${x(-half(t))} ${y(t)}H${x(half(t))}"/>`;
  }
  s += `</g><path d="M${cx} ${y(0.9)}V${y(1)}"/></g>`;
  s += rect(x(-0.15), y(0.215), h * 0.3, h * 0.022, color) + rect(x(-0.085), y(0.43), h * 0.17, h * 0.018, color) + rect(x(-0.025), y(0.915), h * 0.05, h * 0.03, color);
  s += circle(cx, y(1), h * 0.05, 'url(#redglow)') + circle(cx, y(1), h * 0.007, '#fff');
  return s;
};

const lamp = (x, base, h = 90) => circle(x, base - h, 38, 'url(#glow)') + rect(x - 2, base - h, 4, h, '#05070c') + circle(x, base - h, 6, '#ffe3b0') + rect(x - 9, base - h - 10, 18, 4, '#05070c');
const tree = (x, base, r) => rect(x - 3, base - r, 6, r, '#05070c') + circle(x, base - r * 1.7, r, '#111c22') + circle(x - r * 0.6, base - r * 1.2, r * 0.7, '#0d171c') + circle(x + r * 0.6, base - r * 1.25, r * 0.7, '#15232a');
const ground = (y, w, h) => rect(0, y, w, h - y, '#0b0f19') + rect(0, y, w, 4, '#242b3d') + Array.from({ length: Math.ceil(w / 130) }, (_, i) => rect(i * 130 + 20, y + (h - y) * 0.62, 60, 5, '#c9cbd4', 'opacity=".35"')).join('');
const person = (x, base, color, s = 1) => `<g transform="translate(${x} ${base}) scale(${s})">${circle(0, -78, 11, '#d9b49a')}${path('M-17 -64q17 -8 34 0l4 38h-9v26h-9l-3 -22l-3 22h-9v-26h-9Z', color)}</g>`;

/** Véhicule générique (aucun emblème officiel). type: car | van | truck */
const vehicle = (x, base, s, { body, stripe, type = 'car', beacon, label }) => {
  let g = `<g transform="translate(${x} ${base}) scale(${s})">`;
  g += `<ellipse cx="150" cy="2" rx="190" ry="11" fill="#000" opacity=".5"/>`;
  let roofY;
  if (type === 'car') {
    roofY = -108;
    g += path('M0 -22v-32q2 -14 20 -17l42 -7l34 -26q8 -5 18 -5h74q13 0 22 9l30 30l44 9q15 4 16 17v22q0 8 -9 8H9q-9 0 -9 -8Z', body);
    g += path('M75 -75l28 -23q5 -4 12 -4h27v30H77Zm79 -27h30q9 0 15 6l23 24h-68Z', '#233757');
    g += rect(8, -47, 284, 13, stripe);
  } else if (type === 'van') {
    roofY = -142;
    g += path('M0 -20v-112q0 -10 12 -10h190q14 0 24 12l38 48l30 8q12 4 12 16v38q0 7 -9 7H9q-9 0 -9 -7Z', body);
    g += path('M205 -128h6q8 0 14 8l28 38h-48Z', '#233757') + rect(140, -126, 50, 40, '#233757');
    g += rect(4, -66, 298, 16, stripe);
  } else {
    roofY = -150;
    g += rect(0, -132, 206, 112, body, 'rx="6"') + path('M214 -20v-130h58q12 0 20 12l20 38q5 9 5 20v53q0 7 -8 7Z', body);
    g += path('M236 -138h36q7 0 11 7l20 40h-67Z', '#233757') + rect(4, -62, 310, 14, stripe);
    for (let i = 0; i < 4; i++) g += rect(14 + i * 47, -122, 40, 52, '#000', 'opacity=".22" rx="3"');
    g += path('M8 -148H200M8 -160H200', 'none', 'stroke="#c9cbd4" stroke-width="4"') + Array.from({ length: 10 }, (_, i) => rect(12 + i * 20, -160, 4, 12, '#c9cbd4')).join('');
  }
  if (beacon) g += circle(type === 'truck' ? 255 : 150, roofY - 6, 70, beacon === '#4f8cff' ? 'url(#blueglow)' : 'url(#glow)') + rect(type === 'truck' ? 235 : 128, roofY - 8, 44, 10, beacon, 'rx="4"');
  if (label) g += `<text x="152" y="-24" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="15" fill="${stripe}">${label}</text>`;
  for (const cx of [62, 242]) g += circle(cx, -16, 29, '#05070c') + circle(cx, -16, 13, '#7d8296') + circle(cx, -16, 5, '#1b2032');
  g += rect(type === 'truck' ? 308 : 296, -52, 8, 14, '#ffe3b0') + rect(-3, -52, 7, 14, '#D71920');
  return g + '</g>';
};

const svg = (name, w, h, body, title) => writeFileSync(`${out}${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice"><title>${title}</title>${defs}${body}</svg>`);

// Panorama d'accueil : la tour est placée à droite pour laisser respirer le texte.
{
  const W = 1920, H = 1080;
  let b = sky(W, H);
  b += `<g opacity=".55">${skyline(0, W, 780, 90, 180, '#202844', '#1a2038', 0.18)}</g>`;
  b += eiffel(1370, 800, 640);
  b += skyline(-20, 1120, 850, 100, 210, '#141a2c', '#0e1321', 0.38) + skyline(1650, W, 850, 110, 220, '#141a2c', '#0e1321', 0.38) + skyline(1120, 1650, 850, 40, 85, '#111727', '#0c111e', 0.4);
  b += rect(0, 850, W, 230, 'url(#water)');
  for (let i = 0; i < 220; i++) {
    const near = rand() < 0.4;
    const x = near ? between(1280, 1460) : between(0, W), y = between(866, 1070);
    b += rect(x, y, between(8, near ? 90 : 46), 2, near ? '#f2b66d' : rand() < 0.15 ? '#D71920' : '#d99a66', `opacity="${(0.1 + rand() * 0.45).toFixed(2)}"`);
  }
  svg('paris-panorama', W, H, b, 'Illustration : Paris à la tombée de la nuit, la Seine et la tour Eiffel');
}


/** Personnage « blocs » façon avatars Roblox (créé pour ce site, sans reprendre de marque ni de personnage). */
const blocky = (x, base, s, o = {}) => {
  const skin = o.skin ?? '#e6b98f', shirt = o.shirt ?? '#3b5aa8', legs = o.legs ?? '#26304f';
  let g = rect(-22, -44, 20, 44, legs) + rect(2, -44, 20, 44, legs) + rect(-22, -4, 20, 8, '#10131c') + rect(2, -4, 20, 8, '#10131c');
  g += rect(-26, -96, 52, 54, shirt) + rect(-44, -96, 18, 50, o.sleeve ?? shirt) + rect(26, -96, 18, 50, o.sleeve ?? shirt);
  g += rect(-44, -50, 18, 10, skin) + rect(26, -50, 18, 10, skin);
  if (o.vest) g += rect(-26, -96, 52, 54, o.vest, 'opacity=".9"') + rect(-26, -76, 52, 7, '#f2f3f7') + rect(-26, -62, 52, 7, '#f2f3f7');
  if (o.badge) g += rect(8, -86, 10, 12, o.badge);
  if (o.cross) g += rect(-4, -88, 8, 26, o.cross) + rect(-13, -79, 26, 8, o.cross);
  g += `<rect x="-17" y="-132" width="34" height="34" rx="6" fill="${skin}"/>` + circle(-6, -118, 2.6, '#1a1d29') + circle(6, -118, 2.6, '#1a1d29') + path('M-7 -108q7 6 14 0', 'none', 'stroke="#1a1d29" stroke-width="2.4" stroke-linecap="round"');
  if (o.hat === 'cap') g += rect(-19, -140, 38, 12, o.hatColor ?? '#1b2f66', 'rx="3"') + rect(-19, -131, 46, 5, o.hatColor ?? '#1b2f66');
  if (o.hat === 'helmet') g += path('M-20 -128q0 -26 20 -26t20 26Z', o.hatColor ?? '#e1b422') + rect(-22, -131, 44, 5, o.hatColor ?? '#e1b422');
  if (o.hat === 'hair') g += path('M-18 -126q0 -22 18 -22t18 22l-6 -8h-24Z', o.hatColor ?? '#3b2a20');
  return `<g transform="translate(${x} ${base}) scale(${s})">${g}</g>`;
};

const scene = (name, title, draw) => {
  seed = name.length * 7919 + name.charCodeAt(0);
  svg(name, 1200, 800, draw(1200, 800), `Illustration : ${title}`);
};

scene('tour-eiffel', 'la tour Eiffel', (w, h) => sky(w, h) + eiffel(600, 700, 620) + skyline(0, 360, 710, 70, 140, '#111727', '#0c111e', 0.4) + skyline(850, w, 710, 70, 140, '#111727', '#0c111e', 0.4) + ground(710, w, h) + [330, 400, 800, 870].map((x) => tree(x, 712, 30)).join(''));

scene('avenue', 'une avenue parisienne', (w, h) => {
  let b = sky(w, h) + eiffel(600, 520, 280);
  for (let i = 0; i < 4; i++) {
    const wd = 190 - i * 34, off = [0, 190, 346, 468][i], base = 760 - i * 70, ht = 520 - i * 105;
    b += building(off, base, wd, ht, '#171d2f', '#0e1321', 0.45) + building(w - off - wd, base, wd, ht, '#171d2f', '#0e1321', 0.45);
  }
  b += path('M560 515H640L1120 800H80Z', '#0d111c');
  for (let i = 0; i < 6; i++) b += path(`M${598 - i} ${540 + i * i * 8}h${4 + i * 2}l${2 + i} ${14 + i * 6}h-${8 + i * 4}Z`, '#c9cbd4', 'opacity=".6"');
  return b + [[470, 590, 55], [730, 590, 55], [330, 680, 90], [870, 680, 90], [140, 790, 140], [1060, 790, 140]].map(([x, y, l]) => lamp(x, y, l)).join('');
});

scene('arc-de-triomphe', "l'Arc de Triomphe", (w, h) => {
  let b = sky(w, h) + skyline(0, w, 650, 80, 150, '#171d2f', '#0f1423', 0.25) + circle(600, 560, 420, 'url(#glow)', 'opacity=".5"');
  const s = '#b8916d', d = '#8d6b52';
  b += path('M370 690V250H830V690H690V520A90 100 0 0 0 510 520V690Z', s);
  b += rect(350, 232, 500, 26, '#d0aa83') + rect(385, 170, 430, 62, s) + rect(370, 155, 460, 18, '#d0aa83') + rect(370, 340, 460, 16, d);
  for (let x = 400; x < 800; x += 34) b += rect(x, 185, 16, 32, d) + rect(x, 274, 18, 46, d);
  for (const x of [398, 718]) b += rect(x, 390, 84, 190, d) + rect(x + 12, 404, 60, 162, '#a17c5f');
  b += path('M530 690V530A70 80 0 0 1 670 530V690Z', '#2a2030') + circle(600, 668, 40, 'url(#redglow)');
  return b + ground(690, w, h) + [160, 270, 930, 1040].map((x) => tree(x, 692, 42)).join('') + lamp(320, 692, 110) + lamp(880, 692, 110);
});

scene('batiments', 'des immeubles haussmanniens', (w, h) => sky(w, h) + building(20, 700, 330, 430, '#1b2135', '#0f1423', 0.5) + building(360, 700, 480, 500, '#222a41', '#121829', 0.55) + building(850, 700, 330, 410, '#1b2135', '#0f1423', 0.45) + rect(380, 640, 440, 60, '#0a0d16') + [410, 495, 580, 665, 750].map((x) => rect(x, 652, 52, 48, '#e9a35c', 'opacity=".8"')).join('') + rect(380, 626, 440, 16, '#D71920') + ground(700, w, h) + lamp(180, 702, 130) + lamp(1020, 702, 130));

const street = (w, h) => sky(w, h) + skyline(-10, w, 620, 180, 330, '#161c2d', '#0e1321', 0.35) + ground(620, w, h);

scene('police', 'un véhicule de police en patrouille', (w, h) => street(w, h) + vehicle(230, 725, 2.4, { body: '#e9ebf2', stripe: '#1f4fb8', beacon: '#4f8cff', label: 'POLICE' }) + blocky(1075, 740, 1.7, { shirt: '#1b2f66', legs: '#141b33', hat: 'cap', badge: '#e0a114' }) + blocky(1185, 745, 1.55, { shirt: '#1b2f66', legs: '#141b33', hat: 'cap', hatColor: '#1b2f66', skin: '#9b6a49', badge: '#e0a114' }));
scene('pompiers', 'un camion de pompiers en intervention', (w, h) => street(w, h) + vehicle(225, 730, 2.4, { body: '#c4161c', stripe: '#f2f3f7', type: 'truck', beacon: '#4f8cff', label: 'SECOURS' }) + blocky(1075, 745, 1.7, { shirt: '#2a2f3d', legs: '#2a2f3d', vest: '#d9631f', hat: 'helmet' }) + blocky(1185, 750, 1.55, { shirt: '#2a2f3d', legs: '#2a2f3d', vest: '#d9631f', hat: 'helmet', hatColor: '#c4161c', skin: '#9b6a49' }));
scene('samu', 'une ambulance en intervention', (w, h) => street(w, h) + vehicle(240, 730, 2.4, { body: '#eef0f5', stripe: '#e0a114', type: 'van', beacon: '#4f8cff', label: 'SAMU' }) + blocky(1075, 745, 1.7, { shirt: '#f2f3f7', legs: '#2f7d55', cross: '#c4161c', hat: 'hair' }) + blocky(1185, 750, 1.55, { shirt: '#2f7d55', legs: '#2f7d55', hat: 'hair', hatColor: '#171717', skin: '#9b6a49' }));
scene('gendarmerie', 'un véhicule de gendarmerie', (w, h) => sky(w, h) + `<g opacity=".8">${skyline(0, w, 600, 60, 130, '#171d2f', '#0f1423', 0.2)}</g>` + [80, 220, 990, 1120].map((x) => tree(x, 630, 62)).join('') + ground(620, w, h) + vehicle(240, 730, 2.4, { body: '#1b2f66', stripe: '#e9ebf2', type: 'van', beacon: '#4f8cff', label: 'GENDARMERIE' }) + blocky(1075, 745, 1.7, { shirt: '#1b2f66', legs: '#10172f', hat: 'cap', hatColor: '#10172f', badge: '#d8d8e0' }) + blocky(1185, 750, 1.55, { shirt: '#1b2f66', legs: '#10172f', hat: 'cap', hatColor: '#10172f', skin: '#c58f66', badge: '#d8d8e0' }));
scene('municipal', 'un agent des services municipaux et son véhicule', (w, h) => street(w, h) + vehicle(120, 725, 2, { body: '#2f7d55', stripe: '#e9ebf2', type: 'van', beacon: '#f2a33c', label: 'VOIRIE' }) + person(890, 730, '#e1701f', 2.4) + path('M960 730l30 -90l30 90Z', '#e1701f') + rect(972, 690, 36, 12, '#fff') + lamp(1100, 702, 190));
scene('citoyens', 'des Parisiens à la terrasse d’un café', (w, h) => {
  let b = sky(w, h) + building(0, 640, 260, 360) + building(940, 640, 260, 390) + building(270, 640, 660, 430, '#232b42', '#121829', 0.5);
  b += rect(300, 450, 600, 190, '#0a0d16') + [330, 470, 610, 750].map((x) => rect(x, 478, 120, 162, '#d9924f', 'opacity=".75"')).join('');
  b += path('M280 405H920L945 460H255Z', '#D71920') + Array.from({ length: 12 }, (_, i) => circle(283 + i * 57.5, 461, 28, '#D71920')).join('') + ground(640, w, h);
  for (const [x, c] of [[340, '#3b5aa8'], [600, '#b9b4c8'], [850, '#7a3d63']]) b += blocky(x - 55, 735, 1.15, { shirt: c, legs: '#2b2f40', hat: 'hair', hatColor: '#2b1d16' }) + rect(x - 22, 668, 64, 7, '#c9cbd4') + rect(x + 7, 675, 6, 60, '#7d8296');
  return b + blocky(1030, 745, 1.5, { shirt: '#a8312f', legs: '#2b2f40', hat: 'hair', hatColor: '#d6b25e', skin: '#c58f66' }) + lamp(140, 642, 170);
});
scene('commerces', 'des commerces de quartier', (w, h) => {
  let b = sky(w, h) + building(0, 520, 400, 300) + building(400, 520, 400, 340, '#222a41') + building(800, 520, 400, 290) + rect(0, 460, w, 200, '#111624');
  [['#8c1d24', 40], ['#1f5946', 430], ['#25427c', 820]].forEach(([c, x]) => {
    b += rect(x - 10, 470, 360, 190, c) + rect(x + 14, 520, 190, 120, '#e9a35c', 'opacity=".85"') + rect(x + 230, 520, 86, 140, '#ffd59a', 'opacity=".6"') + rect(x + 40, 486, 260, 14, '#fff', 'opacity=".8"');
    for (let i = 0; i < 5; i++) b += circle(x + 40 + i * 34, 616 - (i % 2) * 14, 13, '#4a2c28') + rect(x + 14, 630, 190, 6, '#5a3a2c');
  });
  return b + ground(660, w, h) + person(380, 750, '#b9b4c8', 1.7) + person(780, 748, '#3b5aa8', 1.6);
});
scene('vehicules', 'des véhicules en circulation dans Paris', (w, h) => street(w, h) + vehicle(40, 690, 1.35, { body: '#c9cbd4', stripe: '#7d8296', type: 'van' }) + vehicle(640, 700, 1.5, { body: '#25427c', stripe: '#1b2f66' }) + vehicle(300, 780, 1.9, { body: '#D71920', stripe: '#8c1d24' }));
scene('intervention', 'une intervention coordonnée des secours', (w, h) => street(w, h) + circle(960, 470, 220, 'url(#redglow)') + vehicle(40, 700, 1.7, { body: '#c4161c', stripe: '#f2f3f7', type: 'truck', beacon: '#4f8cff' }) + vehicle(640, 750, 1.6, { body: '#e9ebf2', stripe: '#1f4fb8', beacon: '#4f8cff', label: 'POLICE' }) + person(580, 725, '#e1701f', 1.5) + [90, 200, 1140].map((x) => path(`M${x} 770l18 -52l18 52Z`, '#e1701f') + rect(x + 7, 744, 22, 8, '#fff')).join(''));
scene('services-publics', "un hôtel de ville illuminé", (w, h) => {
  let b = sky(w, h) + circle(600, 500, 450, 'url(#glow)', 'opacity=".4"') + path('M200 360L260 280H940L1000 360Z', '#121829') + rect(200, 360, 800, 310, '#a9876a') + path('M520 280V190Q600 90 680 190V280Z', '#1b2238') + rect(596, 70, 8, 60, '#c9cbd4') + path('M604 70h28v36h-28Z', '#D71920') + path('M576 70h28v36h-28Z', '#25427c') + path('M595 70h18v36h-18Z', '#fff') + circle(600, 230, 34, '#ffe9c2') + path('M600 230v-22M600 230h16', 'none', 'stroke="#1b2238" stroke-width="5"');
  for (let x = 235; x < 980; x += 75) b += path(`M${x} 470v-50a20 20 0 0 1 40 0v50Z`, '#ffd08c') + path(`M${x} 600v-70a20 20 0 0 1 40 0v70Z`, '#5b3f3c');
  return b + rect(180, 350, 840, 16, '#d0aa83') + rect(180, 485, 840, 10, '#d0aa83') + rect(160, 650, 880, 24, '#7f6553') + ground(674, w, h) + lamp(100, 676, 150) + lamp(1100, 676, 150);
});
scene('metro', 'une entrée de métro dans une rue de Paris', (w, h) => sky(w, h) + skyline(-10, w, 640, 220, 380, '#171d2f', '#0f1423', 0.4) + ground(640, w, h) + circle(600, 380, 200, 'url(#redglow)') + path('M440 740V470Q440 380 520 350M760 740V470Q760 380 680 350', 'none', 'stroke="#1f5946" stroke-width="16"') + circle(520, 345, 24, '#D71920') + circle(680, 345, 24, '#D71920') + rect(470, 420, 260, 74, '#f4e7c8', 'rx="10"') + '<text x="600" y="474" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="50" fill="#1f5946">MÉTRO</text>' + path('M455 740L500 600H700L745 740Z', '#05070c') + [0, 1, 2, 3].map((i) => rect(500 - i * 11, 620 + i * 28, 200 + i * 22, 7, '#3a4157')).join('') + [455, 745].map((x) => rect(x - 4, 600, 8, 140, '#1f5946')).join(''));


// ── Décor d'accueil en couches (parallaxe) : ciel, lointain, façades, rue. Calques transparents. ──
const layer = (name, body, title) => writeFileSync(`${out}${name}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1920 1080" width="1920" height="1080" preserveAspectRatio="xMidYMax slice"><title>${title}</title>${defs}${body}</svg>`);
{
  seed = 4242;
  const W = 1920, H = 1080;
  const night = '<linearGradient id="hsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05060b"/><stop offset=".5" stop-color="#0d1530"/><stop offset=".8" stop-color="#2b2040"/><stop offset="1" stop-color="#6a3340"/></linearGradient><radialGradient id="moon"><stop offset="0" stop-color="#cfd9ff" stop-opacity=".5"/><stop offset=".25" stop-color="#7f94d9" stop-opacity=".18"/><stop offset="1" stop-color="#7f94d9" stop-opacity="0"/></radialGradient>';
  let sk = `<defs>${night}</defs>` + rect(0, 0, W, H, 'url(#hsky)') + circle(1500, 230, 420, 'url(#moon)');
  for (let i = 0; i < 140; i++) sk += circle(between(0, W), between(0, 520), rand() < 0.08 ? 1.7 : 0.9, '#fff', `opacity="${(0.2 + rand() * 0.55).toFixed(2)}"`);
  sk += circle(1500, 230, 26, '#e6ecff', 'opacity=".85"');
  layer('hero-ciel', sk, 'Illustration : ciel nocturne au-dessus de Paris');

  let far = `<g opacity=".75">${skyline(0, W, 800, 70, 150, '#1b2240', '#161c35', 0.14)}</g>`;
  far += eiffel(1380, 830, 680);
  far += `<g opacity=".9">${skyline(0, W, 860, 60, 120, '#131a30', '#0e1428', 0.28)}</g>`;
  layer('hero-lointain', far, 'Illustration : la tour Eiffel et les toits de Paris');

  let near = skyline(-40, 700, 960, 330, 560, '#0f1424', '#0b0f1c', 0.42) + skyline(1560, W + 40, 960, 280, 520, '#0f1424', '#0b0f1c', 0.42);
  near += rect(0, 940, W, 140, '#07080d');
  layer('hero-facades', near, 'Illustration : façades haussmanniennes éclairées');

  let st = rect(0, 930, W, 150, '#07080d') + rect(0, 930, W, 3, '#2a3048');
  const wet = '<linearGradient id="wet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a2340" stop-opacity=".55"/><stop offset="1" stop-color="#07080d" stop-opacity="0"/></linearGradient>';
  st = `<defs>${wet}</defs>` + st + rect(0, 933, W, 147, 'url(#wet)');
  for (let i = 0; i < 90; i++) st += rect(between(0, W), between(940, 1075), between(20, 180), 2, rand() < 0.2 ? '#6aa0ff' : '#f2b66d', `opacity="${(0.08 + rand() * 0.3).toFixed(2)}"`);
  for (const x of [250, 720, 1210, 1700]) st += lamp(x, 960, 230) + rect(x - 24, 962, 48, 90, '#f2b66d', 'opacity=".12"');
  st += person(520, 1000, '#1a1f33', 2.3) + person(580, 1002, '#241b2a', 2.1) + person(1430, 1002, '#1a2236', 2.4);
  layer('hero-rue', st, 'Illustration : rue parisienne sous la pluie');

  const rain = Array.from({ length: 90 }, () => { const x = between(0, 400), y = between(0, 400), l = between(14, 34); return `<line x1="${x}" y1="${y}" x2="${x - Math.round(l * 0.22)}" y2="${y + l}" stroke="#b9c8ff" stroke-width="${rand() < 0.2 ? 1.6 : 1}" opacity="${(0.12 + rand() * 0.38).toFixed(2)}"/>`; }).join('');
  writeFileSync(`${out}pluie.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400"><title>Pluie</title>${rain}</svg>`);
}

/* ---------- Affiches « métiers » : rendu cinématique, personnages de dos ---------- */
const posterDefs = `<defs>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9cfdc"/><stop offset=".55" stop-color="#8d95a8"/><stop offset="1" stop-color="#e9edf5"/></linearGradient>
<linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".3" stop-color="#000" stop-opacity="0"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
<linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070d" stop-opacity="0"/><stop offset=".55" stop-color="#05070d" stop-opacity=".92"/><stop offset="1" stop-color="#05070d"/></linearGradient>
<filter id="blur8" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="blur22" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="22"/></filter>
</defs>`;

/** Avatar en blocs vu de dos : casque/casquette, gilet avec écusson, antenne radio. */
const backBlocky = (x, base, s, o) => {
  const { skin = '#e6b98f', shirt, legs, patch, hat = 'helmet', hatColor = '#0d1224', strips = '', dim = 1 } = o;
  let g = rect(-24, -48, 22, 48, legs) + rect(2, -48, 22, 48, legs) + rect(-26, -6, 24, 10, '#07090f') + rect(2, -6, 24, 10, '#07090f');
  g += rect(-30, -104, 60, 60, shirt) + rect(-50, -104, 20, 56, shirt) + rect(30, -104, 20, 56, shirt);
  g += rect(-50, -54, 20, 12, skin) + rect(30, -54, 20, 12, skin) + strips;
  g += rect(-30, -104, 60, 8, '#000', 'opacity=".25"') + rect(-26, -100, 52, 34, '#000', 'opacity=".28"', ) ;
  if (patch) g += rect(-22, -86, 44, 20, '#0b0e18') + `<text x="0" y="-71" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="${patch.length > 7 ? 9.5 : 14}" fill="#c9cdf0">${patch}</text>`;
  g += rect(-9, -112, 18, 10, skin);
  g += rect(-19, -148, 38, 38, skin);
  if (hat === 'helmet') g += path('M-24 -108v-26q0 -26 24 -26t24 26v26q0 4 -4 4h-40q-4 0 -4 -4Z', hatColor) + rect(-16, -142, 32, 18, '#000', 'opacity=".35" rx="3"');
  if (hat === 'cap') g += path('M-23 -134q0 -24 23 -24t23 24v8h-46Z', hatColor) + rect(-23, -130, 46, 8, '#000', 'opacity=".3"');
  if (hat === 'hair') g += path('M-21 -134q0 -22 21 -22t21 22v18h-6v-8h-30v8h-6Z', hatColor);
  if (hat === 'hood') g += path('M-26 -104v-34q0 -28 26 -28t26 28v34l-10 -6h-32Z', hatColor) + rect(-4, -150, 8, 40, '#000', 'opacity=".25"');
  g += rect(-52, -90, 4, 8, '#000', 'opacity=".2"') + rect(34, -112, 4, -30, '#0b0e18', ) ;
  g += rect(26, -150, 3, 40, '#0b0e18');
  g += rect(-50, -104, 100, 60, 'url(#shade)', 'opacity=".9"') + rect(-19, -148, 38, 38, 'url(#shade)', 'opacity=".5"');
  return `<g transform="translate(${x} ${base}) scale(${s})" opacity="${dim}">${g}</g>`;
};

const laurel = (cx, cy, dir, col = '#d5d9e4') => {
  let l = '';
  for (let i = 0; i < 9; i++) {
    const t = i / 8, a = -70 + t * 140;
    const px = cx + dir * (Math.cos((a * Math.PI) / 180) * 70 - 70) * -1, py = cy + Math.sin((a * Math.PI) / 180) * 120;
    l += `<ellipse cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" rx="9" ry="24" transform="rotate(${(dir * (a * 0.55 + 20)).toFixed(0)} ${px.toFixed(1)} ${py.toFixed(1)})" fill="${col}" opacity=".9"/>`;
  }
  return l;
};

const poster = (name, o) => {
  seed = name.length * 3571 + 11;
  const w = 1200, h = 800;
  const [c1, c2] = o.lights;
  let b = sky(w, h);
  b += circle(980, 350, 380, 'url(#glow)', 'opacity=".45"');
  b += skyline(-20, 420, 640, 160, 300, '#151b2c', '#0d1220', 0.55);
  b += building(-10, 680, 330, 520, '#26304a', '#121829', 0.65);
  if (o.eiffel !== false) b += eiffel(990, 680, 700);
  b += skyline(780, w + 20, 640, 90, 160, '#10151f', '#0b0f19', 0.35);
  b += tree(60, 700, 70) + tree(1150, 680, 55);
  if (o.heli) b += `<g transform="translate(250 175)"><path d="M0 40q0 -22 38 -26l60 -4q30 0 40 18l30 6l-2 6l-30 -2q-10 22 -50 22h-50q-36 0 -36 -20Z" fill="#101a38"/><rect x="40" y="-2" width="120" height="3" fill="#cfd5e8"/><rect x="60" y="2" width="4" height="12" fill="#101a38"/><rect x="-30" y="34" width="40" height="4" fill="#101a38"/><circle cx="60" cy="44" r="22" fill="url(#glow)" opacity=".7"/><path d="M60 52L40 190H130Z" fill="#fff" opacity=".12"/></g>`;
  b += rect(0, 560, w, 240, 'url(#floor)');
  b += circle(80, 700, 260, c1 === '#4f8cff' ? 'url(#blueglow)' : 'url(#glow)', 'opacity=".55"') + circle(1120, 700, 260, 'url(#redglow)', 'opacity=".55"');
  if (o.vehicle) b += `<g opacity=".95">${vehicle(o.vx ?? 800, 600, o.vs ?? 1.7, o.vehicle)}</g>`;
  b += backBlocky(290, 590, 2.05, { ...o.char, dim: 0.75 });
  b += backBlocky(590, 600, 2.85, o.char2 ?? o.char);
  b += rect(0, 540, w, 260, 'url(#floor)', 'opacity=".7"');
  // en-tête
  b += `<text x="600" y="62" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-style="italic" font-weight="900" font-size="46" fill="url(#metal)" stroke="#05070d" stroke-width="2">PARIS RP</text>`;
  b += rect(500, 78, 66, 9, '#2f58d6', 'transform="skewX(-25) translate(34 0)"') + rect(566, 78, 66, 9, '#f2f3f7', 'transform="skewX(-25) translate(34 0)"') + rect(632, 78, 66, 9, '#d71920', 'transform="skewX(-25) translate(34 0)"');
  // titre
  const fs = o.title.length > 8 ? 150 : 200, tl = Math.min(900, o.title.length * (fs * 0.62));
  const t = (extra) => `<text x="600" y="${620 + fs * 0.36}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-weight="900" font-size="${fs}" textLength="${tl}" lengthAdjust="spacingAndGlyphs" ${extra}>${o.title}</text>`;
  b += `<g filter="url(#blur22)" opacity=".9">${t(`fill="${c1}" stroke="${c1}" stroke-width="22"`)}</g>`;
  b += t('fill="#0a0d18" stroke="#0a0d18" stroke-width="26" stroke-linejoin="round"');
  b += t(`fill="none" stroke="${c1}" stroke-width="14" stroke-linejoin="round" opacity=".85"`);
  b += t('fill="url(#metal)" stroke="#aeb4c6" stroke-width="2"');
  b += laurel(600 - tl / 2 - 40, 640, 1) + laurel(600 + tl / 2 + 40, 640, -1);
  b += `<text x="600" y="${620 + fs * 0.36 + 62}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-style="italic" font-weight="900" font-size="34" textLength="${Math.min(560, o.sub.length * 24)}" lengthAdjust="spacingAndGlyphs" fill="url(#metal)" stroke="#05070d" stroke-width="3" paint-order="stroke">${o.sub}</text>`;
  b += rect(430, 770, 100, 9, '#2f58d6', 'transform="skewX(-25) translate(34 0)"') + rect(530, 770, 100, 9, '#f2f3f7', 'transform="skewX(-25) translate(34 0)"') + rect(630, 770, 100, 9, '#d71920', 'transform="skewX(-25) translate(34 0)"');
  // vignettage
  b += `<rect width="${w}" height="${h}" fill="none" stroke="#000" stroke-width="40" opacity=".35" filter="url(#blur22)"/>`;
  svg(name, w, h, posterDefs + b, `Illustration : ${o.alt}`);
};

const refl = '<rect x="-30" y="-96" width="60" height="7" fill="#e9ecf3" opacity=".9"/><rect x="-30" y="-78" width="60" height="7" fill="#e9ecf3" opacity=".9"/>';
const P = {
  police: { title: 'POLICE', sub: 'POLICE NATIONALE', alt: 'policiers de dos devant une voiture de police', lights: ['#2f6bff', '#d71920'], heli: true, char: { shirt: '#111a3a', legs: '#0b1226', patch: 'POLICE', hat: 'helmet', hatColor: '#0b1020' }, vehicle: { body: '#e9ebf2', stripe: '#1f4fb8', beacon: '#4f8cff', label: 'POLICE NATIONALE' } },
  pompiers: { title: 'POMPIERS', sub: 'SAPEURS-POMPIERS DE PARIS', alt: 'pompiers de dos devant un camion rouge', lights: ['#ff7a1a', '#d71920'], char: { shirt: '#1c1e28', legs: '#1c1e28', patch: 'POMPIERS', hat: 'helmet', hatColor: '#c4161c', strips: '<rect x="-30" y="-64" width="60" height="7" fill="#e8a21e"/><rect x="-30" y="-50" width="60" height="7" fill="#e8a21e"/>' }, vehicle: { body: '#c4161c', stripe: '#f2f3f7', type: 'truck', beacon: '#4f8cff', label: 'SECOURS' }, vx: 700, vs: 1.55 },
  samu: { title: 'SAMU', sub: 'SECOURS MÉDICAL', alt: 'secouristes de dos devant une ambulance', lights: ['#2f6bff', '#d71920'], char: { shirt: '#d4501f', legs: '#26304a', patch: 'SAMU', hat: 'hair', hatColor: '#2a1b14', strips: refl }, vehicle: { body: '#eef0f5', stripe: '#e0a114', type: 'van', beacon: '#4f8cff', label: 'SAMU' }, vx: 760, vs: 1.6 },
  gendarmerie: { title: 'GENDARMERIE', sub: 'GENDARMERIE NATIONALE', alt: 'gendarmes de dos devant un fourgon', lights: ['#2f6bff', '#d71920'], char: { shirt: '#142258', legs: '#0c1230', patch: 'GENDARMERIE', hat: 'cap', hatColor: '#0c1230' }, vehicle: { body: '#1b2f66', stripe: '#e9ebf2', type: 'van', beacon: '#4f8cff', label: 'GENDARMERIE' }, vx: 760, vs: 1.6 },
  dir: { title: 'DIR', sub: 'ROUTES ET INTERVENTION', alt: 'agents routiers de dos devant un camion', lights: ['#ffb020', '#ff7a1a'], char: { shirt: '#2a2f3a', legs: '#20242e', patch: 'DIR', hat: 'helmet', hatColor: '#e8e8ee', strips: '<rect x="-30" y="-104" width="60" height="60" fill="#d7b81a" opacity=".92"/>' + refl }, vehicle: { body: '#e0a114', stripe: '#2a2f3a', type: 'truck', beacon: '#ffb020', label: 'DIR' }, vx: 700, vs: 1.55 },
  ratp: { title: 'RATP', sub: 'TRANSPORTS DE PARIS', alt: 'agents des transports de dos devant un bus', lights: ['#19b27a', '#2f6bff'], char: { shirt: '#17624a', legs: '#1b2438', patch: 'RATP', hat: 'cap', hatColor: '#10241d' }, vehicle: { body: '#e9ebf2', stripe: '#19b27a', type: 'van', beacon: '#19b27a', label: 'BUS' }, vx: 760, vs: 1.6 },
  citoyens: { title: 'CITOYENS', sub: 'VIVEZ PARIS', alt: 'citoyens de dos dans une rue de Paris', lights: ['#f0b24a', '#d71920'], char: { shirt: '#a8312f', legs: '#2b2f40', hat: 'hair', hatColor: '#2b1d16' }, char2: { shirt: '#3b5aa8', legs: '#2b2f40', hat: 'hair', hatColor: '#d6b25e' }, vehicle: { body: '#8b1f2b', stripe: '#e9ebf2', beacon: null }, vx: 780, vs: 1.55 },
  illegal: { title: 'ILLÉGAL', sub: 'LA RUE NE PARDONNE PAS', alt: 'silhouettes encapuchonnées dans une ruelle', lights: ['#ff2a4d', '#8a2bff'], eiffel: false, char: { shirt: '#14141c', legs: '#0c0c12', hat: 'hood', hatColor: '#0e0e15', skin: '#b98d6b' }, vehicle: { body: '#14141a', stripe: '#ff2a4d', beacon: null }, vx: 780, vs: 1.6 },
};
for (const [n, o] of Object.entries(P)) poster(n, o);

console.log('Illustrations générées dans public/images/');
