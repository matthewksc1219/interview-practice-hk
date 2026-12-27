(function(){
"use strict";
var VERSION="1.4.0";
var LS={prefs:"interviewPracticeHK.prefs.v1",records:"interviewPracticeHK.records.v1",check:"interviewPracticeHK.checklist.v1",update:"interviewPracticeHK.update.v1",profiles:"interviewPracticeHK.profiles.v1",custom:"interviewPracticeHK.customPrompts.v1"};
var MOCK_CATS=["polite","self","picture","daily","interest","judge"];
var REC_MAX_MS=180000;
function load(key,fallback){try{var v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch(e){return fallback;}}
function save(key,val){try{localStorage.setItem(key,JSON.stringify(val));}catch(e){}}
var prefs=Object.assign({lang:"zh-Hant",mode:"simple",font:"normal",contrast:false,motion:false,track:"p1",cat:"all",practiceLang:"yue",activeProfileId:"default",mockIncludeCustom:false,shadowPause:"5"},load(LS.prefs,{}));
if(["yue","pth","en"].indexOf(prefs.practiceLang)<0)prefs.practiceLang="yue"; // old yue/en values stay valid
var records=load(LS.records,[]);
var checklistState=load(LS.check,{}); // checklist is shared by the family, not split by profile
/* ---------- Parent custom prompts (on-device only, labelled, not school questions) ---------- */
var LOGIC=window.PracticeLogic;
var customPrompts=(function(){
 var raw=load(LS.custom,[]);
 if(!Array.isArray(raw))return [];
 var out=[],seen={};
 raw.slice(0,LOGIC.CUSTOM_MAX).forEach(function(item){
  var v=LOGIC.validateCustomPrompt(item,window.CATEGORIES);
  if(!v)return;
  if(!v.id||seen[v.id])v.id=newCustomId();
  seen[v.id]=true;out.push(v);
 });
 return out;
})();
function newCustomId(){return "custom-"+Date.now()+"-"+Math.random().toString(36).slice(2,9);}
function saveCustomPrompts(){save(LS.custom,customPrompts);}
function allPrompts(){return window.PROMPTS.concat(customPrompts);}
var editingCustomId=null;
/* ---------- Profiles (siblings, on-device only, nicknames) ---------- */
var profiles=load(LS.profiles,null);
if(!Array.isArray(profiles)||!profiles.length)profiles=[{id:"default",name:""}];
if(!profiles.some(function(p){return p.id==="default";}))profiles.unshift({id:"default",name:""});
save(LS.profiles,profiles);
// Migration (idempotent): records saved before profiles existed belong to the default profile.
var migrated=false;
records.forEach(function(r){if(!r.profileId){r.profileId="default";migrated=true;}});
if(migrated)save(LS.records,records);
if(!profiles.some(function(p){return p.id===prefs.activeProfileId;}))prefs.activeProfileId=profiles[0].id;
function activeProfile(){return profiles.find(function(p){return p.id===prefs.activeProfileId;})||profiles[0];}
function profileName(p){return (p&&p.name)?p.name:t("profileDefault");}
function currentRecords(){var id=prefs.activeProfileId;return records.filter(function(r){return (r.profileId||"default")===id;});}
function practiceLangLabel(pl){return pl==="en"?t("langEn"):pl==="pth"?t("langPth"):t("langYue");}
var queue=[],qIndex=0,ratings={},timerId=null,timerLeft=0,speaking=false;
var mockActive=false,mockStage="q",mockRecordingIds=[];
var currentRecording=null,recorder=null,recStream=null,recChunks=[],recAutoTimer=null;
var recStatusState={key:null,params:null};
function $(id){return document.getElementById(id);}
function t(key){var d=window.I18N[prefs.lang]||window.I18N["zh-Hant"];return d[key]!==undefined?d[key]:(window.I18N["zh-Hant"][key]||key);}
function fmt(s,map){return String(s).replace(/\{(\w+)\}/g,function(m,k){return map[k]!==undefined?map[k]:m;});}
function todayStr(){var d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");}
function promptTextFor(p,field,lang){
 // Built-in prompts have all three languages. Parent custom prompts may miss Simplified/English:
 // fall back to Traditional Chinese and label it in the UI (promptIsFallback), never pretend translated.
 var order;
 if(lang==="en")order=["en","zh-Hant","zh-Hans"];
 else if(lang==="pth"){
  // Spoken-Putonghua version where we have one (16/64, labelled); otherwise Simplified written text.
  if(window.PTH_ORAL&&window.PTH_ORAL[p.id]&&window.PTH_ORAL[p.id][field])return window.PTH_ORAL[p.id][field];
  order=["zh-Hans","zh-Hant","en"];
 }
 else order=prefs.lang==="zh-Hans"?["zh-Hans","zh-Hant","en"]:["zh-Hant","zh-Hans","en"];
 for(var i=0;i<order.length;i++){if(p[field]&&p[field][order[i]])return p[field][order[i]];}
 return "";
}
function promptIsFallback(p,field,lang){
 if(!p.custom)return false;
 if(lang==="en")return !p[field].en;
 if(lang==="pth")return !p[field]["zh-Hans"];
 return prefs.lang==="zh-Hans"&&!p[field]["zh-Hans"];
}
function promptText(p,field){return promptTextFor(p,field,prefs.practiceLang);}
function hasPthOral(p){return !!(window.PTH_ORAL&&window.PTH_ORAL[p.id]);}
function whoKey(p){
 if(p.cat==="parent")return "who_parent";
 if(p.cat==="listen")return "who_listen";
 if(p.cat==="group")return "who_group";
 return "who_child";
}
/* ---------- IndexedDB recordings (on-device only, never uploaded) ---------- */
function idbOpen(){
 return new Promise(function(resolve,reject){
  if(!window.indexedDB){reject(new Error("no indexedDB"));return;}
  var req=indexedDB.open("interviewPracticeHK",1);
  req.onupgradeneeded=function(){req.result.createObjectStore("recordings",{keyPath:"id"});};
  req.onsuccess=function(){resolve(req.result);};
  req.onerror=function(){reject(req.error);};
 });
}
function idbTx(mode,fn){
 return idbOpen().then(function(db){
  return new Promise(function(resolve,reject){
   var tx=db.transaction("recordings",mode);
   var req=fn(tx.objectStore("recordings"));
   tx.oncomplete=function(){db.close();resolve(req?req.result:undefined);};
   tx.onerror=function(){db.close();reject(tx.error);};
   tx.onabort=function(){db.close();reject(tx.error);};
  });
 });
}
function idbPut(rec){return idbTx("readwrite",function(s){return s.put(rec);});}
function idbGet(id){return idbTx("readonly",function(s){return s.get(id);});}
function idbDelete(id){return idbTx("readwrite",function(s){return s.delete(id);});}
function idbClear(){return idbTx("readwrite",function(s){return s.clear();});}
function recSupported(){
 return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia&&window.MediaRecorder&&window.indexedDB);
}
function setRecStatus(key,params){
 recStatusState={key:key,params:params||null};
 renderRecStatus();
}
function renderRecStatus(){
 var el=$("recStatus");if(!el)return;
 if(!recSupported()){el.textContent=t("recUnsupported");return;}
 el.textContent=recStatusState.key?fmt(t(recStatusState.key),recStatusState.params||{}):"";
}
function updateRecButtons(){
 var recording=!!(recorder&&recorder.state==="recording");
 $("recStartBtn").hidden=recording;
 $("recStartBtn").disabled=!recSupported();
 $("recStopBtn").hidden=!recording;
 $("recDeleteBtn").hidden=!currentRecording||recording;
}
function clearRecordingUI(){
 if(currentRecording&&currentRecording.url)URL.revokeObjectURL(currentRecording.url);
 currentRecording=null;
 var player=$("recPlayer");player.hidden=true;player.removeAttribute("src");
 setRecStatus(null);updateRecButtons();
}
function discardUnsavedRecording(){
 if(currentRecording&&!currentRecording.saved){
  var id=currentRecording.id;
  clearRecordingUI();
  idbDelete(id).catch(function(){});
 }else if(currentRecording){
  clearRecordingUI(); // saved recording stays in IndexedDB + history
 }
}
function startRecording(){
 if(!recSupported()){setRecStatus("recUnsupported");return;}
 stopSpeech();
 setRecStatus("recStarting");
 navigator.mediaDevices.getUserMedia({audio:true}).then(function(stream){
  recStream=stream;recChunks=[];
  var mime="";
  ["audio/webm;codecs=opus","audio/webm","audio/mp4","audio/ogg"].forEach(function(m){
   if(!mime&&window.MediaRecorder.isTypeSupported&&MediaRecorder.isTypeSupported(m))mime=m;
  });
  try{recorder=mime?new MediaRecorder(stream,{mimeType:mime}):new MediaRecorder(stream);}
  catch(e){recorder=new MediaRecorder(stream);}
  recorder.ondataavailable=function(e){if(e.data&&e.data.size)recChunks.push(e.data);};
  recorder.onstop=function(){
   if(recAutoTimer){clearTimeout(recAutoTimer);recAutoTimer=null;}
   if(recStream){recStream.getTracks().forEach(function(tr){tr.stop();});recStream=null;}
   var type=recorder.mimeType||mime||"audio/webm";
   var blob=new Blob(recChunks,{type:type});
   var p=queue[qIndex];
   var id="rec-"+Date.now()+"-"+Math.random().toString(36).slice(2,9);
   currentRecording={id:id,promptId:p?p.id:null,blob:blob,url:URL.createObjectURL(blob),saved:false};
   var player=$("recPlayer");player.src=currentRecording.url;player.hidden=false;
   setRecStatus("recReady",{kb:Math.max(1,Math.round(blob.size/1024))});
   updateRecButtons();
   idbPut({id:id,createdAt:new Date().toISOString(),promptId:currentRecording.promptId,
     track:p?p.track:prefs.track,cat:p?p.cat:null,mime:type,size:blob.size,blob:blob})
    .catch(function(){setRecStatus("recError");});
  };
  recorder.start();
  setRecStatus("recRecording");updateRecButtons();
  recAutoTimer=setTimeout(function(){if(recorder&&recorder.state==="recording")recorder.stop();},REC_MAX_MS);
 }).catch(function(){
  setRecStatus("recDenied");updateRecButtons();
 });
}
function deleteCurrentRecording(){
 if(!currentRecording)return;
 var id=currentRecording.id;
 idbDelete(id).catch(function(){});
 records.forEach(function(r){
  if(r.recordingId===id)delete r.recordingId;
  if(r.recordingIds)r.recordingIds=r.recordingIds.filter(function(x){return x!==id;});
 });
 mockRecordingIds=mockRecordingIds.filter(function(x){return x!==id;});
 save(LS.records,records);renderHistory();
 clearRecordingUI();setRecStatus("recDeleted");
}
/* ---------- Rendering ---------- */
function applyI18n(){
 document.documentElement.lang=prefs.lang;
 document.querySelectorAll("[data-i18n]").forEach(function(el){
   var v=t(el.getAttribute("data-i18n"));
   if(typeof v==="string")el.textContent=v;
 });
 $("langSel").value=prefs.lang;
 renderChecklist();renderHistory();renderCats();updateDone();renderRecStatus();updateRecButtons();
 renderProfiles();renderSuggestion();renderDaily();renderWeekly();renderPrintOptions();renderCustom();renderShadow();
 if(!$("viewPractice").hidden)renderQuestion(false,true);
}
function applyPrefs(){
 document.body.className="mode-"+prefs.mode+(prefs.font!=="normal"?" font-"+prefs.font:"")+(prefs.contrast?" contrast":"")+(prefs.motion?" reduce-motion":"");
 $("modeSimple").setAttribute("aria-pressed",prefs.mode==="simple");
 $("modeAdvanced").setAttribute("aria-pressed",prefs.mode==="advanced");
 $("trackP1Btn").setAttribute("aria-pressed",prefs.track==="p1");
 $("trackS1Btn").setAttribute("aria-pressed",prefs.track==="s1");
 $("langYueBtn").setAttribute("aria-pressed",prefs.practiceLang==="yue");
 $("langPthBtn").setAttribute("aria-pressed",prefs.practiceLang==="pth");
 $("langEnBtn").setAttribute("aria-pressed",prefs.practiceLang==="en");
 $("pthNote").hidden=prefs.practiceLang!=="pth";
 $("mockCustomChk").checked=!!prefs.mockIncludeCustom;
 $("shadowPauseSel").value=["manual","3","5","8"].indexOf(String(prefs.shadowPause))>=0?String(prefs.shadowPause):"5";
 $("contrastChk").checked=!!prefs.contrast;
 $("motionChk").checked=!!prefs.motion;
 document.querySelectorAll("[data-font]").forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-font")===prefs.font);});
 save(LS.prefs,prefs);
}
function renderCats(){
 var box=$("catChips");box.innerHTML="";
 var cats=["all"].concat(window.CATEGORIES);
 cats.forEach(function(c){
   var b=document.createElement("button");b.type="button";
   b.textContent=c==="all"?t("catAll"):t("cat_"+c);
   b.setAttribute("aria-pressed",prefs.cat===c);
   b.addEventListener("click",function(){prefs.cat=c;applyPrefs();renderCats();});
   box.appendChild(b);
 });
}
var suggestCat=null;
function buildQueue(){
 queue=allPrompts().filter(function(p){
  if(p.track!==prefs.track)return false;
  if(suggestCat)return p.cat===suggestCat;
  return prefs.mode==="simple"||prefs.cat==="all"||p.cat===prefs.cat;
 });
 qIndex=0;
}
function buildMockQueue(){
 var offset=currentRecords().length;
 queue=MOCK_CATS.map(function(cat,i){
  var list=window.PROMPTS.filter(function(p){return p.track===prefs.track&&p.cat===cat;});
  return list[(offset+i)%list.length];
 });
 // Optional (off by default): first matching parent custom prompt replaces its category slot, still 6 prompts.
 if(prefs.mockIncludeCustom){
  var cand=customPrompts.find(function(p){return p.track===prefs.track&&MOCK_CATS.indexOf(p.cat)>=0;});
  if(cand)queue[MOCK_CATS.indexOf(cand.cat)]=cand;
 }
 qIndex=0;
}
function renderQuestion(focus,preserve){
 var p=queue[qIndex];if(!p)return;
 if(!preserve){
  stopShadow(true);
  ratings={};$("noteInput").value="";$("savedMsg").textContent="";$("encourage").textContent="";
  if(currentRecording&&currentRecording.promptId!==p.id)discardUnsavedRecording();
 }
 var farewell=mockActive&&mockStage==="farewell";
 $("qArea").hidden=farewell;
 $("mockFarewell").hidden=!farewell;
 $("rateForm").hidden=mockActive&&!farewell;
 $("mockProgressWrap").hidden=!mockActive;
 if(mockActive){
  var done=farewell?queue.length:qIndex+1;
  $("mockProgressText").textContent=fmt(t("mockProgress"),{a:done,b:queue.length});
  $("mockProgressBar").setAttribute("aria-valuemax",queue.length);
  $("mockProgressBar").setAttribute("aria-valuenow",done);
  $("mockProgressFill").style.width=Math.round(done/queue.length*100)+"%";
 }
 $("prevBtn").hidden=mockActive;
 $("restBtn").hidden=!(mockActive&&!farewell);
 $("skipBtn").hidden=!(mockActive&&!farewell);
 $("nextBtn").hidden=farewell;
 $("nextBtn").textContent=mockActive&&qIndex===queue.length-1?t("mockNextFarewell"):t("nextQ");
 $("homeBtn").textContent=mockActive?t("mockLeave"):t("backHome");
 $("qCounter").textContent=fmt(t("questionOf"),{a:qIndex+1,b:queue.length});
 $("qCat").textContent=t("cat_"+p.cat)+" · "+(prefs.track==="p1"?t("trackP1"):t("trackS1"));
 $("whoBadge").textContent=t(whoKey(p));
 $("sourceBadge").textContent=p.custom?t("customBadge"):t("originalBadge");
 var fb=$("fallbackBadge");
 if(promptIsFallback(p,"q",prefs.practiceLang)){
  fb.hidden=false;
  fb.textContent=fmt(t("fallbackBadge"),{lang:practiceLangLabel(prefs.practiceLang)});
 }else fb.hidden=true;
 var pthBadge=$("pthBadge");
 if(prefs.practiceLang==="pth"){
  pthBadge.hidden=false;
  pthBadge.textContent=hasPthOral(p)?t("pthOralBadge"):t("pthBadge");
 }else pthBadge.hidden=true;
 $("qText").textContent=promptText(p,"q");
 $("hintText").textContent=promptText(p,"hint");
 if(!preserve){
  $("hintCard").hidden=true;$("hintBtn").setAttribute("aria-expanded","false");$("hintBtn").textContent=t("showHint");
 }
 if(p.scene&&window.SCENES&&window.SCENES[p.scene]){
  $("sceneCard").hidden=false;
  $("sceneSvg").innerHTML=window.SCENES[p.scene];
  $("sceneSvg").setAttribute("aria-label",t("scene_"+p.scene));
  $("sceneLabel").textContent=t("scene_"+p.scene);
 }else{
  $("sceneCard").hidden=true;$("sceneSvg").innerHTML="";
 }
 if(!preserve){stopTimer();$("timerDisplay").textContent="";}
 $("rateTitleText").textContent=farewell?t("mockRateTitle"):t("rateTitle");
 $("rateSubText").textContent=(!farewell&&p.cat==="parent")?t("rateSubParent"):t("rateSub");
 $("saveBtn").textContent=farewell?t("mockSave"):t("saveRecord");
 renderRatingDims();updateRecButtons();renderRecStatus();renderShadow();
 if(focus)$("qText").focus();
}
function renderRatingDims(){
 var box=$("rateDims");box.innerHTML="";
 window.RATING_DIMS.forEach(function(dim){
   var row=document.createElement("div");row.className="rate-dim";
   var name=document.createElement("span");name.className="dim-name";name.textContent=t("dim_"+dim);row.appendChild(name);
   [1,2,3].forEach(function(level){
     var b=document.createElement("button");b.type="button";b.textContent=t("level"+level);
     b.setAttribute("aria-pressed",ratings[dim]===level);
     b.setAttribute("aria-label",t("dim_"+dim)+" "+t("level"+level));
     b.addEventListener("click",function(){ratings[dim]=level;renderRatingDims();updateEncourage();});
     row.appendChild(b);
   });
   box.appendChild(row);
 });
}
function updateEncourage(){
 var vals=window.RATING_DIMS.map(function(d){return ratings[d];}).filter(Boolean);
 if(!vals.length){$("encourage").textContent="";return;}
 var avg=vals.reduce(function(a,b){return a+b;},0)/vals.length;
 $("encourage").textContent=t(avg<1.7?"encourage1":avg<2.5?"encourage2":"encourage3");
}
function updateDone(){$("doneCount").textContent=fmt(t("doneCount"),{n:currentRecords().length});}
function recordRecordingIds(r){
 var ids=[];
 if(r.recordingId)ids.push(r.recordingId);
 if(r.recordingIds)ids=ids.concat(r.recordingIds);
 return ids;
}
function renderHistory(){
 var list=$("historyList");list.innerHTML="";
 var mine=currentRecords();
 $("historyProfile").textContent=fmt(t("profileCurrent"),{name:profileName(activeProfile())});
 $("historyEmpty").hidden=mine.length>0;
 mine.slice().reverse().slice(0,30).forEach(function(r){
   var li=document.createElement("li");
   var dims=window.RATING_DIMS.map(function(d){return t("dim_"+d)+" "+(r.ratings&&r.ratings[d]?["","🌱","🌿","🌳"][r.ratings[d]]:"—");}).join(" · ");
   var span=document.createElement("span");
   span.textContent=r.date+" · "+(r.track==="p1"?t("trackP1"):t("trackS1"))+" · "+t("cat_"+r.cat)+" · "+practiceLangLabel(r.practiceLang)+
    ((r.promptId&&String(r.promptId).indexOf("custom-")===0)?" · "+t("customBadge"):"")+" — "+dims+(r.note?" — "+r.note:"");
   li.appendChild(span);
   recordRecordingIds(r).forEach(function(recId){
     var row=document.createElement("div");row.className="row wrap rec-history-row";
     var play=document.createElement("button");play.type="button";play.textContent="▶ "+t("recPlay");
     var del=document.createElement("button");del.type="button";del.className="danger";del.textContent=t("recDeleteHistory");
     var msg=document.createElement("span");msg.className="note";msg.setAttribute("aria-live","polite");
     play.addEventListener("click",function(){
       idbGet(recId).then(function(rec){
         if(!rec||!rec.blob){msg.textContent=t("recError");return;}
         var old=row.querySelector("audio");if(old)old.remove();
         var audio=document.createElement("audio");audio.controls=true;
         audio.src=URL.createObjectURL(rec.blob);
         row.appendChild(audio);audio.play().catch(function(){});
       }).catch(function(){msg.textContent=t("recError");});
     });
     del.addEventListener("click",function(){
       idbDelete(recId).catch(function(){});
       if(r.recordingId===recId)delete r.recordingId;
       if(r.recordingIds)r.recordingIds=r.recordingIds.filter(function(x){return x!==recId;});
       save(LS.records,records);renderHistory();
     });
     row.appendChild(play);row.appendChild(del);row.appendChild(msg);
     li.appendChild(row);
   });
   list.appendChild(li);
 });
 renderStats();updateDone();renderSuggestion();renderWeekly();
}
function renderStats(){
 var box=$("statsBox");if(!box)return;box.innerHTML="";
 var mine=currentRecords();
 if(prefs.mode!=="advanced"||!mine.length)return;
 var h=document.createElement("h3");h.textContent=t("statsTitle");box.appendChild(h);
 var grid=document.createElement("div");grid.className="stats-grid";
 var byCat={},byTrack={p1:0,s1:0},sums={},counts={};
 mine.forEach(function(r){
   byCat[r.cat]=(byCat[r.cat]||0)+1;byTrack[r.track]=(byTrack[r.track]||0)+1;
   window.RATING_DIMS.forEach(function(d){if(r.ratings&&r.ratings[d]){sums[d]=(sums[d]||0)+r.ratings[d];counts[d]=(counts[d]||0)+1;}});
 });
 function block(title,lines){
   var d=document.createElement("div");var hh=document.createElement("strong");hh.textContent=title;d.appendChild(hh);
   var ul=document.createElement("ul");
   lines.forEach(function(s){var li=document.createElement("li");li.textContent=s;ul.appendChild(li);});
   d.appendChild(ul);return d;
 }
 var catLines=window.CATEGORIES.map(function(c){return t("cat_"+c)+"："+(byCat[c]||0);});
 if(byCat.mock)catLines.push(t("cat_mock")+"："+byCat.mock);
 grid.appendChild(block(t("statsByCat"),catLines));
 grid.appendChild(block(t("statsByTrack"),[t("trackP1")+"："+byTrack.p1,t("trackS1")+"："+byTrack.s1]));
 grid.appendChild(block(t("avgTitle"),window.RATING_DIMS.map(function(d){return t("dim_"+d)+"："+(counts[d]?(sums[d]/counts[d]).toFixed(1)+" / 3":"—");})));
 box.appendChild(grid);
}
function renderChecklist(){
 var ul=$("checklist");ul.innerHTML="";
 (t("checklist")||[]).forEach(function(item,i){
   var li=document.createElement("li");var label=document.createElement("label");
   var cb=document.createElement("input");cb.type="checkbox";cb.checked=!!checklistState[i];
   cb.addEventListener("change",function(){checklistState[i]=cb.checked;save(LS.check,checklistState);});
   label.appendChild(cb);label.appendChild(document.createTextNode(item));li.appendChild(label);ul.appendChild(li);
 });
}
function stopSpeech(){if(window.speechSynthesis)speechSynthesis.cancel();speaking=false;$("readBtn").textContent=t("readAloud");}
function stopTimer(){if(timerId){clearInterval(timerId);timerId=null;}}
function stopRecordingIfAny(){
 if(recorder&&recorder.state==="recording")recorder.stop();
}
function abandonMock(){
 mockRecordingIds.forEach(function(id){idbDelete(id).catch(function(){});});
 mockRecordingIds=[];
 discardUnsavedRecording();
 mockActive=false;mockStage="q";
}
function goHome(){
 stopSpeech();stopShadow(true);stopTimer();stopRecordingIfAny();
 if(mockActive)abandonMock();else discardUnsavedRecording();
 $("restOverlay").hidden=true;
 $("viewPractice").hidden=true;$("viewHome").hidden=false;
}
function openPractice(){
 $("viewHome").hidden=true;$("restOverlay").hidden=true;$("viewPractice").hidden=false;
 renderQuestion(true);
 $("viewPractice").scrollIntoView({behavior:prefs.motion?"auto":"smooth"});
}
function mockAdvance(skip){
 stopSpeech();stopShadow(true);stopTimer();
 if(skip){
  discardUnsavedRecording();
 }else if(currentRecording&&!currentRecording.saved){
  mockRecordingIds.push(currentRecording.id);
  currentRecording.saved=true;
  clearRecordingUI();
 }else if(currentRecording){
  clearRecordingUI();
 }
 if(qIndex<queue.length-1){qIndex++;renderQuestion(true);}
 else{
  mockStage="farewell";ratings={};$("noteInput").value="";$("savedMsg").textContent="";$("encourage").textContent="";
  renderQuestion(false);
  $("mockFarewell").scrollIntoView({behavior:prefs.motion?"auto":"smooth"});
 }
}
/* ---------- Gentle next-step suggestion (not a diagnosis) ---------- */
function computeSuggestion(recs){
 if(!recs.length)return {type:"start",cat:"self",dim:null};
 var sums={},counts={},byCat={};
 recs.forEach(function(r){
  if(window.CATEGORIES.indexOf(r.cat)>=0)byCat[r.cat]=(byCat[r.cat]||0)+1;
  window.RATING_DIMS.forEach(function(d){
   if(r.ratings&&r.ratings[d]){sums[d]=(sums[d]||0)+r.ratings[d];counts[d]=(counts[d]||0)+1;}
  });
 });
 var weakest=null,weakestAvg=null;
 window.RATING_DIMS.forEach(function(d){
  if(counts[d]){var avg=sums[d]/counts[d];if(weakestAvg===null||avg<weakestAvg){weakestAvg=avg;weakest=d;}}
 });
 var leastCat=window.CATEGORIES[0],leastCount=null;
 window.CATEGORIES.forEach(function(c){
  var n=byCat[c]||0;
  if(leastCount===null||n<leastCount){leastCount=n;leastCat=c;}
 });
 return {type:"next",cat:leastCat,catCount:leastCount,dim:weakest,dimAvg:weakestAvg};
}
function renderSuggestion(){
 var el=$("suggestText");if(!el)return;
 var s=computeSuggestion(currentRecords());
 if(s.type==="start")el.textContent=t("suggestStart");
 else if(s.dim)el.textContent=fmt(t("suggestBody"),{dim:t("dim_"+s.dim),cat:t("cat_"+s.cat)});
 else el.textContent=fmt(t("suggestCatOnly"),{cat:t("cat_"+s.cat)});
 $("suggestGoBtn").setAttribute("data-cat",s.cat);
}
/* ---------- Gentle daily prompt + parent weekly summary (no streak, no ranking) ---------- */
function dailyPrompt(){
 var list=allPrompts().filter(function(p){return p.track===prefs.track;});
 if(!list.length)return null;
 var off=(prefs.dailyDate===todayStr())?(prefs.dailyOffset||0):0;
 return list[LOGIC.dailyIndex(todayStr(),prefs.track,list.length,off)];
}
function renderDaily(){
 var p=dailyPrompt();if(!p)return;
 $("dailyMeta").textContent=fmt(t("dailyMeta"),{track:prefs.track==="p1"?t("trackP1"):t("trackS1"),cat:t("cat_"+p.cat)})+
  (p.custom?" · "+t("customBadge"):"");
 $("dailyQ").textContent=promptText(p,"q");
}
function weeklyText(){
 var w=LOGIC.weeklySummary(currentRecords(),todayStr());
 if(!w.sessions)return t("weeklyEmpty");
 var lines=[fmt(t("weeklyBody"),{days:w.days,sessions:w.sessions,mocks:w.mocks})];
 lines.push(w.topCat?fmt(t("weeklyTop"),{cat:t("cat_"+w.topCat),n:w.topCount}):t("weeklyNoTop"));
 lines.push(fmt(t("weeklyNext"),{cat:t("cat_"+computeSuggestion(currentRecords()).cat)}));
 return lines.join(" ");
}
function renderWeekly(){var el=$("weeklyText");if(el)el.textContent=weeklyText();}

/* ---------- Profiles UI ---------- */
function renderProfiles(){
 var box=$("profileChips");if(!box)return;box.innerHTML="";
 profiles.forEach(function(p){
  var b=document.createElement("button");b.type="button";
  b.textContent=profileName(p);
  b.setAttribute("aria-pressed",p.id===prefs.activeProfileId);
  b.addEventListener("click",function(){
   prefs.activeProfileId=p.id;applyPrefs();renderProfiles();renderHistory();
  });
  box.appendChild(b);
 });
}
function addProfile(){
 var name=window.prompt(t("profileNamePrompt"),"");
 if(name===null)return;
 name=String(name).trim().slice(0,20);
 if(!name)return;
 var p={id:"profile-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),name:name};
 profiles.push(p);save(LS.profiles,profiles);
 prefs.activeProfileId=p.id;applyPrefs();renderProfiles();renderHistory();
}
function renameProfile(){
 var p=activeProfile();
 var name=window.prompt(t("profileRenamePrompt"),p.name||"");
 if(name===null)return;
 name=String(name).trim().slice(0,20);
 if(!name)return;
 p.name=name;save(LS.profiles,profiles);renderProfiles();renderHistory();
}
function deleteProfile(){
 var p=activeProfile();
 if(profiles.length<=1){$("profileMsg").textContent=t("profileLastOne");return;}
 var mine=currentRecords();
 if(!window.confirm(fmt(t("profileDeleteConfirm"),{name:profileName(p),n:mine.length})))return;
 if(!window.confirm(fmt(t("profileDeleteConfirm2"),{name:profileName(p)})))return;
 mine.forEach(function(r){recordRecordingIds(r).forEach(function(id){idbDelete(id).catch(function(){});});});
 records=records.filter(function(r){return (r.profileId||"default")!==p.id;});
 save(LS.records,records);
 profiles=profiles.filter(function(x){return x.id!==p.id;});
 save(LS.profiles,profiles);
 prefs.activeProfileId=profiles[0].id;
 applyPrefs();renderProfiles();renderHistory();clearRecordingUI();
}
/* ---------- Print practice cards (large print, one prompt per page) ---------- */
function renderPrintOptions(){
 var sel=$("printCatSel");if(!sel)return;
 var cur=sel.value||"all";sel.innerHTML="";
 ["all"].concat(window.CATEGORIES).forEach(function(c){
  var o=document.createElement("option");o.value=c;
  o.textContent=c==="all"?t("catAll"):t("cat_"+c);
  sel.appendChild(o);
 });
 sel.value=[].some.call(sel.options,function(o){return o.value===cur;})?cur:"all";
 $("printTrackSel").value=prefs.track;
 $("printLangSel").value=prefs.practiceLang;
}
function buildPrintCards(list,lang,includeHint){
 var area=$("printArea");area.innerHTML="";
 list.forEach(function(p){
  var card=document.createElement("div");card.className="print-card";
  var head=document.createElement("div");head.className="pc-head";
  head.textContent=t("appName")+" · "+(p.custom?t("customBadge"):t("originalBadge"));
  var meta=document.createElement("div");meta.className="pc-meta";
  meta.textContent=(p.track==="p1"?t("trackP1"):t("trackS1"))+" · "+t("cat_"+p.cat)+" · "+
   t(whoKey(p))+" · "+practiceLangLabel(lang)+
   (lang==="pth"&&!p.custom?" · "+(hasPthOral(p)?t("pthOralBadge"):t("pthBadge")):"")+
   (promptIsFallback(p,"q",lang)?" · "+fmt(t("fallbackBadge"),{lang:practiceLangLabel(lang)}):"");
  var q=document.createElement("div");q.className="pc-q";q.textContent=promptTextFor(p,"q",lang);
  card.appendChild(head);card.appendChild(meta);card.appendChild(q);
  if(includeHint){
   var hint=document.createElement("div");hint.className="pc-hint";
   hint.textContent=t("hintTitle")+"："+promptTextFor(p,"hint",lang);
   card.appendChild(hint);
  }
  var rating=document.createElement("div");rating.className="pc-rating";
  rating.textContent=t("printRatingBlank")+" "+
   window.RATING_DIMS.map(function(d){return t("dim_"+d)+" ☐☐☐";}).join("　");
  var foot=document.createElement("div");foot.className="pc-foot";
  foot.textContent=t("printNameDate")+"　"+profileName(activeProfile());
  card.appendChild(rating);card.appendChild(foot);
  area.appendChild(card);
 });
 return list.length;
}
function printCards(list,lang,includeHint){
 buildPrintCards(list,lang,includeHint);
 document.body.classList.add("printing-cards");
 window.print();
}

/* ---------- Parent custom prompts UI ---------- */
function renderCustom(){
 var list=$("customList");if(!list)return;
 var sel=$("customCatSel"),cur=sel.value;
 sel.innerHTML="";
 window.CATEGORIES.forEach(function(c){
  var o=document.createElement("option");o.value=c;o.textContent=t("cat_"+c);sel.appendChild(o);
 });
 if(cur&&window.CATEGORIES.indexOf(cur)>=0)sel.value=cur;
 $("customCount").textContent=fmt(t("customCount"),{n:customPrompts.length,max:LOGIC.CUSTOM_MAX});
 $("customEmpty").hidden=customPrompts.length>0;
 list.innerHTML="";
 customPrompts.forEach(function(p){
  var li=document.createElement("li");
  var q=document.createElement("div");q.textContent=p.q["zh-Hant"];li.appendChild(q);
  var missing=[];
  if(!p.q["zh-Hans"])missing.push(t("langPth"));
  if(!p.q.en)missing.push(t("langEn"));
  var meta=document.createElement("div");meta.className="custom-meta";
  meta.textContent=t("customBadge")+" · "+(p.track==="p1"?t("trackP1"):t("trackS1"))+" · "+t("cat_"+p.cat)+
   (missing.length?" · "+fmt(t("customMissing"),{langs:missing.join(" / ")}):"");
  li.appendChild(meta);
  var row=document.createElement("div");row.className="row wrap";
  var edit=document.createElement("button");edit.type="button";edit.textContent=t("customEdit");
  edit.setAttribute("aria-label",t("customEdit")+"："+p.q["zh-Hant"]);
  edit.addEventListener("click",function(){startEditCustom(p.id);});
  var del=document.createElement("button");del.type="button";del.className="danger";del.textContent=t("customDelete");
  del.setAttribute("aria-label",t("customDelete")+"："+p.q["zh-Hant"]);
  del.addEventListener("click",function(){
   if(!window.confirm(t("customDeleteConfirm")))return;
   // Deleting a custom prompt never deletes old practice records.
   customPrompts=customPrompts.filter(function(x){return x.id!==p.id;});
   if(editingCustomId===p.id)cancelEditCustom();
   saveCustomPrompts();renderCustom();
   $("customMsg").textContent=t("customDeleted");
  });
  row.appendChild(edit);row.appendChild(del);li.appendChild(row);
  list.appendChild(li);
 });
 $("customSaveBtn").textContent=editingCustomId?t("customSaveEdit"):t("customAdd");
 $("customCancelBtn").hidden=!editingCustomId;
}
function fillCustomForm(p){
 $("customTrackSel").value=p?p.track:prefs.track;
 $("customCatSel").value=p?p.cat:"self";
 $("customQZhHant").value=p?(p.q["zh-Hant"]||""):"";
 $("customHintZhHant").value=p?(p.hint["zh-Hant"]||""):"";
 $("customQZhHans").value=p?(p.q["zh-Hans"]||""):"";
 $("customQEn").value=p?(p.q.en||""):"";
 $("customHintZhHans").value=p?(p.hint["zh-Hans"]||""):"";
 $("customHintEn").value=p?(p.hint.en||""):"";
}
function startEditCustom(id){
 var p=customPrompts.find(function(x){return x.id===id;});
 if(!p)return;
 editingCustomId=id;fillCustomForm(p);renderCustom();
 $("customQZhHant").focus();
}
function cancelEditCustom(){
 editingCustomId=null;fillCustomForm(null);renderCustom();
}
function submitCustom(e){
 e.preventDefault();
 var raw={track:$("customTrackSel").value,cat:$("customCatSel").value,
  q:{"zh-Hant":$("customQZhHant").value,"zh-Hans":$("customQZhHans").value,en:$("customQEn").value},
  hint:{"zh-Hant":$("customHintZhHant").value,"zh-Hans":$("customHintZhHans").value,en:$("customHintEn").value}};
 if(!raw.q["zh-Hant"].trim()||!raw.hint["zh-Hant"].trim()){
  $("customMsg").textContent=t("customErrorRequired");return;
 }
 var v=LOGIC.validateCustomPrompt(raw,window.CATEGORIES);
 if(!v){$("customMsg").textContent=t("customErrorInvalid");return;}
 if(editingCustomId){
  v.id=editingCustomId;
  customPrompts=customPrompts.map(function(x){return x.id===editingCustomId?v:x;});
  editingCustomId=null;fillCustomForm(null);
  saveCustomPrompts();renderCustom();
  $("customMsg").textContent=t("customUpdated");
  return;
 }
 if(customPrompts.length>=LOGIC.CUSTOM_MAX){
  $("customMsg").textContent=t("customErrorFull");return;
 }
 v.id=newCustomId();
 customPrompts.push(v);fillCustomForm(null);
 saveCustomPrompts();renderCustom();
 $("customMsg").textContent=t("customSaved");
}
function exportCustom(){
 var blob=new Blob([JSON.stringify({app:"Interview Practice Studio HK",version:VERSION,
  exportedAt:new Date().toISOString(),customPrompts:customPrompts},null,2)],{type:"application/json"});
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download="interview-practice-custom-prompts.json";a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
}
function importCustomFile(file){
 if(!file)return;
 var done=function(text){
  var res=LOGIC.parseCustomImport(text,customPrompts.length,window.CATEGORIES);
  if(!res.ok){
   var key=res.error==="tooMany"?"customImportErrTooMany"
    :res.error==="tooLarge"?"customImportErrLarge"
    :res.error==="invalid"?"customImportErrInvalid":"customImportErrFormat";
   $("customImportMsg").textContent=t(key);return;
  }
  var seen={};
  customPrompts.forEach(function(p){seen[p.id]=true;});
  res.prompts.forEach(function(p){
   if(!p.id||seen[p.id])p.id=newCustomId();
   seen[p.id]=true;customPrompts.push(p);
  });
  saveCustomPrompts();renderCustom();
  $("customImportMsg").textContent=fmt(t("customImportOk"),{n:res.prompts.length});
 };
 if(file.size>LOGIC.CUSTOM_IMPORT_MAX_BYTES){
  $("customImportMsg").textContent=t("customImportErrLarge");return;
 }
 if(file.text){file.text().then(done).catch(function(){$("customImportMsg").textContent=t("customImportErrFormat");});}
 else{
  var reader=new FileReader();
  reader.onload=function(){done(String(reader.result||""));};
  reader.onerror=function(){$("customImportMsg").textContent=t("customImportErrFormat");};
  reader.readAsText(file);
 }
}
/* ---------- English listen-and-repeat (slow sentence by sentence, no scoring) ---------- */
var shadow={active:false,sentences:[],idx:0,timer:null,phase:"idle",promptId:null};
function shadowEnglishText(p){
 return p&&p.q&&p.q.en?p.q.en:""; // custom prompts without English cannot shadow in English
}
function renderShadow(){
 var wrap=$("shadowSwitchWrap");if(!wrap)return;
 var en=prefs.practiceLang==="en";
 wrap.hidden=en;
 $("shadowControls").hidden=!en;
 if(!en){if(shadow.active)stopShadow(true);return;}
 var p=queue[qIndex];
 var hasEn=!!shadowEnglishText(p);
 $("shadowStartBtn").disabled=!hasEn;
 if(!shadow.active&&!hasEn&&p){
  $("shadowStatus").textContent=t("shadowNoEnglish");
  $("shadowSentence").textContent="";$("shadowProgress").textContent="";
 }
}
function setShadowStatus(key){
 $("shadowStatus").textContent=key?t(key):"";
}
function updateShadowProgress(){
 $("shadowProgress").textContent=shadow.sentences.length?
  fmt(t("shadowProgress"),{a:Math.min(shadow.idx+1,shadow.sentences.length),b:shadow.sentences.length}):"";
 $("shadowSentence").textContent=shadow.sentences[shadow.idx]||"";
}
function speakShadowSentence(){
 if(!shadow.active)return;
 var sentence=shadow.sentences[shadow.idx];
 if(!sentence){finishShadow();return;}
 updateShadowProgress();setShadowStatus("shadowListening");shadow.phase="speaking";
 if(!window.speechSynthesis){setShadowStatus("shadowUnsupported");shadow.active=false;return;}
 speechSynthesis.cancel();
 var u=new SpeechSynthesisUtterance(sentence);
 u.lang="en-GB";u.rate=0.7; // slow read-aloud for repeating
 var voices=speechSynthesis.getVoices?speechSynthesis.getVoices():[];
 var v=voices.find(function(x){return x.lang&&x.lang.toLowerCase().indexOf("en")===0;});
 if(v)u.voice=v;
 u.onend=function(){
  if(!shadow.active||shadow.phase!=="speaking")return;
  shadow.phase="pause";setShadowStatus("shadowRepeat");
  var pause=String(prefs.shadowPause||"5");
  if(pause!=="manual"){
   var secs=parseInt(pause,10)||5;
   shadow.timer=setTimeout(function(){shadow.timer=null;advanceShadow();},secs*1000);
  }
 };
 u.onerror=function(){
  if(!shadow.active)return;
  shadow.phase="pause";setShadowStatus("shadowRepeat");
 };
 speechSynthesis.speak(u);
}
function advanceShadow(){
 if(!shadow.active)return;
 if(shadow.timer){clearTimeout(shadow.timer);shadow.timer=null;}
 if(shadow.idx<shadow.sentences.length-1){shadow.idx++;speakShadowSentence();}
 else finishShadow();
}
function finishShadow(){
 shadow.active=false;shadow.phase="done";
 if(shadow.timer){clearTimeout(shadow.timer);shadow.timer=null;}
 updateShadowProgress();setShadowStatus("shadowDone");
}
function stopShadow(silent){
 var was=shadow.active;
 shadow.active=false;shadow.phase="idle";
 if(shadow.timer){clearTimeout(shadow.timer);shadow.timer=null;}
 if(window.speechSynthesis)speechSynthesis.cancel();
 if(was&&!silent)setShadowStatus("shadowStopped");
 if(silent&&$("shadowStatus"))$("shadowStatus").textContent="";
}
function startShadow(){
 var p=queue[qIndex];if(!p)return;
 var text=shadowEnglishText(p);
 if(!text){setShadowStatus("shadowNoEnglish");return;}
 if(!window.speechSynthesis){setShadowStatus("shadowUnsupported");return;}
 stopSpeech();
 shadow.sentences=LOGIC.splitSentences(text);
 shadow.idx=0;shadow.active=true;shadow.promptId=p.id;
 speakShadowSentence();
}
// Events
$("mockCustomChk").addEventListener("change",function(e){prefs.mockIncludeCustom=e.target.checked;applyPrefs();});
$("customForm").addEventListener("submit",submitCustom);
$("customCancelBtn").addEventListener("click",cancelEditCustom);
$("customExportBtn").addEventListener("click",exportCustom);
$("customImportInput").addEventListener("change",function(e){
 importCustomFile(e.target.files&&e.target.files[0]);
 e.target.value="";
});
$("shadowSwitchBtn").addEventListener("click",function(){
 prefs.practiceLang="en";applyPrefs();
 if(!$("viewPractice").hidden)renderQuestion(false,true);
});
$("shadowPauseSel").addEventListener("change",function(e){prefs.shadowPause=e.target.value;applyPrefs();});
$("shadowStartBtn").addEventListener("click",startShadow);
$("shadowReplayBtn").addEventListener("click",function(){
 if(!shadow.active){startShadow();return;}
 if(shadow.timer){clearTimeout(shadow.timer);shadow.timer=null;}
 speakShadowSentence();
});
$("shadowNextBtn").addEventListener("click",function(){if(shadow.active)advanceShadow();});
$("shadowStopBtn").addEventListener("click",function(){stopShadow(false);});
$("modeSimple").addEventListener("click",function(){prefs.mode="simple";applyPrefs();renderHistory();});
$("modeAdvanced").addEventListener("click",function(){prefs.mode="advanced";applyPrefs();renderHistory();});
$("langSel").addEventListener("change",function(e){prefs.lang=e.target.value;applyPrefs();applyI18n();});
$("trackP1Btn").addEventListener("click",function(){prefs.track="p1";applyPrefs();renderDaily();});
$("trackS1Btn").addEventListener("click",function(){prefs.track="s1";applyPrefs();renderDaily();});
$("dailyGoBtn").addEventListener("click",function(){
 var p=dailyPrompt();if(!p)return;
 suggestCat=null;mockActive=false;mockStage="q";
 queue=allPrompts().filter(function(x){return x.track===prefs.track;});
 qIndex=Math.max(0,queue.indexOf(p));openPractice();
});
$("dailySwapBtn").addEventListener("click",function(){
 if(prefs.dailyDate!==todayStr()){prefs.dailyDate=todayStr();prefs.dailyOffset=0;}
 prefs.dailyOffset=(prefs.dailyOffset||0)+1;applyPrefs();renderDaily();
});
$("weeklyCopyBtn").addEventListener("click",function(){
 var text=t("weeklyTitle")+"\n"+weeklyText()+"\n"+t("weeklyNote");
 function done(ok){$("weeklyMsg").textContent=t(ok?"weeklyCopied":"weeklyCopyFail");}
 if(navigator.clipboard&&navigator.clipboard.writeText){
  navigator.clipboard.writeText(text).then(function(){done(true);}).catch(function(){done(false);});
 }else done(false);
});
$("langYueBtn").addEventListener("click",function(){prefs.practiceLang="yue";applyPrefs();renderDaily();if(!$("viewPractice").hidden)renderQuestion(false,true);});
$("langEnBtn").addEventListener("click",function(){prefs.practiceLang="en";applyPrefs();renderDaily();if(!$("viewPractice").hidden)renderQuestion(false,true);});
$("langPthBtn").addEventListener("click",function(){prefs.practiceLang="pth";applyPrefs();renderDaily();if(!$("viewPractice").hidden)renderQuestion(false,true);});
$("suggestGoBtn").addEventListener("click",function(){
 suggestCat=$("suggestGoBtn").getAttribute("data-cat")||"self";
 mockActive=false;mockStage="q";buildQueue();openPractice();
});
$("profileAddBtn").addEventListener("click",addProfile);
$("profileRenameBtn").addEventListener("click",renameProfile);
$("profileDeleteBtn").addEventListener("click",deleteProfile);
$("printSetBtn").addEventListener("click",function(){
 var track=$("printTrackSel").value,cat=$("printCatSel").value;
 var list=allPrompts().filter(function(p){return p.track===track&&(cat==="all"||p.cat===cat);});
 printCards(list,$("printLangSel").value,$("printHintChk").checked);
});
$("printCurrentBtn").addEventListener("click",function(){
 var p=queue[qIndex]||allPrompts().filter(function(x){return x.track===prefs.track;})[0];
 if(p)printCards([p],$("printLangSel").value,$("printHintChk").checked);
});
window.addEventListener("afterprint",function(){document.body.classList.remove("printing-cards");});
$("startBtn").addEventListener("click",function(){
 suggestCat=null;mockActive=false;mockStage="q";buildQueue();openPractice();
});
$("mockStartBtn").addEventListener("click",function(){
 mockActive=true;mockStage="q";mockRecordingIds=[];buildMockQueue();openPractice();
});
$("homeBtn").addEventListener("click",goHome);
$("restLeaveBtn").addEventListener("click",goHome);
$("restBtn").addEventListener("click",function(){
 stopSpeech();stopShadow(true);stopTimer();
 $("viewPractice").hidden=true;$("restOverlay").hidden=false;
 $("resumeBtn").focus();
});
$("resumeBtn").addEventListener("click",function(){
 $("restOverlay").hidden=true;$("viewPractice").hidden=false;
 renderQuestion(true,true);
});
$("skipBtn").addEventListener("click",function(){if(mockActive)mockAdvance(true);});
$("nextBtn").addEventListener("click",function(){
 if(mockActive){mockAdvance(false);return;}
 stopSpeech();qIndex=(qIndex+1)%queue.length;renderQuestion(true);
});
$("prevBtn").addEventListener("click",function(){
 if(mockActive)return;
 stopSpeech();qIndex=(qIndex-1+queue.length)%queue.length;renderQuestion(true);
});
$("hintBtn").addEventListener("click",function(){
 var open=$("hintCard").hidden;$("hintCard").hidden=!open;
 $("hintBtn").setAttribute("aria-expanded",open);$("hintBtn").textContent=open?t("hideHint"):t("showHint");
});
$("readBtn").addEventListener("click",function(){
 if(shadow.active)stopShadow(true);
 if(speaking){stopSpeech();return;}
 if(!window.speechSynthesis){$("savedMsg").textContent=t("readNote");return;}
 var p=queue[qIndex];var u=new SpeechSynthesisUtterance(promptText(p,"q"));
 u.lang=prefs.practiceLang==="en"?"en-GB":prefs.practiceLang==="pth"?"zh-CN":"zh-HK";
 u.rate=0.92;
 var voices=speechSynthesis.getVoices();
 var v=voices.find(function(x){return x.lang&&x.lang.toLowerCase().indexOf(u.lang.toLowerCase().slice(0,5))===0;})||
       (prefs.practiceLang==="yue"?voices.find(function(x){return /yue|cantonese/i.test(x.lang+" "+x.name);}):null);
 if(v)u.voice=v;
 u.onend=u.onerror=function(){speaking=false;$("readBtn").textContent=t("readAloud");};
 speaking=true;$("readBtn").textContent=t("stopRead");speechSynthesis.speak(u);
});
$("timerBtn").addEventListener("click",function(){
 var secs=parseInt($("timerSel").value,10);
 if(!secs){$("timerDisplay").textContent=t("timerOff");return;}
 stopTimer();timerLeft=secs;
 var tick=function(){
   var m=Math.floor(timerLeft/60),s=timerLeft%60;
   $("timerDisplay").textContent=m+":"+(s<10?"0":"")+s;
   if(timerLeft<=0){stopTimer();$("timerDisplay").textContent=t("timerDone");return;}
   timerLeft--;
 };
 tick();timerId=setInterval(tick,1000);
});
$("recStartBtn").addEventListener("click",startRecording);
$("recStopBtn").addEventListener("click",stopRecordingIfAny);
$("recDeleteBtn").addEventListener("click",deleteCurrentRecording);
$("rateForm").addEventListener("submit",function(e){
 e.preventDefault();
 var p=queue[qIndex];if(!p)return;
 var rec;
 if(mockActive&&mockStage==="farewell"){
  rec={date:todayStr(),profileId:prefs.activeProfileId,track:prefs.track,cat:"mock",promptId:queue[0].id,
    promptIds:queue.map(function(x){return x.id;}),mock:true,
    practiceLang:prefs.practiceLang,ratings:Object.assign({},ratings),
    note:$("noteInput").value.trim().slice(0,300)};
  if(mockRecordingIds.length)rec.recordingIds=mockRecordingIds.slice();
  mockRecordingIds=[];
  records.push(rec);save(LS.records,records);renderHistory();
  $("savedMsg").textContent=t("mockSaved");
  return;
 }
 rec={date:todayStr(),profileId:prefs.activeProfileId,track:p.track,cat:p.cat,promptId:p.id,practiceLang:prefs.practiceLang,
   ratings:Object.assign({},ratings),note:$("noteInput").value.trim().slice(0,300)};
 if(currentRecording&&currentRecording.promptId===p.id){
  rec.recordingId=currentRecording.id;
  currentRecording.saved=true;
  updateRecButtons();
 }
 records.push(rec);save(LS.records,records);renderHistory();$("savedMsg").textContent=t("saved");
});
$("clearBtn").addEventListener("click",function(){
 var mine=currentRecords();
 if(!mine.length)return;
 if(window.confirm(fmt(t("clearConfirm"),{name:profileName(activeProfile()),n:mine.length}))){
  mine.forEach(function(r){recordRecordingIds(r).forEach(function(id){idbDelete(id).catch(function(){});});});
  records=records.filter(function(r){return (r.profileId||"default")!==prefs.activeProfileId;});
  save(LS.records,records);
  clearRecordingUI();renderHistory();
 }
});
$("exportBtn").addEventListener("click",function(){
 var clean=currentRecords().map(function(r){
  var c=Object.assign({},r);delete c.recordingId;delete c.recordingIds;return c;
 });
 var prof=activeProfile();
 var blob=new Blob([JSON.stringify({app:"Interview Practice Studio HK",version:VERSION,
   exportedAt:new Date().toISOString(),recordingsIncluded:false,note:t("recExportNote"),
   profile:{id:prof.id,name:profileName(prof)},records:clean},null,2)],{type:"application/json"});
 var safeName=(prof.name||"default").replace(/[^\w\u4e00-\u9fff-]+/g,"-").slice(0,20)||"default";
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);
 a.download="interview-practice-records-"+safeName+".json";a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
});
$("printBtn").addEventListener("click",function(){window.print();});
document.querySelectorAll("[data-font]").forEach(function(b){
 b.addEventListener("click",function(){prefs.font=b.getAttribute("data-font");applyPrefs();});
});
$("contrastChk").addEventListener("change",function(e){prefs.contrast=e.target.checked;applyPrefs();});
$("motionChk").addEventListener("change",function(e){prefs.motion=e.target.checked;applyPrefs();});
document.addEventListener("keydown",function(e){
 if($("viewPractice").hidden||mockActive)return;
 if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;
 if(e.key==="ArrowRight")$("nextBtn").click();
 if(e.key==="ArrowLeft")$("prevBtn").click();
});
// Version check: at most once a day, same-origin, silent offline
function checkUpdate(){
 var st=load(LS.update,{});
 var now=Date.now();
 if(st.lastCheck&&now-st.lastCheck<86400000)return;
 if(st.snoozeUntil&&now<st.snoozeUntil)return;
 fetch("version.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null;}).then(function(j){
   st.lastCheck=now;save(LS.update,st);
   if(!j||!j.version||j.version===VERSION||st.skipped===j.version)return;
   $("updateBody").textContent=fmt(t("updateBody"),{v:j.version});
   $("updateBar").hidden=false;
   $("updateNow").onclick=function(){location.reload();};
   $("updateLater").onclick=function(){st.snoozeUntil=Date.now()+7*86400000;save(LS.update,st);$("updateBar").hidden=true;};
   $("updateSkip").onclick=function(){st.skipped=j.version;save(LS.update,st);$("updateBar").hidden=true;};
 }).catch(function(){/* offline: silent */});
}
$("versionText").textContent=VERSION;
fillCustomForm(null);
applyPrefs();applyI18n();checkUpdate();
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register("sw.js").catch(function(){});
}
window.__app={prefs:function(){return prefs;},records:function(){return records;},
 currentRecords:currentRecords,profiles:function(){return profiles;},
 activeProfile:activeProfile,suggestion:function(){return computeSuggestion(currentRecords());},
 dailyPrompt:dailyPrompt,weeklyText:weeklyText,
 computeSuggestion:computeSuggestion,buildPrintCards:buildPrintCards,
 queue:function(){return queue;},version:VERSION,
 mock:function(){return {active:mockActive,stage:mockStage,index:qIndex};},
 customPrompts:function(){return customPrompts;},
 allPrompts:allPrompts,
 shadow:function(){return {active:shadow.active,idx:shadow.idx,phase:shadow.phase,
  sentences:shadow.sentences.slice(),promptId:shadow.promptId};},
 logic:LOGIC,
 recordingSupported:recSupported};
})();
