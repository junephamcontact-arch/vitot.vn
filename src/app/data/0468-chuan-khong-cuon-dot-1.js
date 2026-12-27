/* June 27/12/2026: bỏ phân trang/tab khối phụ/bước form của đợt không cuộn.
   Cuộn như cũ, thanh cuộn ẩn bằng CSS 0090. Chỉ dọn dấu vết lớp cũ + icon a11y. */
(function(){
"use strict";
function cleanup(){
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
document.addEventListener("DOMContentLoaded",cleanup);cleanup();
window.vitotFitFrame=cleanup;
})();
