import { useState, useEffect, useRef, useCallback } from "react";

// ── PALETTE & TOKENS ──────────────────────────────────────────────────────────
const C = {
  bg:      "#0a0a0a",
  card:    "#141414",
  card2:   "#1c1c1c",
  border:  "#2a2a2a",
  red:     "#e8000f",
  redBg:   "rgba(232,0,15,0.12)",
  text:    "#ffffff",
  muted:   "#666666",
  muted2:  "#444444",
  safe:    "#22c55e",
  warn:    "#f59e0b",
  danger:  "#e8000f",
  cyan:    "#3b82f6",
  label:   "#999999",
};

// ── DONNÉES ISO ───────────────────────────────────────────────────────────────
const ISO_DATA = {
  H6:  { type:"alésage", label:"A",  desc:"Alésage précis",        data:{1:[0,6],3:[0,8],6:[0,9],10:[0,11],18:[0,13],30:[0,16],50:[0,19],80:[0,22],120:[0,25],180:[0,29],250:[0,32],315:[0,36],400:[0,40],500:[0,44]}},
  H7:  { type:"alésage", label:"A",  desc:"Alésage usage général ★",data:{1:[0,10],3:[0,12],6:[0,15],10:[0,18],18:[0,21],30:[0,25],50:[0,30],80:[0,35],120:[0,40],180:[0,46],250:[0,52],315:[0,57],400:[0,63],500:[0,70]}},
  H8:  { type:"alésage", label:"A",  desc:"Alésage normal",         data:{1:[0,14],3:[0,18],6:[0,22],10:[0,27],18:[0,33],30:[0,39],50:[0,46],80:[0,54],120:[0,63],180:[0,72],250:[0,81],315:[0,89],400:[0,97],500:[0,108]}},
  H11: { type:"alésage", label:"A",  desc:"Alésage large",          data:{1:[0,60],3:[0,75],6:[0,90],10:[0,110],18:[0,130],30:[0,160],50:[0,190],80:[0,220],120:[0,250],180:[0,290]}},
  F7:  { type:"arbre",   label:"F",  desc:"Tournant libre",         data:{3:[-20,-6],6:[-22,-8],10:[-26,-10],18:[-32,-13],30:[-41,-20],50:[-50,-25],80:[-60,-30],120:[-72,-36],180:[-85,-43]}},
  G6:  { type:"arbre",   label:"G",  desc:"Glissant normal",        data:{1:[-8,-2],3:[-12,-4],6:[-14,-5],10:[-17,-6],18:[-20,-7],30:[-25,-9],50:[-29,-10],80:[-34,-12],120:[-39,-14],180:[-44,-15]}},
  H6a: { type:"arbre",   label:"H",  desc:"Glissant précis arbre",  data:{1:[-6,0],3:[-8,0],6:[-9,0],10:[-11,0],18:[-13,0],30:[-16,0],50:[-19,0],80:[-22,0],120:[-25,0],180:[-29,0],250:[-32,0],315:[-36,0],400:[-40,0],500:[-44,0]}, key:"H6"},
  H7a: { type:"arbre",   label:"H",  desc:"Glissant arbre H7",      data:{1:[-10,0],3:[-12,0],6:[-15,0],10:[-18,0],18:[-21,0],30:[-25,0],50:[-30,0],80:[-35,0],120:[-40,0],180:[-46,0]}, key:"H7"},
  JS6: { type:"arbre",   label:"J",  desc:"Symétrique",             data:{3:[-4,4],6:[-4.5,4.5],10:[-5.5,5.5],18:[-6.5,6.5],30:[-8,8],50:[-9.5,9.5],80:[-11,11],120:[-12.5,12.5],180:[-14.5,14.5]}},
  K6:  { type:"arbre",   label:"K",  desc:"Transition serré",       data:{3:[2,8],6:[2,9],10:[2,11],18:[2,13],30:[2,16],50:[3,19],80:[3,22],120:[3,25],180:[4,29],250:[4,32]}},
  M6:  { type:"arbre",   label:"M",  desc:"Serrage très faible",    data:{3:[2,8],6:[4,12],10:[6,15],18:[7,18],30:[8,21],50:[9,25],80:[11,30],120:[13,35],180:[15,40]}},
  N6:  { type:"arbre",   label:"N",  desc:"Serrage très léger",     data:{3:[4,12],6:[8,17],10:[10,19],18:[12,23],30:[15,28],50:[17,33],80:[20,39],120:[23,45],180:[27,52]}},
  P6:  { type:"arbre",   label:"P",  desc:"Serrage léger",          data:{3:[12,20],6:[20,28],10:[24,33],18:[29,39],30:[35,48],50:[42,59],80:[51,72],120:[59,84],180:[68,97]}},
  R6:  { type:"arbre",   label:"R",  desc:"Serrage moyen",          data:{3:[16,24],6:[23,31],10:[28,37],18:[34,44],30:[41,54],50:[50,67],80:[60,81],120:[71,96],180:[83,113]}},
  S6:  { type:"arbre",   label:"S",  desc:"Serrage fort",           data:{3:[20,28],6:[27,35],10:[32,41],18:[39,49],30:[48,61],50:[59,76],80:[72,93],120:[85,110]}},
};

const ISO_DISPLAY_ORDER = ["H6","H7","H8","H11","F7","G6","H6a","H7a","JS6","K6","M6","N6","P6","R6","S6"];

function getISO(code, nomVal) {
  const t = ISO_DATA[code];
  if (!t) return null;
  const v = parseFloat(nomVal);
  if (isNaN(v) || v <= 0) return null;
  const sizes = Object.keys(t.data).map(Number).sort((a,b)=>a-b);
  let chosen = sizes[sizes.length-1];
  for (const s of sizes) { if (v <= s) { chosen=s; break; } }
  const [lo, hi] = t.data[chosen];
  return {
    coteMax: parseFloat((v + hi/1000).toFixed(4)),
    coteMin: parseFloat((v + lo/1000).toFixed(4)),
    ES: hi, EI: lo, IT: Math.abs(hi - lo), type: t.type, desc: t.desc
  };
}

// ── DONNÉES TARAUDAGE ─────────────────────────────────────────────────────────
const TARAUD_FAMILLES = {
  "Métrique ISO (M)": [
    {nom:"M1",pas:0.25,d:0.75},{nom:"M1.2",pas:0.25,d:0.95},{nom:"M1.6",pas:0.35,d:1.25},
    {nom:"M2",pas:0.4,d:1.6},{nom:"M2.5",pas:0.45,d:2.05},{nom:"M3",pas:0.5,d:2.5},
    {nom:"M3.5",pas:0.6,d:2.9},{nom:"M4",pas:0.7,d:3.3},{nom:"M5",pas:0.8,d:4.2},
    {nom:"M6",pas:1.0,d:5.0},{nom:"M8",pas:1.25,d:6.8},{nom:"M10",pas:1.5,d:8.5},
    {nom:"M12",pas:1.75,d:10.2},{nom:"M14",pas:2.0,d:12.0},{nom:"M16",pas:2.0,d:14.0},
    {nom:"M18",pas:2.5,d:15.5},{nom:"M20",pas:2.5,d:17.5},{nom:"M22",pas:2.5,d:19.5},
    {nom:"M24",pas:3.0,d:21.0},{nom:"M27",pas:3.0,d:24.0},{nom:"M30",pas:3.5,d:26.5},
    {nom:"M33",pas:3.5,d:29.5},{nom:"M36",pas:4.0,d:32.0},{nom:"M42",pas:4.5,d:37.5},
    {nom:"M48",pas:5.0,d:43.0},{nom:"M52",pas:5.0,d:47.0},{nom:"M56",pas:5.5,d:50.5},
    {nom:"M60",pas:5.5,d:54.5},{nom:"M64",pas:6.0,d:58.0},
  ],
  "Métrique fin (MF)": [
    {nom:"M8×1",pas:1.0,d:7.0},{nom:"M10×1",pas:1.0,d:9.0},{nom:"M10×1.25",pas:1.25,d:8.75},
    {nom:"M12×1",pas:1.0,d:11.0},{nom:"M12×1.5",pas:1.5,d:10.5},{nom:"M14×1.5",pas:1.5,d:12.5},
    {nom:"M16×1.5",pas:1.5,d:14.5},{nom:"M18×1.5",pas:1.5,d:16.5},{nom:"M20×1.5",pas:1.5,d:18.5},
    {nom:"M24×2",pas:2.0,d:22.0},{nom:"M30×2",pas:2.0,d:28.0},{nom:"M36×3",pas:3.0,d:33.0},
  ],
  "Gaz cylindrique (G/Rp)": [
    {nom:'G 1/8"',pas:0.907,d:8.8,ext:9.728,tpi:28},{nom:'G 1/4"',pas:1.337,d:11.8,ext:13.157,tpi:19},
    {nom:'G 3/8"',pas:1.337,d:15.25,ext:16.662,tpi:19},{nom:'G 1/2"',pas:1.814,d:18.6,ext:20.955,tpi:14},
    {nom:'G 3/4"',pas:1.814,d:24.3,ext:26.441,tpi:14},{nom:'G 1"',pas:2.309,d:30.5,ext:33.249,tpi:11},
    {nom:'G 1¼"',pas:2.309,d:39.2,ext:41.910,tpi:11},{nom:'G 1½"',pas:2.309,d:47.0,ext:47.803,tpi:11},
    {nom:'G 2"',pas:2.309,d:59.6,ext:59.614,tpi:11},
  ],
  "Gaz conique (R/BSPT)": [
    {nom:'R 1/8"',pas:0.907,d:8.6,ext:9.728,tpi:28,note:"Coni. 1:16"},{nom:'R 1/4"',pas:1.337,d:11.5,ext:13.157,tpi:19,note:"Coni. 1:16"},
    {nom:'R 3/8"',pas:1.337,d:15.0,ext:16.662,tpi:19,note:"Coni. 1:16"},{nom:'R 1/2"',pas:1.814,d:18.4,ext:20.955,tpi:14,note:"Coni. 1:16"},
    {nom:'R 3/4"',pas:1.814,d:24.1,ext:26.441,tpi:14,note:"Coni. 1:16"},{nom:'R 1"',pas:2.309,d:30.3,ext:33.249,tpi:11,note:"Coni. 1:16"},
    {nom:'R 1¼"',pas:2.309,d:38.9,ext:41.910,tpi:11,note:"Coni. 1:16"},{nom:'R 2"',pas:2.309,d:56.7,ext:59.614,tpi:11,note:"Coni. 1:16"},
  ],
  "UNC (Unified Coarse)": [
    {nom:"#4-40",pas:0.635,d:2.26,ext:2.845,tpi:40},{nom:"#6-32",pas:0.794,d:2.62,ext:3.505,tpi:32},
    {nom:"#8-32",pas:0.794,d:3.33,ext:4.166,tpi:32},{nom:"#10-24",pas:1.058,d:3.51,ext:4.826,tpi:24},
    {nom:"1/4-20",pas:1.270,d:5.10,ext:6.350,tpi:20},{nom:"5/16-18",pas:1.411,d:6.50,ext:7.938,tpi:18},
    {nom:"3/8-16",pas:1.588,d:8.00,ext:9.525,tpi:16},{nom:"1/2-13",pas:1.954,d:10.75,ext:12.700,tpi:13},
    {nom:"5/8-11",pas:2.309,d:13.50,ext:15.875,tpi:11},{nom:"3/4-10",pas:2.540,d:16.50,ext:19.050,tpi:10},
    {nom:"7/8-9",pas:2.822,d:19.50,ext:22.225,tpi:9},{nom:"1-8",pas:3.175,d:22.25,ext:25.400,tpi:8},
  ],
  "UNF (Unified Fine)": [
    {nom:"#8-36",pas:0.706,d:3.45,ext:4.166,tpi:36},{nom:"#10-32",pas:0.794,d:3.61,ext:4.826,tpi:32},
    {nom:"1/4-28",pas:0.907,d:5.50,ext:6.350,tpi:28},{nom:"5/16-24",pas:1.058,d:6.90,ext:7.938,tpi:24},
    {nom:"3/8-24",pas:1.058,d:8.50,ext:9.525,tpi:24},{nom:"1/2-20",pas:1.270,d:11.50,ext:12.700,tpi:20},
    {nom:"5/8-18",pas:1.411,d:14.50,ext:15.875,tpi:18},{nom:"3/4-16",pas:1.588,d:17.50,ext:19.050,tpi:16},
    {nom:"1-12",pas:2.117,d:23.25,ext:25.400,tpi:12},
  ],
  "Trapézoïdal (Tr)": [
    {nom:"Tr10×2",pas:2.0,d:8.0,ext:10},{nom:"Tr12×3",pas:3.0,d:9.0,ext:12},
    {nom:"Tr14×4",pas:4.0,d:10.0,ext:14},{nom:"Tr16×4",pas:4.0,d:12.0,ext:16},
    {nom:"Tr20×4",pas:4.0,d:16.0,ext:20},{nom:"Tr24×5",pas:5.0,d:19.0,ext:24},
    {nom:"Tr28×5",pas:5.0,d:23.0,ext:28},{nom:"Tr30×6",pas:6.0,d:24.0,ext:30},
    {nom:"Tr36×6",pas:6.0,d:30.0,ext:36},{nom:"Tr40×7",pas:7.0,d:33.0,ext:40},
    {nom:"Tr48×8",pas:8.0,d:40.0,ext:48},{nom:"Tr52×8",pas:8.0,d:44.0,ext:52},
  ],
};

// ── DONNÉES COUPE ─────────────────────────────────────────────────────────────
const MATIERES = [
  // ── Aciers courants ──
  {nom:"Tôle bleue (DC01)",Vc:160, Fz:0.05,  ap:3.5,  ae:0.6},
  {nom:"S235 (E24)",      Vc:140, Fz:0.045, ap:3.5,  ae:0.55},
  {nom:"Acier C45",       Vc:120, Fz:0.04,  ap:3.0,  ae:0.5},
  {nom:"XC38",            Vc:130, Fz:0.042, ap:3.2,  ae:0.52},
  {nom:"XC48",            Vc:105, Fz:0.035, ap:2.8,  ae:0.48},
  {nom:"Acier 42CrMo4",   Vc:100, Fz:0.032, ap:2.5,  ae:0.45},
  {nom:"40CrMnMo8",       Vc:90,  Fz:0.028, ap:2.2,  ae:0.42},
  // ── Inox ──
  {nom:"Inox 304",        Vc:80,  Fz:0.025, ap:2.0,  ae:0.4},
  {nom:"Inox 316L",       Vc:70,  Fz:0.022, ap:1.8,  ae:0.35},
  // ── Fontes ──
  {nom:"Fonte GG25",      Vc:100, Fz:0.05,  ap:3.5,  ae:0.6},
  // ── Aluminiums ──
  {nom:"Alu 2017",        Vc:350, Fz:0.08,  ap:6.0,  ae:0.7},
  {nom:"Alu 7075",        Vc:400, Fz:0.09,  ap:7.0,  ae:0.75},
  // ── Laiton / Bronze ──
  {nom:"Laiton",          Vc:200, Fz:0.06,  ap:4.0,  ae:0.65},
  {nom:"Bronze",          Vc:150, Fz:0.05,  ap:3.5,  ae:0.6},
  // ── Plastiques / composites ──
  {nom:"PA6 (Nylon)",     Vc:250, Fz:0.07,  ap:4.0,  ae:0.6},
  {nom:"PEEK",            Vc:200, Fz:0.05,  ap:3.0,  ae:0.5},
  // ── Matières difficiles ──
  {nom:"Titane Ti6Al4",   Vc:50,  Fz:0.018, ap:1.5,  ae:0.3},
  {nom:"Inconel 718",     Vc:30,  Fz:0.012, ap:1.0,  ae:0.25},
];

// ── ICÔNES SVG OUTILS — style formes géométriques ────────────────────────────
function IconFraiseCarbure() {
  return <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="2" width="16" height="10" rx="1.5" fill="#3a3a3a" stroke="#555" strokeWidth=".7"/>
    <rect x="12" y="12" width="20" height="4" rx=".5" fill="#2a2a2a" stroke="#444" strokeWidth=".6"/>
    <rect x="13" y="16" width="18" height="27" rx="1" fill="#1a0004" stroke="#e8000f" strokeWidth="1"/>
    <path d="M13 20 L31 32 L31 37 L13 25 Z" fill="#e8000f" opacity=".5"/>
    <path d="M13 30 L31 42 L31 47 L13 35 Z" fill="#e8000f" opacity=".3"/>
    <polygon points="13,43 17,43 15,49" fill="#e8000f" opacity=".85"/>
    <polygon points="18,43 22,43 20,50" fill="#e8000f" opacity=".85"/>
    <polygon points="23,43 27,43 25,49" fill="#e8000f" opacity=".85"/>
    <polygon points="28,43 31,43 29.5,48" fill="#e8000f" opacity=".85"/>
  </svg>;
}

function IconFraiseHSS() {
  return <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="2" width="16" height="10" rx="1.5" fill="#3a3a3a" stroke="#555" strokeWidth=".7"/>
    <rect x="12" y="12" width="20" height="4" rx=".5" fill="#1a2a1a" stroke="#22c55e" strokeWidth=".6"/>
    <rect x="13" y="16" width="18" height="27" rx="1" fill="#04140a" stroke="#22c55e" strokeWidth="1"/>
    <path d="M13 18 L31 33 L31 43 L13 28 Z" fill="#22c55e" opacity=".4"/>
    <polygon points="13,43 22,43 17,50" fill="#22c55e" opacity=".85"/>
    <polygon points="22,43 31,43 26,50" fill="#22c55e" opacity=".85"/>
  </svg>;
}

function IconTourteau() {
  return <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="17" y="2" width="10" height="10" rx="1" fill="#3a3a3a" stroke="#555" strokeWidth=".7"/>
    <rect x="14" y="12" width="16" height="5" rx=".5" fill="#2a2a2a" stroke="#444" strokeWidth=".6"/>
    <rect x="19" y="17" width="6" height="14" fill="#1a0004" stroke="#e8000f" strokeWidth=".8" opacity=".6"/>
    <ellipse cx="22" cy="36" rx="18" ry="8" fill="#1a0004" stroke="#e8000f" strokeWidth="1"/>
    <ellipse cx="22" cy="36" rx="5" ry="2.5" fill="#0a0000" stroke="#600010" strokeWidth=".6"/>
    <polygon points="4,36 11,32 11,40" fill="#e8000f" opacity=".85"/>
    <polygon points="40,36 33,32 33,40" fill="#e8000f" opacity=".85"/>
    <polygon points="14,27 21,24 19,30" fill="#e8000f" opacity=".6"/>
    <polygon points="30,27 23,24 25,30" fill="#e8000f" opacity=".6"/>
    <polygon points="14,45 21,48 19,42" fill="#e8000f" opacity=".5"/>
    <polygon points="30,45 23,48 25,42" fill="#e8000f" opacity=".5"/>
  </svg>;
}

function IconForet() {
  return <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="2" width="16" height="10" rx="1.5" fill="#3a3a3a" stroke="#555" strokeWidth=".7"/>
    <rect x="12" y="12" width="20" height="4" rx=".5" fill="#0d1a30" stroke="#3b82f6" strokeWidth=".6"/>
    <rect x="15" y="16" width="14" height="26" fill="#04101f" stroke="#3b82f6" strokeWidth="1"/>
    <path d="M15 18 L29 30 L29 35 L15 23 Z" fill="#3b82f6" opacity=".45"/>
    <path d="M15 27 L29 39 L29 42 L15 30 Z" fill="#3b82f6" opacity=".3"/>
    <polygon points="15,42 29,42 22,51" fill="#3b82f6" opacity=".85"/>
  </svg>;
}

function IconAlesoir() {
  return <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="2" width="16" height="10" rx="1.5" fill="#3a3a3a" stroke="#555" strokeWidth=".7"/>
    <rect x="11" y="12" width="22" height="4" rx=".5" fill="#1a0a30" stroke="#a855f7" strokeWidth=".6"/>
    <rect x="12" y="16" width="20" height="26" fill="#0a0414" stroke="#a855f7" strokeWidth="1"/>
    <rect x="14" y="16" width="3" height="26" fill="#a855f7" opacity=".5"/>
    <rect x="20.5" y="16" width="3" height="26" fill="#a855f7" opacity=".3"/>
    <rect x="27" y="16" width="3" height="26" fill="#a855f7" opacity=".5"/>
    <polygon points="12,42 32,42 26,49 18,49" fill="#a855f7" opacity=".7"/>
  </svg>;
}

function IconFraiseBall() {
  return <svg width="44" height="52" viewBox="0 0 44 52" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="14" y="2" width="16" height="11" rx="1.5" fill="#3a3a3a" stroke="#555" strokeWidth=".7"/>
    <rect x="12" y="13" width="20" height="4" rx=".5" fill="#2a2a2a" stroke="#444" strokeWidth=".6"/>
    <rect x="14" y="17" width="16" height="18" fill="#1a0004" stroke="#e8000f" strokeWidth="1"/>
    <path d="M14 19 L30 30 L30 35 L14 24 Z" fill="#e8000f" opacity=".4"/>
    <circle cx="22" cy="42" r="9" fill="#1a0004" stroke="#e8000f" strokeWidth="1"/>
    <circle cx="22" cy="42" r="9" fill="#e8000f" opacity=".15"/>
    <circle cx="19" cy="39" r="2.5" fill="#fff" opacity=".15"/>
  </svg>;
}

const TOOL_ICONS = {
  "FRAISE CARBURE": IconFraiseCarbure,
  "FRAISE HSS":     IconFraiseHSS,
  "TOURTEAU":       IconTourteau,
  "FORET":          IconForet,
  "ALÉSOIR":        IconAlesoir,
  "FRAISE BALL":    IconFraiseBall,
};

const OUTIL_TYPES = [
  {nom:"FRAISE CARBURE",  sub:"HAUTE PERFORMANCE",  z:4, kMat:1.0},
  {nom:"FRAISE HSS",      sub:"ACIER RAPIDE",        z:4, kMat:0.7},
  {nom:"TOURTEAU",        sub:"À PLAQUETTES",        z:5, kMat:1.1},
  {nom:"FORET",           sub:"PERÇAGE",             z:2, kMat:0.6},
  {nom:"ALÉSOIR",         sub:"FINITION ALÉSAGE",    z:6, kMat:0.4},
  {nom:"FRAISE BALL",     sub:"3D / PROFILS",        z:2, kMat:0.85},
];

// ── ICÔNES SVG TYPES D'USINAGE ────────────────────────────────────────────────
function IconRainurage() {
  return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Vue de dessus — fraise pleine matière, Ae=100%D */}
    {/* Bloc matière */}
    <rect x="4" y="18" width="36" height="16" rx="1" fill="#1a0000" stroke="#600010" strokeWidth=".8"/>
    {/* Fraise cylindrique vue de dessus centrée */}
    <circle cx="22" cy="18" r="9" fill="#2d0005" stroke="#e8000f" strokeWidth="1"/>
    <circle cx="22" cy="18" r="5" fill="#0a0000" stroke="#e8000f" strokeWidth=".6"/>
    {/* Dents fraise */}
    <line x1="22" y1="9" x2="22" y2="13" stroke="#e8000f" strokeWidth="1.2"/>
    <line x1="29" y1="11" x2="27" y2="14" stroke="#e8000f" strokeWidth="1.2"/>
    <line x1="31" y1="18" x2="27" y2="18" stroke="#e8000f" strokeWidth="1.2"/>
    <line x1="29" y1="25" x2="27" y2="22" stroke="#e8000f" strokeWidth="1.2"/>
    <line x1="15" y1="11" x2="17" y2="14" stroke="#e8000f" strokeWidth="1.2"/>
    <line x1="13" y1="18" x2="17" y2="18" stroke="#e8000f" strokeWidth="1.2"/>
    {/* Rainure creusée */}
    <rect x="13" y="18" width="18" height="16" fill="#e8000f" opacity=".12" stroke="#e8000f" strokeWidth=".5" strokeDasharray="2,1"/>
    {/* Copeaux stylisés */}
    <path d="M32 22 Q35 20 37 23" fill="none" stroke="#e8000f" strokeWidth=".8" opacity=".6"/>
    <path d="M32 26 Q36 24 38 27" fill="none" stroke="#e8000f" strokeWidth=".8" opacity=".5"/>
    {/* Flèche avance */}
    <line x1="22" y1="36" x2="22" y2="40" stroke="#e8000f" strokeWidth="1" opacity=".5"/>
    <polygon points="22,43 20,39 24,39" fill="#e8000f" opacity=".5"/>
  </svg>;
}

function IconContournage() {
  return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Profil pièce avec fraise en contournage latéral */}
    {/* Pièce */}
    <rect x="14" y="6" width="22" height="32" rx="1" fill="#1a1a1a" stroke="#444" strokeWidth=".8"/>
    {/* Fraise positionnée latéralement Ae=20%D */}
    <circle cx="8" cy="22" r="7" fill="#2d0005" stroke="#e8000f" strokeWidth="1"/>
    <circle cx="8" cy="22" r="3.5" fill="#0a0000" stroke="#e8000f" strokeWidth=".5"/>
    {/* Dents */}
    <line x1="8" y1="15" x2="8" y2="18" stroke="#e8000f" strokeWidth="1.1"/>
    <line x1="13" y1="17" x2="11" y2="19" stroke="#e8000f" strokeWidth="1.1"/>
    <line x1="15" y1="22" x2="12" y2="22" stroke="#e8000f" strokeWidth="1.1"/>
    <line x1="13" y1="27" x2="11" y2="25" stroke="#e8000f" strokeWidth="1.1"/>
    <line x1="8" y1="29" x2="8" y2="26" stroke="#e8000f" strokeWidth="1.1"/>
    {/* Zone engagement Ae */}
    <rect x="12" y="15" width="3" height="14" fill="#e8000f" opacity=".2"/>
    {/* Copeau */}
    <path d="M14 18 Q17 15 16 12" fill="none" stroke="#e8000f" strokeWidth=".9" opacity=".7"/>
    <path d="M14 22 Q18 20 17 16" fill="none" stroke="#e8000f" strokeWidth=".9" opacity=".7"/>
    {/* Flèche trajet */}
    <path d="M8 5 L8 38" fill="none" stroke="#e8000f" strokeWidth=".8" strokeDasharray="3,2" opacity=".4"/>
    <polygon points="8,42 6,37 10,37" fill="#e8000f" opacity=".5"/>
  </svg>;
}

