(function(){
"use strict";
var VERSION="1.0.0";
var LS={prefs:"interviewPracticeHK.prefs.v1",records:"interviewPracticeHK.records.v1",check:"interviewPracticeHK.checklist.v1",update:"interviewPracticeHK.update.v1"};
var SCENE_EMOJI={park:"🌳🛝🪁🐶",rain:"🌧️☂️🏫",library:"📚💻🤫",city:"🏙️🚌🚦"};
function load(key,fallback){try{var v=localStorage.getItem(key);return v?JSON.parse(v):fallback;}catch(e){return fallback;}}
function save(key,val){try{localStorage.setItem(key,JSON.stringify(val));}catch(e){}}
var prefs=Object.assign({lang:"zh-Hant",mode:"simple",font:"normal",contrast:false,motion:false,track:"p1",cat:"all",practiceLang:"yue"},load(LS.prefs,{}));
var records=load(LS.records,[]);
var checklistState=load(LS.check,{});
var queue=[],qIndex=0,ratings={},timerId=null,timerLeft=0,speaking=false;
function $(id){return document.getElementById(id);}
function t(key){var d=window.I18N[prefs.lang]||window.I18N["zh-Hant"];return d[key]!==undefined?d[key]:(window.I18N["zh-Hant"][key]||key);}
function fmt(s,map){return String(s).replace(/\{(\w+)\}/g,function(m,k){return map[k]!==undefined?map[k]:m;});}
function promptText(p,field){
 if(prefs.practiceLang==="en")return p[field].en;
 return p[field][prefs.lang==="zh-Hans"?"zh-Hans":"zh-Hant"];
}
function applyI18n(){
 document.documentElement.lang=prefs.lang;
 document.querySelectorAll("[data-i18n]").forEach(function(el){
   var v=t(el.getAttribute("data-i18n"));
   if(typeof v==="string")el.textContent=v;
 });
 $("langSel").value=prefs.lang;
 renderChecklist();renderHistory();renderCats();updateDone();
 if(!$("viewPractice").hidden)renderQuestion(false);
}
function applyPrefs(){
 document.body.className="mode-"+prefs.mode+(prefs.font!=="normal"?" font-"+prefs.font:"")+(prefs.contrast?" contrast":"")+(prefs.motion?" reduce-motion":"");
 $("modeSimple").setAttribute("aria-pressed",prefs.mode==="simple");
 $("modeAdvanced").setAttribute("aria-pressed",prefs.mode==="advanced");
 $("trackP1Btn").setAttribute("aria-pressed",prefs.track==="p1");
 $("trackS1Btn").setAttribute("aria-pressed",prefs.track==="s1");
 $("langYueBtn").setAttribute("aria-pressed",prefs.practiceLang==="yue");
 $("langEnBtn").setAttribute("aria-pressed",prefs.practiceLang==="en");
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
function buildQueue(){
 queue=window.PROMPTS.filter(function(p){return p.track===prefs.track&&(prefs.mode==="simple"||prefs.cat==="all"||p.cat===prefs.cat);});
 qIndex=0;
}
function renderQuestion(focus){
 var p=queue[qIndex];if(!p)return;
 ratings={};$("noteInput").value="";$("savedMsg").textContent="";$("encourage").textContent="";
 $("qCounter").textContent=fmt(t("questionOf"),{a:qIndex+1,b:queue.length});
 $("qCat").textContent=t("cat_"+p.cat)+" · "+(prefs.track==="p1"?t("trackP1"):t("trackS1"));
 $("qText").textContent=promptText(p,"q");
 $("hintText").textContent=promptText(p,"hint");
 $("hintCard").hidden=true;$("hintBtn").setAttribute("aria-expanded","false");$("hintBtn").textContent=t("showHint");
 if(p.scene){$("sceneCard").hidden=false;$("sceneEmoji").textContent=SCENE_EMOJI[p.scene]||"🖼️";$("sceneLabel").textContent=t("scene_"+p.scene);}
 else $("sceneCard").hidden=true;
 stopTimer();$("timerDisplay").textContent="";
 renderRatingDims();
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
function updateDone(){$("doneCount").textContent=fmt(t("doneCount"),{n:records.length});}
function renderHistory(){
 var list=$("historyList");list.innerHTML="";
 $("historyEmpty").hidden=records.length>0;
 records.slice().reverse().slice(0,30).forEach(function(r){
   var li=document.createElement("li");
   var dims=window.RATING_DIMS.map(function(d){return t("dim_"+d)+" "+(r.ratings&&r.ratings[d]?"🌱🌿🌳".slice(0,0)+["","🌱","🌿","🌳"][r.ratings[d]]:"—");}).join(" · ");
   li.textContent=r.date+" · "+(r.track==="p1"?t("trackP1"):t("trackS1"))+" · "+t("cat_"+r.cat)+" · "+(r.practiceLang==="en"?"English":"廣東話")+" — "+dims+(r.note?" — "+r.note:"");
   list.appendChild(li);
 });
 renderStats();updateDone();
}
function renderStats(){
 var box=$("statsBox");if(!box)return;box.innerHTML="";
 if(prefs.mode!=="advanced"||!records.length)return;
 var h=document.createElement("h3");h.textContent=t("statsTitle");box.appendChild(h);
 var grid=document.createElement("div");grid.className="stats-grid";
 var byCat={},byTrack={p1:0,s1:0},sums={},counts={};
 records.forEach(function(r){
   byCat[r.cat]=(byCat[r.cat]||0)+1;byTrack[r.track]=(byTrack[r.track]||0)+1;
   window.RATING_DIMS.forEach(function(d){if(r.ratings&&r.ratings[d]){sums[d]=(sums[d]||0)+r.ratings[d];counts[d]=(counts[d]||0)+1;}});
 });
 function block(title,lines){
   var d=document.createElement("div");var hh=document.createElement("strong");hh.textContent=title;d.appendChild(hh);
   var ul=document.createElement("ul");
   lines.forEach(function(s){var li=document.createElement("li");li.textContent=s;ul.appendChild(li);});
   d.appendChild(ul);return d;
 }
 grid.appendChild(block(t("statsByCat"),window.CATEGORIES.map(function(c){return t("cat_"+c)+"："+(byCat[c]||0);})));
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
// Events
$("modeSimple").addEventListener("click",function(){prefs.mode="simple";applyPrefs();renderHistory();});
$("modeAdvanced").addEventListener("click",function(){prefs.mode="advanced";applyPrefs();renderHistory();});
$("langSel").addEventListener("change",function(e){prefs.lang=e.target.value;applyPrefs();applyI18n();});
$("trackP1Btn").addEventListener("click",function(){prefs.track="p1";applyPrefs();});
$("trackS1Btn").addEventListener("click",function(){prefs.track="s1";applyPrefs();});
$("langYueBtn").addEventListener("click",function(){prefs.practiceLang="yue";applyPrefs();if(!$("viewPractice").hidden)renderQuestion(false);});
$("langEnBtn").addEventListener("click",function(){prefs.practiceLang="en";applyPrefs();if(!$("viewPractice").hidden)renderQuestion(false);});
$("startBtn").addEventListener("click",function(){
 buildQueue();$("viewHome").hidden=true;$("viewPractice").hidden=false;renderQuestion(true);
 $("viewPractice").scrollIntoView({behavior:prefs.motion?"auto":"smooth"});
});
$("homeBtn").addEventListener("click",function(){stopSpeech();stopTimer();$("viewPractice").hidden=true;$("viewHome").hidden=false;});
$("nextBtn").addEventListener("click",function(){stopSpeech();qIndex=(qIndex+1)%queue.length;renderQuestion(true);});
$("prevBtn").addEventListener("click",function(){stopSpeech();qIndex=(qIndex-1+queue.length)%queue.length;renderQuestion(true);});
$("hintBtn").addEventListener("click",function(){
 var open=$("hintCard").hidden;$("hintCard").hidden=!open;
 $("hintBtn").setAttribute("aria-expanded",open);$("hintBtn").textContent=open?t("hideHint"):t("showHint");
});
$("readBtn").addEventListener("click",function(){
 if(speaking){stopSpeech();return;}
 if(!window.speechSynthesis){$("savedMsg").textContent=t("readNote");return;}
 var p=queue[qIndex];var u=new SpeechSynthesisUtterance(promptText(p,"q"));
 u.lang=prefs.practiceLang==="en"?"en-GB":(prefs.lang==="zh-Hans"?"zh-CN":"zh-HK");
 u.rate=0.92;
 var voices=speechSynthesis.getVoices();
 var v=voices.find(function(x){return x.lang&&x.lang.toLowerCase().indexOf(u.lang.toLowerCase().slice(0,5))===0;})||
       (prefs.practiceLang!=="en"?voices.find(function(x){return /yue|cantonese/i.test(x.lang+" "+x.name);}):null);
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
$("rateForm").addEventListener("submit",function(e){
 e.preventDefault();
 var p=queue[qIndex];if(!p)return;
 var today=new Date();var date=today.getFullYear()+"-"+String(today.getMonth()+1).padStart(2,"0")+"-"+String(today.getDate()).padStart(2,"0");
 records.push({date:date,track:p.track,cat:p.cat,promptId:p.id,practiceLang:prefs.practiceLang,ratings:Object.assign({},ratings),note:$("noteInput").value.trim().slice(0,300)});
 save(LS.records,records);renderHistory();$("savedMsg").textContent=t("saved");
});
$("clearBtn").addEventListener("click",function(){
 if(!records.length)return;
 if(window.confirm(t("clearConfirm"))){records=[];save(LS.records,records);renderHistory();}
});
$("exportBtn").addEventListener("click",function(){
 var blob=new Blob([JSON.stringify({app:"Interview Practice Studio HK",version:VERSION,exportedAt:new Date().toISOString(),records:records},null,2)],{type:"application/json"});
 var a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="interview-practice-records.json";a.click();
 setTimeout(function(){URL.revokeObjectURL(a.href);},2000);
});
$("printBtn").addEventListener("click",function(){window.print();});
document.querySelectorAll("[data-font]").forEach(function(b){
 b.addEventListener("click",function(){prefs.font=b.getAttribute("data-font");applyPrefs();});
});
$("contrastChk").addEventListener("change",function(e){prefs.contrast=e.target.checked;applyPrefs();});
$("motionChk").addEventListener("change",function(e){prefs.motion=e.target.checked;applyPrefs();});
document.addEventListener("keydown",function(e){
 if($("viewPractice").hidden)return;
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
applyPrefs();applyI18n();checkUpdate();
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
 navigator.serviceWorker.register("sw.js").catch(function(){});
}
window.__app={prefs:function(){return prefs;},records:function(){return records;},queue:function(){return queue;},version:VERSION};
})();
