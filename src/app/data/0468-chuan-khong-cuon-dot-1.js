/* June 27/12/2026: bỏ phân trang/tab khối phụ/bước form của đợt không cuộn.
   Cuộn như cũ, thanh cuộn ẩn bằng CSS 0090. Chỉ dọn dấu vết lớp cũ + icon a11y. */
(function(){
"use strict";
function cleanup(){
  var content=document.getElementById("content");
  if(content&&content.tabIndex<0){content.tabIndex=0;content.setAttribute("aria-label","Nội dung")}
  document.querySelectorAll(".vt-pager,.vt-sec-tabs,.vt-form-steps").forEach(function(el){el.remove()});
  document.querySelectorAll(".vt-sec-hidden").forEach(function(el){el.classList.remove("vt-sec-hidden")});
  document.querySelectorAll("#content table tbody>tr").forEach(function(r){if(r.style.display==="none")r.style.display=""});
  var body=document.getElementById("modalBody");
  if(body){delete body.dataset.vtSteps;body.querySelectorAll(":scope .field, :scope label.field").forEach(function(f){if(f.style.display==="none")f.style.display=""})}
  document.querySelectorAll("button").forEach(function(b){
    var label=b.getAttribute("aria-label")||b.title||b.textContent.trim();
    if(label&&!b.title)b.title=label;
    if(label&&!b.getAttribute("aria-label")&&!b.textContent.trim())b.setAttribute("aria-label",label);
  });
}
new MutationObserver(function(m){if(m.some(function(x){return x.addedNodes.length}))requestAnimationFrame(cleanup)}).observe(document.body,{childList:true,subtree:true});
document.addEventListener("keydown",function(e){
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
  var t=e.target;
  if(t&&(t.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))return;
  if(document.querySelector(".scrim.open,#scrim.open,.overlay.open,.vt-loading"))return;
  var c=document.getElementById("content");if(!c)return;
  var step=Math.max(120,c.clientHeight*.85),dy=0;
  if(e.key==="PageDown")dy=step;
  else if(e.key==="PageUp")dy=-step;
  else if(e.key==="ArrowDown")dy=64;
  else if(e.key==="ArrowUp")dy=-64;
  else if(e.key==="Home")dy=-c.scrollHeight;
  else if(e.key==="End")dy=c.scrollHeight;
  else if(e.key===" "&&!(t&&/^(BUTTON|A)$/.test(t.tagName)))dy=e.shiftKey?-step:step;
  if(dy){e.preventDefault();c.scrollBy({top:dy,behavior:"smooth"})}
});
document.addEventListener("DOMContentLoaded",cleanup);cleanup();
window.vitotFitFrame=cleanup;
})();
