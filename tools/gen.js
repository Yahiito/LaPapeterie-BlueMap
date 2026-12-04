// Génère le pack de ressources La Papeterie réservé à BlueMap.
// Usage : node BlueMap/LaPapeterie-BlueMap-Pack/tools/gen.js   (depuis le dossier « Minecraft Mods »)
// Les modèles produits sont des approximations en JSON (cubes) des blocs que BlueMap
// ne sait pas dessiner : modèles OBJ, BlockEntityRenderer, BakedModel calculés en Java.
const fs = require('fs'), path = require('path');

const ROOT = path.resolve(__dirname, '..', '..', '..');
const OUT = path.resolve(__dirname, '..');
const PACK = path.join(OUT, 'pack');
const B = p => path.join(ROOT, 'Bready', p, 'src/main/resources/assets');
const R = p => path.join(ROOT, p, 'src/main/resources/assets');
const ASSETS = {
  malisisdoors: B('LaPapeterie-MalisisDoors'), electricity: B('LaPapeterie-Electricity'),
  flenixroads: B('LaPapeterie-FlenixRoads'), architecturecraft: B('LaPapeterie-ArchitectureCraft'),
  cinematv: B('LaPapeterie-CinemaTV'), lapapeterie_vehicules: R('LaPapeterie-Vehicules'),
};

const written = [];
function write(rel, obj) {
  const f = path.join(PACK, rel);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, JSON.stringify(obj, null, 2) + '\n');
  written.push(rel);
}
const model = (ns, name, m) => write(`assets/${ns}/models/block/${name}.json`, m);
const blockstate = (ns, name, bs) => write(`assets/${ns}/blockstates/${name}.json`, bs);
const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const r2 = x => Math.round(x * 1000) / 1000;
const texExists = id => { const [ns, p] = id.split(':'); return ASSETS[ns] && fs.existsSync(path.join(ASSETS[ns], ns, 'textures', p + '.png')); };

// Rotation « y » d'un modèle dessiné face au sud (repère de MalisisDoors) : AABBUtils.getRotationCount.
const Y_SOUTH = { south: 0, west: 90, north: 180, east: 270 };
const HORIZ = ['north', 'south', 'east', 'west'];

// ---------------------------------------------------------------- OBJ -> cubes
// Chaque morceau connexe d'un groupe OBJ devient un cube (sa boîte englobante) ; chaque face du
// cube reprend les UV de la plus grande face OBJ tournée dans cette direction.
function parseObj(file) {
  const v = [], vt = [], parts = [];
  let group = 'default', mtl = null, mtlFile = null;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const p = line.trim().split(/\s+/);
    if (p[0] === 'v') v.push(p.slice(1, 4).map(Number));
    else if (p[0] === 'vt') vt.push(p.slice(1, 3).map(Number));
    else if (p[0] === 'o' || p[0] === 'g') group = p.slice(1).join(' ');
    else if (p[0] === 'usemtl') mtl = p[1];
    else if (p[0] === 'mtllib') mtlFile = p[1];
    else if (p[0] === 'f') {
      const idx = p.slice(1).map(s => s.split('/').map(n => (n ? parseInt(n, 10) : 0)));
      parts.push({ group, mtl, vs: idx.map(i => (i[0] < 0 ? v.length + i[0] : i[0] - 1)), ts: idx.map(i => (i[1] < 0 ? vt.length + i[1] : i[1] - 1)) });
    }
  }
  const mtls = {};
  if (mtlFile && fs.existsSync(path.join(path.dirname(file), mtlFile))) {
    let cur = null;
    for (const line of fs.readFileSync(path.join(path.dirname(file), mtlFile), 'utf8').split(/\r?\n/)) {
      const p = line.trim().split(/\s+/);
      if (p[0] === 'newmtl') cur = p[1];
      if (p[0] === 'map_Kd' && cur) mtls[cur] = p[1];
    }
  }
  return { v, vt, faces: parts, mtls };
}

