/* June 27/12/2026 batch1 no-scroll: pagination auto rows, secondary tabs,
   long-form steps, icon tooltip/aria. Layout only. */
(function(){
"use strict";
var busy=false;
function rowsOf(t){return Array.prototype.slice.call(t.querySelectorAll("tbody>tr")).filter(function(r){return !r.classList.contains("vt-pager-row")})}
function paginateTable(t){
  if(t.closest("#scrim")||t.dataset.vtNoPager)return;
  var rows=rowsOf(t); if(rows.length<4)return;
  var host=t.closest(".table-wrap,.tbl-wrap,.panel,.card")||t.parentElement; if(!host)return;
  var pager=host.querySelector(":scope>.vt-pager");
  var avail=Math.max(180,(document.getElementById("content")||document.body).clientHeight-260);
  var rh=Math.max(36,rows[0].getBoundingClientRect().height||44);
  var per=Math.max(3,Math.min(rows.length,Math.floor(avail/rh)));
  if(per>=rows.length){rows.forEach(function(r){r.style.display=""});if(pager)pager.remove();return}
  var page=Math.min(parseInt(t.dataset.vtPage||"0",10)||0,Math.ceil(rows.length/per)-1);
  t.dataset.vtPage=String(page);
  rows.forEach(function(r,i){r.style.display=(i>=page*per&&i<(page+1)*per)?"":"none"});
  if(!pager){pager=document.createElement("div");pager.className="vt-pager";host.appendChild(pager)}
  pager.innerHTML='<button type="button" data-vt-prev aria-label="Trang trước" title="Trang trước">‹</button><span>Trang '+(page+1)+"/"+Math.ceil(rows.length/per)+'</span><button type="button" data-vt-next aria-label="Trang sau" title="Trang sau">›</button>';
  pager.querySelector("[data-vt-prev]").disabled=page===0;
  pager.querySelector("[data-vt-next]").disabled=page>=Math.ceil(rows.length/per)-1;
  pager.querySelector("[data-vt-prev]").onclick=function(){t.dataset.vtPage=String(page-1);paginateTable(t)};
  pager.querySelector("[data-vt-next]").onclick=function(){t.dataset.vtPage=String(page+1);paginateTable(t)};
}
function sectionTabs(content){
  if(content.dataset.vtSecDone===location.hash+content.children.length)return;
  var root=content.firstElementChild||content;
  var panels=Array.prototype.slice.call(root.children).filter(function(el){
    return el.matches&&el.matches(".panel,.card,section")&&el.offsetHeight>120&&!el.querySelector("table")===false||el.matches&&el.matches(".panel,.card,section")&&el.offsetHeight>220;
  });
  /* Chỉ tab hoá khi màn thật sự tràn khung và có >=3 khối phụ lớn. */
  if(panels.length<3||root.scrollHeight<=content.clientHeight*1.12)return;
  if(root.querySelector(":scope>.vt-sec-tabs"))return;
  var tabs=document.createElement("div");tabs.className="vt-sec-tabs";tabs.setAttribute("role","tablist");
  panels.forEach(function(p,i){
    var h=p.querySelector("h2,h3,h4,.panel-title,.card-title");
    var label=(h&&h.textContent.trim().slice(0,28))||("Mục "+(i+1));
    var b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("role","tab");
    b.setAttribute("aria-selected",i===0?"true":"false");if(i===0)b.className="on";
    if(i>0)p.classList.add("vt-sec-hidden");
    b.onclick=function(){panels.forEach(function(x,j){x.classList.toggle("vt-sec-hidden",j!==i)});Array.prototype.forEach.call(tabs.children,function(x,j){x.classList.toggle("on",j===i);x.setAttribute("aria-selected",j===i?"true":"false")});fit()};
    tabs.appendChild(b);
  });
  root.insertBefore(tabs,panels[0]);
  content.dataset.vtSecDone=location.hash+content.children.length;
}
function formSteps(){
  var body=document.getElementById("modalBody"); if(!body||body.dataset.vtSteps)return;
  var fields=Array.prototype.slice.call(body.querySelectorAll(":scope .field, :scope label.field"));
  if(fields.length<9)return;
  body.dataset.vtSteps="1";
  var per=window.innerWidth<768?5:8, groups=Math.ceil(fields.length/per), nav=document.createElement("div");
  nav.className="vt-form-steps";
  for(var g=0;g<groups;g++){(function(g){
    var b=document.createElement("button");b.type="button";b.textContent="Bước "+(g+1)+"/"+groups;if(g===0)b.className="on";
    b.onclick=function(){fields.forEach(function(f,i){f.style.display=Math.floor(i/per)===g?"":"none"});Array.prototype.forEach.call(nav.children,function(x,j){x.classList.toggle("on",j===g)})};
    nav.appendChild(b);
  })(g)}
  fields.forEach(function(f,i){if(i>=per)f.style.display="none"});
  body.insertBefore(nav,body.firstChild);
}
function iconA11y(){
  document.querySelectorAll("button").forEach(function(b){
    var label=b.getAttribute("aria-label")||b.title||b.textContent.trim();
    if(label&&!b.title)b.title=label;
    if(label&&!b.getAttribute("aria-label")&&!b.textContent.trim())b.setAttribute("aria-label",label);
  });
}
function fit(){
  if(busy)return;busy=true;
  requestAnimationFrame(function(){busy=false;
    var c=document.getElementById("content");if(!c)return;
    try{sectionTabs(c)}catch(e){}
    c.querySelectorAll("table").forEach(function(t){try{paginateTable(t)}catch(e){}});
    try{formSteps()}catch(e){}
    iconA11y();
  });
}
new MutationObserver(function(m){if(m.some(function(x){return x.addedNodes.length}))fit()}).observe(document.body,{childList:true,subtree:true});
window.addEventListener("resize",fit);window.addEventListener("hashchange",fit);
document.addEventListener("DOMContentLoaded",fit);fit();
window.vitotFitFrame=fit;
})();
