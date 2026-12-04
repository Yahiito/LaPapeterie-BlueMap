// Liste les blockstates dont le modèle JSON est vide pour BlueMap (pas d'éléments, loader, etc.)
const fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'..','..');
const mods=[...fs.readdirSync(root).filter(d=>d.startsWith('LaPapeterie-')).map(d=>path.join(root,d)),
  ...fs.readdirSync(path.join(root,'Bready')).filter(d=>d.startsWith('LaPapeterie-')).map(d=>path.join(root,'Bready',d))];
const out={};
for(const m of mods){const a=path.join(m,'src/main/resources/assets');if(!fs.existsSync(a))continue;
 for(const ns of fs.readdirSync(a)){const bs=path.join(a,ns,'blockstates');if(!fs.existsSync(bs))continue;
  for(const f of fs.readdirSync(bs)){let j;try{j=JSON.parse(fs.readFileSync(path.join(bs,f),'utf8'))}catch(e){continue}
   const models=new Set();const walk=o=>{if(Array.isArray(o))o.forEach(walk);else if(o&&typeof o=='object'){if(typeof o.model=='string')models.add(o.model);Object.values(o).forEach(walk)}};walk(j);
   const reasons=new Set();
   for(const mid of models){let id=mid.includes(':')?mid:'minecraft:'+mid;let depth=0,ok=false,reason='aucun élément';
    while(id&&depth++<10){const [n,p]=id.split(':');if(n==='minecraft'&&!id.includes('builtin')){ok=true;break}
     const fp=path.join(a,n,'models',p+'.json');if(!fs.existsSync(fp)){reason='modèle introuvable';break}
     const mj=JSON.parse(fs.readFileSync(fp,'utf8'));if(mj.loader){reason='loader '+mj.loader;break}
     if(mj.elements&&mj.elements.length){ok=true;break}if(mj.elements){reason='éléments vides';break}
     id=mj.parent?(mj.parent.includes(':')?mj.parent:'minecraft:'+mj.parent):null}
    if(!ok)reasons.add(reason)}
   if(reasons.size)(out[path.basename(m)]??=[]).push(ns+':'+f.replace('.json','')+' ('+[...reasons].join(', ')+')')}}}
if(process.argv[2]==='--json')console.log(JSON.stringify(out,null,1));else for(const[k,v]of Object.entries(out))console.log('## '+k+' ('+v.length+')\n  '+v.join('\n  '));