function objToElements(obj, { groups, texture, offset = [0, 0, 0], flipV = true }) {
  const faces = obj.faces.filter(f => !groups || groups.includes(f.group));
  // composantes connexes (sommets partagés), par groupe + matériau
  const parent = faces.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const byVert = new Map();
  faces.forEach((f, i) => f.vs.forEach(vi => {
    const p = obj.v[vi], key = f.group + '|' + f.mtl + '|' + p.map(x => x.toFixed(4)).join(',');
    if (byVert.has(key)) parent[find(i)] = find(byVert.get(key)); else byVert.set(key, i);
  }));
  const comps = new Map();
  faces.forEach((f, i) => { const r = find(i); if (!comps.has(r)) comps.set(r, []); comps.get(r).push(f); });

  const elements = [], textures = {};
  const texKey = mtl => {
    const t = (mtl && obj.mtls[mtl]) || texture;
    let k = Object.keys(textures).find(k => textures[k] === t);
    if (!k) { k = String(Object.keys(textures).length); textures[k] = t; }
    return '#' + k;
  };
  for (const comp of comps.values()) {
    const mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    const best = {};
    for (const f of comp) {
      const ps = f.vs.map(i => obj.v[i]);
      ps.forEach(p => p.forEach((x, k) => { mn[k] = Math.min(mn[k], x); mx[k] = Math.max(mx[k], x); }));
      // normale (Newell) et aire
      const n = [0, 0, 0];
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i], b = ps[(i + 1) % ps.length];
        n[0] += (a[1] - b[1]) * (a[2] + b[2]); n[1] += (a[2] - b[2]) * (a[0] + b[0]); n[2] += (a[0] - b[0]) * (a[1] + b[1]);
      }
      const area = Math.hypot(...n) / 2;
      if (area < 1e-6 || f.ts.some(t => t < 0 || !obj.vt[t])) continue;
      const ax = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      const dir = [['west', 'east'], ['down', 'up'], ['north', 'south']][ax][n[ax] > 0 ? 1 : 0];
      if (!best[dir] || best[dir].area < area) best[dir] = { area, f };
    }
    if (!Object.keys(best).length) continue;
    const from = mn.map((x, k) => r2(x * 16 + offset[k])), to = mx.map((x, k) => r2(x * 16 + offset[k]));
    const jf = {};
    for (const [dir, { f }] of Object.entries(best)) {
      const us = f.ts.map(t => obj.vt[t][0] * 16), vs = f.ts.map(t => (flipV ? 1 - obj.vt[t][1] : obj.vt[t][1]) * 16);
      jf[dir] = { uv: [r2(Math.min(...us)), r2(Math.min(...vs)), r2(Math.max(...us)), r2(Math.max(...vs))], texture: texKey(f.mtl) };
    }
    // face manquante (pièce plate vue de dos) : on recopie la face opposée
    const opp = { north: 'south', south: 'north', east: 'west', west: 'east', up: 'down', down: 'up' };
    for (const d of Object.keys(opp)) if (!jf[d] && jf[opp[d]]) jf[d] = { ...jf[opp[d]] };
    elements.push({ from, to, faces: jf });
  }
  textures.particle = textures['0'];
  return { textures, elements };
}

const report = {}; // mod -> [{ block, reason, solution }]
const note = (mod, block, reason, solution) => (report[mod] ??= []).push({ block, reason, solution });