function IconEbauche() {
  return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Ébauche = gros engagement, copeaux épais */}
    {/* Bloc matière */}
    <rect x="6" y="10" width="32" height="24" rx="1" fill="#1a0000" stroke="#600010" strokeWidth=".8"/>
    {/* Fraise large Ae=60%D */}
    <circle cx="22" cy="10" r="11" fill="#2d0005" stroke="#e8000f" strokeWidth="1.2"/>
    <circle cx="22" cy="10" r="6" fill="#0a0000" stroke="#e8000f" strokeWidth=".6"/>
    {/* Dents épaisses ébauche */}
    <line x1="22" y1="-1" x2="22" y2="4" stroke="#e8000f" strokeWidth="1.5"/>
    <line x1="30" y1="2" x2="28" y2="6" stroke="#e8000f" strokeWidth="1.5"/>
    <line x1="33" y1="10" x2="28" y2="10" stroke="#e8000f" strokeWidth="1.5"/>
    <line x1="14" y1="2" x2="16" y2="6" stroke="#e8000f" strokeWidth="1.5"/>
    <line x1="11" y1="10" x2="16" y2="10" stroke="#e8000f" strokeWidth="1.5"/>
    {/* Engagement large */}
    <rect x="11" y="10" width="22" height="14" fill="#e8000f" opacity=".15" stroke="#e8000f" strokeWidth=".5" strokeDasharray="2,1"/>
    {/* Gros copeaux */}
    <path d="M33 12 Q38 8 40 13 Q38 16 34 14" fill="#e8000f" opacity=".25" stroke="#e8000f" strokeWidth=".7"/>
    <path d="M33 18 Q39 14 41 19 Q39 22 35 20" fill="#e8000f" opacity=".2" stroke="#e8000f" strokeWidth=".7"/>
    {/* Flèche */}
    <line x1="22" y1="30" x2="22" y2="38" stroke="#e8000f" strokeWidth="1.2" opacity=".5"/>
    <polygon points="22,42 19,37 25,37" fill="#e8000f" opacity=".6"/>
  </svg>;
}

function IconFinition() {
  return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Finition = petit engagement, surface lisse */}
    {/* Surface usinée lisse avec Ra */}
    <rect x="6" y="22" width="32" height="14" rx="1" fill="#1a1a1a" stroke="#333" strokeWidth=".7"/>
    {/* Ligne de surface lisse */}
    <line x1="6" y1="22" x2="38" y2="22" stroke="#22c55e" strokeWidth="1.2"/>
    {/* Ondulations Ra très faibles */}
    <path d="M8 22 Q9 21.2 10 22 Q11 22.8 12 22 Q13 21.2 14 22 Q15 22.8 16 22 Q17 21.2 18 22 Q19 22.8 20 22 Q21 21.2 22 22 Q23 22.8 24 22 Q25 21.2 26 22 Q27 22.8 28 22 Q29 21.2 30 22 Q31 22.8 32 22 Q33 21.2 34 22 Q35 22.8 36 22" fill="none" stroke="#22c55e" strokeWidth=".6" opacity=".5"/>
    {/* Fraise petite Ae=8%D */}
    <circle cx="22" cy="14" r="7" fill="#2d0005" stroke="#e8000f" strokeWidth="1"/>
    <circle cx="22" cy="14" r="3.5" fill="#0a0000" stroke="#e8000f" strokeWidth=".5"/>
    <line x1="22" y1="7" x2="22" y2="10.5" stroke="#e8000f" strokeWidth="1"/>
    <line x1="27" y1="9" x2="25.5" y2="11" stroke="#e8000f" strokeWidth="1"/>
    <line x1="29" y1="14" x2="25.5" y2="14" stroke="#e8000f" strokeWidth="1"/>
    <line x1="17" y1="9" x2="18.5" y2="11" stroke="#e8000f" strokeWidth="1"/>
    <line x1="15" y1="14" x2="18.5" y2="14" stroke="#e8000f" strokeWidth="1"/>
    {/* Engagement fin */}
    <rect x="21" y="14" width="1.5" height="8" fill="#e8000f" opacity=".3"/>
    {/* Symbole rugosité Ra */}
    <path d="M36 10 L38 14 L36 14" fill="none" stroke="#22c55e" strokeWidth=".8"/>
    <text x="36" y="10" fontSize="5" fill="#22c55e" fontWeight="700" fontFamily="monospace">Ra</text>
  </svg>;
}

function IconSurfacage() {
  return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Tourteau vu de côté surfaçant une pièce */}
    {/* Pièce */}
    <rect x="4" y="28" width="36" height="10" rx="1" fill="#1a1a1a" stroke="#444" strokeWidth=".8"/>
    {/* Surface usinée */}
    <line x1="4" y1="28" x2="40" y2="28" stroke="#e8000f" strokeWidth="1.2"/>
    {/* Tourteau vue de face */}
    <ellipse cx="22" cy="20" rx="16" ry="6" fill="#1a0000" stroke="#e8000f" strokeWidth="1"/>
    <ellipse cx="22" cy="18" rx="16" ry="6" fill="#1a0000" stroke="#e8000f" strokeWidth="1"/>
    {/* Queue tourteau */}
    <rect x="19" y="4" width="6" height="14" fill="#333" stroke="#555" strokeWidth=".7"/>
    <line x1="22" y1="4" x2="22" y2="18" stroke="#555" strokeWidth=".5"/>
    {/* Trou central */}
    <ellipse cx="22" cy="18" rx="3.5" ry="1.5" fill="#0a0000" stroke="#333" strokeWidth=".6"/>
    {/* Plaquettes */}
    <rect x="7" y="16" width="4" height="3" rx=".3" fill="#e8000f" opacity=".9"/>
    <rect x="33" y="16" width="4" height="3" rx=".3" fill="#e8000f" opacity=".9"/>
    <rect x="14" y="13" width="4" height="3" rx=".3" fill="#e8000f" opacity=".7" transform="rotate(-20 16 14)"/>
    <rect x="26" y="13" width="4" height="3" rx=".3" fill="#e8000f" opacity=".7" transform="rotate(20 28 14)"/>
    {/* Flèche avance horizontale */}
    <line x1="38" y1="28" x2="42" y2="28" stroke="#e8000f" strokeWidth="1.2" opacity=".6"/>
  </svg>;
}

function IconTrochoidal() {
  return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Trajectoire trochoïdale — chemin hélicoïdal caractéristique */}
    {/* Bloc matière */}
    <rect x="4" y="4" width="36" height="36" rx="2" fill="#0a0a0a" stroke="#222" strokeWidth=".8"/>
    {/* Poche usinée */}
    <rect x="10" y="10" width="24" height="24" rx="1" fill="#1a0000" stroke="#600010" strokeWidth=".5" strokeDasharray="2,1"/>
    {/* Trajectoire trochoïdale caractéristique */}
    <path d="M16 22 Q16 14 22 14 Q28 14 28 20 Q28 26 22 26 Q18 26 17 22 Q16 18 20 18 Q24 18 24 22 Q24 24 22 24"
      fill="none" stroke="#e8000f" strokeWidth="1.2" opacity=".9"/>
    {/* Fraise petite au centre */}
    <circle cx="22" cy="22" r="4" fill="#2d0005" stroke="#e8000f" strokeWidth=".9"/>
    <circle cx="22" cy="22" r="2" fill="#0a0000" stroke="#e8000f" strokeWidth=".4"/>
    {/* Pointe de départ */}
    <circle cx="16" cy="22" r="1.5" fill="#e8000f" opacity=".6"/>
    {/* Flèche direction */}
    <path d="M22 14 Q29 13 29 20" fill="none" stroke="#e8000f" strokeWidth=".7" strokeDasharray="2,1.5" opacity=".5"/>
    <polygon points="29,20 27,16 31,17" fill="#e8000f" opacity=".5"/>
    {/* Copeaux fins */}
    <path d="M26 14 Q29 12 30 15" fill="none" stroke="#e8000f" strokeWidth=".7" opacity=".5"/>
  </svg>;
}

const USINAGE_ICONS = {
  "RAINURAGE":  IconRainurage,
  "CONTOURNAGE":IconContournage,
  "ÉBAUCHE":    IconEbauche,
  "FINITION":   IconFinition,
  "SURFAÇAGE":  IconSurfacage,
  "TROCHOÏDAL": IconTrochoidal,
};

const USINAGE_TYPES = [
  {nom:"RAINURAGE",   sub:"Ae = 100%D · Pleine matière", ae_k:1.0, ap_k:0.3, vc_k:0.75},
  {nom:"CONTOURNAGE", sub:"Ae = 10-30%D · Latéral",      ae_k:0.2, ap_k:0.9, vc_k:1.0},
  {nom:"ÉBAUCHE",     sub:"Ae = 50-70%D · Volume max",   ae_k:0.6, ap_k:0.8, vc_k:0.85},
  {nom:"FINITION",    sub:"Ae = 5-10%D · Etat surface",  ae_k:0.08,ap_k:0.3, vc_k:1.1},
  {nom:"SURFAÇAGE",   sub:"Ae = 60-80%D · Tourteau",     ae_k:0.7, ap_k:0.2, vc_k:0.9},
  {nom:"TROCHOÏDAL",  sub:"Ae = 5-25%D · Ap max",        ae_k:0.15,ap_k:1.5, vc_k:1.2},
];

const RIGIDITES = [
  {nom:"LÉGÈRE",   sub:"PETITE FRAISEUSE TABLE",    icon:"◆", k:0.75, color:C.cyan},
  {nom:"STANDARD", sub:"CN VERTICALE CLASSIQUE",    icon:"◆", k:1.0,  color:C.cyan},
  {nom:"RIGIDE",   sub:"CENTRE USINAGE PRO",        icon:"●", k:1.2,  color:C.danger},
];

// ── DONNÉES PERÇAGE (style Fusion 360 / Sandvik Coromant) ────────────────────
// Vc en m/min, fn en mm/tour — valeurs conservatives safe
const PERCAGE_MAT = {
  "Tôle bleue (DC01)": { Vc_hss:32,  Vc_carb:100, fn_hss:0.19, fn_carb:0.25, kMatHSS:1.15,kMatCarb:1.15},
  "S235 (E24)":      { Vc_hss:30,  Vc_carb:95,  fn_hss:0.18, fn_carb:0.24, kMatHSS:1.1, kMatCarb:1.1 },
  "Acier C45":       { Vc_hss:25,  Vc_carb:80,  fn_hss:0.15, fn_carb:0.20, kMatHSS:1.0, kMatCarb:1.0 },
  "XC38":            { Vc_hss:27,  Vc_carb:85,  fn_hss:0.16, fn_carb:0.22, kMatHSS:1.05,kMatCarb:1.05},
  "XC48":            { Vc_hss:20,  Vc_carb:70,  fn_hss:0.13, fn_carb:0.19, kMatHSS:0.95,kMatCarb:0.95},
  "Acier 42CrMo4":   { Vc_hss:18,  Vc_carb:65,  fn_hss:0.12, fn_carb:0.18, kMatHSS:0.9, kMatCarb:0.9 },
  "40CrMnMo8":       { Vc_hss:15,  Vc_carb:55,  fn_hss:0.10, fn_carb:0.15, kMatHSS:0.85,kMatCarb:0.85},
  "Inox 304":        { Vc_hss:12,  Vc_carb:40,  fn_hss:0.08, fn_carb:0.12, kMatHSS:0.6, kMatCarb:0.6 },
  "Inox 316L":       { Vc_hss:10,  Vc_carb:35,  fn_hss:0.07, fn_carb:0.10, kMatHSS:0.55,kMatCarb:0.55},
  "Fonte GG25":      { Vc_hss:30,  Vc_carb:90,  fn_hss:0.18, fn_carb:0.25, kMatHSS:1.1, kMatCarb:1.1 },
  "Alu 2017":        { Vc_hss:80,  Vc_carb:200, fn_hss:0.25, fn_carb:0.35, kMatHSS:1.8, kMatCarb:1.8 },
  "Alu 7075":        { Vc_hss:90,  Vc_carb:220, fn_hss:0.28, fn_carb:0.38, kMatHSS:1.9, kMatCarb:1.9 },
  "Laiton":          { Vc_hss:60,  Vc_carb:150, fn_hss:0.20, fn_carb:0.28, kMatHSS:1.5, kMatCarb:1.5 },
  "Bronze":          { Vc_hss:45,  Vc_carb:120, fn_hss:0.18, fn_carb:0.25, kMatHSS:1.3, kMatCarb:1.3 },
  "PA6 (Nylon)":     { Vc_hss:60,  Vc_carb:150, fn_hss:0.20, fn_carb:0.30, kMatHSS:1.5, kMatCarb:1.5 },
  "PEEK":            { Vc_hss:50,  Vc_carb:120, fn_hss:0.15, fn_carb:0.22, kMatHSS:1.4, kMatCarb:1.4 },
  "Titane Ti6Al4":   { Vc_hss:8,   Vc_carb:25,  fn_hss:0.05, fn_carb:0.08, kMatHSS:0.4, kMatCarb:0.4 },
  "Inconel 718":     { Vc_hss:5,   Vc_carb:15,  fn_hss:0.04, fn_carb:0.06, kMatHSS:0.3, kMatCarb:0.3 },
};

// Cycles de perçage — paramètres spécifiques (style Fusion 360)
const CYCLES_PERCAGE = [
  {
    id:"centrage",
    nom:"CENTRAGE",
    sub:"Cycle de pointage avant perçage",
    icon:"🎯",
    desc:"Foret à centrer 90°/120°",
    // profondeur : D/2 typique pour un centrage
    prof_k: 0.5,
    // facteur Vc réduit (outil court, rigide)
    vc_k: 0.8,
    fn_k: 0.6,
    params_fusion: {
      "Feedrate": "N × fn",
      "Cycle": "Drilling",
      "Peck depth": "—",
      "Bottom offset": "0",
    },
    conseils: ["Profondeur = 0.3 à 0.5×D nominal","Pas de débourrage nécessaire","Arrosage ext. suffisant","Vitesse réduite — outil court rigide"],
  },
  {
    id:"percage_std",
    nom:"PERÇAGE STANDARD",
    sub:"G81 — Plongée directe",
    icon:"↓",
    desc:"Trou borgne ou débouchant court < 3×D",
    prof_k: 1.0,
    vc_k: 1.0,
    fn_k: 1.0,
    params_fusion: {
      "Feedrate": "N × fn",
      "Cycle": "Drilling / Boring",
      "Peck depth": "—",
      "Retract mode": "Rapid",
    },
    conseils: ["Profondeur maxi 3×D sans débourrage","Arrosage par le foret recommandé","Vérifier rectitude avant percée","Chanfrein de sortie conseillé"],
  },
  {
    id:"debourrage",
    nom:"DÉBOURRAGE",
    sub:"G83 — Peck drilling",
    icon:"⬆⬇",
    desc:"Trou profond 3×D à 10×D — remontées périodiques",
    prof_k: 1.0,
    vc_k: 0.9,
    fn_k: 0.85,
    params_fusion: {
      "Feedrate": "N × fn × 0.85",
      "Cycle": "Chip Breaking / Deep Hole",
      "Peck depth": "1.0 à 1.5×D",
      "Retract": "Retour plan R entre chaque passe",
    },
    conseils: ["Passe de peck = 1 à 1.5×D","Retour complet plan R pour évacuation copeaux","Réduire fn de 15% / cycle std","Arrosage abondant obligatoire"],
  },
  {
    id:"brise_copeau",
    nom:"BRISE-COPEAU",
    sub:"G73 — Chip breaking",
    icon:"↯",
    desc:"Trou 3×D à 7×D — micro-reculs sans retour plan R",
    prof_k: 1.0,
    vc_k: 0.95,
    fn_k: 0.9,
    params_fusion: {
      "Feedrate": "N × fn × 0.90",
      "Cycle": "Chip Breaking",
      "Peck depth": "0.3 à 0.5×D",
      "Retract": "0.5 à 1mm (micro-recul)",
    },
    conseils: ["Micro-recul 0.5–1mm pour briser copeau","Passe = 0.3 à 0.5×D","Plus rapide que G83 (pas de retour plan R)","Efficace sur Alu, Fonte, acier moyen"],
  },
  {
    id:"alesage_fin",
    nom:"ALÉSAGE FIN",
    sub:"G85/G86 — Boring",
    icon:"◎",
    desc:"Finition alésage H7 — barre d'alésage",
    prof_k: 1.0,
    vc_k: 0.5,  // Vc réduite pour finition
    fn_k: 0.3,  // fn très faible pour Ra
    params_fusion: {
      "Feedrate": "N × fn × 0.30",
      "Cycle": "Boring / Fine Boring",
      "Peck depth": "—",
      "Retract mode": "G85=avance / G86=rapide",
    },
    conseils: ["Vc réduite 40-60% / perçage pour Ra","fn très faible 0.02–0.05 mm/tr","Outil équilibré obligatoire","Tolérance H7 atteignable en un passage"],
  },
  {
    id:"lamage",
    nom:"LAMAGE / CHAMBRAGE",
    sub:"Fraisage circulaire ou outil spécial",
    icon:"⊙",
    desc:"Logement tête de vis, lamage plat",
    prof_k: 0.3,
    vc_k: 0.7,
    fn_k: 0.5,
    params_fusion: {
      "Feedrate": "N × fn × 0.50",
      "Cycle": "Circular Pocket / Spot Drilling",
      "Peck depth": "—",
      "Retract mode": "Rapid",
    },
    conseils: ["Profondeur = 1 à 1.5× hauteur tête vis","Outil pilote centré sur trou percé","Vitesse réduite 70% / perçage","Ra fin requis — réduire fn en finition"],
  },
];

// ── DONNÉES ALÉSAGE (Sandvik Coromant / Fusion 360 / Seco) ───────────────────
// Vc en m/min, fn en mm/tour — valeurs conservatives safe
const ALESAGE_MAT = {
  "Tôle bleue (DC01)": { Vc_hss:24,  Vc_carb:150, Vc_alesoir:32,  fn_hss:0.13, fn_carb:0.19, fn_alesoir:0.11 },
  "S235 (E24)":      { Vc_hss:22,  Vc_carb:140, Vc_alesoir:30,  fn_hss:0.12, fn_carb:0.18, fn_alesoir:0.10 },
  "Acier C45":       { Vc_hss:18,  Vc_carb:120, Vc_alesoir:25,  fn_hss:0.10, fn_carb:0.15, fn_alesoir:0.08 },
  "XC38":            { Vc_hss:20,  Vc_carb:130, Vc_alesoir:27,  fn_hss:0.11, fn_carb:0.16, fn_alesoir:0.09 },
  "XC48":            { Vc_hss:16,  Vc_carb:100, Vc_alesoir:22,  fn_hss:0.09, fn_carb:0.13, fn_alesoir:0.07 },
  "Acier 42CrMo4":   { Vc_hss:14,  Vc_carb:90,  Vc_alesoir:20,  fn_hss:0.08, fn_carb:0.12, fn_alesoir:0.06 },
  "40CrMnMo8":       { Vc_hss:12,  Vc_carb:75,  Vc_alesoir:17,  fn_hss:0.07, fn_carb:0.10, fn_alesoir:0.05 },
  "Inox 304":        { Vc_hss:8,   Vc_carb:60,  Vc_alesoir:12,  fn_hss:0.05, fn_carb:0.08, fn_alesoir:0.04 },
  "Inox 316L":       { Vc_hss:7,   Vc_carb:50,  Vc_alesoir:10,  fn_hss:0.04, fn_carb:0.07, fn_alesoir:0.03 },
  "Fonte GG25":      { Vc_hss:22,  Vc_carb:140, Vc_alesoir:30,  fn_hss:0.12, fn_carb:0.18, fn_alesoir:0.10 },
  "Alu 2017":        { Vc_hss:60,  Vc_carb:400, Vc_alesoir:80,  fn_hss:0.15, fn_carb:0.25, fn_alesoir:0.12 },
  "Alu 7075":        { Vc_hss:70,  Vc_carb:450, Vc_alesoir:90,  fn_hss:0.18, fn_carb:0.28, fn_alesoir:0.14 },
  "Laiton":          { Vc_hss:40,  Vc_carb:200, Vc_alesoir:50,  fn_hss:0.12, fn_carb:0.20, fn_alesoir:0.10 },
  "Bronze":          { Vc_hss:30,  Vc_carb:160, Vc_alesoir:40,  fn_hss:0.10, fn_carb:0.16, fn_alesoir:0.08 },
  "PA6 (Nylon)":     { Vc_hss:40,  Vc_carb:180, Vc_alesoir:50,  fn_hss:0.12, fn_carb:0.20, fn_alesoir:0.10 },
  "PEEK":            { Vc_hss:35,  Vc_carb:180, Vc_alesoir:45,  fn_hss:0.10, fn_carb:0.18, fn_alesoir:0.08 },
  "Titane Ti6Al4":   { Vc_hss:5,   Vc_carb:20,  Vc_alesoir:8,   fn_hss:0.03, fn_carb:0.05, fn_alesoir:0.02 },
  "Inconel 718":     { Vc_hss:3,   Vc_carb:12,  Vc_alesoir:5,   fn_hss:0.02, fn_carb:0.03, fn_alesoir:0.015},
};

const CYCLES_ALESAGE = [
  {
    id:"pre_alesage",
    nom:"PRÉ-ALÉSAGE",
    sub:"G85 — Ébauche alésage",
    icon:"○",
    desc:"Passe d'ébauche avant finition — IT11 à IT9",
    typeOutil: ["carbure","hss"],
    vc_k: 1.0, fn_k: 1.0,
    params_fusion: {
      "Feedrate":      "N × fn",
      "Cycle":         "Boring / G85",
      "Passes":        "1 à 2 passes",
      "Surépaisseur":  "0.2 à 0.5 mm pour finition",
      "Retract mode":  "Retour en avance (G85)",
    },
    conseils: [
      "Laisser 0.2–0.5 mm de surépaisseur pour la finition",
      "Vc nominale — pas besoin de réduire en ébauche",
      "Arrosage abondant recommandé",
      "Vérifier concentricité avant passe de finition",
    ],
  },
  {
    id:"alesage_h7",
    nom:"ALÉSAGE FINITION H7",
    sub:"G85 — Fine boring",
    icon:"◎",
    desc:"Finition IT7 — Ra 0.8 à 1.6 µm",
    typeOutil: ["carbure","alesoir"],
    vc_k: 0.7, fn_k: 0.4,
    params_fusion: {
      "Feedrate":      "N × fn × 0.40",
      "Cycle":         "Fine Boring / G85",
      "Passes":        "1 passe de finition",
      "Tolérance":     "H7 atteignable",
      "Retract mode":  "Retour en avance (G85) — pas de rayure",
    },
    conseils: [
      "Vc réduite 30–40% par rapport à l'ébauche",
      "fn très faible 0.02–0.06 mm/tr pour Ra 0.8",
      "Outil parfaitement équilibré obligatoire",
      "G85 : retour en avance pour éviter rayure sur paroi",
      "Mesurer après ébauche — ajuster correcteur avant finition",
    ],
  },
  {
    id:"alesage_h6",
    nom:"ALÉSAGE FINITION H6",
    sub:"G85 — Super fine boring",
    icon:"⊕",
    desc:"Finition IT6 — Ra < 0.4 µm — roulement",
    typeOutil: ["carbure","alesoir"],
    vc_k: 0.55, fn_k: 0.25,
    params_fusion: {
      "Feedrate":      "N × fn × 0.25",
      "Cycle":         "Fine Boring / G85",
      "Passes":        "2 passes finition (semi-fin + fin)",
      "Tolérance":     "H6 — roulement / glissant précis",
      "Retract mode":  "G85 obligatoire",
    },
    conseils: [
      "Vc très réduite — priorité au Ra surface",
      "fn minimum 0.01–0.03 mm/tr",
      "2 passes recommandées : semi-finition + finition",
      "Stabilité machine critique — éviter vibrations",
      "Lubrification haute pression ou MQL",
    ],
  },
  {
    id:"alesage_g86",
    nom:"ALÉSAGE RAPIDE G86",
    sub:"G86 — Boring avec arrêt broche",
    icon:"◉",
    desc:"Alésage borgne ou débouchant — retour rapide",
    typeOutil: ["carbure"],
    vc_k: 0.8, fn_k: 0.5,
    params_fusion: {
      "Feedrate":      "N × fn × 0.50",
      "Cycle":         "Boring Back / G86",
      "Passes":        "1 passe",
      "Retract mode":  "Arrêt broche + retour rapide",
      "Attention":     "Risque légère rayure au retrait",
    },
    conseils: [
      "G86 : broche s'arrête en fond puis retour rapide",
      "Risque de légère marque au retrait — utiliser G85 si Ra critique",
      "Idéal pour trous borgnes profonds",
      "Réduire fn sur matières tendres (Alu, laiton)",
    ],
  },
  {
    id:"alesage_back",
    nom:"CONTRE-ALÉSAGE (Back Boring)",
    sub:"G87 — Alésage en retour",
    icon:"↑◎",
    desc:"Alésage depuis le dessous — trou borgne inaccessible",
    typeOutil: ["carbure"],
    vc_k: 0.65, fn_k: 0.4,
    params_fusion: {
      "Feedrate":      "N × fn × 0.40",
      "Cycle":         "Back Boring / G87",
      "Passes":        "1 passe",
      "Orientation":   "Broche orientée au passage",
      "Retract mode":  "Retour en avance après alésage",
    },
    conseils: [
      "Broche orientée pour passer dans le trou percé",
      "Vc réduite — stabilité porte-outil critique",
      "Vérifier dégagement en fond de trou avant cycle",
      "Outil porte-à-faux — limiter longueur au minimum",
    ],
  },
  {
    id:"alesoir_machine",
    nom:"ALÉSOIR MACHINE",
    sub:"G85 — Reaming",
    icon:"⋮◎",
    desc:"Alésoir multi-dents — finition H7 précise et rapide",
    typeOutil: ["alesoir"],
    vc_k: 0.6, fn_k: 2.0, // fn élevée = caractéristique alésoir
    params_fusion: {
      "Feedrate":      "N × fn × 2.0 (fn élevée)",
      "Cycle":         "Reaming / G85",
      "Passes":        "1 passe (surépaisseur 0.1–0.2 mm)",
      "Surépaisseur":  "0.1 à 0.2 mm (foret avant)",
      "Retract mode":  "G85 — retour en avance",
    },
    conseils: [
      "Toujours percer avant avec foret (laisser 0.1–0.2 mm)",
      "fn élevée pour l'alésoir — 0.1 à 0.5 mm/tr selon Ø",
      "Vc réduite : 60% de la vitesse de perçage",
      "Lubrification abondante — arrosage intérieur idéal",
      "Ne jamais faire tourner en sens inverse pour dégager",
    ],
  },
  {
    id:"alesoir_reglable",
    nom:"ALÉSOIR RÉGLABLE",
    sub:"Alésage de précision micron",
    icon:"⊿◎",
    desc:"Tolérance sur mesure — H6 à H11 au choix",
    typeOutil: ["alesoir"],
    vc_k: 0.5, fn_k: 1.8,
    params_fusion: {
      "Feedrate":      "N × fn × 1.8",
      "Cycle":         "Reaming / G85",
      "Passes":        "1 passe après réglage micromètre",
      "Réglage":       "Ajuster après mesure trou de test",
      "Retract mode":  "G85 — retour en avance",
    },
    conseils: [
      "Régler sur pièce test — mesurer avant série",
      "Avance élevée comme alésoir standard",
      "Compensation thermique : laisser refroidir entre passes",
      "Idéal pour cotes non standard (ajustements spéciaux)",
    ],
  },
];

