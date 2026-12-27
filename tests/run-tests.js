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
ok(keys.length>=240,"i18n keys >=240 ("+keys.length+")");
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
ok(version.version==="1.4.0","version.json 1.4.0");
ok(app.includes('"1.4.0"'),"app version matches");
ok(html.includes("1.4.0"),"index version text 1.4.0");
langs.forEach(l=>ok(version.notes[l]&&version.notes[l].includes("64"),"version notes 64 "+l));
const manifest=JSON.parse(read("manifest.webmanifest"));
ok(manifest.icons.length>=3,"manifest icons");
["icons/icon-192.png","icons/icon-512.png","icons/icon-maskable-512.png","icons/icon-180.png","icon.svg","LICENSE","README.md","README.zh-CN.md","README.en.md","docs/產品比較.md","sw.js"].forEach(f=>ok(fs.existsSync(path.join(root,f)),"exists "+f));
ok(read("LICENSE").includes("MIT License"),"MIT license");
ok(read("README.md").includes("冇廣告"),"README no ads");
ok(read("sw.js").includes("interview-practice-hk-v1.4.0"),"sw cache version");
ok(read("sw.js").includes("assets/logic.js"),"sw caches logic.js");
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

// ---- v1.2.0: Putonghua, suggestion, print cards, profiles ----
ok(html.includes('id="langPthBtn"')&&html.includes('id="pthNote"')&&html.includes('id="pthBadge"'),"putonghua UI present");
ok(app.includes('"pth"')&&app.includes('practiceLang==="pth"'),"pth practice lang wired");
ok(app.includes('"zh-CN"'),"putonghua TTS zh-CN");
ok(app.includes('["yue","pth","en"]'),"old yue/en practiceLang values stay valid");
const PTH=sandbox.window.PTH_ORAL;
ok(PTH&&Object.keys(PTH).length===16,"16 spoken-putonghua prompts (not all 64)");
Object.keys(PTH).forEach(id=>{
  ok(ids.has(id),"pth oral id exists "+id);
  ok(PTH[id].q&&PTH[id].q.length>5&&PTH[id].hint&&PTH[id].hint.length>5,"pth oral q+hint "+id);
});
langs.forEach(l=>{
  ok(I18N[l].langPth&&I18N[l].pthNote&&I18N[l].pthBadge&&I18N[l].pthOralBadge,"putonghua i18n "+l);
  ok(I18N[l].suggestTitle&&I18N[l].suggestStart&&I18N[l].suggestBody&&I18N[l].suggestNote,"suggestion i18n "+l);
  ok(I18N[l].profileTitle&&I18N[l].profileAdd&&I18N[l].profileDeleteConfirm&&I18N[l].profileDeleteConfirm2,"profile i18n "+l);
  ok(I18N[l].printCardsTitle&&I18N[l].printSet&&I18N[l].printCurrent&&I18N[l].printIncludeHint,"print i18n "+l);
  ok(I18N[l].clearConfirm.includes("{name}")&&I18N[l].clearConfirm.includes("{n}"),"clear scope named "+l);
});
ok(I18N["zh-Hant"].suggestNote.includes("唔係能力診斷"),"suggestion not a diagnosis zh");
ok(I18N.en.suggestNote.includes("not an ability diagnosis"),"suggestion not a diagnosis en");
ok(I18N["zh-Hant"].pthNote.includes("16")||I18N["zh-Hant"].pthNote.includes("部分"),"pth note honest about partial oral versions");
ok(app.includes("computeSuggestion")&&app.includes("weakest")&&app.includes("leastCat"),"suggestion logic weakest dim + least category");
ok(html.includes('id="suggestText"')&&html.includes('id="suggestGoBtn"'),"suggestion UI on home (simple mode visible)");
ok(!/suggest-box[^"]*advanced-only/.test(html),"suggestion not advanced-only");
// print cards
ok(html.includes('id="printArea"')&&html.includes('id="printSetBtn"')&&html.includes('id="printCurrentBtn"')&&html.includes('id="printHintChk"'),"print card controls present");
ok(html.includes('id="printBtn"'),"existing print rating sheet kept");
ok(css.includes("@media print")&&css.includes(".print-card")&&css.includes("page-break-after:always"),"print CSS one card per page");
ok(css.includes("body.printing-cards"),"print-cards body class isolates cards");
ok(app.includes("buildPrintCards")&&app.includes("printing-cards")&&app.includes("afterprint"),"print card generation wired");
ok(app.includes("printRatingBlank")&&app.includes("originalBadge"),"print card rating blanks + original badge");
// profiles + migration
ok(app.includes("interviewPracticeHK.profiles.v1"),"profiles localStorage key");
ok(app.includes('r.profileId="default"'),"old records migrate to default profile");
ok(app.includes("currentRecords"),"history/stats scoped to current profile");
ok(app.includes("profileId:prefs.activeProfileId"),"new records carry profileId");
ok(html.includes('id="profileChips"')&&html.includes('id="profileAddBtn"')&&html.includes('id="profileRenameBtn"')&&html.includes('id="profileDeleteBtn"'),"profile switch/add/rename/delete UI");
ok(app.includes("profileDeleteConfirm2"),"profile delete double confirm");
ok(app.includes("interview-practice-records-")&&app.includes("safeName"),"export filename carries nickname");
ok(I18N["zh-Hant"].profileSub.includes("暱稱")&&I18N["zh-Hant"].profileSub.includes("唔好填真名"),"nickname not real name guidance");
ok(I18N["zh-Hant"].checklistSharedNote.includes("共用"),"checklist shared across profiles stated");
ok(app.includes("checklist is shared"),"checklist sharing documented in code");

// ---- v1.3.0: parent custom prompts, English listen-and-repeat, name check docs ----
const LOGIC=require("../assets/logic.js");
ok(LOGIC.CUSTOM_MAX===100&&LOGIC.CUSTOM_TEXT_MAX===500,"custom limits 100 prompts / 500 chars");
// validateCustomPrompt: trad required, simplified/english optional, markup rejected
const goodCustom={track:"p1",cat:"self",q:{"zh-Hant":"你最鍾意邊個季節？"},hint:{"zh-Hant":"講季節同原因。"}};
const vGood=LOGIC.validateCustomPrompt(goodCustom,CATS);
ok(vGood&&vGood.custom===true&&vGood.q["zh-Hant"]&&!vGood.q.en,"custom trad-only valid, missing en kept missing");
ok(LOGIC.validateCustomPrompt({track:"p1",cat:"self",q:{en:"Hi?"},hint:{"zh-Hant":"提示"}},CATS)===null,"custom without trad question rejected");
ok(LOGIC.validateCustomPrompt({track:"p1",cat:"self",q:{"zh-Hant":"題目"},hint:{}},CATS)===null,"custom without trad hint rejected");
ok(LOGIC.validateCustomPrompt({track:"xx",cat:"self",q:{"zh-Hant":"題目"},hint:{"zh-Hant":"提示"}},CATS)===null,"custom bad track rejected");
ok(LOGIC.validateCustomPrompt({track:"p1",cat:"nope",q:{"zh-Hant":"題目"},hint:{"zh-Hant":"提示"}},CATS)===null,"custom bad category rejected");
ok(LOGIC.validateCustomPrompt({track:"p1",cat:"self",q:{"zh-Hant":"<script>alert(1)</script>"},hint:{"zh-Hant":"提示"}},CATS)===null,"custom script markup rejected");
ok(LOGIC.validateCustomPrompt({track:"p1",cat:"self",q:{"zh-Hant":"題".repeat(501)},hint:{"zh-Hant":"提示"}},CATS)===null,"custom overlong field rejected");
ok(LOGIC.validateCustomPrompt(null,CATS)===null&&LOGIC.validateCustomPrompt([],CATS)===null,"custom non-object rejected");
const vFull=LOGIC.validateCustomPrompt({id:"custom-abc-123",track:"s1",cat:"daily",
  q:{"zh-Hant":"題目","zh-Hans":"题目",en:"Question?"},hint:{"zh-Hant":"提示","zh-Hans":"提示",en:"Hint"}},CATS);
ok(vFull&&vFull.id==="custom-abc-123"&&vFull.q.en==="Question?","custom full trilingual valid, id kept");
ok(LOGIC.validateCustomPrompt({id:"evil id!",track:"s1",cat:"daily",q:{"zh-Hant":"題目"},hint:{"zh-Hant":"提示"}},CATS).id===undefined,"custom invalid id dropped");
// parseCustomImport: format / count / invalid / size, never executes code
const impGood=LOGIC.parseCustomImport(JSON.stringify({customPrompts:[goodCustom]}),0,CATS);
ok(impGood.ok&&impGood.prompts.length===1,"import good file ok");
ok(LOGIC.parseCustomImport(JSON.stringify([goodCustom]),0,CATS).ok,"import bare array ok");
ok(LOGIC.parseCustomImport("not json {{{",0,CATS).error==="format","import bad json format error");
ok(LOGIC.parseCustomImport(JSON.stringify({nope:1}),0,CATS).error==="format","import wrong shape format error");
ok(LOGIC.parseCustomImport(JSON.stringify({customPrompts:[{track:"p1",cat:"self",q:{},hint:{}}]}),0,CATS).error==="invalid","import invalid item error");
ok(LOGIC.parseCustomImport(JSON.stringify({customPrompts:Array(101).fill(goodCustom)}),0,CATS).error==="tooMany","import over 100 tooMany");
ok(LOGIC.parseCustomImport(JSON.stringify({customPrompts:[goodCustom]}),100,CATS).error==="tooMany","import existing+new over limit tooMany");
ok(LOGIC.parseCustomImport("x".repeat(LOGIC.CUSTOM_IMPORT_MAX_BYTES+1),0,CATS).error==="tooLarge","import oversize tooLarge");
ok(LOGIC.parseCustomImport(JSON.stringify({customPrompts:[{track:"p1",cat:"self",q:{"zh-Hant":"<img src=x onerror=alert(1)>"},hint:{"zh-Hant":"提示"}}]}),0,CATS).error==="invalid","import markup item rejected, not executed");
// splitSentences for listen-and-repeat
ok(JSON.stringify(LOGIC.splitSentences("What is your name? How old are you?"))===JSON.stringify(["What is your name?","How old are you?"]),"split two questions");
ok(LOGIC.splitSentences("Please tell me about yourself. What is your name? How old are you?").length===3,"split three sentences");
ok(JSON.stringify(LOGIC.splitSentences("Mr. Chan is kind. Dr. Lee helps us."))===JSON.stringify(["Mr. Chan is kind.","Dr. Lee helps us."]),"split keeps abbreviations");
ok(LOGIC.splitSentences("").length===0&&LOGIC.splitSentences(null).length===0,"split empty safe");
ok(LOGIC.splitSentences("One sentence only").length===1,"split no punctuation one sentence");
PROMPTS.forEach(pr=>{
  const parts=LOGIC.splitSentences(pr.q.en);
  ok(parts.length>=1&&parts.join(" ").length>=pr.q.en.length-2,"split covers english prompt "+pr.id);
});
// UI wiring: custom section, mock opt-in, shadow controls
["customForm","customList","customQZhHant","customHintZhHant","customQEn","customExportBtn","customImportInput",
 "mockCustomChk","sourceBadge","fallbackBadge","shadowSwitchBtn","shadowStartBtn","shadowReplayBtn",
 "shadowNextBtn","shadowStopBtn","shadowPauseSel","shadowSentence","shadowProgress"].forEach(id=>
  ok(html.includes('id="'+id+'"'),"v1.3 UI present "+id));
ok(html.includes("assets/logic.js"),"index refs logic.js");
ok(app.includes("interviewPracticeHK.customPrompts.v1"),"custom prompts localStorage key");
ok(app.includes("allPrompts()")&&app.includes("window.PROMPTS.concat(customPrompts)"),"custom joins practice queue");
ok(app.includes("mockIncludeCustom")&&app.includes("MOCK_CATS.indexOf(cand.cat)"),"mock custom opt-in replaces category slot");
ok(app.includes("promptIsFallback")&&app.includes("fallbackBadge"),"missing translation fallback labelled");
ok(app.includes("customBadge")&&app.includes("Deleting a custom prompt never deletes"),"custom badge + delete keeps records");
ok(app.includes("parseCustomImport")&&app.includes("customImportErrTooMany"),"import validation wired with trilingual errors");
ok(app.includes("u.rate=0.7")&&app.includes("splitSentences"),"shadow slow 0.7 sentence by sentence");
ok(app.includes("shadowNoEnglish")&&app.includes("shadowUnsupported"),"shadow honest fallbacks wired");
langs.forEach(l=>{
  ok(I18N[l].customTitle&&I18N[l].customBadge&&I18N[l].customImportErrFormat&&I18N[l].customImportErrTooMany,"custom i18n "+l);
  ok(I18N[l].shadowTitle&&I18N[l].shadowStart&&I18N[l].shadowDone&&I18N[l].shadowNoEnglish,"shadow i18n "+l);
  ok(I18N[l].fallbackBadge.includes("{lang}"),"fallback badge param "+l);
  ok(I18N[l].privacy.includes("localStorage"),"privacy on-device "+l);
});
ok(I18N["zh-Hant"].customBadge.includes("家長自訂題")&&I18N["zh-Hant"].customBadge.includes("唔係學校真題"),"custom badge wording zh");
ok(I18N.en.customBadge.includes("Not a real school question"),"custom badge wording en");
ok(I18N["zh-Hant"].shadowSub.includes("唔評分"),"shadow no scoring zh");
ok(I18N.en.shadowSub.includes("no scoring"),"shadow no scoring en");
ok(I18N["zh-Hant"].footer.includes("初步")&&I18N["zh-Hant"].footer.includes("唔係法律清權"),"footer preliminary name check zh");
ok(I18N.en.footer.includes("not legal clearance"),"footer not legal clearance en");
// docs: name check + real-device checklist, honest unverified wording
ok(fs.existsSync(path.join(root,"docs/名稱查核.md")),"docs 名稱查核 exists");
ok(fs.existsSync(path.join(root,"docs/真機驗收清單.md")),"docs 真機驗收清單 exists");
const nameDoc=read("docs/名稱查核.md"),deviceDoc=read("docs/真機驗收清單.md");
ok(nameDoc.includes("2026-12-21")&&nameDoc.includes("唔係法律")&&nameDoc.includes("未見同名"),"name doc date/method/honesty");
ok(nameDoc.includes("正式推廣前")||nameDoc.includes("正式查冊"),"name doc formal search before promotion");
ok(!/已完成清權|商標已註冊|域名已註冊/.test(nameDoc),"name doc does not claim clearance");
ok(deviceDoc.includes("未驗")&&deviceDoc.includes("VoiceOver")&&deviceDoc.includes("PWA"),"device checklist unverified items");
ok(read("README.md").includes("名稱查核")&&read("README.md").includes("v1.4.0"),"README name check + v1.4.0");
langs.forEach(l=>ok(version.notes[l].includes("1.4.0"),"version notes 1.4.0 "+l));

// ---- v1.4.0: gentle daily prompt + parent weekly summary ----
ok(LOGIC.dailyIndex("2026-12-27","p1",32,0)===LOGIC.dailyIndex("2026-12-27","p1",32,0),"daily index stable same day/track");
ok(LOGIC.dailyIndex("2026-12-27","p1",32,1)===(LOGIC.dailyIndex("2026-12-27","p1",32,0)+1)%32,"daily swap offset +1");
ok(LOGIC.dailyIndex("2026-12-27","p1",0,0)===-1,"daily index empty list");
const wk=LOGIC.weeklySummary([
 {date:"2026-12-27",cat:"self",practiceLang:"yue"},
 {date:"2026-12-27",cat:"self",practiceLang:"en"},
 {date:"2026-12-25",cat:"mock",mock:true,practiceLang:"yue"},
 {date:"2026-12-21",cat:"daily",practiceLang:"pth"},
 {date:"2026-12-20",cat:"picture",practiceLang:"yue"},
 {date:"2026-12-28",cat:"picture",practiceLang:"yue"},
 {date:"bad",cat:"picture"},null,{}],"2026-12-27");
ok(wk.days===3&&wk.sessions===4&&wk.mocks===1,"weekly 7-day window days/sessions/mocks");
ok(wk.topCat==="self"&&wk.topCount===2,"weekly top category excludes mock");
ok(wk.langs.yue===2&&wk.langs.en===1&&wk.langs.pth===1,"weekly practice langs");
const wk0=LOGIC.weeklySummary([],"2026-12-27");
ok(wk0.sessions===0&&wk0.topCat===null,"weekly empty");
ok(html.includes('id="dailyBox"')&&html.includes('id="weeklyBox"'),"daily+weekly boxes in html");
ok(app.includes("dailyPrompt")&&app.includes("weeklyText")&&app.includes("weeklyCopyBtn"),"daily+weekly app wiring");
ok(I18N["zh-Hant"].dailyNote.includes("唔計連續日數"),"daily no-streak wording zh");
ok(I18N.en.dailyNote.includes("No streak"),"daily no-streak wording en");
ok(I18N["zh-Hant"].weeklyNote.includes("唔排名")&&I18N.en.weeklyNote.includes("no ranking"),"weekly no-ranking wording");
ok(!/streakCount|currentStreak|連續日數獎勵/.test(app),"no streak mechanic in app");

console.log(`\n${pass}/${pass+fail} tests passed`);
process.exit(fail?1:0);