// ---------------------------------------------------------------- MalisisDoors
{
  const ns = 'malisisdoors', A = path.join(ASSETS[ns], ns);
  const objDir = path.join(A, 'obj');
  const states = fs.readdirSync(path.join(A, 'blockstates')).map(f => f.replace('.json', ''));
  const woods = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'bamboo', 'crimson', 'warped'];
  const DW = 0.1875 * 16;

  // Portes (MDoorBlock) : moitié basse = groupe « bottom », moitié haute = groupe « top »
  const doorObj = { custom_door: null };
  for (const s of states) {
    if (s.endsWith('_door') && !s.startsWith('big_door') && !['carriage_door', 'medieval_door', 'garage_door', 'hitech_door'].includes(s))
      doorObj[s] = s;
    if (s.startsWith('curtain_')) doorObj[s] = 'curtain';
  }
  doorObj.vertical_hatch = 'vertical_hatch';
  for (const [s, o] of Object.entries(doorObj)) {
    if (s === 'custom_door') {
      model(ns, 'bluemap_custom_door_lower', { parent: 'minecraft:block/door_bottom_left', textures: { bottom: 'minecraft:block/oak_planks', top: 'minecraft:block/oak_planks' } });
      model(ns, 'bluemap_custom_door_upper', { parent: 'minecraft:block/door_top_left', textures: { bottom: 'minecraft:block/oak_planks', top: 'minecraft:block/oak_planks' } });
      // les portes vanilla (door_*_left) sont dessinées pour facing=east
      const v = {};
      for (const f of HORIZ) for (const h of ['lower', 'upper'])
        v[`facing=${f},half=${h}`] = { model: `${ns}:block/bluemap_custom_door_${h}`, y: { east: 0, south: 90, west: 180, north: 270 }[f] || undefined };
      blockstate(ns, s, { variants: v });
      note('MalisisDoors', s, 'porte animée (BlockEntityRenderer), modèle JSON vide', 'porte vanilla en planches de chêne (le camouflage est stocké dans le bloc-entité)');
      continue;
    }
    const file = path.join(objDir, o + '.obj');
    const obj = parseObj(file);
    const tex = s.startsWith('curtain_') ? `${ns}:block/curtain_3d/${s.slice(8)}` : `${ns}:block/${o === 'hitechdoor' ? 'hitechdoor' : o}`;
    const groups = [...new Set(obj.faces.map(f => f.group))];
    const split = groups.includes('bottom') && groups.includes('top');
    for (const h of ['lower', 'upper']) {
      let m;
      if (split) m = objToElements(obj, { groups: [h === 'lower' ? 'bottom' : 'top'], texture: tex, offset: [0, h === 'upper' ? -16 : 0, 0] });
      else if (h === 'lower') m = objToElements(obj, { texture: tex });
      else m = { textures: { particle: tex }, elements: [] };
      if (!split && h === 'lower') m.elements.forEach(e => e.to[1] = Math.min(e.to[1], 32));
      model(ns, `bluemap_${s}_${h}`, { textures: m.textures, elements: m.elements });
    }
    const v = {};
    for (const f of HORIZ) for (const h of ['lower', 'upper']) v[`facing=${f},half=${h}`] = { model: `${ns}:block/bluemap_${s}_${h}`, ...(Y_SOUTH[f] ? { y: Y_SOUTH[f] } : {}) };
    blockstate(ns, s, { variants: v });
    note('MalisisDoors', s, `modèle OBJ (${o}.obj) dessiné par un BlockEntityRenderer`, 'cubes tirés du modèle OBJ, porte fermée');
  }

  // Trappes (TrapDoorBlock)
  const traps = { iron_trapdoor: 'minecraft:block/iron_trapdoor', sliding_trapdoor: `${ns}:block/sliding_trapdoor` };
  woods.forEach(w => (traps[w + '_trapdoor'] = `minecraft:block/${w}_trapdoor`));
  for (const [s, tex] of Object.entries(traps)) {
    for (const t of ['bottom', 'top', 'open']) model(ns, `bluemap_${s}_${t}`, { parent: `minecraft:block/template_trapdoor_${t}`, textures: { texture: tex } });
    const v = {};
    const yr = { north: 0, east: 90, south: 180, west: 270 };
    for (const f of HORIZ) for (const half of ['bottom', 'top']) {
      v[`facing=${f},half=${half},open=false`] = { model: `${ns}:block/bluemap_${s}_${half}`, ...(yr[f] ? { y: yr[f] } : {}) };
      v[`facing=${f},half=${half},open=true`] = { model: `${ns}:block/bluemap_${s}_open`, ...(yr[f] ? { y: yr[f] } : {}) };
    }
    blockstate(ns, s, { variants: v });
    note('MalisisDoors', s, 'trappe animée (BlockEntityRenderer), modèle JSON vide', 'trappe vanilla (gabarit template_trapdoor)');
  }

  // Portillons (FenceGateBlock)
  const gates = { camo_fence_gate: `${ns}:block/camo_fencegate` };
  woods.forEach(w => (gates[w + '_fence_gate'] = `minecraft:block/${w}_planks`));
  for (const [s, tex] of Object.entries(gates)) {
    for (const t of ['', '_open', '_wall', '_wall_open']) model(ns, `bluemap_${s}${t}`, { parent: `minecraft:block/template_fence_gate${t}`, textures: { texture: tex } });
    const v = {};
    const yr = { south: 0, west: 90, north: 180, east: 270 };
    for (const f of HORIZ) for (const w of [false, true]) for (const o of [false, true])
      v[`facing=${f},in_wall=${w},open=${o}`] = { model: `${ns}:block/bluemap_${s}${w ? '_wall' : ''}${o ? '_open' : ''}`, uvlock: true, ...(yr[f] ? { y: yr[f] } : {}) };
    blockstate(ns, s, { variants: v });
    note('MalisisDoors', s, 'portillon animé (BlockEntityRenderer), modèle JSON vide', 'portillon vanilla (gabarit template_fence_gate)');
  }

  // Grandes portes : bloc principal + parties invisibles (multiblock_part)
  for (const s of states.filter(s => s.startsWith('big_door_') || s === 'carriage_door' || s === 'medieval_door')) {
    const is3 = s.endsWith('3x3');
    const [x0, x1, y1] = is3 ? [-16, 32, 48] : [0, 64, 80];
    const tex = `${ns}:block/${s}`;
    const edge = { uv: [0, 0, 1, 16], texture: '#0' };
    model(ns, `bluemap_${s}`, {
      textures: { 0: tex, particle: tex },
      elements: [{ from: [x0, 0, 16 - DW], to: [x1, y1, 16], faces: { north: { uv: [0, 0, 16, 16], texture: '#0' }, south: { uv: [16, 0, 0, 16], texture: '#0' }, east: edge, west: edge, up: { uv: [0, 0, 16, 1], texture: '#0' }, down: { uv: [0, 15, 16, 16], texture: '#0' } } }],
    });
    const v = {};
    for (const f of HORIZ) v[`facing=${f}`] = { model: `${ns}:block/bluemap_${s}`, ...(Y_SOUTH[f] ? { y: Y_SOUTH[f] } : {}) };
    blockstate(ns, s, { variants: v });
    note('MalisisDoors', s, `grande porte ${is3 ? '3x3' : '4x5'} (BlockEntityRenderer + parties invisibles)`, 'un seul panneau texturé couvrant toute la porte, posé sur le bloc principal');
  }

  // Porte high-tech : 3 blocs de large, modèle OBJ
  {
    const m = objToElements(parseObj(path.join(objDir, 'hitechdoor.obj')), { texture: `${ns}:block/hitechdoor` });
    model(ns, 'bluemap_hitech_door', m);
    const v = {};
    for (const f of HORIZ) v[`facing=${f}`] = { model: `${ns}:block/bluemap_hitech_door`, ...(Y_SOUTH[f] ? { y: Y_SOUTH[f] } : {}) };
    blockstate(ns, 'hitech_door', { variants: v });
    note('MalisisDoors', 'hitech_door', 'modèle OBJ (hitechdoor.obj), multibloc 3x2', 'cubes tirés du modèle OBJ, porte fermée');
  }
  // Trappe rouillée : 2x2, modèle OBJ décalé d'un bloc (région x -1..1)
  {
    const m = objToElements(parseObj(path.join(objDir, 'rusty_hatch.obj')), { texture: `${ns}:block/rusty_hatch`, offset: [-16, 0, 0] });
    model(ns, 'bluemap_rusty_hatch', m);
    const v = {};
    for (const f of HORIZ) for (const t of [false, true]) v[`facing=${f},top=${t}`] = { model: `${ns}:block/bluemap_rusty_hatch`, ...(Y_SOUTH[f] ? { y: Y_SOUTH[f] } : {}) };
    blockstate(ns, 'rusty_hatch', { variants: v });
    note('MalisisDoors', 'rusty_hatch', 'modèle OBJ (rusty_hatch.obj), multibloc 2x2', 'cubes tirés du modèle OBJ, trappe fermée');
  }
  // Porte de garage : un panneau centré par bloc
  {
    const tex = `${ns}:block/garage_door`;
    model(ns, 'bluemap_garage_door', { textures: { 0: tex, particle: tex }, elements: [{ from: [0, 0, 8 - DW / 2], to: [16, 16, 8 + DW / 2], faces: { north: { uv: [0, 0, 16, 16], texture: '#0' }, south: { uv: [0, 0, 16, 16], texture: '#0' }, east: { uv: [0, 0, 3, 16], texture: '#0' }, west: { uv: [0, 0, 3, 16], texture: '#0' }, up: { uv: [0, 0, 16, 3], texture: '#0' }, down: { uv: [0, 0, 16, 3], texture: '#0' } } }] });
    const v = {};
    for (const f of HORIZ) v[`facing=${f}`] = { model: `${ns}:block/bluemap_garage_door`, ...(Y_SOUTH[f] ? { y: Y_SOUTH[f] } : {}) };
    blockstate(ns, 'garage_door', { variants: v });
    note('MalisisDoors', 'garage_door', 'panneaux animés (BlockEntityRenderer)', 'un panneau centré par bloc, porte fermée');
  }
  // Échelle rouillée
  {
    model(ns, 'bluemap_rusty_ladder', { parent: 'minecraft:block/ladder', textures: { texture: `${ns}:block/rusty_hatch_handle`, particle: `${ns}:block/rusty_hatch_handle` } });
    const v = {}, yr = { north: 0, east: 90, south: 180, west: 270 };
    for (const f of HORIZ) v[`facing=${f}`] = { model: `${ns}:block/bluemap_rusty_ladder`, ...(yr[f] ? { y: yr[f] } : {}) };
    blockstate(ns, 'rusty_ladder', { variants: v });
    note('MalisisDoors', 'rusty_ladder', 'échelle dessinée par un BlockEntityRenderer', 'échelle vanilla (gabarit ladder) avec la texture rouillée');
  }
  note('MalisisDoors', 'multiblock_part', 'partie invisible d’un multibloc (voulu)', 'aucune : le bloc principal dessine toute la porte');
  note('MalisisDoors', 'forcefield', 'champ de force dessiné par un BlockEntityRenderer (translucide, animé)', 'non traité : invisible sur la carte, comme en jeu quand il est coupé');
}

