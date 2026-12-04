// Vérifie le pack : JSON valides, modèles et textures trouvés.
// Usage : node BlueMap/LaPapeterie-BlueMap-Pack/tools/verify.js [liste-vanilla.txt]
// La liste vanilla (chemins assets/minecraft/... du jar client 1.20.1) sert à vérifier les textures minecraft:.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const PACK = path.resolve(__dirname, '..', 'pack');
const vanillaFile = process.argv[2] || path.join(__dirname, '.vanilla.txt');
const vanilla = fs.existsSync(vanillaFile) ? new Set(fs.readFileSync(vanillaFile, 'utf8').split(/\r?\n/)) : null;
const B = p => path.join(ROOT, 'Bready', p, 'src/main/resources/assets');
const MODS = { malisisdoors: B('LaPapeterie-MalisisDoors'), electricity: B('LaPapeterie-Electricity'), flenixroads: B('LaPapeterie-FlenixRoads'),
  architecturecraft: B('LaPapeterie-ArchitectureCraft'), cinematv: B('LaPapeterie-CinemaTV'), lapapeterie_vehicules: path.join(ROOT, 'LaPapeterie-Vehicules/src/main/resources/assets') };

const errors = [];
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : files.push(p); } })(PACK);
const json = {};
for (const f of files.filter(f => f.endsWith('.json') || f.endsWith('.mcmeta'))) {
  try { json[f] = JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { errors.push(`JSON invalide : ${f} (${e.message})`); }
}
const split = id => { id = id.includes(':') ? id : 'minecraft:' + id; return id.split(':'); };
function findModel(id) {
  const [ns, p] = split(id);
  const inPack = path.join(PACK, 'assets', ns, 'models', p + '.json');
  if (fs.existsSync(inPack)) return JSON.parse(fs.readFileSync(inPack, 'utf8'));
  if (ns === 'minecraft') return vanilla && !vanilla.has(`assets/minecraft/models/${p}.json`) ? null : {};
  const m = MODS[ns] && path.join(MODS[ns], ns, 'models', p + '.json');
  return m && fs.existsSync(m) ? JSON.parse(fs.readFileSync(m, 'utf8')) : null;
}
function textureOk(id) {
  const [ns, p] = split(id);
  if (fs.existsSync(path.join(PACK, 'assets', ns, 'textures', p + '.png'))) return true;
  if (ns === 'minecraft') return !vanilla || vanilla.has(`assets/minecraft/textures/${p}.png`);
  return !!MODS[ns] && fs.existsSync(path.join(MODS[ns], ns, 'textures', p + '.png'));
}
let states = 0, models = 0, textures = new Set();
for (const [f, j] of Object.entries(json)) {
  const rel = path.relative(PACK, f).replace(/\\/g, '/');
  if (rel.includes('/blockstates/')) {
    states++;
    const refs = [];
    const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === 'object') { if (typeof o.model === 'string') refs.push(o.model); Object.values(o).forEach(walk); } };
    walk(j);
    if (!refs.length) errors.push(`${rel} : aucun modèle`);
    for (const r of refs) if (!findModel(r)) errors.push(`${rel} : modèle introuvable ${r}`);
  } else if (rel.includes('/models/')) {
    models++;
    if (j.parent && !findModel(j.parent)) errors.push(`${rel} : parent introuvable ${j.parent}`);
    const tex = j.textures || {};
    for (const [k, t] of Object.entries(tex)) if (!t.startsWith('#')) { textures.add(t); if (!textureOk(t)) errors.push(`${rel} : texture introuvable ${k} = ${t}`); }
    for (const e of j.elements || []) {
      for (const [d, face] of Object.entries(e.faces || {})) {
        const key = face.texture && face.texture.replace('#', '');
        if (!key || !(key in tex)) errors.push(`${rel} : face ${d} -> variable de texture inconnue ${face.texture}`);
      }
      if (e.from.some((x, i) => x > e.to[i])) errors.push(`${rel} : élément inversé ${e.from} -> ${e.to}`);
    }
    if (!j.parent && !(j.elements || []).length && !rel.includes('bluemap_empty') && !/_upper\.json$/.test(rel)) errors.push(`${rel} : ni parent ni élément`);
  }
}
console.log(`${files.length} fichiers, ${states} blockstates, ${models} modèles, ${textures.size} textures distinctes${vanilla ? '' : ' (textures minecraft: non vérifiées)'}`);
if (errors.length) { console.log(errors.length + ' erreur(s) :\n' + errors.slice(0, 50).join('\n')); process.exit(1); }
console.log('OK : tous les JSON sont valides, tous les modèles et toutes les textures sont trouvés.');
