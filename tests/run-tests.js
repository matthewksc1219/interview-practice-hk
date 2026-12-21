const fs=require("fs"),path=require("path");
const root=path.join(__dirname,"..");
let pass=0,fail=0;
function ok(cond,name){if(cond){pass++;}else{fail++;console.log("FAIL:",name);}}
function read(p){return fs.readFileSync(path.join(root,p),"utf8");}
// Load i18n + data in sandbox
const sandbox={window:{}};
new Function("window",read("assets/i18n.js"))(sandbox.window);
new Function("window",read("assets/data.js"))(sandbox.window);
new Function("window",read("assets/scenes.js"))(sandbox.window);
const I18N=sandbox.window.I18N,PROMPTS=sandbox.window.PROMPTS,CATS=sandbox.window.CATEGORIES,DIMS=sandbox.window.RATING_DIMS;
// i18n completeness
const langs=["zh-Hant","zh-Hans","en"];
const keys=Object.keys(I18N["zh-Hant"]);
ok(keys.length>=140,"i18n keys >=140 ("+keys.length+")");
langs.forEach(l=>{
  ok(JSON.stringify(Object.keys(I18N[l]).sort())===JSON.stringify(keys.slice().sort()),"i18n key parity "+l);
  keys.forEach(k=>{
    const v=I18N[l][k];
    ok(typeof v==="string"&&v.length>0||Array.isArray(v)&&v.length>0,"i18n non-empty "+l+"."+k);
  });
});
ok(I18N["zh-Hant"].checklist.length===6&&I18N.en.checklist.length===6,"checklist 6 items");
// Prompts structure
ok(PROMPTS.length===64,"64 prompts");
ok(CATS.length===10,"10 categories");
["group","listen","sequence","parent"].forEach(c=>ok(CATS.includes(c),"new category "+c));
const EXPECTED={p1:{self:4,picture:4,daily:3,polite:3,interest:3,judge:3,group:3,listen:3,sequence:3,parent:3},
                s1:{self:4,picture:3,daily:3,polite:3,interest:3,judge:4,group:3,listen:3,sequence:3,parent:3}};