// ---------------------------------------------------------------- Electricity (modèles OBJ Forge)
{
  const ns = 'electricity', A = path.join(ASSETS[ns], ns);
  for (const s of ['battery', 'electric_furnace', 'fuel_generator_200v', 'fuel_generator_50v', 'solar_panel']) {
    const orig = readJson(path.join(A, 'models/block', s + '.json'));
    const m = objToElements(parseObj(path.join(A, 'models/block/obj', s + '.obj')), { texture: orig.textures.particle, flipV: !!orig.flip_v });
    m.textures.particle = orig.textures.particle;
    model(ns, s, { parent: 'minecraft:block/block', ...m });
    note('Electricity', s, 'modèle OBJ (loader forge:obj)', 'même chemin de modèle, remplacé par des cubes tirés du modèle OBJ');
  }
}

// ---------------------------------------------------------------- FlenixRoads (SurfaceModel en Java)
{
  const ns = 'flenixroads', A = path.join(ASSETS[ns], ns);
  const src = fs.readFileSync(path.join(ROOT, 'Bready/LaPapeterie-FlenixRoads/src/main/java/co/uk/silvania/roads/FlenixRoads.java'), 'utf8');
  const paints = {};
  for (const m of src.matchAll(/paint\("([a-z0-9_]+)", PaintBlock\.Kind\.(\w+), "([a-z0-9]+)"\)/g)) paints[m[1]] = { kind: m[2], tex: m[3] };
  for (const m of src.matchAll(/paint\("icon_letters_" \+ s, PaintBlock\.Kind\.(\w+), "iconletters" \+ s\)/g))
    for (const f of fs.readdirSync(path.join(A, 'blockstates'))) if (f.startsWith('icon_letters_')) { const s = f.slice(13, -5); paints['icon_letters_' + s] = { kind: m[1], tex: 'iconletters' + s }; }
  let surfaces = 0;
  for (const f of fs.readdirSync(path.join(A, 'blockstates'))) {
    const s = f.replace('.json', '');
    if (paints[s]) {
      const { tex } = paints[s];
      const v = {};
      for (let meta = 0; meta < 16; meta++) {
        let t = `${ns}:block/${tex}_${meta}`;
        if (!texExists(t)) t = `${ns}:block/${tex}_0`;
        model(ns, `bluemap/${s}_${meta}`, { textures: { 0: t, particle: t }, elements: [{ from: [0, 0, 0], to: [16, 0.1, 16], faces: { up: { uv: [0, 0, 16, 16], texture: '#0' } } }] });
        v[`meta=${meta}`] = { model: `${ns}:block/bluemap/${s}_${meta}` };
      }
      blockstate(ns, s, { variants: v });
      note('FlenixRoads', s, 'bloc invisible : la peinture est dessinée par la route en dessous (SurfaceModel)', 'décalque posé au sol du bloc (texture selon meta, sans le choix automatique selon les voisins)');
      continue;
    }
    const orig = readJson(path.join(A, 'models/block', s + '.json'));
    if (orig.parent || orig.elements) continue; // street_block_* : blocs pleins déjà en JSON
    const tex = orig.textures.particle;
    const grass = s === 'sidewalk_grass';
    const v = {};
    for (let h = 0; h < 16; h++) {
      const top = h + 1;
      const side = { uv: [0, 16 - top, 16, 16], texture: '#side' };
      model(ns, `bluemap/${s}_${h}`, {
        textures: grass ? { top: 'minecraft:block/grass_block_top', side: 'minecraft:block/dirt', bottom: 'minecraft:block/dirt', particle: 'minecraft:block/dirt' } : { top: tex, side: tex, bottom: tex, particle: tex },
        elements: [{ from: [0, 0, 0], to: [16, top, 16], faces: {
          up: { uv: [0, 0, 16, 16], texture: '#top', ...(top === 16 ? { cullface: 'up' } : {}), ...(grass ? { tintindex: 0 } : {}) },
          down: { uv: [0, 0, 16, 16], texture: '#bottom', cullface: 'down' },
          north: { ...side, cullface: 'north' }, south: { ...side, cullface: 'south' }, east: { ...side, cullface: 'east' }, west: { ...side, cullface: 'west' } } }],
      });
      v[`height=${h}`] = { model: `${ns}:block/bluemap/${s}_${h}` };
    }
    blockstate(ns, s, { variants: v });
    surfaces++;
  }
  write(`assets/${ns}/blockColors.json`, { 'flenixroads:sidewalk_grass': '@grass' });
  note('FlenixRoads', `routes, trottoirs et surfaces mc_* (${surfaces} blocs)`, 'modèle calculé en Java (SurfaceModel : hauteur, pentes, peinture, bordures)', 'dalle de la bonne hauteur (height 0 à 15) avec la texture du bloc ; pas de pente ni de bordure');
}