// Calcul alésage dédié
function calcAlesage(diam, mat, cycle, typeAlesoir, charge) {
  if (!diam||!mat||!cycle) return null;
  const m = ALESAGE_MAT[mat];
  if (!m) return null;
  const cy = CYCLES_ALESAGE.find(c=>c.id===cycle);
  if (!cy) return null;
  const cf = charge/60;
  let VcBase, fnBase;
  if (typeAlesoir==="CARBURE")      { VcBase = m.Vc_carb;   fnBase = m.fn_carb; }
  else if (typeAlesoir==="ALÉSOIR") { VcBase = m.Vc_alesoir; fnBase = m.fn_alesoir; }
  else                              { VcBase = m.Vc_hss;    fnBase = m.fn_hss; }
  const Vc = Math.round(VcBase * cy.vc_k * cf);
  const fn = parseFloat((fnBase * cy.fn_k * cf).toFixed(4));
  const N  = Math.round(Vc * 1000 / (Math.PI * diam));
  const Vf = Math.round(N * fn);
  // Surépaisseur recommandée selon cycle
  const surep = cy.id==="alesoir_machine"||cy.id==="alesoir_reglable" ? 0.15 : cy.id==="pre_alesage" ? 0.35 : 0.10;
  const diamPre = parseFloat((diam - surep*2).toFixed(3));
  return { Vc, fn, N, Vf, cy, surep, diamPre };
}
function calcPercage(diam, mat, cycle, typeForet, charge) {
  if (!diam||!mat||!cycle) return null;
  const m = PERCAGE_MAT[mat];
  if (!m) return null;
  const cy = CYCLES_PERCAGE.find(c=>c.id===cycle);
  if (!cy) return null;
  const carbure = typeForet==="CARBURE";
  const cf = charge/60;
  const Vc = Math.round((carbure ? m.Vc_carb : m.Vc_hss) * cy.vc_k * cf);
  const fn = parseFloat(((carbure ? m.fn_carb : m.fn_hss) * cy.fn_k * cf).toFixed(4));
  const N  = Math.round(Vc * 1000 / (Math.PI * diam));
  const Vf = Math.round(N * fn);
  const peck = parseFloat((diam * 1.2).toFixed(2)); // passe débourrage
  const peckBC = parseFloat((diam * 0.4).toFixed(2)); // micro-recul brise-copeau
  return { Vc, fn, N, Vf, peck, peckBC, cy };
}

function calcCoupe(outil, diam, mat, usinage, rigidite, charge, nbDents) {
  if (!outil||!diam||!mat||!usinage||!rigidite) return null;
  const m = MATIERES.find(x=>x.nom===mat);
  const u = USINAGE_TYPES.find(x=>x.nom===usinage);
  const r = RIGIDITES.find(x=>x.nom===rigidite);
  const o = OUTIL_TYPES.find(x=>x.nom===outil);
  if (!m||!u||!r||!o) return null;
  const Z = nbDents || o.z;
  const cf = charge/60;
  const Vc = Math.round(m.Vc * u.vc_k * r.k * o.kMat * cf);
  const Fz = parseFloat((m.Fz * u.vc_k * cf).toFixed(4));
  const N  = Math.round(Vc * 1000 / (Math.PI * diam));
  const Vf = Math.round(N * Z * Fz);
  const ae = parseFloat((diam * m.ae * u.ae_k).toFixed(2));
  const ap = parseFloat((m.ap * u.ap_k * r.k * cf).toFixed(2));
  return { Vc, Fz, N, Vf, ae, ap, Z, aePct: Math.round(m.ae*u.ae_k*100) };
}

// ── STORAGE ───────────────────────────────────────────────────────────────────
function usePersist(key, init) {
  const [v, setV] = useState(() => {
    try { const s = localStorage.getItem("usimaxv3_"+key); return s?JSON.parse(s):init; } catch{return init;}
  });
  const set = useCallback(x => { setV(x); try{localStorage.setItem("usimaxv3_"+key,JSON.stringify(x));}catch{} },[key]);
  return [v, set];
}

// ── CSS ───────────────────────────────────────────────────────────────────────
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;500;600;700;800;900&family=Barlow:wght@400;500;600;700;800&family=Share+Tech+Mono&display=swap');
*{box-sizing:border-box;margin:0;padding:0;}
html,body{
  background:#070808;
  color:#e0e0e0;
  font-family:'Barlow',sans-serif;
  -webkit-font-smoothing:antialiased;
}
::-webkit-scrollbar{width:3px;}
::-webkit-scrollbar-thumb{background:#2a2a2a;}
.bc{font-family:'Barlow Condensed',sans-serif;}
.mono{font-family:'Share Tech Mono',monospace;}

/* PAGE — fond scanlines HMI */
.page{
  min-height:100vh;
  background-color:#070808;
  background-image:
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(0,0,0,.25) 2px,
      rgba(0,0,0,.25) 4px
    ),
    linear-gradient(rgba(232,0,15,0.025) 1px, transparent 1px),
    linear-gradient(90deg, rgba(232,0,15,0.025) 1px, transparent 1px);
  background-size:100% 4px, 80px 80px, 80px 80px;
}

