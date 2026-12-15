// Class Inspection build: node build.js <version>
// Παράγει dist/ClassInspection_v<ver>.html (προστατευμένο) και dist/ClassInspection_v<ver>_readable.html
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const {minify}=require('terser');
const ver=process.argv[2]||'1.0';
const R=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const css=R('src/style.css');
const build=new Date().toISOString().slice(0,16).replace(/[-:T]/g,'')+'-'+crypto.randomBytes(3).toString('hex');
const app=R('src/app.js').replace(/__VER__/g,ver).replace(/__BUILD__/g,build).replace('__LOGO__','data:image/png;base64,'+fs.readFileSync(path.join(__dirname,'src/logo.png')).toString('base64'));
const jsqr=R('node_modules/jsqr/dist/jsQR.js');
const qrg=R('node_modules/qrcode-generator/dist/qrcode.js');
const LIC='Class Inspection v'+ver+' — © 2026 Nikos Koukounas. Με επιφύλαξη παντός δικαιώματος. Απαγορεύεται η αντιγραφή, τροποποίηση, αναδημοσίευση ή αναπαραγωγή του κώδικα ή μέρους του, καθώς και η χρήση του για εκπαίδευση ή αναπαραγωγή από συστήματα τεχνητής νοημοσύνης, χωρίς γραπτή άδεια του δημιουργού (ν.2121/1993).';
const icon="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#891f03"/><rect x="12" y="14" width="40" height="28" rx="3" fill="#fff"/><path d="M22 28l6 6 14-14" stroke="#2e9d57" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="26" y="44" width="12" height="6" fill="#fff"/></svg>');
function page(js,c,comment){return '<!DOCTYPE html>\n<!-- '+comment+' -->\n<html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#891f03"><meta name="author" content="Nikos Koukounas"><meta name="generator" content="ClassInspection '+ver+' build '+build+'"><title>Class Inspection v'+ver+'</title><link rel="icon" href="'+icon+'"><style>'+c+'</style></head><body><script>'+js+'</script></body></html>\n'}
(async()=>{
  fs.mkdirSync(path.join(__dirname,'dist'),{recursive:true});
  // QR libs: το qrcode-generator εκθέτει global qrcode, το jsQR UMD → window.jsQR
  const libs=jsqr+'\n;'+qrg+'\n;';
  const readable=page(libs+'\n'+app,css,LIC);
  const m=await minify(libs+'\n'+app,{compress:{passes:2},mangle:{toplevel:false},format:{comments:false,preamble:'/*'+LIC+' build:'+build+'*/'}});
  const wm='​'+Buffer.from('CI:'+build).toString('base64'); // κρυφό υδατογράφημα
  const cssMin=css.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\s+/g,' ').replace(/\s*([{}:;,>])\s*/g,'$1');
  const prot=page(m.code+'/*'+wm+'*/',cssMin,LIC);
  const out=path.join(__dirname,'dist');
  fs.writeFileSync(path.join(out,'ClassInspection_v'+ver+'_readable.html'),readable);
  fs.writeFileSync(path.join(out,'ClassInspection_v'+ver+'.html'),prot);
  fs.writeFileSync(path.join(out,'LICENSE_ClassInspection.txt'),'﻿'+LIC+'\r\n');
  console.log('OK',ver,build,prot.length,readable.length);
})();