// ---------------------------------------------------------------- ArchitectureCraft
{
  const ns = 'architecturecraft';
  model(ns, 'shape', { parent: 'minecraft:block/cube_all', textures: { all: 'minecraft:block/smooth_stone', particle: 'minecraft:block/oak_planks' } });
  note('ArchitectureCraft', 'shape', 'BakedModel calculé en Java ; forme et matériau stockés dans le bloc-entité (absents de l’état du bloc)', 'bloc plein en pierre lisse (BlueMap ne peut pas lire la forme ni le matériau)');
  const w = 'architecturecraft:block/sawbench-wood', mt = 'architecturecraft:block/sawbench-metal';
  const cube = (from, to, t) => ({ from, to, faces: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(d => [d, { texture: t }])) });
  model(ns, 'sawbench', {
    textures: { wood: w, metal: mt, particle: w },
    elements: [cube([0, 10, 0], [16, 12, 16], '#wood'), cube([1, 0, 1], [3, 10, 3], '#wood'), cube([13, 0, 1], [15, 10, 3], '#wood'), cube([1, 0, 13], [3, 10, 15], '#wood'), cube([13, 0, 13], [15, 10, 15], '#wood'), cube([7.5, 12, 3], [8.5, 15, 13], '#metal')],
  });
  note('ArchitectureCraft', 'sawbench', 'BakedModel Java (SawbenchModel, modèle .smeg)', 'table et lame simplifiées (le blockstate du mod reste utilisé)');
}

