"use strict";
/* v6.010127.44: Kết nối & đồng bộ 5 nhóm nghiệp vụ.
   Chỉ sắp xếp lại DOM/dữ liệu thật đang có; không đổi backend,
   API, secret, quyền hay luồng vận hành. Mọi nút giữ chuẩn chung
   .btn/.fchip của lớp 0098. */
(function(){
  var TAB="overview";
  var TABS=[["overview","Tổng quan"],["neon","Neon & đường truyền"],
    ["platform","POS · Drive · Máy chủ"],["key","Key POS nhân viên"],
    ["alerts","Cảnh báo & xử lí"]];
  function txt(el){return (el&&el.textContent||"").trim();}
  function roster(){return state.ktRoster||state.staffList||[];}
  function conns(){return state.connections||[];}
  function isErr(c){return c.status==="error"||/lỗi|error/i.test(c.status||"");}
  function isRun(c){return c.status==="run"||/đang chạy|thành công/i.test(c.status||"");}
  function keyStats(){var r=roster(),has=r.filter(function(p){return p.key==="Đã cài";}).length;
    return {total:r.length,has:has,miss:r.length-has};}
  function alerts(panel){
    var out=[],ks=keyStats();
    conns().filter(isErr).forEach(function(c){out.push(["red","Cổng lỗi: "+c.name,
      "Kiểm tra khóa/quyền rồi bấm Kiểm tra tại nhóm nền tảng.","platform"]);});
    if(panel&&/Vượt 100 MB|Sắp chạm 100 MB/.test(panel.textContent))
      out.push(["amber","Neon sắp chạm mốc 100 MB/ngày",
        "Xem dự án tốn nhất và chức năng tốn nhất trước khi thêm truy vấn.","neon"]);
    if(ks.miss)out.push(["amber",ks.miss+" nhân viên chưa cài Key POS",
      "Chỉ Admin nhập/sửa key; bảng không hiện giá trị key.","key"]);
    if(panel&&/Chưa lưu được ảnh|Chưa kết nối được Drive/.test(panel.textContent))
      out.push(["red","Google Drive chưa lưu được ảnh",
        "Kiểm tra Drive tại nhóm POS · Drive · Máy chủ.","platform"]);
    if(!out.length)out.push(["green","Không có việc cần xử lí",
      "Cổng kết nối, Neon và Key POS đang trong trạng thái bình thường.","overview"]);
    return out;
  }
  function overviewHTML(panel){
    var cs=conns(),run=cs.filter(isRun).length,err=cs.filter(isErr).length,ks=keyStats();
    var neon=cs.filter(function(c){return /neon/i.test(c.type||c.name||"");}).length;
    var al=alerts(panel).filter(function(x){return x[0]!=="green";}).length;
    var kpis=[["Cổng đang chạy",run+"/"+cs.length,"Kết nối thật đang bật"],
      ["Cổng lỗi",err,err?"Cần Admin xử lí":"Không có cổng lỗi"],
      ["Dự án Neon",neon||4,"Sale · Kho · Ship · Nhân viên"],
      ["Key POS đã cài",ks.has+"/"+ks.total,ks.miss+" chưa cài"],
      ["Việc cần xử lí",al,al?"Mở Cảnh báo & xử lí":"Hệ thống ổn định"]];
    return '<div class="vt-conn-kpis">'+kpis.map(function(k){
      return '<article class="vt-conn-kpi"><span>'+esc(k[0])+'</span><b>'+esc(k[1])
        +'</b><small>'+esc(k[2])+'</small></article>';}).join("")+'</div>'
      +'<div class="vt-conn-flow" aria-label="Luồng đồng bộ">'
      +["Pancake POS","Đệm máy chủ","Neon theo bộ phận","Drive ảnh"].map(function(x,i){
        return (i?'<span class="vt-conn-arrow">→</span>':"")
          +'<span class="vt-conn-node">'+esc(x)+'</span>';}).join("")+'</div>'
      +'<p class="vt-conn-note">POS là nguồn sản phẩm/tồn · Neon giữ chứng từ theo bộ phận · Drive giữ ảnh. '
      +'Khóa chỉ hiện trạng thái đã cấu hình, không hiện giá trị.</p>';
  }
  function alertsHTML(panel){
    return '<div class="vt-conn-alerts">'+alerts(panel).map(function(a){
      return '<article class="vt-conn-alert '+a[0]+'"><div><b>'+esc(a[1])+'</b><span>'
        +esc(a[2])+'</span></div><button type="button" class="btn tinted sm" '
        +'data-vt-conn-tab="'+a[3]+'"><span class="btn-label">Mở nhóm xử lí</span></button></article>';
    }).join("")+'</div>';
  }
  function classify(children){
    var groups={overview:[],neon:[],platform:[],key:[],alerts:[]},cur="platform";
    children.forEach(function(el){
      var t=txt(el);
      if(el.classList.contains("set-sub")){
        if(/Truyền dữ liệu|Kho chạy vitot-kho-2|Kiểm tra 4 Neon|Cơ sở dữ liệu Neon/.test(t))cur="neon";
        else if(/Key POS/.test(t))cur="key";
        else if(/Google Drive|Cập nhật Shopee|Nền tảng bán hàng/.test(t))cur="platform";
        groups[cur].push(el);return;
      }
      if(el.classList.contains("vt-neon-transfer")){groups.neon.push(el);return;}
      if(el.querySelector&&el.querySelector(".vt-keypos-table")){groups.key.push(el);return;}
      groups[cur].push(el);
    });
    return groups;
  }
  function organize(){
    if(state.screen!=="cai-dat-ket-noi")return;
    var panel=document.getElementById("set-ket-noi");
    if(!panel||panel.dataset.vtConn5==="1")return;
    var body=panel.querySelector(".set-body");if(!body)return;
    var head=panel.querySelector(".set-head");if(head)head.remove();
    var children=Array.prototype.slice.call(body.children);
    var groups=classify(children);
    panel.dataset.vtConn5="1";panel.classList.add("vt-conn5");
    body.innerHTML='<div class="vt-conn-tabs" role="tablist" aria-label="Nhóm kết nối">'
      +TABS.map(function(x){return '<button type="button" role="tab" class="fchip'
        +(TAB===x[0]?" on":"")+'" aria-selected="'+(TAB===x[0])+'" data-vt-conn-tab="'
        +x[0]+'">'+esc(x[1])+'</button>';}).join("")+'</div>'
      +TABS.map(function(x){return '<section class="vt-conn-pane" data-vt-conn-pane="'
        +x[0]+'"'+(TAB===x[0]?"":" hidden")+'></section>';}).join("");
    TABS.forEach(function(x){
      var pane=body.querySelector('[data-vt-conn-pane="'+x[0]+'"]');
      if(x[0]==="overview")pane.innerHTML=overviewHTML(panel);
      else if(x[0]==="alerts")pane.innerHTML=alertsHTML(panel);
      else groups[x[0]].forEach(function(el){pane.appendChild(el);});
      if(!pane.children.length)pane.innerHTML='<p class="vt-conn-note">Chưa có dữ liệu trong nhóm này.</p>';
    });
    /* Chuẩn nút: mọi thao tác trong màn dùng .btn sm, nhãn bọc btn-label. */
    body.querySelectorAll("button").forEach(function(b){
      if(b.classList.contains("fchip"))return;
      b.classList.add("btn","sm");
      if(!b.querySelector(".btn-label")&&txt(b)){
        var label=document.createElement("span");label.className="btn-label";
        Array.prototype.slice.call(b.childNodes).forEach(function(n){
          if(n.nodeType===3&&n.textContent.trim())label.appendChild(n);});
        if(label.textContent)b.appendChild(label);
      }
    });
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest&&e.target.closest("[data-vt-conn-tab]");if(!b)return;
    TAB=b.getAttribute("data-vt-conn-tab");
    var panel=document.getElementById("set-ket-noi");if(!panel)return;
    panel.querySelectorAll("[data-vt-conn-tab]").forEach(function(x){
      if(x.classList.contains("fchip")){var on=x.getAttribute("data-vt-conn-tab")===TAB;
        x.classList.toggle("on",on);x.setAttribute("aria-selected",on?"true":"false");}});
    panel.querySelectorAll("[data-vt-conn-pane]").forEach(function(p){
      p.hidden=p.getAttribute("data-vt-conn-pane")!==TAB;});
  });
  var orig=renderScreen;
  renderScreen=function(opts){var out=orig(opts);organize();return out;};
  window.renderScreen=renderScreen;
  organize();
})();
