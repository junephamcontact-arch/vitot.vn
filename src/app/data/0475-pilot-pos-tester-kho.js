"use strict";
/* Pilot POS 28/12/2026: chỉ Tester Kho, chỉ đọc danh mục/tồn/giá/ĐVT.
   Tài khoản khác không thấy panel; máy chủ cũng chặn 403. */
(function(){
  if(window.__vt475)return; window.__vt475=true;
  function norm(x){return String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim();}
  function isTester(){var u=window.VITOT_AUTH_USER||{};return document.body.classList.contains("authed")&&norm(u.name)==="tester kho"&&["kho","tester"].includes(String(u.dept||""));}
  function esc(x){return String(x==null?"":x).replace(/[&<>\"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function money(x){return (Number(x)||0).toLocaleString("vi-VN")+"đ";}
  var timer=0,lastScreen="";
  function mount(){
    var old=document.getElementById("vt475Pilot");
    if(!isTester()||typeof state==="undefined"||state.dept!=="kho"||state.screen!=="trang-chu"){
      if(old)old.remove(); lastScreen=""; return;
    }
    if(old)return;
    var content=document.getElementById("content"); if(!content)return;
    var panel=document.createElement("section");
    panel.id="vt475Pilot"; panel.className="panel";
    panel.style.cssText="margin:0 0 14px;border:1px solid #b9d8c2";
    panel.innerHTML='<div class="panel-head"><h3>Pilot POS · Tester Kho</h3><span class="pill ok">Chỉ đọc</span></div>'
      +'<p style="margin:0 0 10px;color:#52665a">Tìm danh mục, tồn, giá, đơn vị trực tiếp từ POS bằng key gắn riêng tài khoản này. Không ghi POS.</p>'
      +'<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="vt475Q" type="search" placeholder="Tên không dấu, mã mẫu hoặc mã vạch" style="flex:1 1 260px;min-height:42px;border:1px solid var(--line,#d8e2d8);border-radius:10px;padding:8px 12px">'
      +'<button type="button" class="btn primary sm" id="vt475Search">Tìm POS</button>'
      +'<button type="button" class="btn tinted sm" id="vt475Refresh">Đồng bộ lại</button></div>'
      +'<div id="vt475Meta" style="margin-top:10px;color:#52665a;font-size:13px">Bấm Tìm POS để nạp danh mục lần đầu.</div>'
      +'<div id="vt475Rows" style="margin-top:10px;overflow:auto"></div>';
    var head=content.querySelector(".page-head");
    if(head&&head.nextSibling)content.insertBefore(panel,head.nextSibling);else content.prepend(panel);
    lastScreen=state.screen;
    function load(refresh){
      var q=(document.getElementById("vt475Q")||{}).value||"";
      var meta=document.getElementById("vt475Meta"),rows=document.getElementById("vt475Rows");
      if(meta)meta.textContent=refresh?"Đang đồng bộ danh mục POS…":"Đang tìm trên đệm POS…";
      window.vitotApiFetch("/api/legacy/kho/pos-pilot/catalog?q="+encodeURIComponent(q)+(refresh?"&refresh=1":""))
      .then(function(j){
        if(meta)meta.textContent="Danh mục "+j.total+" biến thể · khớp "+j.hits+" · đệm "+j.cacheAgeSec+" giây · tìm "+j.searchMs+"ms · đồng bộ "+j.sync.calls+" lượt POS / "+(j.sync.bytesReceived/1000000).toFixed(2)+"MB / "+(j.sync.ms/1000).toFixed(1)+" giây";
        if(rows)rows.innerHTML=j.rows.length?'<div style="display:grid;gap:8px">'
          +j.rows.map(function(x){
            var stock=Number(x.remain)||0;
            return '<article style="display:grid;grid-template-columns:64px minmax(0,1fr);column-gap:14px;padding:12px 14px;border:1px solid #dfe9e1;border-radius:14px;background:#fff">'
              +'<span aria-hidden="true" style="display:flex;align-items:center;justify-content:center;width:64px;height:64px;border:1px solid #e1e9e3;border-radius:10px;background:#f7f9f7;color:#9db3a4;font-size:26px">▦</span>'
              +'<span style="min-width:0"><b style="display:block;font-size:15.5px;line-height:1.3">'+esc(x.name)+'</b>'
              +(x.variant?'<span style="display:block;margin-top:3px;color:#52665a;font-size:12.5px">'+esc(x.variant)+'</span>':"")
              +'<span style="display:flex;flex-wrap:wrap;gap:6px;margin-top:7px">'
              +(x.productCode?'<span title="Mã SP" style="border:1px solid #18a957;color:#087f3f;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:800">'+esc(x.productCode)+'</span>':"")
              +'<span title="Mã mẫu" style="border:1px solid #ec407a;color:#d81b60;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:800">'+esc(x.sampleCode)+'</span></span>'
              +'<span style="display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:18px;margin-top:10px;padding-top:9px;border-top:1px dashed #dfe9e1;font-size:12.5px;color:#52665a">'
              +'<span>'+(x.barcode?'Mã vạch: <b style="color:#17301d">'+esc(x.barcode)+'</b>':"")+'</span>'
              +'<span style="text-align:right;display:flex;flex-direction:column;gap:2px">'
              +'<span style="'+(stock<=0?'color:#b42318;':"")+'">Tồn: <b>'+esc(x.remain)+(x.unit?" "+esc(x.unit):"")+'</b>'+(stock<=0?" · Hết hàng":"")+'</span>'
              +(Number(x.price)>0?'<span>Giá bán: <b style="color:#17301d">'+money(x.price)+'</b></span>':"")
              +'</span></span></span></article>';
          }).join("")+'</div>':'<div class="empty">Không thấy sản phẩm khớp.</div>';
      }).catch(function(e){
        if(meta)meta.textContent=(e&&e.message)||"Chưa đọc được POS pilot.";
        if(rows)rows.innerHTML="";
      });
    }
    panel.querySelector("#vt475Search").addEventListener("click",function(){load(false);});
    panel.querySelector("#vt475Refresh").addEventListener("click",function(){load(true);});
    panel.querySelector("#vt475Q").addEventListener("keydown",function(e){if(e.key==="Enter")load(false);});
  }
  new MutationObserver(function(){clearTimeout(timer);timer=setTimeout(mount,60);})
    .observe(document.documentElement,{childList:true,subtree:true});
  setTimeout(mount,300);
})();