// ---------------------------------------------------------------- CinemaTV
{
  const ns = 'cinematv';
  const g = 'minecraft:block/glass';
  model(ns, 'drink_glass', { textures: { 0: g, particle: g }, elements: [{ from: [6.5, 0, 6.5], to: [9.5, 5, 9.5], faces: Object.fromEntries(['north', 'south', 'east', 'west', 'up', 'down'].map(d => [d, { uv: [5, 5, 11, 11], texture: '#0' }])) }] });
  note('CinemaTV', 'drink_glass', 'verre dessiné par un BlockEntityRenderer (modèle JSON vide)', 'petit verre simplifié');
  note('CinemaTV', 'screen, video_screen', 'image ou vidéo dessinée par un BlockEntityRenderer', 'aucune : le cadre (JSON) s’affiche déjà, le contenu ne peut pas l’être');
}

// ---------------------------------------------------------------- Véhicules
{
  const ns = 'lapapeterie_vehicules';
  model(ns, 'totem_prix', { parent: 'minecraft:block/cube_bottom_top', textures: { side: 'minecraft:block/gray_concrete', top: 'minecraft:block/orange_concrete', bottom: 'minecraft:block/gray_concrete', particle: 'minecraft:block/gray_concrete' } });
  model(ns, 'bluemap_totem_part', { parent: 'minecraft:block/cube_all', textures: { all: 'minecraft:block/gray_concrete' } });
  model(ns, 'bluemap_empty', { textures: { particle: 'minecraft:block/gray_concrete' } });
  // partie_structure sert au totem (jusqu'à 4x16) et à la pompe (1x2, déjà dessinée sur 2 blocs par son modèle) :
  // la case px=0,py=1 reste vide pour ne pas recouvrir la pompe.
  blockstate(ns, 'partie_structure', { multipart: [{ when: { OR: [{ px: '1|2|3' }, { py: '0|2|3|4|5|6|7|8|9|10|11|12|13|14|15' }] }, apply: { model: `${ns}:block/bluemap_totem_part` } }] });
  note('Véhicules', 'totem_prix', 'totem dessiné par un BlockEntityRenderer (taille réglable, prix en direct)', 'bloc gris plein (sans le texte ni les prix)');
  note('Véhicules', 'partie_structure', 'partie invisible des multiblocs (totem, pompe)', 'bloc gris plein pour le totem ; la case au-dessus du bloc principal reste vide (pompe)');
}