["p1","s1"].forEach(tr=>{
  const list=PROMPTS.filter(p=>p.track===tr);
  ok(list.length===32,tr+" 32 prompts");
  CATS.forEach(c=>ok(list.filter(p=>p.cat===c).length===EXPECTED[tr][c],tr+" cat "+c+" x"+EXPECTED[tr][c]));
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
ok(version.version==="1.1.0","version.json 1.1.0");
ok(app.includes('"1.1.0"'),"app version matches");
ok(html.includes("1.1.0"),"index version text 1.1.0");
langs.forEach(l=>ok(version.notes[l]&&version.notes[l].includes("64"),"version notes 64 "+l));
const manifest=JSON.parse(read("manifest.webmanifest"));
ok(manifest.icons.length>=3,"manifest icons");
["icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon-180.png","icon.svg","LICENSE","README.md","README.zh-CN.md","README.en.md","docs/產品比較.md","sw.js"].forEach(f=>ok(fs.existsSync(path.join(root,f)),"exists "+f));
ok(read("LICENSE").includes("MIT License"),"MIT license");
ok(read("README.md").includes("冇廣告"),"README no ads");
ok(read("sw.js").includes("interview-practice-hk-v1.1.0"),"sw cache version");
ok(read("sw.js").includes("assets/scenes.js"),"sw caches scenes.js");
// data-i18n keys all exist
const used=[...html.matchAll(/data-i18n="([^"]+)"/g)].map(m=>m[1]);
used.forEach(k=>ok(keys.includes(k),"data-i18n key exists: "+k));
// ---- v1.1.0: scenes, recording, mock, parent/listen wording ----
const SCENES=sandbox.window.SCENES;
ok(Object.keys(SCENES).length>=6,"at least 6 SVG scenes ("+Object.keys(SCENES).length+")");
["park","rain","library","city","classroom","birthday","market","station"].forEach(k=>{
  ok(typeof SCENES[k]==="string"&&SCENES[k].includes("<svg")&&SCENES[k].includes("viewBox"),"scene svg "+k);
  ok(!/href=|<image|url\(/.test(SCENES[k]),"scene no external ref "+k);
  langs.forEach(l=>ok(I18N[l]["scene_"+k],"scene label "+k+" "+l));
});
PROMPTS.filter(p=>p.cat==="picture"||p.cat==="sequence").forEach(p=>{
  ok(p.scene&&SCENES[p.scene],"picture/sequence prompt has scene "+p.id);
});
ok(!html.includes("sceneEmoji"),"emoji scene card replaced");
ok(html.includes('id="sceneSvg"')&&html.includes('role="img"'),"scene svg role=img in html");
ok(app.includes('setAttribute("aria-label"'),"scene aria-label set by app");
ok(html.includes("assets/scenes.js"),"index refs scenes.js");
// parent prompts clearly addressed to parents in all languages
PROMPTS.filter(p=>p.cat==="parent").forEach(p=>{
  ok(p.q["zh-Hant"].includes("家長答"),"parent prompt zh-Hant label "+p.id);
  ok(p.q["zh-Hans"].includes("家长答"),"parent prompt zh-Hans label "+p.id);
  ok(/parent/i.test(p.q.en),"parent prompt en label "+p.id);
});
langs.forEach(l=>{
  ok(I18N[l].who_parent&&I18N[l].who_child&&I18N[l].who_listen,"who-answers labels "+l);
  ok(I18N[l].cat_parent&&I18N[l].cat_group&&I18N[l].cat_listen&&I18N[l].cat_sequence&&I18N[l].cat_mock,"new cat labels "+l);
});
// listen prompts explain parent reads / child does
PROMPTS.filter(p=>p.cat==="listen").forEach(p=>{
  ok(p.q["zh-Hant"].includes("家長讀"),"listen prompt parent-reads "+p.id);
  ok(/Parent reads/.test(p.q.en),"listen prompt en parent-reads "+p.id);
});
// recording: MediaRecorder + getUserMedia + IndexedDB, no upload, export excludes audio
ok(app.includes("MediaRecorder"),"MediaRecorder used");
ok(app.includes("getUserMedia"),"getUserMedia used");
ok(app.includes("indexedDB"),"IndexedDB used for recordings");
ok(app.includes("recordingsIncluded:false"),"export excludes recordings flag");
ok(app.includes("delete c.recordingId"),"export strips recording ids");
ok(app.includes("recUnsupported")&&app.includes("recDenied"),"recording fallback messages wired");
langs.forEach(l=>{
  ok(I18N[l].recUnsupported&&I18N[l].recDenied&&I18N[l].recSub,"recording i18n "+l);
  ok(I18N[l].privacy.includes("IndexedDB"),"privacy mentions IndexedDB "+l);
});
ok(html.includes('id="recStartBtn"')&&html.includes('id="recPlayer"')&&html.includes('id="recDeleteBtn"'),"recording UI present");
ok(!/fetch\([^)]*record|XMLHttpRequest/.test(app),"no recording upload path");
// mock flow
ok(html.includes('id="mockStartBtn"')&&html.includes('id="restOverlay"')&&html.includes('id="mockFarewell"'),"mock UI present");
ok(app.includes('MOCK_CATS=["polite","self","picture","daily","interest","judge"]'),"mock order polite>self>picture>daily>interest>judge");
ok(app.includes('cat:"mock"')&&app.includes("promptIds"),"mock record shape");
ok(app.includes("mockAdvance"),"mock advance/skip logic");
langs.forEach(l=>ok(I18N[l].mockStart&&I18N[l].mockFarewell&&I18N[l].mockRest,"mock i18n "+l));
// old records compatibility: same localStorage keys as v1.0.0
["interviewPracticeHK.prefs.v1","interviewPracticeHK.records.v1","interviewPracticeHK.checklist.v1","interviewPracticeHK.update.v1"]
  .forEach(k=>ok(app.includes(k),"localStorage key preserved "+k));
console.log(`\n${pass}/${pass+fail} tests passed`);
process.exit(fail?1:0);
