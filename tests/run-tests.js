const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
let pass=0,fail=0;
function ok(cond,name){if(cond){pass++;}else{fail++;console.log("FAIL:",name);}}
function read(p){return fs.readFileSync(path.join(root,p),"utf8");}
// Load i18n + data in sandbox
const sandbox={window:{}};
new Function("window",read("assets/i18n.js"))(sandbox.window);
new Function("window",read("assets/data.js"))(sandbox.window);
const I18N=sandbox.window.I18N,PROMPTS=sandbox.window.PROMPTS,CATS=sandbox.window.CATEGORIES,DIMS=sandbox.window.RATING_DIMS;
// i18n completeness
const langs=["zh-Hant","zh-Hans","en"];
const keys=Object.keys(I18N["zh-Hant"]);
ok(keys.length>=70,"i18n keys >=70 ("+keys.length+")");
langs.forEach(l=>{
  ok(JSON.stringify(Object.keys(I18N[l]).sort())===JSON.stringify(keys.slice().sort()),"i18n key parity "+l);
  keys.forEach(k=>{
    const v=I18N[l][k];
    ok(typeof v==="string"&&v.length>0||Array.isArray(v)&&v.length>0,"i18n non-empty "+l+"."+k);
  });
});
ok(I18N["zh-Hant"].checklist.length===6&&I18N.en.checklist.length===6,"checklist 6 items");
// Prompts structure
ok(PROMPTS.length===24,"24 prompts");
["p1","s1"].forEach(tr=>{
  const list=PROMPTS.filter(p=>p.track===tr);
  ok(list.length===12,tr+" 12 prompts");
  CATS.forEach(c=>ok(list.filter(p=>p.cat===c).length===2,tr+" cat "+c+" x2"));
});
const ids=new Set();
PROMPTS.forEach(p=>{
  ok(!ids.has(p.id),"unique id "+p.id);ids.add(p.id);
  langs.forEach(l=>{
    ok(p.q[l]&&p.q[l].length>5,"q "+p.id+" "+l);
    ok(p.hint[l]&&p.hint[l].length>5,"hint "+p.id+" "+l);
  });
});
ok(DIMS.length===5,"5 rating dims");
// No anxiety-selling / guarantee claims in UI text (disclaimer must exist)
ok(I18N["zh-Hant"].disclaimer.includes("唔保證取錄"),"disclaimer no guarantee zh");
ok(I18N.en.disclaimer.includes("does not guarantee"),"disclaimer no guarantee en");
ok(I18N["zh-Hant"].originalBadge.includes("唔係學校真題"),"original badge");
// Static files
const html=read("index.html"),app=read("assets/app.js"),css=read("assets/app.css");
["manifest.webmanifest","icon.svg","assets/app.css","assets/i18n.js","assets/data.js","assets/app.js"].forEach(f=>ok(html.includes(f),"index refs "+f));
ok(!/google-analytics|gtag|facebook\.net|hotjar|mixpanel/i.test(html+app),"no tracking");
ok(!/adsbygoogle|ad-slot|廣告位/.test(html+app+css),"no ads");
ok(app.includes("localStorage"),"localStorage only");
ok(!/fetch\(\s*["']https?:/.test(app),"no external fetch");
ok(app.includes("version.json"),"version check");
ok(app.includes("86400000"),"daily version check");
ok(app.includes("speechSynthesis"),"read aloud");
ok(app.includes("zh-HK"),"Cantonese TTS lang");
const version=JSON.parse(read("version.json"));
ok(version.version==="1.0.0","version.json 1.0.0");
ok(app.includes('"1.0.0"'),"app version matches");
const manifest=JSON.parse(read("manifest.webmanifest"));
ok(manifest.icons.length>=3,"manifest icons");
["icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon-180.png","icon.svg","LICENSE","README.md","README.zh-CN.md","README.en.md","docs/產品比較.md","sw.js"].forEach(f=>ok(fs.existsSync(path.join(root,f)),"exists "+f));
ok(read("LICENSE").includes("MIT License"),"MIT license");
ok(read("README.md").includes("冇廣告"),"README no ads");
ok(read("sw.js").includes("interview-practice-hk-v1.0.0"),"sw cache version");
// data-i18n keys all exist
const used=[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m=>m[1]);
used.forEach(k=>ok(keys.includes(k),"data-i18n key exists: "+k));
console.log(`\n${pass}/${pass+fail} tests passed`);
process.exit(fail?1:0);