// Hors d'atteinte d'un pack de ressources
note('MTR (addon + Minecraft Transit Railway)', 'rails, caténaires, trains', 'ce ne sont pas des blocs : MTR les dessine lui-même entre les nœuds', 'impossible avec un pack de ressources (seuls les nœuds de rail et les blocs de gare, déjà en JSON, apparaissent)');
note('MTR', 'ecran_departs, ecran_arrivees', 'texte des horaires dessiné par un BlockEntityRenderer', 'aucune : le boîtier (JSON) s’affiche déjà');
note('Économie', 'frigo, etagere, caisse…', 'seuls les articles posés dessus sont dessinés par un BlockEntityRenderer', 'aucune : les meubles sont en JSON (le haut du frigo est vide exprès, le bas fait 2 blocs)');

// ---------------------------------------------------------------- pack.mcmeta + rapport
write('pack.mcmeta', { pack: { pack_format: 15, description: 'La Papeterie - modèles simplifiés pour BlueMap (64x64)' } });
fs.writeFileSync(path.join(OUT, 'blocs.json'), JSON.stringify(report, null, 1) + '\n');
let md = '# Blocs que BlueMap ne peut pas dessiner seul\n\nFichier généré par `tools/gen.js`. Pour chaque bloc : pourquoi BlueMap ne le voit pas, et ce que fait le pack.\n';
for (const [mod, list] of Object.entries(report)) {
  md += `\n## ${mod}\n\n| Bloc | Raison | Dans le pack |\n|---|---|---|\n`;
  for (const n of list) md += `| \`${n.block}\` | ${n.reason} | ${n.solution} |\n`;
}
fs.writeFileSync(path.join(OUT, 'BLOCS.md'), md);
console.log(`${written.length} fichiers écrits dans ${PACK}`);