/* ── TOPBAR ── */
.topbar{
  background:linear-gradient(180deg, #111 0%, #0c0c0c 100%);
  border-bottom:2px solid ${C.red};
  padding:0 16px;
  display:flex;
  align-items:center;
  justify-content:space-between;
  height:54px;
  position:sticky;
  top:0;
  z-index:100;
  box-shadow:0 2px 20px rgba(232,0,15,0.15);
}
.logo-frame{position:relative;width:36px;height:36px;flex-shrink:0;}
.logo-frame::before,.logo-frame::after{
  content:"";position:absolute;width:8px;height:8px;
  border:1.5px solid ${C.red};opacity:.7;
}
.logo-frame::before{top:-5px;left:-5px;border-right:none;border-bottom:none;}
.logo-frame::after{bottom:-5px;right:-5px;border-left:none;border-top:none;}
.logo-box{
  background:${C.red};
  width:36px;height:36px;
  display:flex;align-items:center;justify-content:center;
  border-radius:2px;
  font-family:'Barlow Condensed',sans-serif;
  font-size:14px;font-weight:900;color:#fff;letter-spacing:0;
  box-shadow:0 0 12px rgba(232,0,15,0.5);
}
.logo-text{
  font-family:'Barlow Condensed',sans-serif;
  font-size:22px;font-weight:900;
  color:#fff;letter-spacing:3px;
  text-shadow:0 0 20px rgba(255,255,255,.15);
}
.logo-sub{font-size:9px;color:#444;letter-spacing:4px;font-weight:700;text-transform:uppercase;font-family:'Share Tech Mono',monospace;}
.badge{
  background:transparent;
  border:1px solid ${C.red};
  padding:3px 8px;border-radius:2px;
  font-size:11px;font-weight:800;
  color:${C.red};letter-spacing:2px;
  font-family:'Barlow Condensed',sans-serif;
}
.badge-red{background:${C.red};color:#fff;}

/* ── NAV TABS ── */
.nav{
  background:#0c0c0c;
  border-bottom:1px solid #1a1a1a;
  display:flex;
  overflow-x:auto;
  padding:0;
}

/* ── STEPS ── */
.steps{display:flex;align-items:center;padding:14px 0;gap:0;}
.step-item{display:flex;flex-direction:column;align-items:center;gap:3px;flex:1;}
.step-circle{
  width:30px;height:30px;
  border:1px solid #2a2a2a;
  display:flex;align-items:center;justify-content:center;
  font-family:'Share Tech Mono',monospace;
  font-size:13px;font-weight:700;
  color:#333;
  transition:all .2s;
  background:#0a0a0a;
  clip-path:polygon(4px 0%, 100% 0%, calc(100% - 4px) 100%, 0% 100%);
}
.step-circle.active{border-color:${C.red};color:${C.red};box-shadow:0 0 8px rgba(232,0,15,0.3);}
.step-circle.done{border-color:${C.red};background:${C.red};color:#fff;}
.step-label{font-size:8px;font-weight:700;color:#333;letter-spacing:1.5px;text-transform:uppercase;font-family:'Barlow Condensed',sans-serif;}
.step-label.active{color:${C.red};}
.step-line{flex:0 0 16px;height:1px;background:#1e1e1e;margin-bottom:14px;}

/* ── TOOL CARDS ── */
.tool-card{
  background:#0e0e0e;
  border:1px solid #1e1e1e;
  border-radius:0;
  padding:16px;
  cursor:pointer;
  transition:all .15s;
  display:flex;flex-direction:column;align-items:flex-start;gap:8px;
  position:relative;
}
.tool-card::before{
  content:"";position:absolute;top:0;left:0;
  width:2px;height:0;background:${C.red};
  transition:height .2s;
}
.tool-card:hover::before{height:100%;}
.tool-card:hover{border-color:#333;background:#111;}
.tool-card.selected{border-color:${C.red};background:rgba(232,0,15,0.06);}
.tool-card.selected::before{height:100%;}
.tool-icon{font-size:32px;line-height:1;}
.tool-name{font-family:'Barlow Condensed',sans-serif;font-size:17px;font-weight:800;color:#ccc;letter-spacing:1px;text-transform:uppercase;}
.tool-sub{font-size:10px;color:#333;font-weight:700;letter-spacing:2px;text-transform:uppercase;font-family:'Share Tech Mono',monospace;}
.tool-card.selected .tool-name{color:${C.red};}

/* ── BUTTONS ── */
.btn-main{
  width:100%;
  background:${C.red};
  color:#fff;
  border:none;
  padding:16px;
  font-family:'Barlow Condensed',sans-serif;
  font-size:18px;font-weight:900;letter-spacing:5px;
  cursor:pointer;border-radius:0;
  transition:all .15s;
  margin-top:8px;
  text-transform:uppercase;
  position:relative;
  clip-path:polygon(8px 0%, 100% 0%, calc(100% - 8px) 100%, 0% 100%);
  box-shadow:0 0 16px rgba(232,0,15,0.3);
}
.btn-main:hover{background:#ff1a27;box-shadow:0 0 24px rgba(232,0,15,0.5);}
.btn-main:disabled{background:#1a1a1a;color:#333;cursor:not-allowed;clip-path:none;box-shadow:none;}
.btn-ghost{
  background:transparent;
  border:1px solid #2a2a2a;
  color:#555;
  padding:12px 20px;
  font-family:'Barlow Condensed',sans-serif;
  font-size:14px;font-weight:700;letter-spacing:2px;
  cursor:pointer;border-radius:0;
  transition:all .15s;text-transform:uppercase;
}
.btn-ghost:hover{border-color:#444;color:#999;}
.btn-ghost-sm{background:transparent;border:1px solid #1e1e1e;color:#444;padding:5px 10px;font-size:10px;font-weight:700;cursor:pointer;border-radius:0;transition:all .15s;font-family:'Barlow Condensed',sans-serif;letter-spacing:1.5px;text-transform:uppercase;}
.btn-ghost-sm:hover{border-color:#333;color:#888;}
.btn-danger-sm{border-color:#2a1a1a;color:#5a2222;}
.btn-danger-sm:hover{border-color:${C.red};color:${C.red};}

/* ── STEP TITLE ── */
.step-title{
  font-family:'Barlow Condensed',sans-serif;
  font-size:32px;font-weight:900;
  color:#fff;line-height:1;letter-spacing:2px;
  text-transform:uppercase;
}
.step-sub{font-size:10px;color:#333;font-weight:700;letter-spacing:3px;text-transform:uppercase;margin-top:6px;font-family:'Share Tech Mono',monospace;}

/* ── CHIPS ── */
.chips{display:flex;gap:5px;flex-wrap:wrap;}
.chip{
  background:#0e0e0e;
  border:1px solid #222;
  border-radius:0;
  padding:4px 10px;
  font-size:10px;font-weight:700;
  color:#555;letter-spacing:1.5px;
  text-transform:uppercase;
  font-family:'Share Tech Mono',monospace;
}
.chip.red{background:${C.red};border-color:${C.red};color:#fff;}

/* ── SECTION LABELS ── */
.section-label{
  font-family:'Share Tech Mono',monospace;
  font-size:10px;font-weight:700;
  color:#333;letter-spacing:3px;
  text-transform:uppercase;
  padding:16px 0 8px;
  display:flex;align-items:center;gap:10px;
}
.section-label::before{
  content:"";
  display:inline-block;
  width:16px;height:1px;
  background:${C.red};
  box-shadow:0 0 6px ${C.red};
}
.section-label::after{
  content:"";
  flex:1;height:1px;
  background:linear-gradient(to right,#1e1e1e,transparent);
}

/* ── RESULT CARDS — DRO style ── */
.result-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
.result-card{
  background:#080808;
  border:1px solid #1a1a1a;
  border-radius:0;
  padding:14px 12px;
  position:relative;
  overflow:hidden;
}
.result-card::after{
  content:"";
  position:absolute;inset:0;
  background:repeating-linear-gradient(0deg,transparent,transparent 3px,rgba(0,0,0,.15) 3px,rgba(0,0,0,.15) 4px);
  pointer-events:none;
}
.result-card .rc-label{
  font-family:'Share Tech Mono',monospace;
  font-size:9px;color:#2a2a2a;
  font-weight:700;letter-spacing:2px;
  text-transform:uppercase;margin-bottom:6px;
}
.result-card .rc-value{
  font-family:'Share Tech Mono',monospace;
  font-size:38px;font-weight:700;
  line-height:1;color:#fff;
  position:relative;z-index:1;
  text-shadow:0 0 20px currentColor;
}
.result-card .rc-unit{
  font-family:'Share Tech Mono',monospace;
  font-size:10px;color:#222;
  margin-top:4px;position:relative;z-index:1;
  letter-spacing:2px;text-transform:uppercase;
}
.result-card .rc-splash{position:absolute;bottom:-10px;right:-14px;width:100px;height:80px;opacity:.1;pointer-events:none;}
.result-card.blue{border-color:${C.cyan}22;} .result-card.blue .rc-value{color:${C.cyan};}
.result-card.green{border-color:${C.safe}22;} .result-card.green .rc-value{color:${C.safe};}
.result-card.orange{border-color:${C.warn}22;} .result-card.orange .rc-value{color:${C.warn};}
.result-card.redv{border-color:${C.red}22;} .result-card.redv .rc-value{color:${C.red};}

/* ── CHIP EDIT ── */
.chip-edit{cursor:pointer;transition:all .15s;user-select:none;}
.chip-edit:hover{border-color:#555!important;color:#ccc!important;background:#1a1a1a!important;}
.chip-edit:active{transform:scale(.96);}
.chip-edit::after{content:" ✎";font-size:9px;opacity:.4;}

/* ── EDIT DRAWER ── */
.edit-drawer-overlay{position:fixed;inset:0;background:rgba(0,0,0,.88);z-index:200;display:flex;align-items:flex-end;}
.edit-drawer{
  background:#0c0c0c;
  border-top:2px solid ${C.red};
  border-left:1px solid #1e1e1e;
  border-right:1px solid #1e1e1e;
  width:100%;padding:20px 16px 32px;
  max-height:80vh;overflow-y:auto;
  box-shadow:0 -8px 40px rgba(232,0,15,0.1);
}
.edit-drawer-handle{width:32px;height:2px;background:${C.red};margin:0 auto 16px;opacity:.6;}
.edit-drawer-title{
  font-family:'Barlow Condensed',sans-serif;
  font-size:18px;font-weight:800;
  color:#fff;letter-spacing:3px;
  margin-bottom:16px;text-transform:uppercase;
}

/* ── DARK DROPDOWN ── */
.dd-wrap{position:relative;}
.dd-trigger{
  background:#0e0e0e;border:1px solid #1e1e1e;
  color:#ccc;padding:11px 40px 11px 14px;border-radius:0;
  font-family:'Barlow',sans-serif;font-size:14px;font-weight:600;
  cursor:pointer;width:100%;text-align:left;
  display:flex;justify-content:space-between;align-items:center;
  transition:border .15s;user-select:none;
}
.dd-trigger.open{border-color:${C.red};}
.dd-placeholder{color:#333;}
.dd-arrow{color:#333;font-size:11px;transition:transform .15s;flex-shrink:0;margin-left:8px;}
.dd-trigger.open .dd-arrow{transform:rotate(180deg);}
.dd-list{
  position:absolute;top:calc(100% + 2px);left:0;right:0;
  background:#0e0e0e;border:1px solid ${C.red};border-radius:0;
  z-index:300;overflow:hidden;
  box-shadow:0 8px 32px rgba(0,0,0,.8),0 0 20px rgba(232,0,15,0.1);
}
.dd-item{
  padding:12px 16px;font-family:'Barlow',sans-serif;
  font-size:13px;font-weight:600;color:#444;
  cursor:pointer;border-bottom:1px solid #151515;
  transition:all .1s;display:flex;justify-content:space-between;align-items:center;
}
.dd-item:hover{background:#141414;color:#ccc;}
.dd-item.active{color:${C.red};background:rgba(232,0,15,0.06);}
.dd-group{
  padding:6px 14px 4px;font-size:9px;font-weight:700;
  color:#2a2a2a;letter-spacing:3px;text-transform:uppercase;
  font-family:'Share Tech Mono',monospace;
  background:#080808;border-bottom:1px solid #111;
}
.modal .inp{border-color:rgba(232,0,15,0.2);}
.modal .inp:focus{border-color:${C.red};}
.modal .dd-trigger{border-color:rgba(232,0,15,0.2);}

/* ── CHARGE SLIDER ── */
.charge-card{background:#0e0e0e;border:1px solid #1e1e1e;border-radius:0;padding:14px;}
.charge-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;}
.charge-title{font-family:'Barlow Condensed',sans-serif;font-size:16px;font-weight:800;color:#888;letter-spacing:2px;text-transform:uppercase;}
.charge-badge{
  padding:3px 10px;border-radius:0;
  font-family:'Share Tech Mono',monospace;font-size:11px;font-weight:700;
  letter-spacing:2px;text-transform:uppercase;
}
.charge-badge.safe{background:rgba(34,197,94,.1);border:1px solid ${C.safe};color:${C.safe};}
.charge-badge.limite{background:rgba(245,158,11,.1);border:1px solid ${C.warn};color:${C.warn};}
.charge-badge.agressif{background:rgba(232,0,15,.1);border:1px solid ${C.red};color:${C.red};}
.slider-wrap{position:relative;height:6px;background:#111;border-radius:0;cursor:pointer;margin:8px 0 18px;border:1px solid #1a1a1a;}
.slider-fill{height:6px;position:absolute;left:0;top:0;transition:width .05s;}
.slider-thumb{
  position:absolute;top:50%;transform:translate(-50%,-50%);
  width:16px;height:24px;
  border:2px solid #fff;cursor:grab;
  transition:background .1s;
  box-shadow:0 0 10px rgba(0,0,0,.7);
  clip-path:polygon(3px 0%,100% 0%,calc(100% - 3px) 100%,0% 100%);
}
.slider-marks{display:flex;justify-content:space-between;font-size:9px;color:#2a2a2a;font-weight:700;margin-top:2px;font-family:'Share Tech Mono',monospace;letter-spacing:1px;}

/* ── VOYANTS ── */
.voyants{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;}
.voyant-card{background:#080808;border:1px solid #1a1a1a;border-radius:0;padding:8px 6px;text-align:center;}
.voyant-dot{width:8px;height:8px;border-radius:50%;margin:0 auto 5px;box-shadow:0 0 8px currentColor;}
.voyant-label{font-size:8px;font-weight:700;color:#2a2a2a;letter-spacing:1px;text-transform:uppercase;font-family:'Share Tech Mono',monospace;}

/* ── FAO CONSEILS ── */
.fao-card{
  background:#080808;border:1px solid #141414;
  border-left:2px solid #1e1e1e;
  padding:12px 14px;display:flex;align-items:flex-start;gap:10px;
}
.fao-dot{width:6px;height:6px;border-radius:50%;flex-shrink:0;margin-top:4px;}
.fao-text{font-size:12px;color:#555;font-weight:500;line-height:1.5;font-family:'Barlow',sans-serif;}

/* ── INPUT ── */
.inp{
  background:#0e0e0e;border:1px solid #1e1e1e;
  color:#ccc;padding:11px 14px;border-radius:0;
  font-family:'Share Tech Mono',monospace;
  font-size:15px;font-weight:700;
  outline:none;transition:border .15s;width:100%;
}
.inp:focus{border-color:${C.red};box-shadow:0 0 0 1px ${C.red}22;}
.sel{background:#0e0e0e;border:1px solid #1e1e1e;color:#ccc;padding:11px 14px;border-radius:0;font-family:'Barlow',sans-serif;font-size:14px;font-weight:600;outline:none;cursor:pointer;width:100%;transition:border .15s;}
.sel:focus{border-color:${C.red};}

/* ── ISO ── */
.iso-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;}
.iso-btn{background:#0e0e0e;border:1px solid #1a1a1a;border-radius:0;padding:10px 6px;text-align:center;cursor:pointer;transition:all .15s;}
.iso-btn:hover{border-color:#2a2a2a;}
.iso-btn.selected{background:rgba(139,92,246,0.1);border-color:#8b5cf6;}
.iso-code{font-family:'Share Tech Mono',monospace;font-size:16px;font-weight:700;color:#888;}
.iso-letter{font-size:10px;color:#2a2a2a;font-weight:700;font-family:'Share Tech Mono',monospace;}
.iso-btn.selected .iso-code{color:#8b5cf6;}
.iso-result-row{display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-bottom:1px solid #111;}
.iso-result-row:last-child{border-bottom:none;}
.iso-row-label{font-size:11px;color:#333;font-weight:600;font-family:'Share Tech Mono',monospace;letter-spacing:1px;}
.iso-row-value{font-family:'Share Tech Mono',monospace;font-size:18px;font-weight:700;}

/* ── TARAUD ── */
.taraud-row{display:grid;grid-template-columns:1.5fr 1.2fr 1fr 1fr;gap:8px;padding:10px 16px;border-bottom:1px solid #0f0f0f;align-items:center;transition:background .1s;cursor:default;}
.taraud-row:hover{background:#0d0d0d;}
.taraud-row.header{background:#0a0a0a;font-family:'Share Tech Mono',monospace;font-size:9px;color:#2a2a2a;font-weight:700;letter-spacing:2px;text-transform:uppercase;padding:8px 16px;}

/* ── MAGASIN ── */
.machine-pill{background:#0e0e0e;border:1px solid #1e1e1e;border-radius:0;padding:5px 12px;cursor:pointer;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#444;transition:all .15s;white-space:nowrap;font-family:'Share Tech Mono',monospace;}
.machine-pill.active{background:${C.red};border-color:${C.red};color:#fff;box-shadow:0 0 10px rgba(232,0,15,0.3);}
.stat-card{background:#0e0e0e;border:1px solid #1a1a1a;border-radius:0;padding:14px;text-align:center;}
.outil-row{background:#0e0e0e;border:1px solid #1a1a1a;border-radius:0;padding:11px 14px;display:flex;align-items:center;gap:12px;transition:background .1s;}
.outil-row:hover{background:#111;}
.outil-badge{width:42px;height:42px;background:${C.red};border-radius:0;display:flex;flex-direction:column;align-items:center;justify-content:center;flex-shrink:0;clip-path:polygon(4px 0%,100% 0%,calc(100% - 4px) 100%,0% 100%);}
.outil-badge .d{font-size:12px;font-weight:900;color:#fff;font-family:'Barlow Condensed',sans-serif;}
.outil-badge .t{font-size:9px;color:rgba(255,255,255,.6);font-weight:700;}

/* ── MODAL ── */
.modal-overlay{position:fixed;inset:0;background:rgba(0,0,0,.92);z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;}
.modal{background:#0c0c0c;border:1px solid #1e1e1e;border-top:2px solid ${C.red};border-radius:0;width:100%;max-width:480px;padding:24px;max-height:90vh;overflow-y:auto;}
.modal-title{font-family:'Barlow Condensed',sans-serif;font-size:20px;font-weight:800;color:#fff;letter-spacing:3px;margin-bottom:20px;text-transform:uppercase;}

/* ── FORMULAS ── */
.formula-box{background:#060606;border:1px solid #111;border-left:2px solid ${C.red}44;border-radius:0;padding:12px 16px;margin-top:8px;}
.formula-row{display:flex;gap:12px;align-items:baseline;margin-bottom:5px;}
.formula-var{font-family:'Share Tech Mono',monospace;font-size:13px;color:${C.red};min-width:28px;}
.formula-eq{font-family:'Share Tech Mono',monospace;font-size:11px;color:#2a2a2a;line-height:1.6;}
.rules-card{background:#0a0a0a;border:1px solid #141414;border-radius:0;padding:14px;margin-top:8px;}
.rules-title{font-size:10px;font-weight:700;color:#333;margin-bottom:8px;font-family:'Share Tech Mono',monospace;letter-spacing:2px;text-transform:uppercase;}
.rules-item{font-size:11px;color:#333;margin-bottom:4px;font-family:'Barlow',sans-serif;line-height:1.5;}

/* ── ENG CARDS ── */
.eng-card{background:#0e0e0e;border:1px solid #1a1a1a;padding:10px 12px;display:flex;flex-direction:column;gap:6px;}
.eng-label{font-family:'Share Tech Mono',monospace;font-size:9px;color:#2a2a2a;font-weight:700;letter-spacing:2px;text-transform:uppercase;}
.eng-bar-track{height:4px;background:#111;border-radius:0;overflow:hidden;}
.eng-bar-fill{height:4px;border-radius:0;transition:width .3s;}
.eng-value{font-family:'Share Tech Mono',monospace;font-size:28px;font-weight:700;color:#fff;}
.eng-unit{font-family:'Share Tech Mono',monospace;font-size:10px;color:#2a2a2a;letter-spacing:2px;}

@keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
.anim{animation:fadeUp .25s ease forwards;}
.grid2{display:grid;grid-template-columns:1fr 1fr;gap:6px;}
.grid3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;}
@media(max-width:500px){.voyants{grid-template-columns:repeat(2,1fr);}}
`;


// ── COMPONENTS ────────────────────────────────────────────────────────────────

function NavIconFraise({ active }) {
  const col = active ? "#e8000f" : "#555";
  return <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="5" fill="none" stroke={col} strokeWidth="1.5"/>
    <line x1="11" y1="2" x2="11" y2="6" stroke={col} strokeWidth="1.5"/>
    <line x1="11" y1="16" x2="11" y2="20" stroke={col} strokeWidth="1.5"/>
    <line x1="2" y1="11" x2="6" y2="11" stroke={col} strokeWidth="1.5"/>
    <line x1="16" y1="11" x2="20" y2="11" stroke={col} strokeWidth="1.5"/>
  </svg>;
}

function NavIconToler({ active }) {
  const col = active ? "#3b82f6" : "#555";
  return <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path d="M4 8 L18 8" stroke={col} strokeWidth="1.2"/>
    <path d="M4 14 L18 14" stroke={col} strokeWidth="1.2"/>
    <rect x="8" y="8" width="6" height="6" fill={col} opacity=".15"/>
    <line x1="11" y1="2" x2="11" y2="7" stroke={col} strokeWidth=".9" strokeDasharray="1.5,1.5"/>
    <line x1="11" y1="15" x2="11" y2="20" stroke={col} strokeWidth=".9" strokeDasharray="1.5,1.5"/>
    <polygon points="11,7 9.5,4 12.5,4" fill={col} opacity=".9"/>
    <polygon points="11,15 9.5,18 12.5,18" fill={col} opacity=".9"/>
  </svg>;
}

function NavIconTaraud({ active }) {
  const col = active ? "#f59e0b" : "#555";
  return <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <circle cx="11" cy="11" r="8" fill="none" stroke={col} strokeWidth="1.2"/>
    <circle cx="11" cy="11" r="5" fill="none" stroke={col} strokeWidth=".7" strokeDasharray="2,2"/>
    <circle cx="11" cy="11" r="1.5" fill={col} opacity=".6"/>
    <line x1="11" y1="1" x2="11" y2="3" stroke={col} strokeWidth="1.2"/>
    <line x1="11" y1="19" x2="11" y2="21" stroke={col} strokeWidth="1.2"/>
    <line x1="1" y1="11" x2="3" y2="11" stroke={col} strokeWidth="1.2"/>
    <line x1="19" y1="11" x2="21" y2="11" stroke={col} strokeWidth="1.2"/>
  </svg>;
}

function NavIconMagasin({ active }) {
  const col = active ? "#22c55e" : "#555";
  return <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="3" y="3" width="16" height="16" rx="1.5" fill="none" stroke={col} strokeWidth="1.2"/>
    <line x1="3" y1="9" x2="19" y2="9" stroke={col} strokeWidth=".7"/>
    <line x1="3" y1="14" x2="19" y2="14" stroke={col} strokeWidth=".7"/>
    <line x1="9" y1="3" x2="9" y2="9" stroke={col} strokeWidth=".7"/>
    <line x1="14" y1="3" x2="14" y2="9" stroke={col} strokeWidth=".7"/>
    <circle cx="7" cy="11.5" r="1.5" fill={col} opacity=".7"/>
    <circle cx="11" cy="11.5" r="1.5" fill={col} opacity=".7"/>
    <circle cx="15" cy="11.5" r="1.5" fill={col} opacity=".7"/>
  </svg>;
}

const TAB_COLORS = {
  wizard:   "#e8000f",
  iso:      "#3b82f6",
  taraud:   "#f59e0b",
  tournage: "#14b8a6",
  gcode:    "#ec4899",
  magasin:  "#22c55e",
};

function TopBar({ tab, setTab }) {
  const TABS = [
    {id:"wizard",   Icon:NavIconFraise,   label:"FRAISE"},
    {id:"iso",      Icon:NavIconToler,    label:"TOLÉR."},
    {id:"taraud",   Icon:NavIconTaraud,   label:"TARAUD"},
    {id:"tournage", Icon:NavIconTournage, label:"TOUR."},
    {id:"gcode",    Icon:NavIconGcode,    label:"GCODE"},
    {id:"magasin",  Icon:NavIconMagasin,  label:"MAGASIN"},
  ];
  return (
    <>
      <div className="topbar">
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div className="logo-frame"><div className="logo-box">UM</div></div>
          <div>
            <div className="logo-text">USIMAX</div>
            <div className="logo-sub">ASSISTANT FAO</div>
          </div>
        </div>
        <div className="badge badge-red" style={{fontSize:11}}>V3</div>
      </div>
      <div className="nav" style={{padding:"4px 4px 0"}}>
        {TABS.map(t=>{
          const active = tab===t.id;
          const color = TAB_COLORS[t.id];
          return (
            <button key={t.id} onClick={()=>setTab(t.id)} style={{
              flex:1, height:50, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
              gap:2, border:"none", borderBottom:`2px solid ${active ? color : "transparent"}`,
              background: active ? `${color}1f` : "transparent",
              borderRadius:0,
              cursor:"pointer", transition:"all .15s",
              fontFamily:"'Barlow',sans-serif", fontSize:8.5, fontWeight:800,
              letterSpacing:.5, textTransform:"uppercase",
              color: active ? color : "#444",
              padding:"0 2px"
            }}>
              <t.Icon active={active}/>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function Steps({ current, total=5 }) {
  const labels = ["OUTIL","DIAM.","MATIÈRE","USINAGE","MACHINE"];
  return (
    <div className="steps">
      {labels.map((l,i)=>(
        <>
          <div className="step-item" key={l}>
            <div className={`step-circle${i+1===current?" active":i+1<current?" done":""}`}>
              {i+1<current?"✓":i+1}
            </div>
            <div className={`step-label${i+1===current?" active":""}`}>{l}</div>
          </div>
          {i<labels.length-1 && <div className="step-line" key={"l"+i}/>}
        </>
      ))}
    </div>
  );
}

// ── SLIDER CHARGE ─────────────────────────────────────────────────────────────
function ChargeSlider({ charge, setCharge }) {
  const ref = useRef();
  const dragging = useRef(false);
  const level = charge<=42?"safe":charge<=72?"limite":"agressif";
  const color = charge<=42?C.safe:charge<=72?C.warn:C.red;
  const grad = `linear-gradient(to right,${C.safe},${C.warn},${C.red})`;

  function getVal(e) {
    const rect = ref.current.getBoundingClientRect();
    const x = e.touches?e.touches[0].clientX:e.clientX;
    return Math.round(Math.max(0,Math.min(1,(x-rect.left)/rect.width))*100);
  }
  useEffect(()=>{
    const mv=e=>{if(dragging.current&&ref.current)setCharge(getVal(e));};
    const up=()=>{dragging.current=false;};
    window.addEventListener("mousemove",mv);window.addEventListener("mouseup",up);
    window.addEventListener("touchmove",mv,{passive:true});window.addEventListener("touchend",up);
    return()=>{window.removeEventListener("mousemove",mv);window.removeEventListener("mouseup",up);window.removeEventListener("touchmove",mv);window.removeEventListener("touchend",up);};
  },[setCharge]);

  return (
    <div className="charge-card">
      <div className="charge-header">
        <div className="charge-title">NIVEAU DE CHARGE</div>
        <div className={`charge-badge ${level}`}>{level.toUpperCase()}</div>
      </div>
      <div ref={ref} className="slider-wrap"
        onMouseDown={e=>{dragging.current=true;setCharge(getVal(e));}}
        onTouchStart={e=>{dragging.current=true;setCharge(getVal(e));}}
        onClick={e=>setCharge(getVal(e))}
      >
        <div className="slider-fill" style={{width:`${charge}%`,background:grad}}/>
        <div className="slider-thumb" style={{left:`${charge}%`,background:color}}/>
      </div>
      <div className="slider-marks">
        <span>0%</span><span>42%</span><span>SAFE</span><span>LIMITE</span><span>100%</span>
      </div>
    </div>
  );
}

// ── WIZARD ────────────────────────────────────────────────────────────────────
function WizardTab() {
  const [step,setStep] = useState(1);
  const [outil, setOutil] = useState("");
  const [diam, setDiam] = useState("");
  const [diamInput, setDiamInput] = useState("");
  const [mat, setMat] = useState("");
  const [usinage, setUsinage] = useState("");   // cycle perçage ou type fraisage
  const [typeForet, setTypeForet] = useState("HSS"); // HSS | CARBURE
  const [rigidite, setRigidite] = useState("STANDARD");
  const [nbDents, setNbDents] = useState(4);
  const [charge, setCharge] = useState(42);
  const [done, setDone] = useState(false);

  const isForet = outil === "FORET";
  const isAlesoir = outil === "ALÉSOIR";

  // Type outil perçage/alésage
  // typeForet: "HSS"|"CARBURE"  — typeAlesoir: "HSS"|"CARBURE"|"ALÉSOIR"

  // Calcul live selon contexte
  const pLive = done
    ? isForet
      ? calcPercage(parseFloat(diam), mat, usinage, typeForet, charge)
      : isAlesoir
        ? calcAlesage(parseFloat(diam), mat, usinage, typeForet, charge)
        : calcCoupe(outil, parseFloat(diam), mat, usinage, rigidite, charge, nbDents)
    : null;

  const voyants = [
    {label:"VIBRATIONS",   ok:charge<75},
    {label:"ENGAGEMENT",   ok:charge<80},
    {label:"RISQUE OUTIL", ok:charge<70},
    {label:"MACHINE",      ok:charge<85},
  ];

  // Conseils adaptatifs
  const conseils = [];
  if(done){
    if(isForet && pLive?.cy) {
      pLive.cy.conseils.forEach(c=>conseils.push({dot:C.cyan,text:c}));
      if(mat?.includes("Inox")) conseils.push({dot:C.warn,text:"Inox : arrosage intérieur foret OBLIGATOIRE, Vc réduite."});
      if(mat?.includes("Titane")||mat?.includes("Inconel")) conseils.push({dot:C.red,text:"Matière difficile : utiliser foret TiAlN, lubrification extrême."});
      if(mat?.includes("Alu")) conseils.push({dot:C.safe,text:"Aluminium : foret hélicoïde grand angle, évacuation copeaux prioritaire."});
      if(typeForet==="HSS") conseils.push({dot:C.warn,text:"Foret HSS : préférer carbure pour alésages de précision ou série."});
    } else if(isAlesoir && pLive?.cy) {
      pLive.cy.conseils.forEach(c=>conseils.push({dot:C.cyan,text:c}));
      if(mat?.includes("Inox")) conseils.push({dot:C.warn,text:"Inox : arrosage haute pression ou MQL obligatoire."});
      if(mat?.includes("Titane")||mat?.includes("Inconel")) conseils.push({dot:C.red,text:"Matière difficile : Vc minimum, lubrification extrême, outil carbure."});
      if(mat?.includes("Alu")) conseils.push({dot:C.safe,text:"Aluminium : alésoir HSS acceptable, Vc élevée possible."});
    } else {
      if(charge<=42) conseils.push({dot:C.safe,text:"Paramètres équilibrés. Bon compromis productivité / sécurité."});
      if(charge>42&&charge<=72) conseils.push({dot:C.warn,text:"Charge limite — surveiller vibrations et usure outil."});
      if(charge>72) conseils.push({dot:C.red,text:"Mode agressif — réduire si vibrations ou échauffement."});
      if(mat?.includes("Inox")) conseils.push({dot:C.cyan,text:"Inox : arrosage abondant obligatoire, risque d'échauffement."});
      if(mat?.includes("Alu")) conseils.push({dot:C.cyan,text:"Aluminium : soufflage copeaux recommandé, risque de bourrage."});
      if(pLive?.N>8000) conseils.push({dot:C.warn,text:"Vitesse élevée — vérifier équilibrage porte-outil."});
    }
  }

  const PRESET_DIAMS = (isForet||isAlesoir)
    ? [3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,22,25,28,30,32,35,40,45,50,55,60,63,80,100]
    : [2,3,4,6,8,10,12,16,20,25,32,40,50,63,80,100];

  // Edit drawer state
  const [editMode, setEditMode] = useState(null);

  function reset(){setStep(1);setOutil("");setDiam("");setDiamInput("");setMat("");setUsinage("");setTypeForet("HSS");setRigidite("STANDARD");setNbDents(4);setCharge(42);setDone(false);}

  // Brush strokes SVG — traits inversés, plus trash et agressifs
  function TrashBrush({ color, variant=0 }) {
    const strokes = [
      // variant 0 — traits du haut-gauche vers bas-droite, larges et irréguliers
      <>
        <path d="M5,8 C10,5 18,8 22,14 C30,26 75,72 82,80 C86,85 90,88 88,92 C86,96 78,94 72,88 C62,78 16,30 8,18 C3,12 2,10 5,8 Z" fill={color} opacity="0.92"/>
        <path d="M18,2 C24,-1 34,4 38,10 C48,24 88,74 92,84 C94,90 92,95 88,94 C84,93 74,82 62,68 C46,50 10,14 8,6 C6,1 13,-1 18,2 Z" fill={color} opacity="0.55"/>
        <path d="M2,18 C6,14 14,16 18,22 C26,34 66,78 72,88 C75,93 74,98 70,97 C66,96 56,86 42,70 C24,50 -2,28 0,20 C1,16 -1,21 2,18 Z" fill={color} opacity="0.38"/>
        <path d="M28,0 C34,-3 42,3 44,10 C50,22 80,62 84,72 C87,79 84,84 80,82 C76,80 60,62 46,46 C32,30 20,10 22,4 C23,0 24,-2 28,0 Z" fill={color} opacity="0.22"/>
        {/* éclat diagonal court */}
        <path d="M56,4 C60,2 66,8 64,14 C62,18 52,22 48,16 C46,12 52,6 56,4 Z" fill={color} opacity="0.35"/>
      </>,
      // variant 1 — plus étroit, plus incliné, avec éclaboussures
      <>
        <path d="M8,4 C14,0 22,4 26,12 C34,28 74,78 78,88 C80,94 78,98 74,96 C70,94 58,80 42,60 C24,38 2,16 2,8 C2,3 4,7 8,4 Z" fill={color} opacity="0.9"/>
        <path d="M22,0 C28,-3 36,4 38,12 C44,26 80,74 84,84 C86,90 82,96 78,94 C74,92 60,76 46,58 C30,38 6,12 6,4 C6,-2 16,-3 22,0 Z" fill={color} opacity="0.5"/>
        <path d="M-2,24 C2,18 10,20 14,28 C20,40 56,82 60,90 C62,96 58,100 54,98 C50,96 34,78 18,58 C4,40 -6,32 -4,24 C-3,20 -5,28 -2,24 Z" fill={color} opacity="0.32"/>
        {/* 2 éclats */}
        <path d="M44,2 C48,0 54,6 50,12 C48,16 40,18 38,12 C37,8 40,4 44,2 Z" fill={color} opacity="0.45"/>
        <path d="M68,60 C72,58 76,64 72,70 C70,74 62,74 60,68 C59,64 64,62 68,60 Z" fill={color} opacity="0.3"/>
      </>,
      // variant 2 — 2 gros traits + lacérations fines
      <>
        <path d="M4,6 C10,2 20,6 24,14 C34,32 78,80 82,90 C84,96 80,100 76,98 C70,96 54,76 34,52 C16,30 -2,14 0,6 C1,2 -1,9 4,6 Z" fill={color} opacity="0.88"/>
        <path d="M20,-2 C28,-5 38,2 40,12 C46,28 84,76 86,88 C88,94 84,98 80,96 C74,94 56,72 38,50 C20,28 2,6 4,-2 C5,-6 13,-6 20,-2 Z" fill={color} opacity="0.48"/>
        {/* lacérations fines */}
        <path d="M34,4 C36,2 40,4 42,8 C50,20 72,58 74,64 C75,68 72,70 70,68 C66,64 42,28 36,14 C33,8 32,6 34,4 Z" fill={color} opacity="0.3"/>
        <path d="M10,30 C12,26 16,28 18,34 C22,44 44,76 44,82 C44,86 40,88 38,86 C34,82 12,46 10,36 C9,32 9,33 10,30 Z" fill={color} opacity="0.22"/>
        <path d="M52,0 C56,-2 62,4 58,10 C56,14 44,16 42,10 C41,5 48,-2 52,0 Z" fill={color} opacity="0.4"/>
      </>,
      // variant 3 — hachures croisées style coup de cutter
      <>
        <path d="M6,4 C12,0 22,6 24,14 C32,30 72,78 76,88 C78,94 74,98 70,96 C64,94 46,72 28,48 C12,26 -2,12 0,4 C1,0 2,7 6,4 Z" fill={color} opacity="0.9"/>
        <path d="M24,0 C30,-4 40,4 42,12 C50,28 84,74 86,84 C88,92 84,96 80,94 C74,92 58,72 42,52 C26,32 4,8 6,0 C7,-4 18,-4 24,0 Z" fill={color} opacity="0.52"/>
        {/* trait croisé inversé — effet griffe */}
        <path d="M82,4 C86,0 92,6 88,14 C84,22 44,64 36,72 C30,78 24,80 22,76 C20,72 26,66 34,58 C48,44 78,10 82,4 Z" fill={color} opacity="0.2"/>
        <path d="M90,20 C93,16 97,22 94,30 C90,38 56,72 50,78 C44,84 38,84 36,80 C34,76 40,70 48,62 C62,48 87,24 90,20 Z" fill={color} opacity="0.14"/>
        {/* éclat */}
        <path d="M60,2 C64,0 70,6 66,12 C64,16 54,18 52,12 C51,7 56,4 60,2 Z" fill={color} opacity="0.42"/>
      </>,
    ];
    return (
      <svg viewBox="0 0 90 100" className="rc-splash" style={{width:110,height:90}} xmlns="http://www.w3.org/2000/svg">
        {strokes[variant % strokes.length]}
      </svg>
    );
  }

  // Edit Drawer component
  function EditDrawer({ mode, onClose }) {
    const [localDiam, setLocalDiam] = useState(diam);
    if (!mode) return null;
    return (
      <div className="edit-drawer-overlay" onClick={onClose}>
        <div className="edit-drawer" onClick={e=>e.stopPropagation()}>
          <div className="edit-drawer-handle"/>
          {mode==="outil" && <>
            <div className="edit-drawer-title">✎ TYPE D'OUTIL</div>
            <div className="grid2" style={{gap:6}}>
              {OUTIL_TYPES.map(o=>{
                const IconComp = TOOL_ICONS[o.nom];
                return (
                  <div key={o.nom} className={`tool-card${outil===o.nom?" selected":""}`} style={{padding:"12px 10px",gap:6}}
                    onClick={()=>{setOutil(o.nom);setNbDents(o.z);onClose();}}>
                    {IconComp ? <IconComp/> : <div style={{fontSize:22}}>⚙</div>}
                    <div className="tool-name" style={{fontSize:14}}>{o.nom}</div>
                    <div className="tool-sub" style={{fontSize:9}}>{o.sub}</div>
                  </div>
                );
              })}
            </div>
          </>}
          {mode==="diam" && <>
            <div className="edit-drawer-title">✎ DIAMÈTRE</div>
            <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:14}}>
              <input className="inp" type="number" value={localDiam} onChange={e=>setLocalDiam(e.target.value)} style={{fontSize:28,textAlign:"center",maxWidth:140}} min="0.1" max="500" step="0.1"/>
              <span style={{fontFamily:"'Barlow Condensed'",fontSize:22,fontWeight:800,color:"#444"}}>MM</span>
            </div>
            <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
              {PRESET_DIAMS.map(d=>(
                <button key={d} onClick={()=>setLocalDiam(String(d))} style={{
                  padding:"6px 10px",borderRadius:0,cursor:"pointer",fontSize:12,fontWeight:700,
                  background:localDiam===String(d)?C.red:"#1a1a1a",border:`1px solid ${localDiam===String(d)?C.red:"#2a2a2a"}`,
                  color:localDiam===String(d)?"#fff":"#666"}}>Ø{d}</button>
              ))}
            </div>
            <button className="btn-main" style={{marginTop:0}} onClick={()=>{const n=parseFloat(localDiam);if(n>0){setDiam(String(n));setDiamInput(String(n));}onClose();}}>APPLIQUER</button>
          </>}
          {mode==="mat" && <>
            <div className="edit-drawer-title">✎ MATIÈRE</div>
            <div style={{display:"flex",flexDirection:"column",gap:5}}>
              {MATIERES.map(m=>(
                <div key={m.nom} onClick={()=>{setMat(m.nom);onClose();}} style={{
                  background:mat===m.nom?"rgba(232,0,15,0.08)":"#1a1a1a",border:`1px solid ${mat===m.nom?C.red:"#2a2a2a"}`,
                  borderRadius:0,padding:"10px 14px",cursor:"pointer",transition:"all .1s",
                  display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                  <span style={{fontFamily:"'Barlow Condensed'",fontSize:16,fontWeight:800,color:mat===m.nom?C.red:"#fff"}}>{m.nom}</span>
                  <span style={{fontSize:10,color:"#444",fontWeight:700}}>Vc≈{m.Vc}</span>
                </div>
              ))}
            </div>
          </>}
          {mode==="typeforet" && <>
            <div className="edit-drawer-title">✎ TYPE D'OUTIL</div>
            <div className="grid2" style={{gap:6}}>
              {(isAlesoir
                ? [{v:"HSS",label:"ALÉSOIR HSS",sub:"Standard",color:C.warn},{v:"CARBURE",label:"CARBURE",sub:"Haute perf",color:C.cyan},{v:"ALÉSOIR",label:"ALÉSOIR PRÉC.",sub:"Multi-dents",color:"#a855f7"}]
                : [{v:"HSS",label:"FORET HSS",sub:"Standard",color:C.warn},{v:"CARBURE",label:"FORET CARBURE",sub:"Haute perf",color:C.cyan}]
              ).map(t=>(
                <div key={t.v} className={`tool-card${typeForet===t.v?" selected":""}`} style={{padding:"14px 12px",gap:6,borderColor:typeForet===t.v?t.color:"#2a2a2a"}}
                  onClick={()=>{setTypeForet(t.v);onClose();}}>
                  <div style={{fontSize:22}}>{isAlesoir?"◎":"🔩"}</div>
                  <div className="tool-name" style={{fontSize:15,color:typeForet===t.v?t.color:"#fff"}}>{t.label}</div>
                  <div className="tool-sub">{t.sub}</div>
                </div>
              ))}
            </div>
          </>}
          {mode==="usinage" && <>
            <div className="edit-drawer-title">{isForet?"✎ CYCLE DE PERÇAGE":isAlesoir?"✎ CYCLE D'ALÉSAGE":"✎ TYPE D'USINAGE"}</div>
            {isForet ? (
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {CYCLES_PERCAGE.map(cy=>(
                  <div key={cy.id} onClick={()=>{setUsinage(cy.id);onClose();}} style={{
                    background:usinage===cy.id?"rgba(59,130,246,0.1)":"#1a1a1a",
                    border:`1px solid ${usinage===cy.id?C.cyan:"#2a2a2a"}`,
                    borderRadius:0,padding:"10px 14px",cursor:"pointer",transition:"all .1s",
                    display:"flex",alignItems:"center",gap:10}}>
                    <div style={{fontSize:20,minWidth:28}}>{cy.icon}</div>
                    <div>
                      <div style={{fontFamily:"'Barlow Condensed'",fontSize:15,fontWeight:800,color:usinage===cy.id?C.cyan:"#fff"}}>{cy.nom}</div>
                      <div style={{fontSize:10,color:"#555",fontWeight:700,marginTop:1}}>{cy.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : isAlesoir ? (
              <div style={{display:"flex",flexDirection:"column",gap:6}}>
                {CYCLES_ALESAGE.map(cy=>(
                  <div key={cy.id} onClick={()=>{setUsinage(cy.id);onClose();}} style={{
                    background:usinage===cy.id?"rgba(168,85,247,0.1)":"#1a1a1a",
                    border:`1px solid ${usinage===cy.id?"#a855f7":"#2a2a2a"}`,
                    borderRadius:0,padding:"10px 14px",cursor:"pointer",transition:"all .1s",
                    display:"flex",alignItems:"center",gap:10}}>
                    <div style={{fontSize:20,minWidth:28}}>{cy.icon}</div>
                    <div>
                      <div style={{fontFamily:"'Barlow Condensed'",fontSize:15,fontWeight:800,color:usinage===cy.id?"#a855f7":"#fff"}}>{cy.nom}</div>
                      <div style={{fontSize:10,color:"#555",fontWeight:700,marginTop:1}}>{cy.sub}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid2" style={{gap:6}}>
                {USINAGE_TYPES.map(u=>{
                  const IconU = USINAGE_ICONS[u.nom];
                  return (
                    <div key={u.nom} className={`tool-card${usinage===u.nom?" selected":""}`} style={{padding:"12px 10px",gap:6}}
                      onClick={()=>{setUsinage(u.nom);onClose();}}>
                      {IconU ? <IconU/> : <div style={{fontSize:20}}>⚙</div>}
                      <div className="tool-name" style={{fontSize:13}}>{u.nom}</div>
                      <div className="tool-sub" style={{fontSize:9}}>{u.sub}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </>}
          {mode==="rigidite" && <>
            <div className="edit-drawer-title">✎ RIGIDITÉ MACHINE</div>
            <div className="grid3" style={{gap:6}}>
              {RIGIDITES.map(r=>(
                <div key={r.nom} className={`tool-card${rigidite===r.nom?" selected":""}`} style={{padding:"12px 10px",gap:6}}
                  onClick={()=>{setRigidite(r.nom);onClose();}}>
                  <div style={{fontSize:20,color:r.color}}>{r.icon}</div>
                  <div className="tool-name" style={{fontSize:13}}>{r.nom}</div>
                  <div className="tool-sub" style={{fontSize:9}}>{r.sub}</div>
                </div>
              ))}
            </div>
          </>}
          {mode==="dents" && <>
            <div className="edit-drawer-title">✎ NOMBRE DE DENTS (Z)</div>
            <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:20,padding:"12px 0 18px"}}>
              <button onClick={()=>setNbDents(n=>Math.max(1,n-1))} style={{
                width:48,height:48,borderRadius:0,border:"1px solid #2a2a2a",background:"#141414",
                color:C.red,fontSize:24,fontWeight:900,cursor:"pointer"
              }}>−</button>
              <div style={{fontFamily:"'Barlow Condensed'",fontSize:48,fontWeight:900,color:"#fff",minWidth:70,textAlign:"center"}}>{nbDents}</div>
              <button onClick={()=>setNbDents(n=>Math.min(12,n+1))} style={{
                width:48,height:48,borderRadius:0,border:"1px solid #2a2a2a",background:"#141414",
                color:C.red,fontSize:24,fontWeight:900,cursor:"pointer"
              }}>+</button>
            </div>
            <div style={{fontSize:10,color:C.muted,fontWeight:700,letterSpacing:2,textAlign:"center",marginBottom:10,textTransform:"uppercase"}}>
              VALEURS COURANTES
            </div>
            <div className="grid3" style={{gap:6}}>
              {[1,2,3,4,5,6,8,10,12].map(n=>(
                <button key={n} onClick={()=>setNbDents(n)} style={{
                  padding:"10px 0",borderRadius:0,cursor:"pointer",
                  border:`1px solid ${nbDents===n?C.red:"#2a2a2a"}`,
                  background:nbDents===n?"rgba(232,0,15,0.12)":"#141414",
                  color:nbDents===n?C.red:"#888",
                  fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:800
                }}>{n}Z</button>
              ))}
            </div>
            <button className="btn-main" style={{marginTop:14}} onClick={onClose}>VALIDER</button>
          </>}
        </div>
      </div>
    );
  }

  if(done) return (
    <div style={{padding:"0 16px 32px"}} className="anim">
      {/* Edit drawer */}
      <EditDrawer mode={editMode} onClose={()=>setEditMode(null)}/>

      {/* header */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 0"}}>
        <div className="badge">RÉSULTATS</div>
        <button className="btn-ghost-sm" onClick={reset}>↺ NOUVEAU CALCUL</button>
      </div>
      <Steps current={6}/>

      {/* chips résumé — CLIQUABLES */}
      <div className="chips" style={{marginBottom:4}}>
        <div className="chip red chip-edit" onClick={()=>setEditMode("outil")}>{outil}</div>
        <div className="chip chip-edit" onClick={()=>setEditMode("diam")}>Ø{diam}MM</div>
        {(isForet||isAlesoir)
          ? <div className="chip chip-edit" style={{borderColor:typeForet==="CARBURE"?C.cyan:typeForet==="ALÉSOIR"?"#a855f7":C.warn,color:typeForet==="CARBURE"?C.cyan:typeForet==="ALÉSOIR"?"#a855f7":C.warn}} onClick={()=>setEditMode("typeforet")}>{typeForet}</div>
          : <div className="chip chip-edit" onClick={()=>setEditMode("dents")}>{nbDents}Z</div>
        }
        <div className="chip chip-edit" onClick={()=>setEditMode("mat")}>{mat.split(" ")[0].toUpperCase()}</div>
        <div className="chip chip-edit" onClick={()=>setEditMode("usinage")}>
          {isForet?(CYCLES_PERCAGE.find(c=>c.id===usinage)?.nom||usinage)
          :isAlesoir?(CYCLES_ALESAGE.find(c=>c.id===usinage)?.nom||usinage)
          :usinage}
        </div>
        {(!isForet&&!isAlesoir) && <div className="chip chip-edit" onClick={()=>setEditMode("rigidite")}>{rigidite}</div>}
      </div>
      <div style={{fontSize:9,color:"#333",fontWeight:700,letterSpacing:1,marginBottom:12,paddingLeft:2}}>APPUYER SUR UNE CASE POUR MODIFIER</div>

      {/* ── RÉSULTATS FRAISAGE ── */}
      {(!isForet&&!isAlesoir) && <>
        <div className="section-label">CONDITIONS DE COUPE</div>
        <div className="result-grid">
          <div className="result-card blue"><div className="rc-label">VITESSE BROCHE</div><div className="rc-value">{pLive?.N??"-"}</div><div className="rc-unit">tr / min</div><TrashBrush color={C.cyan} variant={3}/></div>
          <div className="result-card green"><div className="rc-label">AVANCE TABLE</div><div className="rc-value">{pLive?.Vf??"-"}</div><div className="rc-unit">mm / min</div><TrashBrush color={C.safe} variant={3}/></div>
          <div className="result-card orange"><div className="rc-label">VIT. COUPE</div><div className="rc-value">{pLive?.Vc??"-"}</div><div className="rc-unit">m / min</div><TrashBrush color={C.warn} variant={3}/></div>
          <div className="result-card redv"><div className="rc-label">AV. / DENT</div><div className="rc-value">{pLive?.Fz??"-"}</div><div className="rc-unit">mm / dent</div><TrashBrush color={C.red} variant={3}/></div>
        </div>
        <div className="section-label">ENGAGEMENTS RECOMMANDÉS</div>
        <div className="grid2">
          <div className="eng-card"><div className="eng-label">AE — RADIAL</div><div className="eng-bar-track"><div className="eng-bar-fill" style={{width:`${Math.min((pLive?.ae||0)/(parseFloat(diam))*100,100)}%`,background:C.cyan}}/></div><span className="eng-value">{pLive?.ae??"-"}</span><span className="eng-unit">mm ({pLive?.aePct??"-"}%D)</span></div>
          <div className="eng-card"><div className="eng-label">AP — AXIAL</div><div className="eng-bar-track"><div className="eng-bar-fill" style={{width:`${Math.min((pLive?.ap||0)/10*100,100)}%`,background:C.warn}}/></div><span className="eng-value">{pLive?.ap??"-"}</span><span className="eng-unit">mm</span></div>
        </div>
      </>}

      {/* ── RÉSULTATS FORET ── */}
      {isForet && pLive && (()=>{
        const cy = pLive.cy;
        const d = parseFloat(diam);
        return <>
          <div style={{background:"rgba(59,130,246,0.08)",border:`1px solid ${C.cyan}`,borderRadius:0,padding:"12px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontSize:28}}>{cy.icon}</div>
            <div style={{flex:1}}>
              <div style={{fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:800,color:C.cyan,letterSpacing:1}}>{cy.nom}</div>
              <div style={{fontSize:11,color:"#555",fontWeight:700,marginTop:2}}>{cy.desc}</div>
            </div>
            <div style={{background:typeForet==="CARBURE"?C.cyan:C.warn,color:"#000",padding:"3px 10px",borderRadius:0,fontSize:11,fontWeight:800,letterSpacing:1}}>{typeForet}</div>
          </div>
          <div className="section-label">CONDITIONS DE COUPE</div>
          <div className="result-grid">
            <div className="result-card blue"><div className="rc-label">VITESSE BROCHE</div><div className="rc-value">{pLive.N}</div><div className="rc-unit">tr / min</div><TrashBrush color={C.cyan} variant={3}/></div>
            <div className="result-card green"><div className="rc-label">AVANCE / MIN</div><div className="rc-value">{pLive.Vf}</div><div className="rc-unit">mm / min</div><TrashBrush color={C.safe} variant={3}/></div>
            <div className="result-card orange"><div className="rc-label">VIT. COUPE</div><div className="rc-value">{pLive.Vc}</div><div className="rc-unit">m / min</div><TrashBrush color={C.warn} variant={3}/></div>
            <div className="result-card redv"><div className="rc-label">AV. / TOUR (fn)</div><div className="rc-value">{pLive.fn}</div><div className="rc-unit">mm / tr</div><TrashBrush color={C.red} variant={3}/></div>
          </div>
          <div className="section-label">PARAMÈTRES CYCLE — FUSION 360</div>
          <div style={{background:"#141414",border:"1px solid #2a2a2a",borderRadius:0,overflow:"hidden",marginBottom:8}}>
            {Object.entries(cy.params_fusion).map(([k,v],i,arr)=>(
              <div key={k} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",borderBottom:i<arr.length-1?"1px solid #1e1e1e":"none"}}>
                <span style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>{k}</span>
                <span style={{fontFamily:"'Barlow Condensed'",fontSize:15,fontWeight:800,color:"#ccc"}}>{v}</span>
              </div>
            ))}
            {cy.id==="debourrage"&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",background:"rgba(59,130,246,0.06)"}}>
              <span style={{fontSize:11,color:C.cyan,fontWeight:700,letterSpacing:1}}>PASSE CALCULÉE</span>
              <span style={{fontFamily:"'Barlow Condensed'",fontSize:17,fontWeight:900,color:C.cyan}}>{pLive.peck} mm (1.2×D)</span>
            </div>}
            {cy.id==="brise_copeau"&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",background:"rgba(245,158,11,0.06)"}}>
              <span style={{fontSize:11,color:C.warn,fontWeight:700,letterSpacing:1}}>MICRO-RECUL CALCULÉ</span>
              <span style={{fontFamily:"'Barlow Condensed'",fontSize:17,fontWeight:900,color:C.warn}}>{pLive.peckBC} mm (0.4×D)</span>
            </div>}
            {cy.id==="centrage"&&<div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",background:"rgba(34,197,94,0.06)"}}>
              <span style={{fontSize:11,color:C.safe,fontWeight:700,letterSpacing:1}}>PROF. CENTRAGE</span>
              <span style={{fontFamily:"'Barlow Condensed'",fontSize:17,fontWeight:900,color:C.safe}}>{(d*0.5).toFixed(2)} mm (0.5×D)</span>
            </div>}
          </div>
          <div style={{background:"#141414",border:"1px solid #2a2a2a",borderRadius:0,padding:14,marginBottom:8}}>
            <div style={{fontSize:10,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:10}}>PLAGES Vc — {typeForet}</div>
            <div style={{display:"flex",gap:8}}>
              {[{l:"Vc MIN",v:Math.round(pLive.Vc*0.8),c:"#444"},{l:"Vc NOM.",v:pLive.Vc,c:C.cyan},{l:"Vc MAX",v:Math.round(pLive.Vc*1.15),c:C.warn}].map(x=>(
                <div key={x.l} style={{flex:1,background:"#1a1a1a",borderRadius:0,padding:"8px 6px",textAlign:"center"}}>
                  <div style={{fontSize:9,color:"#444",fontWeight:700,letterSpacing:1,marginBottom:4}}>{x.l}</div>
                  <div style={{fontFamily:"'Barlow Condensed'",fontSize:20,fontWeight:900,color:x.c}}>{x.v}</div>
                  <div style={{fontSize:9,color:"#333"}}>m/min</div>
                </div>
              ))}
            </div>
          </div>
        </>;
      })()}

      {/* ── RÉSULTATS ALÉSOIR ── */}
      {isAlesoir && pLive && (()=>{
        const cy = pLive.cy;
        const d = parseFloat(diam);
        const accentColor = "#a855f7"; // violet pour distinguer de foret (bleu) et fraise
        return <>
          {/* Bandeau cycle */}
          <div style={{background:"rgba(168,85,247,0.08)",border:"1px solid #a855f7",borderRadius:0,padding:"12px 16px",marginBottom:12,display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontSize:28}}>{cy.icon}</div>
            <div style={{flex:1}}>
              <div style={{fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:800,color:accentColor,letterSpacing:1}}>{cy.nom}</div>
              <div style={{fontSize:11,color:"#555",fontWeight:700,marginTop:2}}>{cy.desc}</div>
            </div>
            <div style={{background:typeForet==="CARBURE"?C.cyan:typeForet==="ALÉSOIR"?accentColor:C.warn,color:"#000",padding:"3px 10px",borderRadius:0,fontSize:11,fontWeight:800,letterSpacing:1}}>{typeForet}</div>
          </div>

          {/* 4 grands chiffres */}
          <div className="section-label">CONDITIONS DE COUPE</div>
          <div className="result-grid">
            <div className="result-card blue"><div className="rc-label">VITESSE BROCHE</div><div className="rc-value">{pLive.N}</div><div className="rc-unit">tr / min</div><TrashBrush color={C.cyan} variant={3}/></div>
            <div className="result-card green"><div className="rc-label">AVANCE / MIN</div><div className="rc-value">{pLive.Vf}</div><div className="rc-unit">mm / min</div><TrashBrush color={C.safe} variant={3}/></div>
            <div className="result-card orange"><div className="rc-label">VIT. COUPE</div><div className="rc-value">{pLive.Vc}</div><div className="rc-unit">m / min</div><TrashBrush color={C.warn} variant={3}/></div>
            <div className="result-card" style={{borderColor:"#3b1f6b"}}>
              <div className="rc-label">AV. / TOUR (fn)</div>
              <div className="rc-value" style={{color:accentColor}}>{pLive.fn}</div>
              <div className="rc-unit">mm / tr</div>
              <TrashBrush color={accentColor} variant={3}/>
            </div>
          </div>

          {/* Diamètre de pré-perçage */}
          <div style={{background:"rgba(168,85,247,0.06)",border:"1px solid #3b1f6b",borderRadius:0,padding:"12px 16px",marginTop:8,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div>
              <div style={{fontSize:10,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:4}}>Ø PRÉ-PERÇAGE REQUIS</div>
              <div style={{fontSize:10,color:"#444"}}>Foret avant alésage — laisser {pLive.surep} mm de surépaisseur</div>
            </div>
            <div style={{fontFamily:"'Barlow Condensed'",fontSize:28,fontWeight:900,color:accentColor}}>Ø{pLive.diamPre} <span style={{fontSize:12,color:"#555"}}>mm</span></div>
          </div>

          {/* Paramètres cycle Fusion 360 */}
          <div className="section-label">PARAMÈTRES CYCLE — FUSION 360</div>
          <div style={{background:"#141414",border:"1px solid #2a2a2a",borderRadius:0,overflow:"hidden",marginBottom:8}}>
            {Object.entries(cy.params_fusion).map(([k,v],i,arr)=>(
              <div key={k} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"10px 16px",borderBottom:i<arr.length-1?"1px solid #1e1e1e":"none"}}>
                <span style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>{k}</span>
                <span style={{fontFamily:"'Barlow Condensed'",fontSize:14,fontWeight:800,color:"#ccc",maxWidth:"55%",textAlign:"right"}}>{v}</span>
              </div>
            ))}
          </div>

          {/* Plages Vc */}
          <div style={{background:"#141414",border:"1px solid #2a2a2a",borderRadius:0,padding:14,marginBottom:8}}>
            <div style={{fontSize:10,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:10}}>PLAGES Vc — {typeForet}</div>
            <div style={{display:"flex",gap:8}}>
              {[{l:"Vc MIN",v:Math.round(pLive.Vc*0.8),c:"#444"},{l:"Vc NOM.",v:pLive.Vc,c:accentColor},{l:"Vc MAX",v:Math.round(pLive.Vc*1.2),c:C.warn}].map(x=>(
                <div key={x.l} style={{flex:1,background:"#1a1a1a",borderRadius:0,padding:"8px 6px",textAlign:"center"}}>
                  <div style={{fontSize:9,color:"#444",fontWeight:700,letterSpacing:1,marginBottom:4}}>{x.l}</div>
                  <div style={{fontFamily:"'Barlow Condensed'",fontSize:20,fontWeight:900,color:x.c}}>{x.v}</div>
                  <div style={{fontSize:9,color:"#333"}}>m/min</div>
                </div>
              ))}
            </div>
          </div>
        </>;
      })()}

      <div className="section-label">CHARGE OUTIL</div>
      <ChargeSlider charge={charge} setCharge={setCharge}/>

      <div className="section-label">CONTRÔLES</div>
      <div className="voyants">
        {voyants.map(v=>(
          <div className="voyant-card" key={v.label}>
            <div className="voyant-dot" style={{color:v.ok?C.safe:C.red,background:v.ok?C.safe:C.red}}/>
            <div className="voyant-label">{v.label}</div>
          </div>
        ))}
      </div>

      <div className="section-label">ASSISTANT FAO</div>
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {conseils.map((c,i)=>(
          <div className="fao-card" key={i}>
            <div className="fao-dot" style={{background:c.dot,boxShadow:`0 0 8px ${c.dot}`}}/>
            <div className="fao-text">{c.text}</div>
          </div>
        ))}
      </div>

      <button className="btn-main" style={{marginTop:20}} onClick={reset}>↺ NOUVEAU CALCUL</button>
    </div>
  );

  return (
    <div style={{padding:"0 16px 32px"}} className="anim">
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",padding:"12px 0"}}>
        <div className="badge">ÉTAPE {step}/5</div>
      </div>
      <Steps current={step}/>

      {step===1 && (
        <div className="anim">
          <div className="step-title">TYPE D'OUTIL</div>
          <div className="step-sub">SÉLECTIONNE TON OUTIL DE COUPE</div>
          <div className="grid2" style={{marginTop:20,gap:8}}>
            {OUTIL_TYPES.map(o=>{
              const IconComp = TOOL_ICONS[o.nom];
              return (
                <div key={o.nom} className={`tool-card${outil===o.nom?" selected":""}`} onClick={()=>{setOutil(o.nom);setNbDents(o.z);}}>
                  {IconComp ? <IconComp/> : <div style={{fontSize:32}}>⚙</div>}
                  <div className="tool-name">{o.nom}</div>
                  <div className="tool-sub">{o.sub}</div>
                </div>
              );
            })}
          </div>
          <button className="btn-main" disabled={!outil} onClick={()=>setStep(2)}>SUIVANT →</button>
        </div>
      )}

      {step===2 && (
        <div className="anim">
          <div className="step-title">DIAMÈTRE</div>
          <div className="step-sub">DIAMÈTRE DE L'OUTIL (MM)</div>
          <div style={{display:"flex",gap:12,alignItems:"center",marginTop:20,marginBottom:16}}>
            <input className="inp" type="number" value={diamInput} onChange={e=>{setDiamInput(e.target.value);const n=parseFloat(e.target.value);if(!isNaN(n)&&n>0)setDiam(String(n));}} placeholder="ex: 10" style={{fontSize:28,textAlign:"center",maxWidth:160}} min="0.1" max="500" step="0.1"/>
            <span style={{fontFamily:"'Barlow Condensed'",fontSize:24,fontWeight:800,color:"#444"}}>MM</span>
          </div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap",marginBottom:16}}>
            {PRESET_DIAMS.map(d=>(
              <button key={d} onClick={()=>{setDiam(String(d));setDiamInput(String(d));}} style={{
                padding:"6px 12px",borderRadius:0,cursor:"pointer",fontSize:13,fontWeight:700,
                background:diam===String(d)?C.red:"#1a1a1a",
                border:`1px solid ${diam===String(d)?C.red:"#2a2a2a"}`,
                color:diam===String(d)?"#fff":"#666",transition:"all .1s"
              }}>Ø{d}</button>
            ))}
          </div>

          {/* Nombre de dents — uniquement pour le fraisage (pas foret/alésoir) */}
          {(!isForet && !isAlesoir) && (
            <div style={{background:"#141414",border:"1px solid #2a2a2a",borderRadius:0,padding:"14px 16px",marginBottom:16}}>
              <div style={{fontSize:11,color:C.red,fontWeight:700,letterSpacing:3,marginBottom:10,textTransform:"uppercase"}}>
                NOMBRE DE DENTS (Z)
              </div>
              <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:20,marginBottom:12}}>
                <button onClick={()=>setNbDents(n=>Math.max(1,n-1))} style={{
                  width:44,height:44,borderRadius:0,border:"1px solid #2a2a2a",background:"#0a0a0a",
                  color:C.red,fontSize:22,fontWeight:900,cursor:"pointer"
                }}>−</button>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:40,fontWeight:900,color:"#fff",minWidth:60,textAlign:"center"}}>{nbDents}</div>
                <button onClick={()=>setNbDents(n=>Math.min(12,n+1))} style={{
                  width:44,height:44,borderRadius:0,border:"1px solid #2a2a2a",background:"#0a0a0a",
                  color:C.red,fontSize:22,fontWeight:900,cursor:"pointer"
                }}>+</button>
              </div>
              <div style={{display:"flex",gap:6,justifyContent:"center",flexWrap:"wrap"}}>
                {[1,2,3,4,5,6,8,10,12].map(n=>(
                  <button key={n} onClick={()=>setNbDents(n)} style={{
                    padding:"6px 10px",borderRadius:0,cursor:"pointer",fontSize:12,fontWeight:800,
                    border:`1px solid ${nbDents===n?C.red:"#2a2a2a"}`,
                    background:nbDents===n?"rgba(232,0,15,0.12)":"#0a0a0a",
                    color:nbDents===n?C.red:"#666",transition:"all .1s"
                  }}>{n}Z</button>
                ))}
              </div>
              <div style={{fontSize:10,color:"#444",marginTop:10,textAlign:"center"}}>
                Compte le nombre de cannelures/dents réel de ta fraise — modifie directement l'avance calculée.
              </div>
            </div>
          )}

          <div style={{display:"flex",gap:8}}>
            <button className="btn-ghost" onClick={()=>setStep(1)}>← RETOUR</button>
            <button className="btn-main" style={{flex:1,marginTop:0}} disabled={!diam||parseFloat(diam)<=0} onClick={()=>setStep(3)}>SUIVANT →</button>
          </div>
        </div>
      )}

      {step===3 && (
        <div className="anim">
          <div className="step-title">MATIÈRE</div>
          <div className="step-sub">SÉLECTIONNE LA MATIÈRE À USINER</div>
          <div style={{display:"flex",flexDirection:"column",gap:6,marginTop:20}}>
            {MATIERES.map(m=>(
              <div key={m.nom} onClick={()=>setMat(m.nom)} style={{
                background:mat===m.nom?"rgba(232,0,15,0.08)":"#141414",
                border:`1px solid ${mat===m.nom?C.red:"#2a2a2a"}`,
                borderRadius:0,padding:"12px 16px",cursor:"pointer",transition:"all .15s",
                display:"flex",justifyContent:"space-between",alignItems:"center"
              }}>
                <span style={{fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:800,color:mat===m.nom?C.red:"#fff",letterSpacing:.5}}>{m.nom}</span>
                <span style={{fontSize:11,color:"#444",fontWeight:700}}>
                  {isForet
                    ? `Vc HSS≈${PERCAGE_MAT[m.nom]?.Vc_hss} / Carb≈${PERCAGE_MAT[m.nom]?.Vc_carb} m/min`
                    : isAlesoir
                      ? `Vc Alés≈${ALESAGE_MAT[m.nom]?.Vc_alesoir} / Carb≈${ALESAGE_MAT[m.nom]?.Vc_carb} m/min`
                      : `Vc ≈ ${m.Vc} m/min`}
                </span>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:8,marginTop:12}}>
            <button className="btn-ghost" onClick={()=>setStep(2)}>← RETOUR</button>
            <button className="btn-main" style={{flex:1,marginTop:0}} disabled={!mat} onClick={()=>setStep(4)}>SUIVANT →</button>
          </div>
        </div>
      )}

      {step===4 && (
        <div className="anim">
          {isAlesoir ? <>
            <div className="step-title">CYCLE D'ALÉSAGE</div>
            <div className="step-sub">TYPE D'OPÉRATION</div>

            {/* Type outil : HSS / CARBURE / ALÉSOIR */}
            <div style={{fontSize:11,color:C.red,fontWeight:700,letterSpacing:3,marginTop:16,marginBottom:8}}>TYPE D'OUTIL</div>
            <div className="grid3" style={{gap:6,marginBottom:16}}>
              {[
                {v:"HSS",      label:"HSS",     sub:"Standard",          color:C.warn},
                {v:"CARBURE",  label:"CARBURE",  sub:"Haute perf / CNC",  color:C.cyan},
                {v:"ALÉSOIR",  label:"ALÉSOIR",  sub:"Multi-dents préc.", color:"#a855f7"},
              ].map(t=>(
                <div key={t.v} className={`tool-card${typeForet===t.v?" selected":""}`}
                  style={{padding:"12px 8px",gap:4,borderColor:typeForet===t.v?t.color:"#2a2a2a"}}
                  onClick={()=>setTypeForet(t.v)}>
                  <div style={{fontSize:18}}>◎</div>
                  <div className="tool-name" style={{fontSize:13,color:typeForet===t.v?t.color:"#fff"}}>{t.label}</div>
                  <div className="tool-sub" style={{fontSize:9}}>{t.sub}</div>
                </div>
              ))}
            </div>

            <div style={{fontSize:11,color:C.red,fontWeight:700,letterSpacing:3,marginBottom:8}}>CYCLE G-CODE</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {CYCLES_ALESAGE.map(cy=>(
                <div key={cy.id} onClick={()=>setUsinage(cy.id)} style={{
                  background:usinage===cy.id?"rgba(168,85,247,0.1)":"#141414",
                  border:`1px solid ${usinage===cy.id?"#a855f7":"#2a2a2a"}`,
                  borderRadius:0,padding:"12px 16px",cursor:"pointer",transition:"all .15s",
                  display:"flex",alignItems:"center",gap:12}}>
                  <div style={{fontSize:22,minWidth:32}}>{cy.icon}</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:"'Barlow Condensed'",fontSize:17,fontWeight:800,color:usinage===cy.id?"#a855f7":"#fff",letterSpacing:.5}}>{cy.nom}</div>
                    <div style={{fontSize:11,color:"#555",fontWeight:700,marginTop:2}}>{cy.sub}</div>
                    <div style={{fontSize:10,color:"#333",marginTop:1}}>{cy.desc}</div>
                  </div>
                  {usinage===cy.id && <div style={{color:"#a855f7",fontSize:16}}>✓</div>}
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8,marginTop:12}}>
              <button className="btn-ghost" onClick={()=>setStep(3)}>← RETOUR</button>
              <button className="btn-main" style={{flex:1,marginTop:0}} disabled={!usinage} onClick={()=>setDone(true)}>CALCULER ⚡</button>
            </div>
          </> : isForet ? <>
            <div className="step-title">CYCLE DE PERÇAGE</div>
            <div className="step-sub">TYPE D'OPÉRATION</div>

            {/* Type foret HSS / Carbure */}
            <div style={{fontSize:11,color:C.red,fontWeight:700,letterSpacing:3,marginTop:16,marginBottom:8}}>TYPE DE FORET</div>
            <div className="grid2" style={{gap:6,marginBottom:16}}>
              {[{v:"HSS",label:"FORET HSS",sub:"Standard / Économique",color:C.warn},{v:"CARBURE",label:"FORET CARBURE",sub:"Haute perf / Longue durée",color:C.cyan}].map(t=>(
                <div key={t.v} className={`tool-card${typeForet===t.v?" selected":""}`} style={{padding:"12px 10px",gap:6,borderColor:typeForet===t.v?t.color:"#2a2a2a"}}
                  onClick={()=>setTypeForet(t.v)}>
                  <div style={{fontSize:22}}>🔩</div>
                  <div className="tool-name" style={{fontSize:15,color:typeForet===t.v?t.color:"#fff"}}>{t.label}</div>
                  <div className="tool-sub">{t.sub}</div>
                </div>
              ))}
            </div>

            <div style={{fontSize:11,color:C.red,fontWeight:700,letterSpacing:3,marginBottom:8}}>CYCLE G-CODE</div>
            <div style={{display:"flex",flexDirection:"column",gap:6}}>
              {CYCLES_PERCAGE.map(cy=>(
                <div key={cy.id} onClick={()=>setUsinage(cy.id)} style={{
                  background:usinage===cy.id?"rgba(59,130,246,0.1)":"#141414",
                  border:`1px solid ${usinage===cy.id?C.cyan:"#2a2a2a"}`,
                  borderRadius:0,padding:"12px 16px",cursor:"pointer",transition:"all .15s",
                  display:"flex",alignItems:"center",gap:12}}>
                  <div style={{fontSize:24,minWidth:32}}>{cy.icon}</div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:"'Barlow Condensed'",fontSize:17,fontWeight:800,color:usinage===cy.id?C.cyan:"#fff",letterSpacing:.5}}>{cy.nom}</div>
                    <div style={{fontSize:11,color:"#555",fontWeight:700,marginTop:2}}>{cy.sub}</div>
                    <div style={{fontSize:10,color:"#333",marginTop:1}}>{cy.desc}</div>
                  </div>
                  {usinage===cy.id && <div style={{color:C.cyan,fontSize:16}}>✓</div>}
                </div>
              ))}
            </div>
            <div style={{display:"flex",gap:8,marginTop:12}}>
              <button className="btn-ghost" onClick={()=>setStep(3)}>← RETOUR</button>
              <button className="btn-main" style={{flex:1,marginTop:0}} disabled={!usinage} onClick={()=>setDone(true)}>CALCULER ⚡</button>
            </div>
          </> : <>
            <div className="step-title">TYPE D'USINAGE</div>
            <div className="step-sub">STRATÉGIE D'USINAGE UTILISÉE</div>
            <div className="grid2" style={{marginTop:20}}>
              {USINAGE_TYPES.map(u=>{
                const IconU = USINAGE_ICONS[u.nom];
                return (
                  <div key={u.nom} className={`tool-card${usinage===u.nom?" selected":""}`} onClick={()=>setUsinage(u.nom)}>
                    {IconU ? <IconU/> : <div style={{fontSize:24}}>⚙</div>}
                    <div className="tool-name">{u.nom}</div>
                    <div className="tool-sub">{u.sub}</div>
                  </div>
                );
              })}
            </div>
            <div style={{display:"flex",gap:8,marginTop:12}}>
              <button className="btn-ghost" onClick={()=>setStep(3)}>← RETOUR</button>
              <button className="btn-main" style={{flex:1,marginTop:0}} disabled={!usinage} onClick={()=>setStep(5)}>SUIVANT →</button>
            </div>
          </>}
        </div>
      )}

      {step===5 && !isForet && (
        <div className="anim">
          <div className="step-title">RIGIDITÉ MACHINE</div>
          <div className="step-sub">INFLUENCE LES PARAMÈTRES DE COUPE</div>
          <div className="grid3" style={{marginTop:20}}>
            {RIGIDITES.map(r=>(
              <div key={r.nom} className={`tool-card${rigidite===r.nom?" selected":""}`} onClick={()=>setRigidite(r.nom)}>
                <div style={{fontSize:24,color:r.color}}>{r.icon}</div>
                <div className="tool-name" style={{fontSize:15}}>{r.nom}</div>
                <div className="tool-sub" style={{fontSize:9}}>{r.sub}</div>
              </div>
            ))}
          </div>
          <div style={{display:"flex",gap:8,marginTop:12}}>
            <button className="btn-ghost" onClick={()=>setStep(4)}>← RETOUR</button>
            <button className="btn-main" style={{flex:1,marginTop:0}} onClick={()=>setDone(true)}>CALCULER ⚡</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── ISO TAB ───────────────────────────────────────────────────────────────────
// Listes pour roulette
const DIAM_LIST = [
  1,1.5,2,2.5,3,3.5,4,4.5,5,5.5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,
  21,22,23,24,25,26,27,28,29,30,32,34,35,36,38,40,42,45,48,50,52,55,58,60,
  63,65,70,75,80,85,90,95,100,110,120,130,140,150,160,180,200,220,250,280,315,355,400,450,500
];
const ALESAGE_CODES = ["H6","H7","H8","H11","H6a","H7a"];
const ARBRE_CODES   = ["F7","G6","JS6","K6","M6","N6","P6","R6","S6"];

function WheelPicker({ items, value, onChange, renderItem, itemHeight=44 }) {
  const ref = useRef();
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);
  const startIdx = useRef(0);
  const idx = items.indexOf(value);

  function clamp(i) { return Math.max(0, Math.min(items.length-1, i)); }

  function onStart(clientY) {
    setDragging(true);
    startY.current = clientY;
    startIdx.current = idx;
  }
  function onMove(clientY) {
    if (!dragging) return;
    const delta = Math.round((startY.current - clientY) / itemHeight);
    onChange(items[clamp(startIdx.current + delta)]);
  }
  function onEnd() { setDragging(false); }

  useEffect(() => {
    const mm = e => onMove(e.touches ? e.touches[0].clientY : e.clientY);
    const mu = () => onEnd();
    window.addEventListener("mousemove", mm);
    window.addEventListener("mouseup", mu);
    window.addEventListener("touchmove", mm, {passive:true});
    window.addEventListener("touchend", mu);
    return () => {
      window.removeEventListener("mousemove", mm);
      window.removeEventListener("mouseup", mu);
      window.removeEventListener("touchmove", mm);
      window.removeEventListener("touchend", mu);
    };
  }, [dragging]);

  const VISIBLE = 5;
  const H = itemHeight * VISIBLE;

  return (
    <div ref={ref} style={{
      height: H, overflow:"hidden", position:"relative", cursor:"grab", userSelect:"none",
      borderRadius:6
    }}
      onMouseDown={e => onStart(e.clientY)}
      onTouchStart={e => onStart(e.touches[0].clientY)}
      onWheel={e => { e.preventDefault(); onChange(items[clamp(idx + (e.deltaY>0?1:-1))]); }}
    >
      {/* Bande de sélection */}
      <div style={{
        position:"absolute", top: H/2 - itemHeight/2, left:0, right:0,
        height: itemHeight, background:"rgba(232,0,15,0.12)",
        borderTop:`1px solid rgba(232,0,15,0.4)`, borderBottom:`1px solid rgba(232,0,15,0.4)`,
        pointerEvents:"none", zIndex:2
      }}/>
      {/* Dégradé haut */}
      <div style={{position:"absolute",top:0,left:0,right:0,height:itemHeight*1.5,
        background:"linear-gradient(to bottom, #0a0a0a 0%, transparent 100%)",pointerEvents:"none",zIndex:3}}/>
      {/* Dégradé bas */}
      <div style={{position:"absolute",bottom:0,left:0,right:0,height:itemHeight*1.5,
        background:"linear-gradient(to top, #0a0a0a 0%, transparent 100%)",pointerEvents:"none",zIndex:3}}/>
      {/* Items */}
      <div style={{
        position:"absolute", top: H/2 - itemHeight/2 - idx*itemHeight,
        left:0, right:0, transition: dragging?"none":"transform .15s"
      }}>
        {items.map((item, i) => {
          const dist = Math.abs(i - idx);
          const op = dist === 0 ? 1 : dist === 1 ? 0.55 : dist === 2 ? 0.25 : 0.1;
          const scale = dist === 0 ? 1 : dist === 1 ? 0.88 : 0.76;
          const col = dist === 0 ? "#fff" : "#555";
          return (
            <div key={i} onClick={() => onChange(item)} style={{
              height: itemHeight, display:"flex", alignItems:"center", justifyContent:"center",
              opacity: op, transform: `scale(${scale})`, transition:"all .1s",
              fontFamily:"'Barlow Condensed',sans-serif", fontWeight:900,
              fontSize: dist===0 ? 22 : 18, color: col, letterSpacing:1,
              cursor:"pointer"
            }}>
              {renderItem ? renderItem(item, dist===0) : item}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ISOTab() {
  const [dim, setDim] = useState(25);
  const [dimInput, setDimInput] = useState("25");
  const [typeFilter, setTypeFilter] = useState("alesage"); // "alesage"|"arbre"
  const codes = typeFilter==="alesage" ? ALESAGE_CODES : ARBRE_CODES;
  const [code, setCode] = useState("H7");

  // Sync code quand on change de filtre
  useEffect(() => {
    const valid = typeFilter==="alesage" ? ALESAGE_CODES : ARBRE_CODES;
    if (!valid.includes(code)) setCode(valid[0]);
  }, [typeFilter]);

  const res = getISO(code, dim);
  const accentColor = typeFilter==="alesage" ? "#a855f7" : C.red;

  return (
    <div style={{padding:"0 0 32px"}}>

      {/* ── Sélecteur principal split ── */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1px 1fr",background:"#111",borderBottom:"1px solid #1e1e1e"}}>

        {/* COLONNE GAUCHE — Diamètre */}
        <div style={{padding:"12px 8px 8px"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",textAlign:"center",marginBottom:6}}>
            Ø NOMINAL
          </div>
          <WheelPicker
            items={DIAM_LIST}
            value={DIAM_LIST.includes(dim) ? dim : DIAM_LIST.reduce((a,b)=>Math.abs(b-dim)<Math.abs(a-dim)?b:a)}
            onChange={v=>{setDim(v);setDimInput(String(v));}}
            renderItem={(v,sel)=><span>{v}<span style={{fontSize:11,color:sel?"#888":"#444",marginLeft:2}}>mm</span></span>}
          />
          {/* Saisie libre sous la roulette */}
          <div style={{padding:"8px 4px 0",borderTop:"1px solid #1e1e1e",marginTop:4}}>
            <input className="inp" type="number" value={dimInput}
              onChange={e=>{
                setDimInput(e.target.value);
                const n=parseFloat(e.target.value);
                if(!isNaN(n)&&n>0&&n<=500) setDim(n);
              }}
              placeholder="Saisie libre" min="0.001" max="500" step="0.001"
              style={{fontSize:16,textAlign:"center",background:"#0a0a0a",borderColor:"rgba(232,0,15,0.3)"}}
            />
          </div>
        </div>

        {/* Séparateur */}
        <div style={{background:"#1e1e1e"}}/>

        {/* COLONNE DROITE — Calibre */}
        <div style={{padding:"12px 8px 8px"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",textAlign:"center",marginBottom:6}}>
            CALIBRE ISO
          </div>
          <WheelPicker
            items={codes}
            value={codes.includes(code)?code:codes[0]}
            onChange={v=>setCode(v)}
            renderItem={(v,sel)=>{
              const d=ISO_DATA[v];
              return (
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:sel?22:18,color:sel?accentColor:"#555",fontWeight:900}}>{d?.key||v}</div>
                  <div style={{fontSize:9,color:sel?"#888":"#333",fontWeight:700,letterSpacing:1}}>{d?.desc?.split(" ").slice(0,2).join(" ")}</div>
                </div>
              );
            }}
          />
          {/* Switch arbre / alésage */}
          <div style={{padding:"8px 4px 0",borderTop:"1px solid #1e1e1e",marginTop:4,display:"flex",gap:4}}>
            {[{v:"alesage",label:"ALÉSAGE",icon:"⊙"},{v:"arbre",label:"ARBRE",icon:"⌀"}].map(t=>(
              <button key={t.v} onClick={()=>setTypeFilter(t.v)} style={{
                flex:1, padding:"7px 4px", borderRadius:0, border:`1px solid ${typeFilter===t.v?accentColor:"#2a2a2a"}`,
                background: typeFilter===t.v ? (t.v==="alesage"?"rgba(168,85,247,0.15)":"rgba(232,0,15,0.12)") : "#0a0a0a",
                color: typeFilter===t.v ? accentColor : "#444",
                fontSize:9, fontWeight:800, letterSpacing:1, cursor:"pointer", transition:"all .15s"
              }}>
                <div style={{fontSize:14,marginBottom:2}}>{t.icon}</div>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Résultats ── */}
      <div style={{padding:"0 16px"}}>
        {res ? (
          <div className="anim">
            <div className="section-label">RÉSULTATS TOLÉRANCE</div>
            {/* Grand affichage cotes */}
            <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8,marginBottom:10}}>
              <div style={{background:"#141414",border:`1px solid rgba(34,197,94,0.3)`,borderRadius:0,padding:"14px 12px",textAlign:"center"}}>
                <div style={{fontSize:9,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:6}}>COTE MAXI</div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:32,fontWeight:900,color:C.safe,lineHeight:1}}>{res.coteMax.toFixed(4)}</div>
                <div style={{fontSize:10,color:C.muted,marginTop:3}}>mm</div>
              </div>
              <div style={{background:"#141414",border:`1px solid rgba(232,0,15,0.3)`,borderRadius:0,padding:"14px 12px",textAlign:"center"}}>
                <div style={{fontSize:9,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:6}}>COTE MINI</div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:32,fontWeight:900,color:C.red,lineHeight:1}}>{res.coteMin.toFixed(4)}</div>
                <div style={{fontSize:10,color:C.muted,marginTop:3}}>mm</div>
              </div>
            </div>

            {/* Détails */}
            <div style={{background:"#141414",border:`1px solid ${accentColor}33`,borderRadius:0,padding:14,marginBottom:8}}>
              {[
                {label:"Cote nominale",    val:`${dim} mm`,                       color:"#fff"},
                {label:"ES/es (écart sup.)",val:`${res.ES>=0?"+":""}${(res.ES/1000).toFixed(4)} mm`, color:accentColor},
                {label:"EI/ei (écart inf.)",val:`${res.EI>=0?"+":""}${(res.EI/1000).toFixed(4)} mm`, color:accentColor},
                {label:"IT (intervalle)",   val:`${(res.IT/1000).toFixed(4)} mm`, color:C.warn},
                {label:"Type",             val:`${typeFilter==="alesage"?"ALÉSAGE":"ARBRE"} — ${res.desc}`, color:"#888"},
              ].map(({label,val,color})=>(
                <div key={label} className="iso-result-row">
                  <span style={{fontSize:11,color:"#555",fontWeight:600}}>{label}</span>
                  <span style={{fontFamily:"'Barlow Condensed'",fontSize:16,fontWeight:800,color}}>{val}</span>
                </div>
              ))}
            </div>

            {/* Guide ajustements */}
            <div style={{background:"#141414",border:"1px solid #1e1e1e",borderRadius:0,padding:14}}>
              <div style={{fontSize:9,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:8}}>AJUSTEMENTS COURANTS H7</div>
              {[
                ["H7/p6","Serrage léger — emmanchement"],
                ["H7/k6","Serrage glissant — centrage"],
                ["H7/h6","Glissant précis — coulisseau"],
                ["H7/f7","Tournant libre — palier lisse"],
              ].map(([c,d])=>(
                <div key={c} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"5px 0",borderBottom:"1px solid #1a1a1a"}}>
                  <span style={{fontFamily:"'Barlow Condensed'",fontSize:15,fontWeight:800,color:accentColor}}>{c}</span>
                  <span style={{fontSize:11,color:"#444"}}>{d}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{textAlign:"center",padding:32,color:C.muted,fontSize:13}}>
            Faites défiler pour sélectionner Ø et calibre
          </div>
        )}
      </div>
    </div>
  );
}

// ── TARAUD TAB ────────────────────────────────────────────────────────────────
const TARAUD_FAMILLES_KEYS = Object.keys(TARAUD_FAMILLES);
// Labels courts pour la roulette
const FAMILLE_SHORT = {
  "Métrique ISO (M)":      "Métrique M",
  "Métrique fin (MF)":     "Métrique fin",
  "Gaz cylindrique (G/Rp)":"Gaz G/Rp",
  "Gaz conique (R/BSPT)":  "Gaz R coniq.",
  "UNC (Unified Coarse)":  "UNC",
  "UNF (Unified Fine)":    "UNF",
  "Trapézoïdal (Tr)":      "Trapézoïdal",
};

function TaraudTab() {
  const TYPES_TARAUD = [
    {id:"TARAUD COUPANT HSS", label:"HSS",     sub:"Std / toutes matières", vc:10},
    {id:"TARAUD HSS-CO INOX", label:"HSS-Co",  sub:"Inox / acier dur",      vc:6 },
    {id:"TARAUD CARBURE",     label:"CARBURE",  sub:"Fonte / abrasives",     vc:20},
    {id:"TARAUDAGE FLOTTANT CN",label:"FLOTTANT",sub:"Porte-taraud CNC",    vc:10},
  ];

  const [typeTaraud, setTypeTaraud] = useState(TYPES_TARAUD[0]);
  const [famille, setFamille]       = useState(TARAUD_FAMILLES_KEYS[0]);
  const [search, setSearch]         = useState("");

  // Liste des désignations de la famille courante
  const desigs = TARAUD_FAMILLES[famille].map(r=>r.nom);

  // La désignation sélectionnée dans la roulette
  const [desig, setDesig] = useState(desigs[0]);

  // Sync désignation quand famille change
  useEffect(() => {
    const newDesigs = TARAUD_FAMILLES[famille].map(r=>r.nom);
    setDesig(newDesigs[0]);
    setSearch("");
  }, [famille]);

  // Résultat de la roulette (toujours affiché)
  const selRow = TARAUD_FAMILLES[famille].find(r=>r.nom===desig);
  const vc = typeTaraud.vc;
  const dExt = selRow ? (selRow.ext || selRow.d + selRow.pas) : 0;

  // Recherche — filtre sur TOUTES les familles si renseignée
  const searchResults = search.length > 1
    ? TARAUD_FAMILLES_KEYS.flatMap(f =>
        TARAUD_FAMILLES[f]
          .filter(r => r.nom.toLowerCase().includes(search.toLowerCase()))
          .map(r => ({...r, famille:f}))
      )
    : [];

  return (
    <div style={{padding:"0 0 32px"}}>

      {/* ── Switch type de taraud ── */}
      <div style={{display:"flex",gap:0,background:"#111",borderBottom:"1px solid #1e1e1e"}}>
        {TYPES_TARAUD.map(t=>(
          <button key={t.id} onClick={()=>setTypeTaraud(t)} style={{
            flex:1, padding:"10px 4px", border:"none", borderBottom:`2px solid ${typeTaraud.id===t.id?C.warn:"transparent"}`,
            background:"transparent", color:typeTaraud.id===t.id?C.warn:"#444",
            fontFamily:"'Barlow Condensed',sans-serif", fontSize:13, fontWeight:800,
            letterSpacing:.5, cursor:"pointer", transition:"all .15s", lineHeight:1.2
          }}>
            <div>{t.label}</div>
            <div style={{fontSize:8,fontWeight:600,color:typeTaraud.id===t.id?"#888":"#333",marginTop:2}}>{t.sub}</div>
          </button>
        ))}
      </div>

      {/* ── Split roulette : famille | désignation ── */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1px 1fr",background:"#111",borderBottom:"1px solid #1e1e1e"}}>

        {/* Famille */}
        <div style={{padding:"12px 6px 8px"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",textAlign:"center",marginBottom:6}}>
            FAMILLE
          </div>
          <WheelPicker
            items={TARAUD_FAMILLES_KEYS}
            value={famille}
            onChange={f=>setFamille(f)}
            itemHeight={40}
            renderItem={(f,sel)=>(
              <div style={{textAlign:"center",padding:"0 4px"}}>
                <div style={{
                  fontSize:sel?13:11, fontWeight:800, color:sel?C.warn:"#555",
                  letterSpacing:.5, lineHeight:1.2
                }}>{FAMILLE_SHORT[f]||f}</div>
              </div>
            )}
          />
        </div>

        <div style={{background:"#1e1e1e"}}/>

        {/* Désignation */}
        <div style={{padding:"12px 6px 8px"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",textAlign:"center",marginBottom:6}}>
            DÉSIGNATION
          </div>
          <WheelPicker
            items={desigs}
            value={desigs.includes(desig)?desig:desigs[0]}
            onChange={d=>setDesig(d)}
            itemHeight={40}
            renderItem={(d,sel)=>{
              const r = TARAUD_FAMILLES[famille].find(x=>x.nom===d);
              return (
                <div style={{textAlign:"center"}}>
                  <div style={{fontSize:sel?18:14,fontWeight:900,color:sel?C.warn:"#555",letterSpacing:.5}}>{d}</div>
                  {r && <div style={{fontSize:8,color:sel?"#666":"#333",fontWeight:700}}>Ø{r.d}mm</div>}
                </div>
              );
            }}
          />
        </div>
      </div>

      {/* ── Résultats de la roulette ── */}
      {selRow && (
        <div style={{padding:"0 16px",marginTop:12}}>
          {/* Grands chiffres */}
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:10}}>
            {[
              {label:"Ø PERÇAGE", val:selRow.d.toFixed(2), unit:"mm", color:C.cyan},
              {label:"PAS",       val:selRow.pas.toFixed(3),unit:"mm", color:"#fff"},
              {label:"Ø EXT.",    val:dExt.toFixed(3),       unit:"mm", color:C.muted},
            ].map(({label,val,unit,color})=>(
              <div key={label} style={{background:"#141414",border:`1px solid ${color==="#fff"?"#2a2a2a":color+"33"}`,borderRadius:0,padding:"12px 8px",textAlign:"center"}}>
                <div style={{fontSize:8,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:4}}>{label}</div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:26,fontWeight:900,color,lineHeight:1}}>{val}</div>
                <div style={{fontSize:9,color:"#333",marginTop:2}}>{unit}</div>
              </div>
            ))}
          </div>

          {/* Détails + paramètres machine */}
          <div style={{background:"#141414",border:`1px solid ${C.warn}33`,borderRadius:0,padding:14,marginBottom:8}}>
            {[
              {label:"DÉSIGNATION",    val:selRow.nom,                                    color:C.warn},
              {label:"Ø PERÇAGE",      val:selRow.d.toFixed(3)+" mm",                    color:C.cyan},
              {label:"PAS DU FILET",   val:selRow.pas.toFixed(3)+" mm",                  color:"#fff"},
              {label:"PROF. (×D)",     val:"1.5 à 2×D",                                  color:"#888"},
              {label:"N BROCHE",       val:Math.round(vc*1000/(Math.PI*dExt))+" tr/min", color:"#fff"},
              {label:"VF SYNCHRO",     val:Math.round(vc*1000/(Math.PI*dExt)*selRow.pas)+" mm/min", color:C.safe},
              ...(selRow.tpi ? [{label:"FILETS/POUCE", val:selRow.tpi+" tpi", color:C.warn}] : []),
              ...(selRow.note ? [{label:"NOTE", val:selRow.note, color:C.warn}] : []),
            ].map(({label,val,color})=>(
              <div key={label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:"1px solid #1a1a1a"}}>
                <span style={{fontSize:10,color:"#444",fontWeight:700,letterSpacing:1}}>{label}</span>
                <span style={{fontFamily:"'Barlow Condensed'",fontSize:16,fontWeight:800,color}}>{val}</span>
              </div>
            ))}
          </div>

          {/* Formules */}
          <div className="formula-box" style={{marginBottom:10}}>
            <div className="formula-row"><span className="formula-var">Ø⌀</span><span className="formula-eq">= D_nom − pas</span></div>
            <div className="formula-row"><span className="formula-var">N</span><span className="formula-eq">= (Vc×1000)÷(π×D) — Vc {vc} m/min ({typeTaraud.label})</span></div>
            <div className="formula-row"><span className="formula-var">Vf</span><span className="formula-eq">= N × pas (synchro obligatoire)</span></div>
          </div>
        </div>
      )}

      {/* ── Recherche libre ── */}
      <div style={{padding:"0 16px"}}>
        <div style={{fontSize:9,color:C.muted,fontWeight:700,letterSpacing:3,textTransform:"uppercase",marginBottom:6}}>
          RECHERCHE TOUTES FAMILLES
        </div>
        <input className="inp" placeholder="🔍 Ex: M6, G 1/2, UNC 1/4..." value={search}
          onChange={e=>setSearch(e.target.value)}
          style={{marginBottom:search.length>1?8:0,borderColor:"rgba(232,0,15,0.3)"}}
        />

        {search.length > 1 && (
          <div style={{background:"#141414",border:"1px solid #2a2a2a",borderRadius:0,overflow:"hidden"}} className="anim">
            {searchResults.length===0 && (
              <div style={{padding:20,textAlign:"center",color:"#333",fontSize:12}}>Aucun résultat pour "{search}"</div>
            )}
            {searchResults.slice(0,12).map((r,i)=>(
              <div key={r.nom+r.famille} onClick={()=>{
                setFamille(r.famille);
                setDesig(r.nom);
                setSearch("");
              }} style={{
                display:"grid",gridTemplateColumns:"1.5fr 1fr 1fr 1fr",
                gap:8,padding:"10px 14px",
                borderBottom:"1px solid #1a1a1a",
                background:i%2?"#161616":"transparent",
                cursor:"pointer",transition:"background .1s",alignItems:"center"
              }}
              onMouseEnter={e=>e.currentTarget.style.background="rgba(232,0,15,0.06)"}
              onMouseLeave={e=>e.currentTarget.style.background=i%2?"#161616":"transparent"}
              >
                <div>
                  <div style={{fontFamily:"'Barlow Condensed'",fontSize:16,fontWeight:800,color:C.warn}}>{r.nom}</div>
                  <div style={{fontSize:9,color:"#444",fontWeight:700}}>{FAMILLE_SHORT[r.famille]||r.famille}</div>
                </div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:900,color:C.cyan}}>{r.d.toFixed(2)}<span style={{fontSize:9,color:"#444",marginLeft:1}}>mm</span></div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:15,fontWeight:700,color:"#ccc"}}>{r.pas}<span style={{fontSize:9,color:"#444",marginLeft:1}}>mm</span></div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:13,fontWeight:600,color:"#555"}}>Ø{(r.ext||r.d+r.pas).toFixed(2)}</div>
              </div>
            ))}
            {searchResults.length>12 && (
              <div style={{padding:"8px 14px",fontSize:10,color:"#333",textAlign:"center"}}>+{searchResults.length-12} résultats — affinez la recherche</div>
            )}
          </div>
        )}

        {/* Règles safe */}
        <div className="rules-card" style={{marginTop:10}}>
          <div className="rules-title">Règles taraudage safe :</div>
          {[
            "Toujours lubrifier (huile de taraudage)",
            "Acier : Vc 8 m/min max HSS",
            "Inox : Vc 5 m/min, taraud TiN recommandé",
            "Alu : Vc 15 m/min, dégagement régulier",
            "Profondeur max 2×D sans taraud sauteur",
            "Taraudage flottant recommandé sur CNC",
          ].map(r=><div key={r} className="rules-item">· {r}</div>)}
        </div>
      </div>
    </div>
  );
}

// ── DARK DROPDOWN COMPONENT ───────────────────────────────────────────────────
function DarkDropdown({ value, onChange, options, placeholder="— Sélectionner —" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef();
  useEffect(() => {
    const handler = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", handler);
    document.addEventListener("touchstart", handler);
    return () => { document.removeEventListener("mousedown", handler); document.removeEventListener("touchstart", handler); };
  }, []);
  // options can be strings or {label, value} or {group: true, label}
  const flatOptions = options.filter(o => !(o?.group));
  const selectedLabel = flatOptions.find(o => (o?.value||o) === value);
  return (
    <div className="dd-wrap" ref={ref}>
      <div className={`dd-trigger${open?" open":""}`} onClick={() => setOpen(o => !o)}>
        <span style={{color: value ? "#fff" : "#555"}}>
          {value ? (selectedLabel?.label || selectedLabel || value) : placeholder}
        </span>
        <span className={`dd-arrow${open?" open":""}`}>▾</span>
      </div>
      {open && (
        <div className="dd-list" style={{maxHeight:320,overflowY:"auto"}}>
          <div className="dd-item" onClick={() => { onChange(""); setOpen(false); }} style={{color:"#333",fontSize:12}}>
            <span>— effacer —</span>
          </div>
          {options.map((o, i) => {
            if (o?.group) return (
              <div key={"g"+i} style={{padding:"8px 16px 4px",fontSize:9,fontWeight:800,color:C.red,letterSpacing:3,textTransform:"uppercase",background:"#111",borderBottom:"1px solid #1e1e1e"}}>
                {o.label}
              </div>
            );
            const val = o?.value || o;
            const lbl = o?.label || o;
            return (
              <div key={val} className={`dd-item${value===val?" active":""}`}
                onClick={() => { onChange(val); setOpen(false); }}>
                <span>{lbl}</span>
                {value===val && <span style={{color:C.red,fontSize:12}}>✓</span>}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── ICÔNES SVG TOURNAGE (teal) ───────────────────────────────────────────────
function IconPlaqExt() {
  return <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <defs><linearGradient id="ic_tour_g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0d2a26"/><stop offset="100%" stopColor="#06140f"/></linearGradient></defs>
    <rect x="4" y="14" width="20" height="9" rx="1" fill="url(#ic_tour_g)" stroke="#0f766e" strokeWidth=".8"/>
    <line x1="4" y1="18.5" x2="24" y2="18.5" stroke="#14b8a6" strokeWidth=".4" opacity=".4"/>
    <rect x="22" y="11" width="5" height="13" rx=".5" fill="#0d2a26" stroke="#14b8a6" strokeWidth=".7"/>
    <circle cx="24.5" cy="17.5" r="1.6" fill="#06140f" stroke="#14b8a6" strokeWidth=".5"/>
    <polygon points="27,11 35,17.5 27,24" fill="#14b8a6" opacity=".85" stroke="#5eead4" strokeWidth=".6"/>
    <polygon points="27,12 33.5,17.5 27,23" fill="#14b8a6" opacity=".15"/>
    <line x1="33.5" y1="17.5" x2="35" y2="17.5" stroke="#fff" strokeWidth="1" opacity=".5"/>
  </svg>;
}

function IconTroncon() {
  return <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="14" width="20" height="7" rx="1" fill="#0d2a26" stroke="#0f766e" strokeWidth=".8"/>
    <line x1="4" y1="17.5" x2="24" y2="17.5" stroke="#14b8a6" strokeWidth=".3" opacity=".4"/>
    <rect x="22" y="6" width="4" height="22" rx=".5" fill="#0d2a26" stroke="#14b8a6" strokeWidth=".7"/>
    <line x1="23.3" y1="6" x2="23.3" y2="28" stroke="#14b8a6" strokeWidth=".3" opacity=".4"/>
    <rect x="25" y="6" width="6" height="5" rx=".4" fill="#14b8a6" opacity=".85" stroke="#5eead4" strokeWidth=".6"/>
    <line x1="31" y1="7" x2="31" y2="10" stroke="#fff" strokeWidth="1" opacity=".5"/>
    <circle cx="24.5" cy="17.5" r="1.4" fill="#06140f" stroke="#14b8a6" strokeWidth=".5"/>
    <circle cx="24.5" cy="24" r="1.4" fill="#06140f" stroke="#14b8a6" strokeWidth=".5"/>
  </svg>;
}

function IconFiletageT() {
  return <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="4" y="15" width="18" height="7" rx="1" fill="#0d2a26" stroke="#0f766e" strokeWidth=".8"/>
    <rect x="20" y="11" width="4" height="13" rx=".5" fill="#0d2a26" stroke="#14b8a6" strokeWidth=".7"/>
    <polygon points="24,11 33,17.5 24,24" fill="#14b8a6" opacity=".75" stroke="#5eead4" strokeWidth=".6"/>
    <line x1="26" y1="12" x2="29" y2="14.5" stroke="#fff" strokeWidth=".8" opacity=".5"/>
    <line x1="29" y1="14.5" x2="31.5" y2="17" stroke="#fff" strokeWidth=".8" opacity=".5"/>
    <line x1="31.5" y1="17" x2="33" y2="17.5" stroke="#fff" strokeWidth=".8" opacity=".5"/>
    <line x1="26" y1="23" x2="29" y2="20.5" stroke="#fff" strokeWidth=".8" opacity=".5"/>
    <line x1="29" y1="20.5" x2="31.5" y2="18" stroke="#fff" strokeWidth=".8" opacity=".5"/>
  </svg>;
}

function IconAlesageIntT() {
  return <svg width="36" height="36" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="11" y="15" width="22" height="7" rx="1" fill="#0d2a26" stroke="#0f766e" strokeWidth=".8"/>
    <line x1="11" y1="18.5" x2="33" y2="18.5" stroke="#14b8a6" strokeWidth=".3" opacity=".4"/>
    <rect x="9" y="11" width="6" height="13" rx=".5" fill="#0d2a26" stroke="#14b8a6" strokeWidth=".7"/>
    <polygon points="9,12 2,17.5 9,23" fill="#14b8a6" opacity=".85" stroke="#5eead4" strokeWidth=".6"/>
    <polygon points="9,13 4,17.5 9,22" fill="#14b8a6" opacity=".15"/>
    <line x1="4" y1="17.5" x2="2" y2="17.5" stroke="#fff" strokeWidth="1" opacity=".5"/>
    <circle cx="12" cy="17.5" r="1.4" fill="#06140f" stroke="#14b8a6" strokeWidth=".5"/>
  </svg>;
}

const TOURNAGE_ICONS = {
  ebauche_ext:  IconPlaqExt,
  finition_ext: IconPlaqExt,
  gorge:        IconTroncon,
  filetage_t:   IconFiletageT,
  alesage_int_t:IconAlesageIntT,
};

// ── DONNÉES TOURNAGE (plaquettes carbure) — Vc m/min, kF facteur avance ──────
const TOURNAGE_MAT = {
  "Tôle bleue (DC01)": { Vc:220, kF:1.10 },
  "S235 (E24)":        { Vc:200, kF:1.10 },
  "Acier C45":         { Vc:180, kF:1.00 },
  "XC38":              { Vc:190, kF:1.05 },
  "XC48":              { Vc:150, kF:0.95 },
  "Acier 42CrMo4":     { Vc:140, kF:0.90 },
  "40CrMnMo8":         { Vc:120, kF:0.85 },
  "Inox 304":          { Vc:120, kF:0.60 },
  "Inox 316L":         { Vc:100, kF:0.55 },
  "Fonte GG25":        { Vc:150, kF:1.10 },
  "Alu 2017":          { Vc:400, kF:1.80 },
  "Alu 7075":          { Vc:450, kF:1.90 },
  "Laiton":            { Vc:250, kF:1.50 },
  "Bronze":            { Vc:200, kF:1.30 },
  "PA6 (Nylon)":       { Vc:250, kF:1.50 },
  "PEEK":              { Vc:200, kF:1.40 },
  "Titane Ti6Al4":     { Vc:45,  kF:0.40 },
  "Inconel 718":       { Vc:25,  kF:0.30 },
};

// Labels courts pour la roulette matière
const MAT_SHORT_TOURNAGE = {
  "Tôle bleue (DC01)": "Tôle bleue",
  "S235 (E24)":        "S235",
  "Acier C45":         "C45",
  "XC38":              "XC38",
  "XC48":              "XC48",
  "Acier 42CrMo4":     "42CrMo4",
  "40CrMnMo8":         "40CrMnMo8",
  "Inox 304":          "Inox 304",
  "Inox 316L":         "Inox 316L",
  "Fonte GG25":        "Fonte GG25",
  "Alu 2017":          "Alu 2017",
  "Alu 7075":          "Alu 7075",
  "Laiton":            "Laiton",
  "Bronze":            "Bronze",
  "PA6 (Nylon)":       "PA6",
  "PEEK":              "PEEK",
  "Titane Ti6Al4":     "Titane",
  "Inconel 718":       "Inconel",
};

const PAS_FILETAGE = [0.5,0.75,1,1.25,1.5,1.75,2,2.5,3,3.5,4,4.5,5,6];

const CYCLES_TOURNAGE = [
  {
    id:"ebauche_ext", nom:"ÉBAUCHE EXTÉRIEURE", sub:"Chariotage — gros enlèvement",
    vc_k:0.85, f_base:0.30, ap_typ:2.5,
    conseils:[
      "Engagement radial (ap) 2 à 4 mm selon rigidité",
      "Privilégier un grand rayon de plaquette pour la durée de vie",
      "Vérifier le porte-à-faux de l'outil",
    ],
  },
  {
    id:"finition_ext", nom:"FINITION EXTÉRIEURE", sub:"Chariotage — état de surface",
    vc_k:1.15, f_base:0.10, ap_typ:0.5,
    conseils:[
      "f réduite 0.05–0.15 mm/tr pour Ra fin",
      "ap faible (0.2–0.5 mm) — passe de finition unique",
      "Plaquette à rayon de bec adapté au Ra visé",
    ],
  },
  {
    id:"gorge", nom:"GORGE / TRONÇONNAGE", sub:"Plaquette étroite — radial",
    vc_k:0.55, f_base:0.06, ap_typ:1.0,
    conseils:[
      "Vc réduite — plaquette fine, fragile en flexion",
      "Lubrification abondante obligatoire",
      "Avance constante, pas de pause en plongée",
      "Largeur de plaquette = largeur de gorge",
    ],
  },
  {
    id:"filetage_t", nom:"FILETAGE EXTÉRIEUR", sub:"Synchronisé — f = pas",
    vc_k:0.45, f_base:null, ap_typ:null,
    conseils:[
      "f = pas du filet (avance synchronisée broche)",
      "Plusieurs passes en plongée progressive radiale",
      "Vc réduite 40–50% par rapport au chariotage",
      "Vérifier le profil de plaquette (60° métrique, etc.)",
    ],
  },
  {
    id:"alesage_int_t", nom:"ALÉSAGE INTÉRIEUR", sub:"Barre à aléser — Ø int.",
    vc_k:0.70, f_base:0.12, ap_typ:1.0,
    conseils:[
      "Limiter le porte-à-faux de la barre (vibrations)",
      "Vc réduite — diamètre intérieur souvent restreint",
      "Évacuation des copeaux vers l'intérieur à surveiller",
      "f modérée pour limiter les efforts radiaux",
    ],
  },
];

function calcTournage(diam, mat, cycleId, charge, pas) {
  if (!diam||!mat||!cycleId) return null;
  const m = TOURNAGE_MAT[mat];
  const cy = CYCLES_TOURNAGE.find(c=>c.id===cycleId);
  if (!m||!cy) return null;
  const cf = charge/60;
  const Vc = Math.round(m.Vc * cy.vc_k * cf);
  const N  = Math.round(Vc * 1000 / (Math.PI * diam));
  let f;
  if (cy.id==="filetage_t") f = pas;
  else f = parseFloat((cy.f_base * m.kF * cf).toFixed(4));
  const Vf = Math.round(N * f);
  const ap = cy.ap_typ!=null ? parseFloat((cy.ap_typ * cf).toFixed(2)) : null;
  return { Vc, N, f, Vf, ap, cy };
}

// ── NAV ICON TOURNAGE ─────────────────────────────────────────────────────────
function NavIconTournage({ active }) {
  const col = active ? "#14b8a6" : "#555";
  return <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <line x1="1" y1="11" x2="21" y2="11" stroke={col} strokeWidth="1.2"/>
    <circle cx="10" cy="11" r="6" fill="none" stroke={col} strokeWidth="1.5"/>
    <rect x="15" y="9" width="4" height="4" fill={col} opacity=".85"/>
    <line x1="17" y1="13" x2="17" y2="18" stroke={col} strokeWidth="1" strokeDasharray="1.5,1.5"/>
  </svg>;
}

// ── TOURNAGE TAB ──────────────────────────────────────────────────────────────
function TournageTab() {
  const accentColor = "#14b8a6";
  const [cycleId, setCycleId] = useState("ebauche_ext");
  const [dim, setDim]         = useState(25);
  const [mat, setMat]         = useState("Acier C45");
  const [pas, setPas]         = useState(1.5);
  const [charge, setCharge]   = useState(42);

  const cy  = CYCLES_TOURNAGE.find(c=>c.id===cycleId);
  const res = calcTournage(dim, mat, cycleId, charge, pas);
  const matKeys = Object.keys(TOURNAGE_MAT);

  return (
    <div style={{padding:"0 0 32px"}}>

      {/* ── Sélecteur opération ── */}
      <div style={{padding:"12px 16px 4px"}}>
        <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",marginBottom:8}}>
          OPÉRATION
        </div>
        <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
          {CYCLES_TOURNAGE.map(c=>{
            const Icon = TOURNAGE_ICONS[c.id];
            const sel = cycleId===c.id;
            return (
              <div key={c.id} onClick={()=>setCycleId(c.id)} style={{
                flex:"1 1 30%", minWidth:96,
                background:sel?"rgba(20,184,166,0.1)":"#141414",
                border:`1px solid ${sel?accentColor:"#2a2a2a"}`,
                borderRadius:0, padding:"8px 6px", textAlign:"center",
                cursor:"pointer", transition:"all .15s"
              }}>
                <div style={{display:"flex",justifyContent:"center"}}><Icon/></div>
                <div style={{fontSize:10,fontWeight:800,color:sel?accentColor:"#888",letterSpacing:.5,marginTop:4,lineHeight:1.2}}>{c.nom}</div>
              </div>
            );
          })}
        </div>
        <div style={{fontSize:10,color:"#444",marginTop:6,textAlign:"center"}}>{cy.sub}</div>
      </div>

      {/* ── Split roulette : diamètre | matière ── */}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1px 1fr",background:"#111",borderTop:"1px solid #1e1e1e",borderBottom:"1px solid #1e1e1e",marginTop:12}}>
        <div style={{padding:"12px 6px 8px"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",textAlign:"center",marginBottom:6}}>
            Ø PIÈCE
          </div>
          <WheelPicker
            items={DIAM_LIST}
            value={DIAM_LIST.includes(dim) ? dim : DIAM_LIST.reduce((a,b)=>Math.abs(b-dim)<Math.abs(a-dim)?b:a)}
            onChange={v=>setDim(v)}
            renderItem={(v,sel)=><span>{v}<span style={{fontSize:11,color:sel?"#888":"#444",marginLeft:2}}>mm</span></span>}
          />
        </div>
        <div style={{background:"#1e1e1e"}}/>
        <div style={{padding:"12px 6px 8px"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",textAlign:"center",marginBottom:6}}>
            MATIÈRE
          </div>
          <WheelPicker
            items={matKeys}
            value={mat}
            onChange={v=>setMat(v)}
            itemHeight={40}
            renderItem={(v,sel)=><span style={{fontSize:sel?14:11}}>{MAT_SHORT_TOURNAGE[v]||v}</span>}
          />
        </div>
      </div>

      {/* ── Pas de filetage (si filetage) ── */}
      {cycleId==="filetage_t" && (
        <div style={{padding:"12px 16px 0"}}>
          <div style={{fontSize:9,fontWeight:700,color:C.muted,letterSpacing:3,textTransform:"uppercase",marginBottom:8}}>
            PAS DU FILET (MM)
          </div>
          <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
            {PAS_FILETAGE.map(p=>(
              <button key={p} onClick={()=>setPas(p)} style={{
                padding:"6px 12px",borderRadius:0,cursor:"pointer",fontSize:13,fontWeight:700,
                background:pas===p?accentColor:"#1a1a1a",
                border:`1px solid ${pas===p?accentColor:"#2a2a2a"}`,
                color:pas===p?"#06140f":"#666",transition:"all .1s"
              }}>{p}</button>
            ))}
          </div>
        </div>
      )}

      {/* ── Charge ── */}
      <div style={{padding:"12px 16px 0"}}>
        <ChargeSlider charge={charge} setCharge={setCharge}/>
      </div>

      {/* ── Résultats ── */}
      {res && (
        <div style={{padding:"0 16px"}} className="anim">
          <div className="section-label">RÉSULTATS TOURNAGE</div>

          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:10}}>
            <div style={{background:"#141414",border:`1px solid ${accentColor}33`,borderRadius:0,padding:"12px 8px",textAlign:"center"}}>
              <div style={{fontSize:8,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:4}}>N BROCHE</div>
              <div style={{fontFamily:"'Barlow Condensed'",fontSize:26,fontWeight:900,color:"#fff",lineHeight:1}}>{res.N}</div>
              <div style={{fontSize:9,color:"#333",marginTop:2}}>tr/min</div>
            </div>
            <div style={{background:"#141414",border:`1px solid ${C.warn}33`,borderRadius:0,padding:"12px 8px",textAlign:"center"}}>
              <div style={{fontSize:8,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:4}}>VC</div>
              <div style={{fontFamily:"'Barlow Condensed'",fontSize:26,fontWeight:900,color:C.warn,lineHeight:1}}>{res.Vc}</div>
              <div style={{fontSize:9,color:"#333",marginTop:2}}>m/min</div>
            </div>
            <div style={{background:"#141414",border:`1px solid ${accentColor}55`,borderRadius:0,padding:"12px 8px",textAlign:"center"}}>
              <div style={{fontSize:8,color:C.muted,fontWeight:700,letterSpacing:2,marginBottom:4}}>{cycleId==="filetage_t"?"PAS":"AVANCE f"}</div>
              <div style={{fontFamily:"'Barlow Condensed'",fontSize:26,fontWeight:900,color:accentColor,lineHeight:1}}>{res.f}</div>
              <div style={{fontSize:9,color:"#333",marginTop:2}}>mm/tr</div>
            </div>
          </div>

          <div style={{background:"#141414",border:`1px solid ${accentColor}33`,borderRadius:0,padding:14,marginBottom:8}}>
            {[
              {label:"AVANCE LONGITUDINALE Vf", val:`${res.Vf} mm/min`, color:C.safe},
              ...(res.ap!=null ? [{label:"PROFONDEUR DE PASSE ap", val:`${res.ap} mm`, color:"#fff"}] : []),
              {label:"MATIÈRE", val:MAT_SHORT_TOURNAGE[mat]||mat, color:"#888"},
              {label:"OPÉRATION", val:cy.nom, color:accentColor},
            ].map(({label,val,color})=>(
              <div key={label} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"7px 0",borderBottom:"1px solid #1a1a1a"}}>
                <span style={{fontSize:10,color:"#444",fontWeight:700,letterSpacing:1}}>{label}</span>
                <span style={{fontFamily:"'Barlow Condensed'",fontSize:16,fontWeight:800,color}}>{val}</span>
              </div>
            ))}
          </div>

          {/* Formules */}
          <div className="formula-box" style={{marginBottom:10}}>
            <div className="formula-row"><span className="formula-var">N</span><span className="formula-eq">= (Vc×1000)÷(π×D)</span></div>
            {cycleId==="filetage_t"
              ? <div className="formula-row"><span className="formula-var">Vf</span><span className="formula-eq">= N × pas (synchro broche obligatoire)</span></div>
              : <div className="formula-row"><span className="formula-var">Vf</span><span className="formula-eq">= N × f</span></div>
            }
          </div>

          {/* Conseils */}
          <div className="rules-card">
            <div className="rules-title">Conseils — {cy.nom} :</div>
            {cy.conseils.map(t=><div key={t} className="rules-item">· {t}</div>)}
            {mat.includes("Inox") && <div className="rules-item">· Inox : lubrification abondante, Vc réduite, éviter l'écrouissage.</div>}
            {(mat.includes("Alu")) && <div className="rules-item">· Alu : Vc élevée possible, attention aux arêtes rapportées (BUE).</div>}
            {(mat.includes("Titane")||mat.includes("Inconel")) && <div className="rules-item">· Matière difficile : Vc minimale, outil affilé, lubrification extrême.</div>}
          </div>
        </div>
      )}
    </div>
  );
}

// ── DONNÉES GCODE — référentiel codes ISO ────────────────────────────────────
const GCODE_CATS = ["DÉPLACEMENT","ORIGINES & COMP.","PERÇAGE/TARAUD","ALÉSAGE","TOURNAGE","AUXILIAIRES M"];

const GCODE_CAT_COLORS = {
  "DÉPLACEMENT":      "#3b82f6",
  "ORIGINES & COMP.": "#8b5cf6",
  "PERÇAGE/TARAUD":   "#f59e0b",
  "ALÉSAGE":          "#a855f7",
  "TOURNAGE":         "#14b8a6",
  "AUXILIAIRES M":    "#22c55e",
};

const GCODE_DATA = [
  // ── DÉPLACEMENT ──
  {code:"G00", nom:"Positionnement rapide", cat:"DÉPLACEMENT", syntax:"G00 X.. Y.. Z..", desc:"Déplacement à vitesse rapide, sans usinage. Trajectoire non garantie en ligne droite."},
  {code:"G01", nom:"Interpolation linéaire", cat:"DÉPLACEMENT", syntax:"G01 X.. Y.. Z.. F..", desc:"Déplacement en ligne droite à l'avance F programmée."},
  {code:"G02", nom:"Interpolation circulaire horaire", cat:"DÉPLACEMENT", syntax:"G02 X.. Y.. I.. J.. F..", desc:"Arc de cercle sens horaire (vu depuis +Z). I/J = centre relatif au point de départ."},
  {code:"G03", nom:"Interpolation circulaire anti-horaire", cat:"DÉPLACEMENT", syntax:"G03 X.. Y.. I.. J.. F..", desc:"Arc de cercle sens anti-horaire (vu depuis +Z)."},
  {code:"G04", nom:"Temporisation", cat:"DÉPLACEMENT", syntax:"G04 X.. (sec)", desc:"Pause programmée en secondes — utile pour brise-copeau, dégagement."},
  {code:"G17/18/19", nom:"Plan de travail XY/XZ/YZ", cat:"DÉPLACEMENT", syntax:"G17 (XY) / G18 (XZ) / G19 (YZ)", desc:"Sélectionne le plan d'interpolation circulaire et de compensation de rayon."},
  {code:"G20/G21", nom:"Unités pouces / mm", cat:"DÉPLACEMENT", syntax:"G20 (inch) / G21 (mm)", desc:"Définit l'unité de programmation. Toujours vérifier avant de lancer."},
  {code:"G28", nom:"Retour point de référence", cat:"DÉPLACEMENT", syntax:"G28 G91 Z0", desc:"Retour automatique au point zéro machine — souvent en fin de programme."},
  {code:"G90/G91", nom:"Coordonnées absolues / relatives", cat:"DÉPLACEMENT", syntax:"G90 (absolu) / G91 (incrémental)", desc:"G90 = coordonnées par rapport à l'origine. G91 = par rapport au point précédent."},
  {code:"G94/G95", nom:"Avance par minute / par tour", cat:"DÉPLACEMENT", syntax:"G94 (mm/min) / G95 (mm/tr)", desc:"G94 = avance F en mm/min (fraisage). G95 = F en mm/tr (tournage, taraudage rigide)."},

  // ── ORIGINES & COMPENSATIONS ──
  {code:"G54-G59", nom:"Décalages d'origine pièce (PREF)", cat:"ORIGINES & COMP.", syntax:"G54 (origine 1) … G59 (origine 6)", desc:"Sélectionne le système de coordonnées pièce préréglé sur la machine."},
  {code:"G40", nom:"Annulation compensation rayon", cat:"ORIGINES & COMP.", syntax:"G40", desc:"Désactive la compensation de rayon d'outil (G41/G42)."},
  {code:"G41/G42", nom:"Compensation rayon outil G/D", cat:"ORIGINES & COMP.", syntax:"G41 D.. (gauche) / G42 D.. (droite)", desc:"Décale la trajectoire de la valeur du correcteur D, à gauche ou à droite du profil."},
  {code:"G43/G49", nom:"Correction longueur outil ON/OFF", cat:"ORIGINES & COMP.", syntax:"G43 H.. Z.. / G49", desc:"G43 applique le correcteur de longueur H. G49 l'annule."},

  // ── PERÇAGE / TARAUDAGE ──
  {code:"G73", nom:"Perçage débourrage rapide (peck)", cat:"PERÇAGE/TARAUD", syntax:"G73 Z.. R.. Q.. F..", desc:"Cycle de perçage par passes avec micro-retrait pour casser le copeau. Q = profondeur de passe."},
  {code:"G74", nom:"Taraudage à gauche", cat:"PERÇAGE/TARAUD", syntax:"G74 Z.. R.. F..", desc:"Cycle de taraudage filet gauche — broche tourne en sens inverse au fond."},
  {code:"G80", nom:"Annulation cycle fixe", cat:"PERÇAGE/TARAUD", syntax:"G80", desc:"Désactive tout cycle fixe de perçage/alésage en cours (G73-G89)."},
  {code:"G81", nom:"Perçage simple", cat:"PERÇAGE/TARAUD", syntax:"G81 Z.. R.. F..", desc:"Perçage en une passe continue jusqu'à la profondeur Z, retour rapide."},
  {code:"G82", nom:"Perçage avec temporisation", cat:"PERÇAGE/TARAUD", syntax:"G82 Z.. R.. P.. F..", desc:"Comme G81 + pause P (ms) en fond de trou — pour lamage/fond plat."},
  {code:"G83", nom:"Perçage débourrage profond", cat:"PERÇAGE/TARAUD", syntax:"G83 Z.. R.. Q.. F..", desc:"Cycle de perçage profond avec retour complet au point R entre chaque passe Q."},
  {code:"G84", nom:"Taraudage à droite", cat:"PERÇAGE/TARAUD", syntax:"G84 Z.. R.. F..", desc:"Cycle de taraudage filet droit — F en mm/tr = pas du filet (synchro broche)."},
  {code:"G98/G99", nom:"Retour plan initial / point R", cat:"PERÇAGE/TARAUD", syntax:"G98 (plan initial) / G99 (point R)", desc:"Définit le plan de retour entre chaque trou d'une série de perçages."},

  // ── ALÉSAGE ──
  {code:"G76", nom:"Alésage fin (fine boring)", cat:"ALÉSAGE", syntax:"G76 X.. Z.. P.. Q.. R.. F..", desc:"Cycle d'alésage de précision avec dégagement orienté — évite de marquer la paroi."},
  {code:"G85", nom:"Alésage — retour en avance", cat:"ALÉSAGE", syntax:"G85 Z.. R.. F..", desc:"Alésage avec entrée ET sortie à l'avance F — bon état de surface."},
  {code:"G86", nom:"Alésage avec arrêt broche", cat:"ALÉSAGE", syntax:"G86 Z.. R.. F..", desc:"Comme G81 mais arrête la broche en fond avant le retour rapide."},
  {code:"G87", nom:"Contre-alésage (back boring)", cat:"ALÉSAGE", syntax:"G87 X.. Y.. Z.. R.. Q.. F..", desc:"Alésage en retrait depuis le dessous de la pièce — outil orienté pour passer le trou."},
  {code:"G88/G89", nom:"Alésage avec pause (variantes)", cat:"ALÉSAGE", syntax:"G88 / G89 Z.. R.. P.. F..", desc:"Variantes G86/G85 avec temporisation P en fond de trou avant retour."},

  // ── TOURNAGE ──
  {code:"G70", nom:"Cycle de finition (tournage)", cat:"TOURNAGE", syntax:"G70 P.. Q..", desc:"Exécute la passe de finition sur le profil défini entre les blocs P et Q (après G71/G72)."},
  {code:"G71", nom:"Cycle d'ébauche longitudinal", cat:"TOURNAGE", syntax:"G71 U.. R.. P.. Q.. U.. W..", desc:"Ébauche par passes successives le long de l'axe Z. U = profondeur de passe, R = dégagement."},
  {code:"G72", nom:"Cycle d'ébauche transversal", cat:"TOURNAGE", syntax:"G72 W.. R.. P.. Q.. U.. W..", desc:"Ébauche par passes successives le long de l'axe X (dressage)."},
  {code:"G76", nom:"Cycle de filetage automatique", cat:"TOURNAGE", syntax:"G76 P.. Q.. R.. X.. Z.. P.. Q.. F..", desc:"Filetage multi-passes automatique — F = pas du filet en mm/tr."},
  {code:"G92", nom:"Cycle de filetage simple", cat:"TOURNAGE", syntax:"G92 X.. Z.. F..", desc:"Une passe de filetage par appel — répéter avec X décroissant pour chaque passe."},
  {code:"G96/G97", nom:"Vitesse de coupe constante ON/OFF", cat:"TOURNAGE", syntax:"G96 S.. (m/min) / G97 S.. (tr/min)", desc:"G96 ajuste N automatiquement pour garder Vc constante malgré la variation de Ø."},

  // ── AUXILIAIRES M ──
  {code:"M00", nom:"Arrêt programmé", cat:"AUXILIAIRES M", syntax:"M00", desc:"Arrête le programme — reprise par bouton START opérateur."},
  {code:"M01", nom:"Arrêt optionnel", cat:"AUXILIAIRES M", syntax:"M01", desc:"Comme M00 mais actif seulement si l'arrêt optionnel est activé sur le pupitre."},
  {code:"M03/M04/M05", nom:"Rotation broche / arrêt", cat:"AUXILIAIRES M", syntax:"M03 S.. (horaire) / M04 (anti-horaire) / M05 (arrêt)", desc:"Démarre ou arrête la rotation broche, avec vitesse S en tr/min."},
  {code:"M06", nom:"Changement d'outil", cat:"AUXILIAIRES M", syntax:"M06 T..", desc:"Lance le changement d'outil vers le numéro T spécifié."},
  {code:"M08/M09", nom:"Arrosage ON/OFF", cat:"AUXILIAIRES M", syntax:"M08 (ON) / M09 (OFF)", desc:"Active ou coupe l'arrosage / lubrification."},
  {code:"M30", nom:"Fin de programme", cat:"AUXILIAIRES M", syntax:"M30", desc:"Fin de programme avec retour au début (rembobinage) et reset machine."},
];

// ── NAV ICON GCODE ────────────────────────────────────────────────────────────
function NavIconGcode({ active }) {
  const col = active ? "#ec4899" : "#555";
  return <svg width="20" height="20" viewBox="0 0 22 22" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect x="2" y="2" width="18" height="18" rx="2" fill="none" stroke={col} strokeWidth="1.3"/>
    <path d="M7 8 L4.5 11 L7 14" fill="none" stroke={col} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M15 8 L17.5 11 L15 14" fill="none" stroke={col} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
    <line x1="12.5" y1="6.5" x2="9.5" y2="15.5" stroke={col} strokeWidth="1.3" strokeLinecap="round"/>
  </svg>;
}

// ── GCODE TAB ─────────────────────────────────────────────────────────────────
function GCodeTab() {
  const accentColor = "#ec4899";
  const [cat, setCat] = useState("TOUS");
  const [search, setSearch] = useState("");

  const filtered = GCODE_DATA.filter(g => {
    const matchCat = cat==="TOUS" || g.cat===cat;
    const s = search.toLowerCase();
    const matchSearch = !s || g.code.toLowerCase().includes(s) || g.nom.toLowerCase().includes(s) || g.desc.toLowerCase().includes(s);
    return matchCat && matchSearch;
  });

  return (
    <div style={{padding:"0 16px 32px"}}>
      <div className="section-label" style={{paddingTop:20}}>RÉFÉRENTIEL CODES ISO</div>

      <input className="inp" placeholder="🔍 Ex: G84, taraudage, alésage..." value={search}
        onChange={e=>setSearch(e.target.value)}
        style={{marginBottom:10,borderColor:`${accentColor}55`}}
      />

      {/* Filtres catégorie */}
      <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:4,marginBottom:12}}>
        {["TOUS",...GCODE_CATS].map(c=>(
          <button key={c} onClick={()=>setCat(c)} style={{
            display:"flex",alignItems:"center",gap:5,
            padding:"6px 12px",borderRadius:0,cursor:"pointer",fontSize:11,fontWeight:700,letterSpacing:.5,
            background:cat===c?accentColor:"#1a1a1a",
            border:`1px solid ${cat===c?accentColor:"#2a2a2a"}`,
            color:cat===c?"#1a0010":"#666",transition:"all .1s",whiteSpace:"nowrap"
          }}>
            {c!=="TOUS" && <span style={{width:6,height:6,borderRadius:0,background:cat===c?"#1a0010":GCODE_CAT_COLORS[c],display:"inline-block"}}/>}
            {c}
          </button>
        ))}
      </div>

      {/* Liste */}
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        {filtered.map(g=>{
          const cc = GCODE_CAT_COLORS[g.cat] || accentColor;
          return (
          <div key={g.code+g.nom} style={{
            background:"#141414",border:"1px solid #2a2a2a",borderLeft:`3px solid ${cc}`,borderRadius:0,padding:"12px 14px"
          }}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",gap:10,marginBottom:4}}>
              <div>
                <div style={{fontFamily:"'Barlow Condensed'",fontSize:20,fontWeight:900,color:accentColor,letterSpacing:1}}>{g.code}</div>
                <div style={{fontSize:12,color:"#fff",fontWeight:700,marginTop:1}}>{g.nom}</div>
              </div>
              <div style={{display:"flex",alignItems:"center",gap:5,whiteSpace:"nowrap"}}>
                <span style={{width:6,height:6,borderRadius:0,background:cc,display:"inline-block"}}/>
                <span style={{fontSize:9,color:"#555",fontWeight:700,letterSpacing:1,textTransform:"uppercase"}}>{g.cat}</span>
              </div>
            </div>
            <div style={{background:"#0a0a0a",border:"1px solid #1e1e1e",borderRadius:0,padding:"6px 10px",marginBottom:6}}>
              <span style={{fontFamily:"'Share Tech Mono',monospace",fontSize:13,color:"#22c55e",letterSpacing:.5}}>{g.syntax}</span>
            </div>
            <div style={{fontSize:11,color:"#666",lineHeight:1.5}}>{g.desc}</div>
          </div>
          );
        })}
        {filtered.length===0 && (
          <div style={{padding:32,textAlign:"center",color:"#333",fontSize:13}}>Aucun résultat pour "{search}"</div>
        )}
      </div>
    </div>
  );
}

// ── MAGASIN TAB ───────────────────────────────────────────────────────────────
function MagasinTab() {
  const [machines, setMachines] = usePersist("machines2",[]);
  const [selMachine, setSelMachine] = useState(null);
  const [search, setSearch] = useState("");
  const [showAddMachine, setShowAddMachine] = useState(false);
  const [showAddOutil, setShowAddOutil] = useState(false);
  const [editOutil, setEditOutil] = useState(null);
  const [machineForm, setMachineForm] = useState({nom:"",type:"CNC 3 axes"});
  const [outilForm, setOutilForm] = useState({nom:"",type:"",diam:"",L:"",R:"",numD:"",numT:""});

  const machine = machines.find(m=>m.id===selMachine);
  const outils = (machine?.outils||[]).filter(o=>
    !search || o.nom.toLowerCase().includes(search.toLowerCase()) ||
    String(o.diam||"").includes(search) || String(o.numT||"").includes(search) || String(o.numD||"").includes(search)
  );

  function addMachine(){
    if(!machineForm.nom.trim()) return;
    const nm = [...machines,{id:Date.now(),nom:machineForm.nom,type:machineForm.type,outils:[]}];
    setMachines(nm);setSelMachine(nm[nm.length-1].id);setShowAddMachine(false);setMachineForm({nom:"",type:"CNC 3 axes"});
  }
  function delMachine(id){if(confirm("Supprimer cette machine ?")){ setMachines(machines.filter(m=>m.id!==id));if(selMachine===id)setSelMachine(null);}}
  function saveOutil(){
    if(!outilForm.nom.trim()) return;
    setMachines(machines.map(m=>{
      if(m.id!==selMachine) return m;
      if(editOutil) return {...m, outils:m.outils.map(o=>o.id===editOutil?{...o,...outilForm}:o)};
      return {...m, outils:[...(m.outils||[]),{...outilForm,id:Date.now()}]};
    }));
    setShowAddOutil(false);setEditOutil(null);setOutilForm({nom:"",type:"",diam:"",L:"",R:"",numD:"",numT:""});
  }
  function delOutil(id){setMachines(machines.map(m=>m.id!==selMachine?m:{...m,outils:m.outils.filter(o=>o.id!==id)}));}
  function startEdit(o){setOutilForm({nom:o.nom,type:o.type||"",diam:o.diam||"",L:o.L||"",R:o.R||"",numD:o.numD||"",numT:o.numT||""});setEditOutil(o.id);setShowAddOutil(true);}

  const totalOutils = machines.reduce((a,m)=>a+(m.outils?.length||0),0);

  return (
    <div style={{padding:"0 16px 32px"}}>
      {/* Machines pills */}
      <div className="section-label" style={{paddingTop:20}}>MACHINES</div>
      <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:8,alignItems:"center"}}>
        {machines.map(m=>(
          <div key={m.id} style={{display:"flex",gap:0,alignItems:"center",flexShrink:0}}>
            <div className={`machine-pill${selMachine===m.id?" active":""}`} onClick={()=>setSelMachine(m.id)}>{m.nom}</div>
            <button onClick={()=>delMachine(m.id)} style={{background:"none",border:"none",color:"#333",cursor:"pointer",fontSize:14,padding:"0 4px",lineHeight:1}}>✕</button>
          </div>
        ))}
        <div className="machine-pill" style={{borderStyle:"dashed"}} onClick={()=>setShowAddMachine(true)}>+ MACHINE</div>
      </div>

      {/* Stats */}
      <div className="section-label">STATISTIQUES</div>
      <div className="grid3" style={{marginBottom:16}}>
        {[{v:totalOutils,l:"OUTILS"},{v:machines.length,l:"MACHINES"},{v:machines.reduce((a,m)=>a+(m.outils?.filter(o=>o.rack).length||0),0),l:"RACKS"}].map(s=>(
          <div key={s.l} className="stat-card">
            <div style={{fontFamily:"'Barlow Condensed'",fontSize:36,fontWeight:900,color:C.red,lineHeight:1}}>{s.v}</div>
            <div style={{fontSize:10,color:"#444",fontWeight:700,letterSpacing:2,marginTop:4}}>{s.l}</div>
          </div>
        ))}
      </div>

      {machine && (
        <>
          <div className="section-label">OUTILS — {machine.nom}</div>
          <input className="inp" placeholder="🔍 Chercher nom, D, T, rack..." value={search} onChange={e=>setSearch(e.target.value)} style={{marginBottom:8}}/>
          <div style={{marginBottom:8}}>
            <button className="btn-ghost" style={{width:"100%",borderStyle:"dashed",fontSize:13,letterSpacing:2,padding:12}} onClick={()=>{setOutilForm({nom:"",type:"",D:"",L:"",R:"",rack:""});setEditOutil(null);setShowAddOutil(true);}}>
              + AJOUTER UN OUTIL
            </button>
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:6}}>
            {outils.map((o,i)=>{
              const dLabel = o.numD ? "D"+String(o.numD).replace(/\D/g,"").padStart(2,"0") : "D"+String(i+1).padStart(2,"0");
              const tLabel = o.numT ? "T"+String(o.numT).replace(/\D/g,"").padStart(2,"0") : "T"+String(i+1).padStart(2,"0");
              return (
                <div key={o.id} className="outil-row">
                  <div className="outil-badge">
                    <div className="d">{dLabel}</div>
                    <div className="t">{tLabel}</div>
                  </div>
                  <div style={{flex:1}}>
                    <div style={{fontFamily:"'Barlow Condensed'",fontSize:16,fontWeight:800,color:"#fff",letterSpacing:.5}}>{o.nom}</div>
                    <div style={{fontSize:11,color:"#555",fontWeight:600,marginTop:2}}>
                      {o.diam?`Ø${parseFloat(o.diam).toFixed(3)}`:""}{o.L?`   L=${parseFloat(o.L).toFixed(3)}mm`:""}{o.R?`   R=${parseFloat(o.R).toFixed(3)}`:""}
                    </div>
                  </div>
                  <div style={{display:"flex",gap:4}}>
                    <button className="btn-ghost-sm" onClick={()=>startEdit(o)}>✎</button>
                    <button className="btn-ghost-sm btn-danger-sm" onClick={()=>{if(confirm("Supprimer ?")) delOutil(o.id);}}>✕</button>
                  </div>
                </div>
              );
            })}
            {outils.length===0&&machine&&<div style={{padding:32,textAlign:"center",color:"#333",fontSize:13}}>Aucun outil enregistré</div>}
          </div>
        </>
      )}
      {!machine&&machines.length>0&&<div style={{padding:40,textAlign:"center",color:"#333"}}>Sélectionner une machine</div>}
      {machines.length===0&&<div style={{padding:40,textAlign:"center",color:"#333",fontSize:13}}>Ajouter une machine pour commencer</div>}

      {/* Modal machine */}
      {showAddMachine&&(
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-title">NOUVELLE MACHINE</div>
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              <div><div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>NOM *</div>
                <input className="inp" value={machineForm.nom} onChange={e=>setMachineForm(d=>({...d,nom:e.target.value}))} placeholder="ex: ARROW500"/></div>
              <div>
                <div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>TYPE</div>
                <DarkDropdown
                  value={machineForm.type}
                  onChange={v=>setMachineForm(d=>({...d,type:v||"CNC 3 axes"}))}
                  options={["CNC 3 axes","CNC 5 axes","Tour CNC","Centre d'usinage","Fraiseuse conventionnelle"]}
                  placeholder="— Type de machine —"
                />
              </div>
            </div>
            <div style={{display:"flex",gap:8,marginTop:20}}>
              <button className="btn-ghost" onClick={()=>setShowAddMachine(false)}>ANNULER</button>
              <button className="btn-main" style={{flex:1,marginTop:0}} onClick={addMachine}>SAUVEGARDER</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal outil */}
      {showAddOutil&&(
        <div className="modal-overlay">
          <div className="modal">
            <div className="modal-title">{editOutil?"MODIFIER OUTIL":"NOUVEL OUTIL"}</div>
            <div style={{display:"flex",flexDirection:"column",gap:12}}>
              <div><div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>NOM / RÉFÉRENCE *</div>
                <input className="inp" value={outilForm.nom} onChange={e=>setOutilForm(d=>({...d,nom:e.target.value}))} placeholder="ex: FRAISE 2T 10 Z4"/></div>
              <div>
                <div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>TYPE</div>
                <DarkDropdown
                  value={outilForm.type}
                  onChange={v=>setOutilForm(d=>({...d,type:v}))}
                  options={[
                    {group:true, label:"FRAISES"},
                    "Fraise carbure 2T","Fraise carbure 3T","Fraise carbure 4T","Fraise carbure 6T",
                    "Fraise HSS 2T","Fraise HSS 3T","Fraise HSS 4T",
                    "Fraise ball carbure","Fraise ball HSS",
                    "Fraise torique (bull nose)","Fraise conique","Fraise à chanfreiner 45°","Fraise à chanfreiner 60°",
                    "Fraise queue d'aronde","Fraise T-slot","Fraise de forme",
                    "Fraise ébauche (corncob)","Fraise HPC haute perf.","Fraise micrograin",
                    {group:true, label:"TOURTEAUX"},
                    "Tourteau à plaquettes","Tourteau surfaçage","Tourteau ébauche",
                    "Tourteau finition","Tourteau Copy Mill","Tourteau rainurage",
                    {group:true, label:"FORETS"},
                    "Foret HSS","Foret HSS-Co (Inox)","Foret carbure","Foret carbure TiAlN","Foret carbure TiN",
                    "Foret à centrer 60°","Foret à centrer 90°","Foret étagé",
                    "Foret indexable","Foret extra-long","Foret court (stub)",
                    "Foret à canon","Foret BTA/STS (profond)",
                    {group:true, label:"ALÉSAGE"},
                    "Alésoir machine HSS","Alésoir machine carbure","Alésoir réglable",
                    "Barre d'alésage ébauche","Barre d'alésage finition",
                    "Tête d'alésage micrométrique","Outil à aléser CNC",
                    {group:true, label:"TARAUDS"},
                    "Taraud machine HSS","Taraud machine HSS-Co","Taraud carbure",
                    "Taraud forming (sans copeau)","Taraud flottant CNC","Taraud à main",
                    {group:true, label:"TOURNAGE"},
                    "Plaquette CCMT","Plaquette DCMT","Plaquette VCMT",
                    "Plaquette TCMT","Plaquette RCMT (ronde)","Plaquette WNMG","Plaquette CNMG",
                    "Outil tronçonnage / gorge","Outil filetage tournage",
                    "Outil alésage intérieur tour","Outil copie / profil",
                    {group:true, label:"OUTILS SPÉCIAUX"},
                    "Fraise à lamer","Outil à rouler (burnishing)",
                    "Outil à graver","Fraise gravure V",
                    "Plaquette rainurage","Outil de brochage",
                    "Lame de scie circulaire","Outil de rodage",
                  ]}
                  placeholder="— Type d'outil —"
                />
              </div>

              {/* D et T indépendants */}
              <div className="grid2">
                <div>
                  <div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>N° CORRECTEUR D</div>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <div style={{fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:900,color:C.red,minWidth:20}}>D</div>
                    <input className="inp" type="number" value={outilForm.numD} onChange={e=>setOutilForm(d=>({...d,numD:e.target.value}))} placeholder="1" min="1" max="999" step="1"/>
                  </div>
                </div>
                <div>
                  <div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>N° OUTIL T</div>
                  <div style={{display:"flex",alignItems:"center",gap:6}}>
                    <div style={{fontFamily:"'Barlow Condensed'",fontSize:18,fontWeight:900,color:C.red,minWidth:20}}>T</div>
                    <input className="inp" type="number" value={outilForm.numT} onChange={e=>setOutilForm(d=>({...d,numT:e.target.value}))} placeholder="5" min="1" max="999" step="1"/>
                  </div>
                </div>
              </div>

              <div className="grid2">
                <div><div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>Ø (mm)</div>
                  <input className="inp" type="number" value={outilForm.diam} onChange={e=>setOutilForm(d=>({...d,diam:e.target.value}))} placeholder="10.000" step="0.001"/></div>
                <div><div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>LONGUEUR (mm)</div>
                  <input className="inp" type="number" value={outilForm.L} onChange={e=>setOutilForm(d=>({...d,L:e.target.value}))} placeholder="110.562" step="0.001"/></div>
                <div><div style={{fontSize:11,color:"#555",fontWeight:700,letterSpacing:2,marginBottom:6}}>RAYON / JAUGE (mm)</div>
                  <input className="inp" type="number" value={outilForm.R} onChange={e=>setOutilForm(d=>({...d,R:e.target.value}))} placeholder="5.000" step="0.001"/></div>
              </div>
            </div>
            <div style={{display:"flex",gap:8,marginTop:20}}>
              <button className="btn-ghost" onClick={()=>{setShowAddOutil(false);setEditOutil(null);}}>ANNULER</button>
              <button className="btn-main" style={{flex:1,marginTop:0}} onClick={saveOutil}>SAUVEGARDER</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── APP ROOT ──────────────────────────────────────────────────────────────────
export default function App() {
  const [tab, setTab] = useState("wizard");
  return (
    <>
      <style>{CSS}</style>
      <div className="page">
        <TopBar tab={tab} setTab={setTab}/>
        {tab==="wizard"   && <WizardTab/>}
        {tab==="iso"      && <ISOTab/>}
        {tab==="taraud"   && <TaraudTab/>}
        {tab==="tournage" && <TournageTab/>}
        {tab==="gcode"    && <GCodeTab/>}
        {tab==="magasin"  && <MagasinTab/>}
      </div>
    </>
  );
}
