// 原創 SVG 場景插圖（本項目原創繪製，唔用外部圖片）。
// Original inline SVG scenes drawn for this project. No external images.
// 每個場景用形狀同標記區分，唔淨靠顏色；aria-label 由 app.js 按介面語言設定。
(function(){
"use strict";
function svg(inner){
 return '<svg viewBox="0 0 320 180" width="100%" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+inner+'</svg>';
}
var sky='<rect x="0" y="0" width="320" height="180" fill="#e8f4f1"/>';
var ground='<rect x="0" y="140" width="320" height="40" fill="#cfe8d8"/>';
function person(x,y,shirt){
 return '<circle cx="'+x+'" cy="'+y+'" r="9" fill="#f2c9a0" stroke="#8a6d4f" stroke-width="1.5"/>'
 +'<rect x="'+(x-8)+'" y="'+(y+9)+'" width="16" height="24" rx="6" fill="'+shirt+'"/>'
 +'<line x1="'+(x-4)+'" y1="'+(y+33)+'" x2="'+(x-5)+'" y2="'+(y+48)+'" stroke="#4b5563" stroke-width="4" stroke-linecap="round"/>'
 +'<line x1="'+(x+4)+'" y1="'+(y+33)+'" x2="'+(x+5)+'" y2="'+(y+48)+'" stroke="#4b5563" stroke-width="4" stroke-linecap="round"/>';
}
window.SCENES={
park:svg(sky+ground
 +'<circle cx="282" cy="32" r="16" fill="#f6c453" stroke="#d99a26" stroke-width="2"/>'
 +'<rect x="42" y="86" width="10" height="56" fill="#8a6d4f"/>'
 +'<circle cx="47" cy="66" r="30" fill="#7fb069"/><circle cx="28" cy="82" r="18" fill="#95c184"/><circle cx="68" cy="82" r="18" fill="#6a9a58"/>'
 +'<path d="M120 142 L168 96 L178 96 L140 142 Z" fill="#e8a13c" stroke="#b97a1e" stroke-width="2"/>'
 +'<rect x="164" y="88" width="6" height="54" fill="#6b7280"/><rect x="116" y="132" width="6" height="12" fill="#6b7280"/>'
 +'<path d="M238 30 L258 48 L238 66 L218 48 Z" fill="#e07a5f" stroke="#b3553f" stroke-width="2"/>'
 +'<path d="M238 66 q-6 22 -22 34" fill="none" stroke="#6b7280" stroke-width="1.8" stroke-dasharray="4 3"/>'
 +person(196,96,"#3d8bfd")
 +'<ellipse cx="96" cy="150" rx="16" ry="9" fill="#c9a27a" stroke="#8a6d4f" stroke-width="1.5"/>'
 +'<circle cx="112" cy="142" r="7" fill="#c9a27a" stroke="#8a6d4f" stroke-width="1.5"/>'
 +'<path d="M82 146 q-8 -8 -4 -14" fill="none" stroke="#8a6d4f" stroke-width="3" stroke-linecap="round"/>'
 +'<line x1="88" y1="158" x2="88" y2="168" stroke="#8a6d4f" stroke-width="3"/><line x1="104" y1="158" x2="104" y2="168" stroke="#8a6d4f" stroke-width="3"/>'),
rain:svg('<rect x="0" y="0" width="320" height="180" fill="#dde7ee"/>'+ground
 +'<ellipse cx="80" cy="34" rx="46" ry="18" fill="#9fb3c4"/><ellipse cx="200" cy="28" rx="56" ry="20" fill="#8fa6ba"/><ellipse cx="292" cy="38" rx="36" ry="15" fill="#9fb3c4"/>'
 +'<g stroke="#5b84a8" stroke-width="2.4" stroke-linecap="round">'
 +'<line x1="50" y1="62" x2="44" y2="78"/><line x1="90" y1="62" x2="84" y2="78"/><line x1="130" y1="58" x2="124" y2="74"/>'
 +'<line x1="230" y1="58" x2="224" y2="74"/><line x1="270" y1="62" x2="264" y2="78"/><line x1="60" y1="96" x2="54" y2="112"/>'
 +'<line x1="262" y1="96" x2="256" y2="112"/></g>'
 +'<rect x="118" y="66" width="104" height="76" fill="#f3e2c2" stroke="#b39b6d" stroke-width="2"/>'
 +'<path d="M108 68 L170 38 L232 68 Z" fill="#b3553f"/>'
 +'<rect x="156" y="102" width="28" height="40" fill="#7a5c3e"/>'
 +'<rect x="130" y="80" width="20" height="18" fill="#bcd6e8" stroke="#7a9bb5" stroke-width="1.5"/>'
 +'<rect x="192" y="80" width="20" height="18" fill="#bcd6e8" stroke="#7a9bb5" stroke-width="1.5"/>'
 +'<path d="M62 108 a26 26 0 0 1 52 0 Z" fill="#e07a5f" stroke="#b3553f" stroke-width="2"/>'
 +'<line x1="88" y1="108" x2="88" y2="132" stroke="#4b5563" stroke-width="3"/>'
 +person(88,116,"#f6c453")
 +'<ellipse cx="170" cy="158" rx="52" ry="7" fill="#a8c6dd"/><ellipse cx="88" cy="170" rx="30" ry="5" fill="#a8c6dd"/>'),
library:svg('<rect x="0" y="0" width="320" height="180" fill="#f5efe3"/>'
 +'<rect x="0" y="148" width="320" height="32" fill="#d9c7a7"/>'
 +'<rect x="22" y="30" width="120" height="118" fill="#a97c50"/>'
 +'<g><rect x="30" y="40" width="12" height="38" fill="#c1666b"/><rect x="44" y="36" width="12" height="42" fill="#4f772d"/>'
 +'<rect x="58" y="42" width="12" height="36" fill="#577590"/><rect x="72" y="38" width="12" height="40" fill="#f6c453"/>'
 +'<rect x="86" y="40" width="12" height="38" fill="#7d5ba6"/><rect x="100" y="44" width="12" height="34" fill="#43aa8b"/>'
 +'<rect x="114" y="38" width="12" height="40" fill="#e07a5f"/></g>'
 +'<rect x="26" y="80" width="112" height="6" fill="#8a623e"/>'
 +'<g><rect x="32" y="92" width="12" height="36" fill="#577590"/><rect x="46" y="96" width="12" height="32" fill="#f6c453"/>'
 +'<rect x="60" y="90" width="12" height="38" fill="#c1666b"/><rect x="74" y="94" width="12" height="34" fill="#43aa8b"/>'
 +'<rect x="88" y="92" width="12" height="36" fill="#e07a5f"/><rect x="102" y="96" width="12" height="32" fill="#7d5ba6"/></g>'
 +'<rect x="170" y="118" width="118" height="10" rx="3" fill="#a97c50"/>'
 +'<rect x="182" y="128" width="8" height="26" fill="#8a623e"/><rect x="268" y="128" width="8" height="26" fill="#8a623e"/>'
 +'<path d="M204 118 l14 -8 14 8 -14 5 Z" fill="#ffffff" stroke="#9aa3ad" stroke-width="1.5"/>'
 +'<line x1="218" y1="110" x2="218" y2="123" stroke="#9aa3ad" stroke-width="1.5"/>'
 +person(196,72,"#577590")+person(258,72,"#c1666b")
 +'<circle cx="288" cy="42" r="17" fill="#ffffff" stroke="#8a623e" stroke-width="2.5"/>'
 +'<line x1="288" y1="42" x2="288" y2="31" stroke="#374151" stroke-width="2.4" stroke-linecap="round"/>'
 +'<line x1="288" y1="42" x2="296" y2="46" stroke="#374151" stroke-width="2.4" stroke-linecap="round"/>'),
city:svg(sky
 +'<rect x="0" y="138" width="320" height="42" fill="#b9c0c9"/>'
 +'<rect x="14" y="36" width="52" height="104" fill="#9db4c8"/><rect x="76" y="18" width="58" height="122" fill="#b7c9d9"/>'
 +'<rect x="238" y="28" width="56" height="112" fill="#a8bfd2"/>'
 +'<g fill="#fdf3c9"><rect x="24" y="48" width="12" height="14"/><rect x="44" y="48" width="12" height="14"/>'
 +'<rect x="24" y="74" width="12" height="14"/><rect x="44" y="74" width="12" height="14"/>'
 +'<rect x="88" y="32" width="13" height="15"/><rect x="110" y="32" width="13" height="15"/>'
 +'<rect x="88" y="60" width="13" height="15"/><rect x="110" y="60" width="13" height="15"/>'
 +'<rect x="88" y="88" width="13" height="15"/><rect x="110" y="88" width="13" height="15"/>'
 +'<rect x="250" y="44" width="13" height="15"/><rect x="272" y="44" width="13" height="15"/>'
 +'<rect x="250" y="72" width="13" height="15"/><rect x="272" y="72" width="13" height="15"/></g>'
 +'<rect x="140" y="96" width="86" height="40" rx="9" fill="#f6c453" stroke="#c9932b" stroke-width="2"/>'
 +'<rect x="148" y="104" width="18" height="16" fill="#cfe6f5"/><rect x="170" y="104" width="18" height="16" fill="#cfe6f5"/>'
 +'<rect x="192" y="104" width="18" height="16" fill="#cfe6f5"/>'
 +'<circle cx="158" cy="138" r="9" fill="#374151"/><circle cx="208" cy="138" r="9" fill="#374151"/>'
 +'<rect x="296" y="66" width="16" height="46" rx="5" fill="#374151"/>'
 +'<circle cx="304" cy="76" r="5.5" fill="#e05252"/><circle cx="304" cy="89" r="5.5" fill="#f6c453"/><circle cx="304" cy="102" r="5.5" fill="#43aa8b"/>'
 +'<rect x="302" y="112" width="4" height="30" fill="#6b7280"/>'
 +'<g fill="#ffffff"><rect x="20" y="156" width="34" height="7"/><rect x="70" y="156" width="34" height="7"/>'
 +'<rect x="120" y="156" width="34" height="7"/><rect x="170" y="156" width="34" height="7"/><rect x="220" y="156" width="34" height="7"/></g>'),
classroom:svg('<rect x="0" y="0" width="320" height="180" fill="#f7f1e3"/>'
 +'<rect x="0" y="150" width="320" height="30" fill="#e3d3b4"/>'
 +'<rect x="56" y="24" width="168" height="82" rx="6" fill="#2f5d50"/>'
 +'<rect x="56" y="24" width="168" height="82" rx="6" fill="none" stroke="#a97c50" stroke-width="5"/>'
 +'<path d="M78 52 h70 M78 72 h96 M78 92 h54" stroke="#e8f4f1" stroke-width="4" stroke-linecap="round"/>'
 +'<circle cx="196" cy="58" r="13" fill="none" stroke="#f6c453" stroke-width="3"/>'
 +'<circle cx="272" cy="46" r="19" fill="#ffffff" stroke="#8a623e" stroke-width="3"/>'
 +'<line x1="272" y1="46" x2="272" y2="33" stroke="#374151" stroke-width="2.6" stroke-linecap="round"/>'
 +'<line x1="272" y1="46" x2="282" y2="50" stroke="#374151" stroke-width="2.6" stroke-linecap="round"/>'
 +person(258,84,"#e07a5f")
 +'<g><rect x="44" y="128" width="56" height="9" rx="3" fill="#c99a63"/><rect x="52" y="137" width="7" height="20" fill="#a97c50"/><rect x="86" y="137" width="7" height="20" fill="#a97c50"/></g>'
 +'<g><rect x="132" y="128" width="56" height="9" rx="3" fill="#c99a63"/><rect x="140" y="137" width="7" height="20" fill="#a97c50"/><rect x="174" y="137" width="7" height="20" fill="#a97c50"/></g>'
 +person(72,96,"#3d8bfd")+person(160,96,"#43aa8b")
 +'<rect x="60" y="118" width="24" height="10" fill="#ffffff" stroke="#9aa3ad" stroke-width="1.4"/>'
 +'<rect x="148" y="118" width="24" height="10" fill="#ffffff" stroke="#9aa3ad" stroke-width="1.4"/>'),
birthday:svg('<rect x="0" y="0" width="320" height="180" fill="#fdf3e7"/>'
 +'<path d="M0 14 Q80 44 160 16 Q240 -6 320 20" fill="none" stroke="#b39b6d" stroke-width="2"/>'
 +'<path d="M36 26 l12 20 l-22 2 Z" fill="#e07a5f"/><path d="M96 30 l12 20 l-22 2 Z" fill="#43aa8b"/>'
 +'<path d="M156 22 l12 20 l-22 2 Z" fill="#f6c453"/><path d="M216 16 l12 20 l-22 2 Z" fill="#7d5ba6"/>'
 +'<path d="M272 20 l12 20 l-22 2 Z" fill="#577590"/>'
 +'<ellipse cx="46" cy="86" rx="17" ry="21" fill="#e8a0b4"/><path d="M46 107 q-4 14 2 26" fill="none" stroke="#9aa3ad" stroke-width="1.8"/>'
 +'<ellipse cx="280" cy="82" rx="17" ry="21" fill="#8fc1d4"/><path d="M280 103 q4 14 -2 28" fill="none" stroke="#9aa3ad" stroke-width="1.8"/>'
 +'<rect x="86" y="140" width="148" height="10" rx="3" fill="#c99a63"/>'
 +'<rect x="100" y="150" width="8" height="24" fill="#a97c50"/><rect x="212" y="150" width="8" height="24" fill="#a97c50"/>'
 +'<rect x="118" y="112" width="84" height="30" rx="5" fill="#f7c8d8" stroke="#d18aa5" stroke-width="2"/>'
 +'<rect x="132" y="90" width="56" height="24" rx="5" fill="#ffffff" stroke="#d9c7a7" stroke-width="2"/>'
 +'<g stroke="#577590" stroke-width="3"><line x1="146" y1="90" x2="146" y2="76"/><line x1="160" y1="90" x2="160" y2="74"/><line x1="174" y1="90" x2="174" y2="76"/></g>'
 +'<g fill="#f6a83c"><ellipse cx="146" cy="70" rx="4" ry="7"/><ellipse cx="160" cy="68" rx="4" ry="7"/><ellipse cx="174" cy="70" rx="4" ry="7"/></g>'
 +person(96,102,"#43aa8b")+person(232,102,"#e07a5f")),
market:svg('<rect x="0" y="0" width="320" height="180" fill="#eef6ee"/>'
 +'<rect x="0" y="146" width="320" height="34" fill="#d8cbb2"/>'
 +'<path d="M28 58 L150 58 L138 34 L40 34 Z" fill="#c1666b"/>'
 +'<path d="M58 34 L72 58 L88 34 Z M102 34 L116 58 L130 34 Z" fill="#f3e2c2"/>'
 +'<rect x="40" y="58" width="7" height="88" fill="#8a623e"/><rect x="132" y="58" width="7" height="88" fill="#8a623e"/>'
 +'<rect x="36" y="106" width="108" height="12" fill="#a97c50"/>'
 +'<g><circle cx="56" cy="98" r="10" fill="#e05252"/><circle cx="78" cy="96" r="10" fill="#f6a83c"/>'
 +'<circle cx="100" cy="98" r="10" fill="#7fb069"/><circle cx="122" cy="96" r="10" fill="#f6c453"/>'
 +'<path d="M56 88 q2 -6 8 -7 M78 86 q2 -6 8 -7 M100 88 q2 -6 8 -7" stroke="#4f772d" stroke-width="2.4" fill="none"/></g>'
 +'<rect x="44" y="122" width="40" height="24" fill="#c99a63" stroke="#a97c50" stroke-width="2"/>'
 +'<path d="M44 130 h40 M44 138 h40" stroke="#a97c50" stroke-width="2"/>'
 +'<rect x="94" y="122" width="40" height="24" fill="#c99a63" stroke="#a97c50" stroke-width="2"/>'
 +'<path d="M94 130 h40 M94 138 h40" stroke="#a97c50" stroke-width="2"/>'
 +person(196,92,"#577590")+person(256,92,"#f6c453")
 +'<path d="M214 118 h26 l-4 26 h-18 Z" fill="#e8a13c" stroke="#b97a1e" stroke-width="2"/>'
 +'<circle cx="224" cy="114" r="7" fill="#e05252"/><circle cx="236" cy="115" r="7" fill="#7fb069"/>'),
station:svg('<rect x="0" y="0" width="320" height="180" fill="#e6edf3"/>'
 +'<rect x="0" y="132" width="320" height="48" fill="#c3ccd6"/>'
 +'<rect x="0" y="132" width="320" height="8" fill="#f6c453"/>'
 +'<g fill="#374151"><rect x="10" y="136" width="18" height="4"/><rect x="46" y="136" width="18" height="4"/>'
 +'<rect x="82" y="136" width="18" height="4"/><rect x="118" y="136" width="18" height="4"/>'
 +'<rect x="154" y="136" width="18" height="4"/><rect x="190" y="136" width="18" height="4"/>'
 +'<rect x="226" y="136" width="18" height="4"/><rect x="262" y="136" width="18" height="4"/></g>'
 +'<rect x="18" y="52" width="196" height="66" rx="14" fill="#4f86a8" stroke="#37637f" stroke-width="2.5"/>'
 +'<rect x="18" y="88" width="196" height="12" fill="#f6c453"/>'
 +'<g fill="#dff0fa"><rect x="32" y="64" width="26" height="20" rx="3"/><rect x="66" y="64" width="26" height="20" rx="3"/>'
 +'<rect x="100" y="64" width="26" height="20" rx="3"/><rect x="150" y="64" width="24" height="44" rx="3"/></g>'
 +'<line x1="162" y1="64" x2="162" y2="108" stroke="#37637f" stroke-width="2"/>'
 +'<circle cx="52" cy="124" r="10" fill="#374151"/><circle cx="180" cy="124" r="10" fill="#374151"/>'
 +'<rect x="238" y="20" width="64" height="26" rx="5" fill="#2f5d50"/>'
 +'<circle cx="254" cy="33" r="7" fill="#ffffff"/><path d="M266 33 h26" stroke="#ffffff" stroke-width="4" stroke-linecap="round"/>'
 +'<circle cx="270" cy="74" r="18" fill="#ffffff" stroke="#37637f" stroke-width="3"/>'
 +'<line x1="270" y1="74" x2="270" y2="61" stroke="#374151" stroke-width="2.6" stroke-linecap="round"/>'
 +'<line x1="270" y1="74" x2="280" y2="78" stroke="#374151" stroke-width="2.6" stroke-linecap="round"/>'
 +person(244,98,"#e07a5f")+person(292,98,"#43aa8b"))
};
})();
