"use strict";
/* 0451 — PHÒNG KHO: CÂN / TỒN / LỊCH SỬ / CÀI ĐẶT (22/12/2026).
   Đặc tả dac-ta-phong-kho-vitot-2026-12-22 Mục 4.5–4.7, 5, 7.
   Chạy SAU 0450, chỉ ghi đè component sẵn có (khóa giao diện):
   thẻ cân weighTicketCardHTML/weighLineActsHTML, CUSTOM/DYNAMIC
   tra-cuu-ton + lich-su + de-xuat-nhap, DOM Cài đặt Kho.
   June bỏ mặc định Mục 9: KHÔNG ngưỡng sắp hết 5, KHÔNG giữ tạm
   15 phút/đếm ngược. 28/12/2026 June chốt lại: Sale Xác nhận mua
   phải ghi mã đơn POS mới cho xuất/trừ kho; Đã đặt hàng chờ hàng
   chưa áp dụng.
   Loa nhắc chờ cân 5 giây giữ nguyên lớp 0404, không đụng.
   CONTRACT API (khớp code hiện có; điểm chưa chắc ghi rõ):
   - Cân: POST /api/legacy/weigh/line/confirm
     {lineId,posOrderId} bắt mã đơn POS (0426/0451),
     POST /api/legacy/weigh/line/cancel {lineId,reason,code} (0410).
   - Tồn: GET /api/legacy/kho/inventory?compact=1&size=100&page=N
     rows{name,code,sampleCode,sku,unit,warehouse,stock,
     actualStock,posStock,diff}; heldQty/availableQty chỉ hiện
     khi API trả (backend hiện tại chưa trả heldQty).
   - Ngưỡng: GET/POST /api/legacy/kho/unit-thresholds — endpoint
     MỚI, chưa có trong backend hiện tại. UI đọc linh hoạt
     {thresholds:{unit:n}} | {rows:[{unit,threshold}]} |
     {units:[{unit,threshold}]}; ghi {unit,threshold,
     thresholds:{unit:threshold}} (threshold=null = xóa ngưỡng).
   - Đề xuất: POST /api/legacy/kho/proposals {productName,
     sampleCode,productCode,sku,qty,unit,expectedDate,supplier,
     note}; GET cùng đường; POST .../proposals/decide
     {id,decision:"approved"|"rejected",note} (0426). Backend
     hiện tại decide chỉ Admin — đợt này mở Giám đốc/Kế toán.
   - Lịch sử: GET /api/legacy/kho/slips?from=YYYY-MM-DD&to=...&
     page&size (backend đã lọc dateKey phía máy chủ) +
     GET /api/legacy/weigh?from&to (weighRangeMs nhận ngày).
     Đề xuất chưa có lọc ngày phía máy chủ: lọc client theo
     createdAt, ghi rõ trong báo cáo.
   - Cài đặt: POST /api/legacy/kho/units {unit,name} (backend
     hiện tại đọc b.unit, chỉ kho-inbound, chặn Admin — đợt này
     mở Admin/Giám đốc/Quản lí kho); POST /api/legacy/kho/
     warehouses {name,warehouse} — endpoint MỚI (hiện chỉ GET
     {warehouses,defaultWarehouse}). */
(function(){
  if(window.__vt451Kho) return;
  window.__vt451Kho=true;

  /* ---------- tiện ích + vai ---------- */
  function me(){ return window.VITOT_AUTH_USER||{}; }
  function authed(){
    return document.body.classList.contains("authed")
      &&typeof window.vitotApiFetch==="function";
  }
  function api(path,body){ return window.vitotApiFetch(path,body); }
  function escHtml(s){
    return typeof esc==="function"?esc(s==null?"":s)
      :String(s==null?"":s).replace(/[&<>"']/g,function(c){
        return {"&":"&amp;","<":"&lt;",">":"&gt;",
          '"':"&quot;","'":"&#39;"}[c];});
  }
  function norm(s){
    return String(s||"").toLowerCase().normalize("NFD")
      .replace(/[\u0300-\u036f]/g,"").replace(/đ/g,"d")
      .replace(/\s+/g," ").trim();
  }
  function num(v){
    var n=Number(String(v==null?"":v).replace(",","."));
    return isFinite(n)?n:0;
  }
  function fmt(v){
    return typeof fmtQty==="function"?fmtQty(v)
      :(Math.round(num(v)*100)/100).toString().replace(".",",");
  }
  function rerender(){
    if(typeof renderPreservingScroll==="function")
      renderPreservingScroll();
    else if(typeof renderScreen==="function")
      renderScreen({preserve:true});
  }
  function isAdmin(){
    return !!me().admin||state.dept==="admin";
  }
  function isDirector(){
    return !!me().director||state.dept==="giamdoc";
  }
  function isAccountant(){
    return ["ketoan","ketoan-th","ketoanth","ketoannb","ketoan-nb","ke-toan"].indexOf(me().dept)>=0
      ||["ketoan","ketoan-th","ketoanth","ketoannb","ketoan-nb","ke-toan"].indexOf(state.dept)>=0;
  }
  function isKhoManager(){
    var u=me();
    if(u.dept!=="kho"&&state.dept!=="kho") return false;
    if(/quản l[íy]|trưởng kho|kho trưởng/i
        .test(String(u.role||"")+" "+String(u.boPhan||"")))
      return true;
    var levels=(state.settings&&state.settings.permLevels)||{};
    if(levels[u.name]==="Quản lí bộ phận") return true;
    try{
      if(typeof PERM_STD!=="undefined"&&PERM_STD.kho
          &&PERM_STD.kho.mgrs.indexOf(u.name)>=0) return true;
    }catch(e){}
    return false;
  }
  function canKhoSettings(){
    return isAdmin()||isDirector()||isKhoManager();
  }
  function canDecideProposal(){
    return isAdmin()||isDirector()||isAccountant();
  }
  function bkkKey(ms){
    try{return new Intl.DateTimeFormat("en-CA",{
      timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",
      day:"2-digit"}).format(new Date(ms));}
    catch(e){var d=new Date(ms);return d.getFullYear()+"-"
      +String(d.getMonth()+1).padStart(2,"0")+"-"
      +String(d.getDate()).padStart(2,"0");}
  }
  function shiftKey(key,days){
    var p=key.split("-"),d=new Date(Date.UTC(+p[0],+p[1]-1,+p[2]));
    d.setUTCDate(d.getUTCDate()+days);
    return d.toISOString().slice(0,10);
  }
  function fmtDT(ms){
    if(!ms) return "—";
    try{
      var parts=new Intl.DateTimeFormat("vi-VN",{
        timeZone:"Asia/Bangkok",day:"2-digit",month:"2-digit",
        year:"numeric",hour:"2-digit",minute:"2-digit",
        hour12:false}).formatToParts(new Date(ms));
      var g={};parts.forEach(function(x){g[x.type]=x.value;});
      return g.day+"/"+g.month+"/"+g.year+" "+g.hour+":"+g.minute;
    }catch(e){return "—";}
  }
  function parseMs(v,ms){
    if(ms) return Number(ms);
    var s=String(v||"");
    var m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})/);
    if(m) return new Date(+m[3],+m[2]-1,+m[1],+m[4],+m[5]).getTime();
    var t=Date.parse(s);return isNaN(t)?0:t;
  }
  function dateKeyOfText(s){
    s=String(s||"");
    var m=s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if(m) return m[1]+"-"+m[2]+"-"+m[3];
    m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if(m) return m[3]+"-"+String(m[2]).padStart(2,"0")+"-"
      +String(m[1]).padStart(2,"0");
    return "";
  }

  /* CSS tối thiểu trên biến/component sẵn có, bo 10px. */
  if(!document.getElementById("vt451Style")){
    var st=document.createElement("style");
    st.id="vt451Style";
    st.textContent=
      ".vt451-note{margin-top:6px;padding:7px 10px;border-radius:10px;"
      +"background:var(--warn-bg);border:1px solid var(--warn-border);"
      +"color:var(--text);font-size:13.5px}"
      +".vt451-note b{color:var(--warn)}"
      +".vt451-code{color:var(--muted);font-weight:600;font-size:12.5px}"
      +".vt451-photo{width:72px;height:72px;object-fit:cover;"
      +"border-radius:10px;border:1px solid var(--border);display:block}"
      +".vt451-sum{display:grid;grid-template-columns:"
      +"repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:0 0 12px}"
      +".vt451-sum .card{padding:10px 12px;text-align:center}"
      +".vt451-sum b{display:block;font-size:22px;line-height:1.15}"
      +".vt451-sum span{font-size:12.5px;color:var(--muted);"
      +"font-weight:600}"
      +".vt451-cards{display:grid;grid-template-columns:"
      +"repeat(auto-fill,minmax(280px,1fr));gap:10px}"
      +"@media(max-width:640px){.vt451-cards{grid-template-columns:1fr}}"
      +".vt451-set-row{display:flex;flex-wrap:wrap;gap:8px;"
      +"align-items:center;margin:8px 0}"
      +".vt451-set-row input[type=text]{flex:1 1 180px;min-height:36px;"
      +"padding:6px 10px;border:1px solid var(--border-strong);"
      +"border-radius:10px;background:var(--surface);color:var(--text);"
      +"font:inherit}"
      +".vt451-thr{display:flex;flex-wrap:wrap;gap:8px;"
      +"align-items:center;padding:7px 0;"
      +"border-bottom:1px solid var(--border)}"
      +".vt451-thr b{flex:1 1 90px}"
      +".vt451-thr input{width:110px;min-height:36px;padding:6px 10px;"
      +"border:1px solid var(--border-strong);border-radius:10px;"
      +"background:var(--surface);color:var(--text);font:inherit}";
    document.head.appendChild(st);
  }

  /* ================= 4.5 CÂN ĐỒ ================= */
  function ticketOf(id){
    return (state.weighTickets||[]).filter(function(t){
      return String(t.id)===String(id);})[0]||null;
  }
  function isOwnerSale(t){
    var u=me();
    if(u.dept!=="sale") return false;
    if(t.saleId&&u.id) return String(t.saleId)===String(u.id);
    return !!u.name&&t.sale===u.name;
  }
  /* Nút từng dòng: sau cân chỉ Sale chủ phiếu (mine) thấy
     Đã đặt hàng/Hủy; Kho (mine=false) không thấy, không bấm thay.
     Hết hàng giữ đường Đã đặt hàng/Cân lại sẵn có. */
  if(typeof weighLineActsHTML==="function"){
    weighLineActsHTML=function(t,l,i,mine){
      if(!mine&&(me().dept==="kho"||isAdmin())&&l.st==="cho"){
        return '<div class="weigh-tline-acts" style="flex-wrap:wrap">'
        +actBtn(["Chụp ảnh cân","weigh-backup-photo",t.id+"|"+i,"primary","camera"],true)
        +actBtn(["Báo hết hàng","weigh-out",t.id+"|"+i,"danger-tinted","alert"],true)+'</div>';
      }
      /* June 29/12/2026: dòng Đã đặt hàng (backordered) hủy được
         bởi Sale chủ phiếu hoặc Admin, bắt buộc lý do, không xuất kho. */
      if(l.st==="da-dat-hang"&&(mine||isAdmin())){
        return '<div class="weigh-tline-acts">'
          +'<button type="button" class="btn danger-tinted sm"'
          +' data-vt451-cancel-buy="'+escHtml(t.id)+"|"+i+'">'
          +ic("x","sm")+'<span class="btn-label">Hủy đặt hàng</span>'
          +'</button></div>';
      }
      if(!mine) return "";
      var acts=[];
      if(l.st==="da-can"||l.st==="cho-xac-nhan"){
        acts.push('<button type="button" class="btn primary sm"'
          +' data-vt451-buy="'+escHtml(t.id)+"|"+i+'">'
          +ic("check","sm")+'<span class="btn-label">Xác nhận mua</span>'
          +'</button>');
        acts.push('<button type="button"'
          +' class="btn danger-tinted sm"'
          +' data-vt451-cancel-buy="'+escHtml(t.id)+"|"+i+'">'
          +ic("x","sm")+'<span class="btn-label">Hủy</span>'
          +'</button>');
        /* June 22:53 01/01/2027: bỏ nút Xem ảnh cân thừa —
           bấm chính thumbnail ảnh cân để xem. */
        if(l.recall<2) acts.push(actBtn(["Cân lại",
          "weigh-recall",t.id+"|"+i,"gray","refresh"],true));
      }else if(l.st==="cho"){
        acts.push(actBtn(["Hủy cân","weigh-cancel-take",
          t.id+"|"+i,"danger-tinted","x"],true));
      }else if(l.st==="het"){
        acts.push(actBtn(["Đã đặt hàng","weigh-ordered",
          t.id+"|"+i,"primary","in"],true));
        acts.push(actBtn(["Hủy lấy","weigh-cancel-take",
          t.id+"|"+i,"danger-tinted","x"],true));
        if(l.recall<2) acts.push(actBtn(["Cân lại",
          "weigh-recall",t.id+"|"+i,"gray","refresh"],true));
      }else{
        return ""; /* Đã đặt hàng / Hủy / Đã mua: không nút */
      }
      return '<div class="weigh-tline-acts">'+acts.join("")+'</div>';
    };
  }
  /* Thẻ cân: mã cân, tên Sale, ngày-giờ, Tên + Mã mẫu,
     ghi chú nổi bật; Hết hàng pill góc phải trên cùng thẻ;
     đã cân hiện "Đã cân thành công" + kg + ảnh. */
  if(typeof weighTicketCardHTML==="function"){
    weighTicketCardHTML=function(t,mine){
      if(typeof updateWeighStatus==="function") updateWeighStatus(t);
      var createdMs=parseMs(t.createdAt,t.createdMs);
      if(!createdMs){
        var c=String(t.id||"")
          .match(/CAN-(\d{2})(\d{2})(\d{2})-(\d{2})(\d{2})/i);
        if(c) createdMs=new Date(2000+ +c[3],+c[2]-1,+c[1],
          +c[4],+c[5]).getTime();
      }
      var hasHet=(t.lines||[]).some(function(l){
        return l.st==="het"||l.st==="da-dat-hang";});
      var hasBought=(t.lines||[]).some(function(l){
        return l.st==="da-dat";});
      var headPill=hasHet&&!hasBought?pill("Hết hàng","red")
        :pill(t.status,typeof weighTicketTone==="function"
          ?weighTicketTone(t):"grey");
      var lines=(t.lines||[]).map(function(l,i){
        var st=typeof weighLineStatus==="function"
          ?weighLineStatus(l):[l.st,"grey"];
        var code=l.sampleCode||l.code||"";
        var done=l.st==="da-can"||l.st==="da-lay"
          ||(l.st==="da-dat"&&l.kg);
        var meta=[];
        var weighedMs=parseMs(l.weighedAt,l.weighedMs);
        if(l.khoBy||done){
          var weighedText=weighedMs?fmtDT(weighedMs).replace(/^(\d{2})\/(\d{2})\/\d{4} (\d{2}:\d{2})$/,"$3 $1/$2"):"Chưa ghi nhận";
          meta.push((l.st==="da-dat"?"Người cân: ":"Kho chụp: ")+(l.khoBy||"Chưa ghi nhận")+" · "+weighedText);
        }
        if(l.takenBy) meta.push("Mua bởi "+l.takenBy);
        var posOrderId=t.order||t.posOrderId||l.order||l.posOrderId||"";
        if(posOrderId) meta.push("Mã đơn POS: "+posOrderId);
        if(l.cancelReason) meta.push("Lý do hủy: "+l.cancelReason
          +(l.cancelledBy?" · "+l.cancelledBy:""));
        if(l.recall) meta.push("Cân lại "+l.recall+"/2 lần");
        var photo=l.photo||l.photoUrl||"";
        var backupPhoto=l.backupPhoto||l.backupPhotoUrl||"";
        return '<div class="weigh-tline st-'+escHtml(l.st)+'">'
          +'<div class="weigh-tline-top"><b>'+escHtml(l.prod)+'</b>'
          +(code?' <span class="vt451-code">'+escHtml(code)
            +'</span>':"")
          +(l.kg?'<span class="weigh-tline-kg">'+escHtml(l.kg)
            +' <small>kg</small></span>'
            :(l.st!=="cho"&&l.st!=="cho-xac-nhan"&&l.st!=="da-can"
              ?pill(st[0],st[1]):""))
          +'</div>'
          /* June 22:56 01/01/2027: bỏ thanh trạng thái thô
             cho-xac-nhan/thông tin thừa; đầu thẻ đã ghi Đã cân
             xong, dưới ảnh có Kho chụp + giờ. */
          +(l.note?'<div class="vt451-note"><b>Ghi chú:</b> '
            +escHtml(l.note)+'</div>':"")
          +(photo?'<div style="margin-top:6px">'
            +'<button type="button" data-act="weigh-photo"'
            +' data-arg="'+escHtml(t.id+"|"+i+"|photo")+'"'
            +' aria-label="Xem ảnh cân '+escHtml(l.prod)+'"'
            +' style="padding:0;border:0;background:none;'
            +'cursor:pointer"><img class="vt451-photo" src="'
            +escHtml(photo)+'" alt="Ảnh cân '+escHtml(l.prod)
            +'" loading="lazy"></button></div>':"")
          +(backupPhoto&&backupPhoto!==photo
            ?'<div style="margin-top:6px">'
            +'<button type="button" data-act="weigh-photo"'
            +' data-arg="'+escHtml(t.id+"|"+i+"|backup")+'"'
            +' aria-label="Xem ảnh dự phòng '+escHtml(l.prod)+'"'
            +' style="padding:0;border:0;background:none;'
            +'cursor:pointer"><img class="vt451-photo" src="'
            +escHtml(backupPhoto)+'" alt="Ảnh dự phòng '
            +escHtml(l.prod)+'" loading="lazy"></button></div>':"")
          +(meta.length?'<div class="weigh-tline-meta">'
            +escHtml(meta.join(" · "))+'</div>':"")
          +weighLineActsHTML(t,l,i,mine)+'</div>';
      }).join("");
      return '<article class="weigh-ticket '
        +(typeof weighTicketClass==="function"
          ?weighTicketClass(t):"")
        +'" data-search="'+escHtml(t.id+" "+t.sale+" "
          +(t.lines||[]).map(function(l){
            return l.prod+" "+(l.sampleCode||l.code||"")
              +" "+(l.note||"");}).join(" ")+" "+t.status)+'">'
        +'<div class="weigh-ticket-head">'
        +'<div class="weigh-ticket-title"><h4>'+escHtml(t.id)
        +'</h4><div class="weigh-ticket-meta">Sale '
        +escHtml(t.sale)+' · '+escHtml(fmtDT(createdMs))
        +((t.lines||[]).length>1
          ?' · '+t.lines.length+' dòng':"")
        +'</div></div>'+headPill+'</div>'
        +'<div class="weigh-ticket-lines">'+lines
        +'</div></article>';
    };
  }
  var buyBusy={};
  function reloadWeigh(){
    if(window.vitotLoadWeighNeon) window.vitotLoadWeighNeon();
    if(window.vitotReloadKhoStandard)
      window.vitotReloadKhoStandard();
  }
  function buyLine(t,l,btn){
    if(!isOwnerSale(t)){
      toast("err","Chỉ Sale chủ phiếu mới bấm Đã đặt hàng được");
      return;
    }
    if(!l||!l.lineId){
      toast("err","Phiếu chưa có mã dòng cân — tải lại rồi thử lại");
      reloadWeigh();return;
    }
    var key=t.id+"|"+l.lineId;
    if(buyBusy[key]) return;
    var currentOrder=String(t.order||t.posOrderId||l.order
      ||l.posOrderId||"").trim();
    if(!/^\d{6}$/.test(currentOrder))currentOrder="";
    var largeSig="";
    openModal("Xác nhận mua · "+l.prod,
      "Phiếu "+t.id+" · xem ảnh cân, điền mã đơn POS đúng 6 số và số kg trên ảnh rồi mới chuyển Đã mua/xuất kho",
      fieldHTML(["posOrderId","Mã đơn POS (6 số)","text",currentOrder,
        "Ví dụ: 253391",1])
      +fieldHTML(["kg","Số cân (kg)","text",l.kg||"",
        "Ví dụ: 0,485",1])
      +'<div id="vt500KgHint" class="report-note">Kiểm tra số kg trên ảnh cân trước khi xác nhận.</div>',
      "Xác nhận mua & xuất kho",function(){
        var v=readForm([["posOrderId","Mã đơn POS","text","","",1],
          ["kg","Số cân (kg)","text","","",1]]);
        var posOrderId=String(v&&v.posOrderId||"").trim();
        var kgRaw=String(v&&v.kg||"").trim().replace(",",".");
        var kg=Number(kgRaw);
        if(!/^\d{6}$/.test(posOrderId)){
          toast("err","Nhập mã đơn POS đúng 6 số rồi mới xuất kho");
          return;
        }
        /* v81: tách đúng nguyên nhân kg, giữ trần 500 kg. */
        if(!kgRaw||!isFinite(kg)){
          toast("err","Nhập số cân (kg) đúng trên ảnh cân");
          return;
        }
        if(!/^\d+(\.\d{1,3})?$/.test(kgRaw)){
          toast("err","Số cân tối đa 3 số thập phân, ví dụ 0,485 kg");
          return;
        }
        if(kg<=0){
          toast("err","Số cân phải lớn hơn 0 kg");
          return;
        }
        if(kg>500){
          toast("err","Số cân "+kg.toLocaleString("vi-VN")
            +" kg vượt trần 500 kg — kiểm tra lại ảnh/đơn vị");
          return;
        }
        var sig=posOrderId+"|"+kgRaw;
        if(kg>10&&largeSig!==sig){
          largeSig=sig;
          toast("err","Số cân "+String(kg).replace(".",",")
            +" kg lớn hơn 10 kg — kiểm tra lại ảnh, đúng thì bấm Xác nhận mua lần nữa");
          return;
        }
        if(buyBusy[key]) return;
        buyBusy[key]=1;
        if(btn) btn.disabled=true;
        api("/api/legacy/weigh/line/confirm",
          {lineId:Number(l.lineId),posOrderId:posOrderId,qty:kg,
           largeKgConfirmed:kg>10})
          .then(function(j){
            t.order=posOrderId;t.posOrderId=posOrderId;
            l.kg=String(kg).replace(".",",");
            closeModal();
            toast("ok","Đã mua "+l.prod+" "+l.kg+" kg · mã đơn "
              +posOrderId+(j&&j.deductSlipCode
                ?" · phiếu xuất "+j.deductSlipCode:""));
            if(window.__vtWeighFilter)
              window.__vtWeighFilter.tab="da-dat";
            reloadWeigh();rerender();
          })
          .catch(function(e){
            toast("err",(e&&e.message)||"Chưa mua được, báo Admin");
          })
          .then(function(){
            delete buyBusy[key];
            if(btn&&btn.isConnected) btn.disabled=false;
          });
      });
    setTimeout(function(){
      var kgInp=document.getElementById("f_kg");
      var hint=document.getElementById("vt500KgHint");
      function paint(){
        if(!kgInp||!hint)return;
        var raw=String(kgInp.value||"").trim().replace(",",".");
        var n=Number(raw);
        hint.textContent=isFinite(n)&&n>500
          ?("Số cân "+n.toLocaleString("vi-VN")
            +" kg VƯỢT TRẦN 500 KG — kiểm tra lại ảnh/đơn vị")
          :isFinite(n)&&n>0
          ?("Số cân sẽ ghi: "+String(n).replace(".",",")+" kg = "
            +Math.round(n*1000).toLocaleString("vi-VN")+" g"
            +(n>10?" · LỚN HƠN 10 KG, kiểm tra lại ảnh":""))
          :"Kiểm tra số kg trên ảnh cân trước khi xác nhận.";
        hint.style.color=n>10?"#c00000":"";
        hint.style.fontWeight=n>10?"800":"";
      }
      if(kgInp){kgInp.setAttribute("inputmode","decimal");
        kgInp.addEventListener("input",paint);paint();}
      var posInp=document.getElementById("f_posOrderId");
      if(posInp){posInp.setAttribute("inputmode","numeric");
        posInp.setAttribute("maxlength","6");}
    },30);
  }
  function cancelBuy(t,l){
    if(!isOwnerSale(t)&&!isAdmin()){
      toast("err","Chỉ Sale chủ phiếu hoặc Admin mới bấm Hủy được");
      return;
    }
    if(!l||!l.lineId){
      toast("err","Phiếu chưa có mã dòng cân — tải lại rồi thử lại");
      reloadWeigh();return;
    }
    openModal((l.st==="da-dat-hang"?"Hủy đặt hàng · ":"Hủy · ")
      +l.prod+" · phiếu "+t.id,
      l.st==="da-dat-hang"
        ?"Dòng đang chờ hàng về · hủy xong không xuất kho, "
          +"Kho thấy trạng thái Hủy và lý do ngay."
        :"Kho đã chụp ảnh · hủy xong thẻ chìm xuống tab Hủy, "
          +"số lượng giữ tạm được nhả lại, Kho nhận thông báo ngay.",
      fieldHTML(["reason","Lý do hủy mua","textarea","",
        "Ví dụ: khách đổi món, không lấy dòng này nữa",1]),
      "Hủy",function(){
        var v=readForm([["reason","Lý do","textarea","","",1]]);
        if(!v||!String(v.reason||"").trim()){
          toast("err","Chưa nhập lý do hủy");return;}
        var key=t.id+"|"+l.lineId;
        if(buyBusy[key]) return;
        buyBusy[key]=1;
        api("/api/legacy/weigh/line/cancel",
          {lineId:l.lineId,reason:v.reason,code:t.id})
          .then(function(){
            l.st="huy-lay";l.rawStatus="cancelled";
            l.cancelReason=v.reason;l.cancelledBy=me().name||"";
            if(typeof updateWeighStatus==="function")
              updateWeighStatus(t);
            if(window.__vtWeighFilter)
              window.__vtWeighFilter.tab=
                window.vitotWeighTicketTab
                  ?window.vitotWeighTicketTab(t):"huy";
            closeModal();
            toast("ok","Đã hủy mua "+l.prod+" phiếu "+t.id);
            reloadWeigh();rerender();
          })
          .catch(function(e){
            toast("err",(e&&e.message)
              ||"Chưa hủy mua được, báo Admin");
          })
          .then(function(){delete buyBusy[key];});
      });
  }
  document.addEventListener("click",function(e){
    var buy=e.target.closest
      &&e.target.closest("[data-vt451-buy]");
    var cancel=e.target.closest
      &&e.target.closest("[data-vt451-cancel-buy]");
    var el=buy||cancel;
    if(el){
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      var p=String(el.getAttribute(buy?"data-vt451-buy"
        :"data-vt451-cancel-buy")||"").split("|");
      var t=ticketOf(p[0]);
      var l=t?t.lines[Number(p[1])]:null;
      if(!t||!l){toast("err","Chưa thấy dòng cân này");return;}
      if(buy) buyLine(t,l,el); else cancelBuy(t,l);
      return;
    }
    /* Đường cũ "Xác nhận lấy": đi qua modal bắt mã đơn POS. */
    var take=e.target.closest
      &&e.target.closest('[data-act="form:weigh-take"]');
    if(take){
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      var tp=String(take.getAttribute("data-arg")||"").split("|");
      var tt=ticketOf(tp[0]);
      var tl=tt?tt.lines[Number(tp[1])]:null;
      if(tt&&tl) buyLine(tt,tl,take);
      return;
    }
    /* Hủy form yêu cầu cân: chỉ xóa form, không ghi database. */
    var formCancel=e.target.closest
      &&e.target.closest("[data-vt451-weigh-form-cancel]");
    if(formCancel){
      e.preventDefault();e.stopPropagation();
      e.stopImmediatePropagation();
      var box=document.getElementById("weighLines");
      if(box&&typeof weighLineHTML==="function")
        box.innerHTML=weighLineHTML("","");
      toast("info","Đã hủy yêu cầu cân, chưa ghi gì xuống Kho");
    }
  },true);
  /* Nhãn nút theo đặc tả trên component sẵn có:
     Sale "Yêu cầu cân" + "Hủy"; Kho "Chụp ảnh cân" (quét tự động
     sẵn có 0448) + "Báo hết hàng" giữ nguyên. */
  function decorateWeigh(){
    document.querySelectorAll('[data-act="submit-weigh"]')
      .forEach(function(btn){
        var lb=btn.querySelector(".btn-label")||btn;
        if(lb.textContent.trim()!=="Yêu cầu cân")
          lb.textContent="Yêu cầu cân";
        var row=btn.closest(".weigh-form-actions")
          ||btn.parentNode;
        if(row&&!row.querySelector(
            "[data-vt451-weigh-form-cancel]")){
          var cancel=document.createElement("button");
          cancel.type="button";
          cancel.className="btn gray sm";
          cancel.setAttribute("data-vt451-weigh-form-cancel","1");
          cancel.innerHTML=ic("x","sm")
            +'<span class="btn-label">Hủy</span>';
          row.appendChild(cancel);
        }
      });
    document.querySelectorAll('[data-act="form:weigh-do"]')
      .forEach(function(btn){
        var lb=btn.querySelector(".btn-label")||btn;
        if(/Cân/.test(lb.textContent))
          lb.textContent="Chụp ảnh cân";
      });
  }

  /* ================= 4.6 TRA CỨU TỒN ================= */
  var INV={tab:"all",q:"",rows:null,loading:false,error:"",
    thresholds:null,thrLoading:false,thrError:""};
  var INV_TABS=[["all","Tất cả"],["con","Còn hàng"],
    ["sap-het","Sắp hết"],["het","Hết hàng"]];
  function normThresholds(j){
    var out={};
    if(!j) return out;
    var src=j.thresholds||j.unitThresholds||null;
    if(src&&typeof src==="object"&&!Array.isArray(src)){
      Object.keys(src).forEach(function(u){
        if(src[u]!=null&&src[u]!=="")
          out[norm(u)]={unit:u,threshold:num(src[u])};
      });
    }
    [j.rows,j.units,j.items].forEach(function(list){
      if(!Array.isArray(list)) return;
      list.forEach(function(r){
        if(!r) return;
        var u=r.unit||r.name||r.dvt||"";
        var v=r.threshold!=null?r.threshold
          :(r.minQty!=null?r.minQty:r.value);
        if(u&&v!=null&&v!=="")
          out[norm(u)]={unit:u,threshold:num(v)};
      });
    });
    return out;
  }
  function loadThresholds(force){
    if(INV.thrLoading||(INV.thresholds&&!force))
      return Promise.resolve(INV.thresholds||{});
    INV.thrLoading=true;
    return api("/api/legacy/kho/unit-thresholds")
      .then(function(j){
        INV.thresholds=normThresholds(j);INV.thrError="";
        return INV.thresholds;
      })
      .catch(function(e){
        /* Chưa đặt/chưa có endpoint: ngưỡng rỗng, KHÔNG mặc
           định 5 (June bỏ mặc định Mục 9). */
        INV.thresholds={};INV.thrError=(e&&e.message)||"";
        return INV.thresholds;
      })
      .then(function(v){INV.thrLoading=false;return v;});
  }
  function loadInventory(force){
    if(INV.loading||(INV.rows&&!force&&!INV.dirty))
      return Promise.resolve(INV.rows||[]);
    if(!authed()) return Promise.resolve([]);
    /* v40: dùng chung loader tồn 0427 (một flight/cache raw),
       delta Kho không kéo inventory phân trang hai lần. */
    if(typeof window.vitotLoadKhoInventoryRaw==="function"){
      INV.loading=true;INV.error="";
      return Promise.all([
        window.vitotLoadKhoInventoryRaw(!!force||!!INV.dirty),
        loadThresholds(force)
      ]).then(function(res){
        INV.rows=res[0];INV.loading=false;INV.dirty=false;
        if(state.screen==="tra-cuu-ton") rerender();
        return INV.rows;
      }).catch(function(e){
        INV.loading=false;
        INV.error=(e&&e.message)||"Chưa tải được tồn kho";
        if(state.screen==="tra-cuu-ton") rerender();
        return INV.rows||[];
      });
    }
    INV.loading=true;INV.error="";
    var rows=[],page=1;
    function next(){
      return api("/api/legacy/kho/inventory?compact=1&size=100"
        +"&page="+page).then(function(j){
        var list=(j&&j.rows)||[];
        rows=rows.concat(list);
        var total=j&&j.total!=null?Number(j.total):rows.length;
        if(rows.length<total&&list.length&&page<20){
          page++;return next();
        }
        return rows;
      });
    }
    return Promise.all([next(),loadThresholds(force)])
      .then(function(res){
        INV.rows=res[0];INV.loading=false;
        if(state.screen==="tra-cuu-ton") rerender();
        return INV.rows;
      })
      .catch(function(e){
        INV.loading=false;
        INV.error=(e&&e.message)||"Chưa tải được tồn kho";
        if(state.screen==="tra-cuu-ton") rerender();
        return [];
      });
  }
  window.vitot451ReloadInventory=function(){
    /* v40: ngoài màn tồn/trang chủ Kho chỉ đánh dấu bẩn. */
    if(["tra-cuu-ton","trang-chu","kho-so","ton-kho"]
        .indexOf(state.screen)<0){
      INV.dirty=true;return Promise.resolve(INV.rows||[]);
    }
    return loadInventory(true);
  };
  /* v2.221226.5: delta kho-config chỉ nạp lại ngưỡng, không kéo tồn. */
  window.vitot451ReloadThresholds=function(){
    return loadThresholds(true).then(function(){
      if(state.screen==="tra-cuu-ton"||state.screen==="trang-chu")
        rerender();
    });
  };
  function invQty(r){
    /* June 29/12/2026: chỉ tồn POS. */
    var stock=r.posStock!=null?num(r.posStock):num(r.stock);
    var sellable=r.posSellable!=null?num(r.posSellable)
      :(r.sellable!=null?num(r.sellable):null);
    return {stock:stock,sellable:sellable};
  }
  function invTabsOf(r){
    var q=invQty(r),tabs=["all"];
    if(q.stock>0) tabs.push("con"); else tabs.push("het");
    if(r.lowStock===true) tabs.push("sap-het");
    return tabs;
  }
  function invCard(r,idx){
    var q=invQty(r),tabs=invTabsOf(r);
    var code=r.sampleCode||r.code||"";
    var tabLabel=(INV_TABS.filter(function(x){
      return x[0]===INV.tab;})[0]||[])[1]||"Tất cả";
    var badge=tabs.indexOf("het")>=0?["Hết hàng","red"]
      :tabs.indexOf("sap-het")>=0?["Sắp hết","amber"]
      :["Còn hàng","green"];
    var sub=[];
    if(r.warehouse) sub.push(r.warehouse);
    sub.push(tabLabel);
    var posHTML='<div class="vt452-diff">'
      +"<div><span>Tồn POS</span><b>"+fmt(q.stock)+" "
      +escHtml(r.unit||"")+"</b></div>"
      +"<div><span>Có thể bán POS</span><b>"
      +(q.sellable!=null?fmt(q.sellable):"—")+" "
      +escHtml(r.unit||"")+"</b></div></div>";
    return '<div class="vt452-inv-card" data-search="'
      +escHtml(r.name+" "+code+" "+(r.sku||""))+'">'
      +'<div class="vt452-inv-head"><h4>'+escHtml(r.name)
      +(code?' <span class="vt451-code">'+escHtml(code)
        +'</span>':"")+"</h4>"+pill(badge[0],badge[1])+"</div>"
      +'<div class="vt452-inv-qty'
      +(tabs.indexOf("het")>=0?" out":"")+'">'+fmt(q.stock)
      +" <small>"+escHtml(r.unit||"")+"</small></div>"
      +'<div class="vt452-inv-sub">'
      +escHtml(sub.join(" · "))+"</div>"
      +posHTML
      +'<div class="row-actions">'
      +'<button type="button" class="btn tinted sm"'
      +' data-vt451-propose="'+idx+'">'+ic("in","sm")
      +'<span class="btn-label">Đề xuất nhập hàng</span>'
      +'</button></div></div>';
  }
  function inventoryHTML(){
    if((!INV.rows||INV.dirty)&&!INV.loading&&authed()
        &&!(INV.error&&!INV.rows))
      loadInventory(false);
    var rows=INV.rows||[];
    var counts={all:0,con:0,"sap-het":0,het:0};
    rows.forEach(function(r){
      invTabsOf(r).forEach(function(t){counts[t]++;});
    });
    /* v31: số trên tab lấy summary chung khi đã có mốc máy chủ,
       khớp thẻ Admin/trang chủ Kho tại cùng asOf. */
    if(window.vitotKhoSummaryCounts){
      var sc=window.vitotKhoSummaryCounts();
      if(sc&&sc.asOf){ counts.all=sc.total; counts.con=sc.available;
        counts["sap-het"]=sc.lowStock; counts.het=sc.outStock; }
    }
    var q=norm(INV.q);
    var shown=rows.map(function(r,i){return {r:r,i:i};})
      .filter(function(x){
        if(invTabsOf(x.r).indexOf(INV.tab)<0) return false;
        if(!q) return true;
        var hay=norm(x.r.name+" "+(x.r.sampleCode||"")+" "
          +(x.r.code||"")+" "+(x.r.sku||""));
        return q.split(" ").every(function(w){
          return hay.indexOf(w)>=0;});
      });
    var h='<div class="vt-weigh-filter"><div class="vt-weigh-tabs"'
      +' role="tablist" aria-label="Tra cứu tồn kho">'
      +INV_TABS.map(function(x){
        return '<button type="button" role="tab"'
          +' aria-selected="'+(INV.tab===x[0])+'"'
          +' class="vt-weigh-tab'+(INV.tab===x[0]?" on":"")+'"'
          +' data-vt451-inv-tab="'+x[0]+'">'+x[1]
          +'<span class="vt-weigh-count">'+counts[x[0]]
          +'</span></button>';
      }).join("")+'</div>'
      +'<div class="vt-weigh-tools"><label class="vt-weigh-search">'
      +ic("search","sm")
      +'<input type="search" data-vt451-inv-q value="'
      +escHtml(INV.q)+'" placeholder="Tìm Tên sản phẩm, Mã mẫu"'
      +' aria-label="Tìm Tên sản phẩm, Mã mẫu"></label>'
      +'<button type="button" class="btn gray sm"'
      +' data-vt451-inv-reload>'+ic("refresh","sm")
      +'<span class="btn-label">Tải lại tồn</span></button>'
      +'</div></div>';
    if(INV.loading&&!INV.rows)
      return h+'<div class="empty"><b>Đang tải tồn kho…</b></div>';
    if(INV.error&&!INV.rows)
      return h+'<div class="empty"><b>Chưa tải được tồn kho</b>'
        +'<p>'+escHtml(INV.error)+'</p></div>';
    if(INV.tab==="sap-het"
        &&!(INV.thresholds
          &&Object.keys(INV.thresholds).length)
        &&!rows.some(function(r){return r.lowStock===true;}))
      return h+'<div class="empty"><b>Chưa đặt ngưỡng sắp hết'
        +' theo ĐVT</b><p>Admin/Giám đốc/Quản lí kho đặt ngưỡng'
        +' ở Cài đặt Kho; chưa đặt thì tab này để trống.</p></div>';
    if(!shown.length)
      return h+'<div class="empty"><b>Không có sản phẩm nào</b>'
        +'<p>Đổi tab hoặc từ khóa tìm kiếm để xem sản phẩm khác.'
        +'</p></div>';
    return h+'<div class="vt451-cards">'
      +shown.map(function(x){return invCard(x.r,x.i);}).join("")
      +'</div>';
  }
  if(typeof CUSTOM!=="undefined")
    CUSTOM.vt451Inventory=inventoryHTML;
  if(typeof DYNAMIC!=="undefined"){
    ["kho:tra-cuu-ton","admin:tra-cuu-ton"].forEach(function(k){
      DYNAMIC[k]=function(){
        return {custom:"vt451Inventory",items:null,
          search:null,filters:null,
          sub:"Tồn POS · sắp hết theo ngưỡng ĐVT đã đặt"};
      };
    });
  }
  /* Đề xuất nhập: form điền sẵn sản phẩm, nút lưu đúng tên
     "Đề xuất nhập hàng", không tăng tồn. */
  function openProposalForm(r){
    var units=(state.khoSettings&&state.khoSettings.units)||[];
    if(r.unit&&units.indexOf(r.unit)<0) units=[r.unit].concat(units);
    var today=bkkKey(Date.now());
    var body='<div class="field"><label>Sản phẩm</label>'
      +'<input id="vt451PropName" value="'+escHtml(r.name)
      +'" readonly></div>'
      +(r.sampleCode||r.code
        ?'<div class="field"><label>Mã mẫu</label>'
          +'<input id="vt451PropCode" value="'
          +escHtml(r.sampleCode||r.code)+'" readonly></div>':"")
      +'<div class="field"><label for="vt451PropQty">'
      +'Số lượng đề xuất</label>'
      +'<input id="vt451PropQty" type="number" min="0" step="any"'
      +' placeholder="Ví dụ: 20"></div>'
      +'<div class="field"><label for="vt451PropUnit">ĐVT</label>'
      +'<select id="vt451PropUnit">'
      +units.map(function(u){
        return '<option value="'+escHtml(u)+'"'
          +(u===r.unit?" selected":"")+'>'+escHtml(u)
          +'</option>';}).join("")+'</select></div>'
      +'<div class="field"><label for="vt451PropDate">'
      +'Ngày về dự kiến</label>'
      +'<input id="vt451PropDate" type="date" value="'+today
      +'"></div>'
      +'<div class="field"><label for="vt451PropSupplier">'
      +'Nhà cung cấp</label>'
      +'<input id="vt451PropSupplier" type="text"'
      +' placeholder="Tên nhà cung cấp (nếu có)"></div>'
      +'<div class="field"><label for="vt451PropNote">Ghi chú'
      +'</label><input id="vt451PropNote" type="text"'
      +' placeholder="Lý do đề xuất (nếu có)"></div>'
      +'<p class="report-note">Đề xuất không tăng tồn. Giám đốc/'
      +'Kế toán duyệt xong chỉ lưu trữ, Kho tạo phiếu nhập riêng'
      +' khi hàng về.</p>';
    openModal("Đề xuất nhập hàng",
      r.name+((r.sampleCode||r.code)
        ?" · "+(r.sampleCode||r.code):""),
      body,"Đề xuất nhập hàng",function(){
        var qty=num((document.getElementById("vt451PropQty")
          ||{}).value);
        var date=(document.getElementById("vt451PropDate")
          ||{}).value||"";
        if(!(qty>0)){
          toast("err","Nhập số lượng đề xuất lớn hơn 0");
          return false;
        }
        if(!date){
          toast("err","Chọn ngày về dự kiến");return false;
        }
        api("/api/legacy/kho/proposals",{
          productName:r.name,
          sampleCode:r.sampleCode||"",
          productCode:r.code||"",
          sku:r.sku||"",qty:qty,
          unit:(document.getElementById("vt451PropUnit")
            ||{}).value||r.unit||"",
          expectedDate:date,
          supplier:((document.getElementById(
            "vt451PropSupplier")||{}).value||"").trim(),
          note:((document.getElementById("vt451PropNote")
            ||{}).value||"").trim()
        }).then(function(){
          closeModal();
          toast("ok","Đã gửi đề xuất nhập "+r.name
            +" · chờ Giám đốc/Kế toán duyệt");
          loadProposals(true);
        }).catch(function(e){
          toast("err",(e&&e.message)
            ||"Chưa gửi được đề xuất, báo Admin");
        });
        return false;
      });
  }
  /* Danh sách đề xuất + duyệt Giám đốc/Kế toán/Admin,
     duyệt chỉ lưu trữ, không tự sinh phiếu nhập. */
  var PROP={rows:null,loading:false,error:""};
  function loadProposals(force){
    if(PROP.loading||(PROP.rows&&!force))
      return Promise.resolve(PROP.rows||[]);
    if(!authed()) return Promise.resolve([]);
    PROP.loading=true;PROP.error="";
    return api("/api/legacy/kho/proposals?limit=100")
      .then(function(j){
        PROP.rows=(j&&j.proposals)||[];
        state.khoSuggests=PROP.rows.map(function(g){
          return {id:"DX-"+g.id,dbId:g.id,prod:g.productName,
            prodLabel:g.productName,qty:fmt(g.qty)+" "+(g.unit||""),
            qtyNum:g.qty,unit:g.unit||"",by:g.createdBy||"",
            time:g.createdAt||"",note:g.note||"",
            status:g.status==="approved"?"Đã duyệt"
              :g.status==="rejected"?"Từ chối":"Chờ duyệt",
            approvedBy:g.decidedBy||"",
            rejectReason:g.decisionNote||""};
        });
        PROP.loading=false;
        if(state.screen==="de-xuat-nhap") rerender();
        return PROP.rows;
      })
      .catch(function(e){
        PROP.loading=false;
        PROP.error=(e&&e.message)||"Chưa tải được đề xuất";
        if(state.screen==="de-xuat-nhap") rerender();
        return [];
      });
  }
  window.vitot451ReloadProposals=function(){
    if(["de-xuat-nhap","trang-chu"].indexOf(state.screen)<0){
      PROP.dirty=true;return Promise.resolve(PROP.rows||[]);
    }
    return loadProposals(true);
  };
  function proposalsHTML(){
    if((!PROP.rows||PROP.dirty)&&!PROP.loading&&authed())
      loadProposals(!!PROP.dirty).then(function(){PROP.dirty=false;});
    var rows=PROP.rows||[];
    var h='<div class="panel"><div class="panel-head">'
      +'<span class="chip orange">'+ic("in")+'</span>'
      +'<h3>Đề xuất nhập hàng</h3>'
      +pill(rows.filter(function(g){
          return g.status==="pending";}).length+" chờ duyệt",
        "amber")+'</div>'
      +'<p class="report-note">Giám đốc/Kế toán duyệt; duyệt xong'
      +' chỉ lưu trữ, không tự vào phiếu nhập. Kho tạo phiếu nhập'
      +' riêng khi hàng về.</p>';
    if(PROP.loading&&!PROP.rows)
      return h+'<div class="empty"><b>Đang tải đề xuất…</b>'
        +'</div></div>';
    if(PROP.error&&!PROP.rows)
      return h+'<div class="empty"><b>Chưa tải được đề xuất</b>'
        +'<p>'+escHtml(PROP.error)+'</p></div></div>';
    if(!rows.length)
      return h+'<div class="empty"><b>Chưa có đề xuất nhập nào</b>'
        +'<p>Đề xuất từ thẻ sản phẩm ở Tra cứu tồn.</p>'
        +'</div></div>';
    h+='<div class="vt451-cards">'+rows.map(function(g){
      var status=g.status==="approved"
        ?["Đã duyệt · chỉ lưu trữ","green"]
        :g.status==="rejected"?["Từ chối","red"]
        :["Chờ duyệt","amber"];
      var acts="";
      if(g.status==="pending"&&canDecideProposal()){
        acts='<button type="button" class="btn primary sm"'
          +' data-vt451-prop-decide="approved|'+g.id+'">'
          +ic("check","sm")
          +'<span class="btn-label">Duyệt</span></button>'
          +'<button type="button" class="btn danger-tinted sm"'
          +' data-vt451-prop-decide="rejected|'+g.id+'">'
          +ic("x","sm")
          +'<span class="btn-label">Từ chối</span></button>';
      }else if(g.status==="approved"
          &&(me().dept==="kho"||state.dept==="kho")){
        acts=actBtn(["Tạo phiếu nhập","form:stock-in",
          "suggest|DX-"+g.id,"primary","in"],true);
      }
      return '<article class="card item-card vt-slip-list-card"><div class="vt-slip-card-head"><div class="vt-slip-card-id"><span>Đề xuất nhập</span><b>DX-'+"+g.id+"+'</b></div>'+pill(status[0],status[1])+'</div><div class="stock-main">'
        +'<div class="stock-info"><h4>'
        +escHtml(g.productName)
        +((g.sampleCode||g.productCode)
          ?' <span class="vt451-code">'
            +escHtml(g.sampleCode||g.productCode)+'</span>':"")
        +'</h4>'
        +'<div class="stock-sub">Số lượng <b>'+fmt(g.qty)+' '
        +escHtml(g.unit||"")+'</b> · '+escHtml(g.createdBy||"")
        +' đề xuất · '+escHtml(g.createdAt||"")
        +(g.expectedDate?"<br>Về dự kiến "
          +escHtml(String(g.expectedDate).split("-")
            .reverse().join("/")):"")
        +(g.supplier?" · "+escHtml(g.supplier):"")
        +(g.note?"<br>Ghi chú: "+escHtml(g.note):"")
        +(g.decidedBy?"<br>"+escHtml(g.decidedBy)
          +(g.status==="approved"?" đã duyệt":" đã từ chối")
          +(g.decisionNote?": "+escHtml(g.decisionNote):""):"")
        +'</div></div></div>'
        +(acts?'<div class="row-actions vt-slip-card-actions">'+acts+'</div>':"")
        +'</article>';
    }).join("")+'</div></div>';
    return h;
  }
  if(typeof CUSTOM!=="undefined")
    CUSTOM.vt451Proposals=proposalsHTML;
  if(typeof DYNAMIC!=="undefined"){
    ["kho:de-xuat-nhap","admin:de-xuat-nhap",
     "ketoan:de-xuat-nhap"].forEach(function(k){
      DYNAMIC[k]=function(){
        return {custom:"vt451Proposals",items:null,
          search:null,filters:null,
          sub:"Giám đốc/Kế toán duyệt · duyệt chỉ lưu trữ,"
            +" không tự sinh phiếu nhập"};
      };
    });
  }
  function decideProposal(id,decision){
    if(!canDecideProposal()){
      toast("err","Chỉ Giám đốc/Kế toán/Admin duyệt đề xuất");
      return;
    }
    var send=function(note){
      api("/api/legacy/kho/proposals/decide",
        {id:Number(id),decision:decision,note:note||""})
        .then(function(){
          toast("ok",decision==="approved"
            ?"Đã duyệt đề xuất · chỉ lưu trữ, Kho tạo phiếu "
              +"nhập khi hàng về"
            :"Đã từ chối đề xuất nhập");
          loadProposals(true);
        })
        .catch(function(e){
          toast("err",(e&&e.message)
            ||"Chưa xử lí được đề xuất, báo Admin");
        });
    };
    if(decision==="rejected"){
      openModal("Từ chối đề xuất","Nhập lý do từ chối",
        fieldHTML(["reason","Lý do","textarea","","",1]),
        "Từ chối",function(){
          var v=readForm([["reason","Lý do","textarea","","",1]]);
          if(!v){toast("err","Chưa nhập lý do");return;}
          closeModal();send(v.reason);
        });
    }else send("");
  }

  /* ================= 4.7 LỊCH SỬ PHIẾU ================= */
  var HIST={range:"7d",from:"",to:"",type:"all",q:"",
    key:"",rows:null,loading:false,error:"",truncated:false};
  var HIST_RANGES=[["today","Hôm nay"],["yesterday","Hôm qua"],
    ["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]];
  var HIST_TYPES=[["all","Tất cả"],["in","Nhập"],["out","Xuất"],
    ["process","Chế biến"],["weigh","Cân"],["check","Kiểm"],
    ["proposal","Đề xuất"]];
  var TYPE_LABEL={in:"Phiếu nhập",out:"Phiếu xuất",
    process:"Phiếu chế biến",check:"Phiếu kiểm",
    weigh:"Phiếu cân",proposal:"Đề xuất nhập",
    recon:"Phiếu đối soát"};
  function histBounds(){
    var today=bkkKey(Date.now());
    if(HIST.range==="today") return [today,today];
    if(HIST.range==="yesterday"){
      var y=shiftKey(today,-1);return [y,y];
    }
    if(HIST.range==="month") return [today.slice(0,8)+"01",today];
    if(HIST.range==="custom"){
      var a=HIST.from||"",b=HIST.to||"";
      if(a&&b&&a>b){var t=a;a=b;b=t;}
      return [a,b];
    }
    return [shiftKey(today,-6),today];
  }
  function slipStatus(s){
    if(s.voidAll||s.cancelled) return ["Đã hủy","red"];
    if(["in","out","process"].indexOf(s.type)>=0){
      var pc=s.posConfirm||{};
      if(pc.status==="not_required") return ["POS tự trừ tồn","green"];
      if(pc.confirmed&&pc.posSlipId) return ["Đã đẩy POS","green"];
      if(pc.returned||pc.status==="returned_to_warehouse")
        return ["Kho cần sửa","red"];
      return ["Chờ Kế toán xác nhận","amber"];
    }
    var raw=String(s.stage||s.status||"");
    if(raw) return [raw,/chờ/i.test(raw)?"amber":"green"];
    return [{in:"Đã nhập",out:"Đã xuất",check:"Đã kiểm",
      process:"Đã chế biến",recon:"Đã đối soát"}[s.type]
      ||"Đã ghi","green"];
  }
  function mapSlip(s){
    var lines=s.lines||[];
    var kindMap={nhap:"in",xuat:"out",kiem:"check",
      "che-bien":"process","doi-soat":"recon"};
    s=Object.assign({},s,{type:kindMap[s.type]||s.type});
    var photos=(Array.isArray(s.photos)?s.photos:[])
      .map(function(ph){
        return typeof ph==="string"
          ?{fileId:ph.split("|")[0]||"",url:ph.split("|")[1]||""}
          :{fileId:ph.fileId||ph.photoFileId||"",
            url:ph.url||ph.photoUrl||ph.webViewLink||""};
      }).filter(function(ph){return ph.fileId||ph.url;});
    return {kind:s.type||"",code:s.code||String(s.id||""),
      by:s.creatorName||s.creator_name||s.by||"",
      time:s.createdAt||s.created_text||s.time||"",
      dateKey:s.dateKey||dateKeyOfText(s.createdAt||s.time||""),
      lines:lines,status:slipStatus(s),photos:photos,
      warehouse:s.warehouse||"",note:s.note||"",
      posConfirm:s.posConfirm||null,
      extra:s.type==="out"?(s.exportType||""):(s.supplier||s.recipient||""),raw:s};
  }
  function mapWeighHist(r){
    var lines=(r.lines||[]).map(function(l){
      return {name:l.productName||"",sampleCode:l.sampleCode||"",
        code:l.productCode||"",qty:l.qty,unit:"kg",
        note:l.saleNote||"",status:l.status||"",
        photoFileId:l.photoFileId||"",photoUrl:l.photoUrl||""};
    });
    var sts=lines.map(function(l){return l.status;});
    var boughtHist=sts.filter(function(x){
      return x==="ordered";}).length;
    var progressHist=boughtHist>0
      ?"Đã mua "+boughtHist+"/"+sts.length
        +(boughtHist<sts.length
          ?" · còn "+(sts.length-boughtHist)+" dòng":""):"";
    var openChoHist=sts.some(function(x){
      return x==="waiting"||x==="out"||x==="backordered";});
    var openConfirmHist=sts.some(function(x){
      return x==="weighed";});
    var status=sts.length&&sts.every(function(x){
        return x==="cancelled";})
      ?["Hủy","grey"]
      :openChoHist
      ?[boughtHist>0?"Chờ cân · "+progressHist
        :sts.some(function(x){return x==="waiting";})?"Chờ cân"
        :sts.some(function(x){return x==="out";})?"Hết hàng"
        :"Đã đặt hàng",
        boughtHist>0?"amber"
        :sts.some(function(x){return x==="out";})?"red":"blue"]
      :openConfirmHist
      ?[boughtHist>0?"Chờ xác nhận · "+progressHist:"Đã cân",
        boughtHist>0?"amber":"green"]
      :boughtHist>0?[progressHist,"green"]:["Đã cân","green"];
    return {kind:"weigh",code:r.code||String(r.id||""),
      by:r.saleName||"",time:r.createdAt||"",
      dateKey:r.createdMs?bkkKey(Number(r.createdMs))
        :dateKeyOfText(r.createdAt||""),
      lines:lines,status:status,
      photos:lines.filter(function(l){
          return l.photoFileId||l.photoUrl;})
        .map(function(l){
          return {fileId:l.photoFileId,url:l.photoUrl,
            weigh:true};}),
      warehouse:"",note:"",extra:"",raw:r};
  }
  function loadHistory(force){
    var b=histBounds(),key=b[0]+"|"+b[1];
    if(HIST.loading){
      if(HIST.loadingKey!==key) HIST.reloadAfter=true;
      return Promise.resolve([]);
    }
    if(HIST.rows&&HIST.key===key&&!force)
      return Promise.resolve(HIST.rows);
    if(!authed()) return Promise.resolve([]);
    HIST.loading=true;HIST.loadingKey=key;HIST.error="";HIST.truncated=false;
    var slips=[],page=1;
    function nextSlips(){
      var qs="?page="+page+"&size=100"
        +(b[0]?"&from="+encodeURIComponent(b[0]):"")
        +(b[1]?"&to="+encodeURIComponent(b[1]):"");
      return api("/api/legacy/kho/slips"+qs).then(function(j){
        var list=(j&&(j.slips||j.rows||j.items))||[];
        slips=slips.concat(list);
        var total=j&&j.total!=null?Number(j.total):slips.length;
        if(slips.length<total&&list.length&&page<20){
          page++;return nextSlips();
        }
        if(slips.length<total) HIST.truncated=true;
        return slips;
      });
    }
    var weighQs=(b[0]&&b[1])
      ?"?from="+encodeURIComponent(b[0])
        +"&to="+encodeURIComponent(b[1]):"";
    return Promise.all([
      nextSlips(),
      api("/api/legacy/weigh"+weighQs)
        .then(function(j){return (j&&j.requests)||[];})
        .catch(function(){return [];}),
      loadProposals(force).catch(function(){return [];}),
      loadThresholds(false)
    ]).then(function(res){
      /* Chỉ dữ liệu máy chủ thật: KHÔNG seed demo kiểm/chế
         biến từ state.khoChecks/state.khoProcess. */
      var rows=res[0].map(mapSlip)
        .filter(function(x){
          return ["in","out","check","process","recon"]
            .indexOf(x.kind)>=0;});
      var todayHist=bkkKey(Date.now());
      if((!b[0]||b[0]<=todayHist)&&(!b[1]||b[1]>=todayHist))
        rows=rows.concat(res[1].map(mapWeighHist).filter(function(x){
          return x.dateKey===todayHist;}));
      (res[2]||[]).forEach(function(g){
        var k=dateKeyOfText(g.createdAt||"");
        if(b[0]&&k&&k<b[0]) return;
        if(b[1]&&k&&k>b[1]) return;
        rows.push({kind:"proposal",code:"DX-"+g.id,
          by:g.createdBy||"",time:g.createdAt||"",dateKey:k,
          lines:[{name:g.productName||"",
            sampleCode:g.sampleCode||"",code:g.productCode||"",
            qty:g.qty,unit:g.unit||"",note:g.note||""}],
          status:g.status==="approved"
            ?["Đã duyệt · chỉ lưu trữ","green"]
            :g.status==="rejected"?["Từ chối","red"]
            :["Chờ duyệt","amber"],
          photos:[],warehouse:"",note:g.note||"",
          extra:g.supplier||"",raw:g});
      });
      rows.sort(function(a,c){
        return parseMs(c.time)-parseMs(a.time)
          ||String(c.code).localeCompare(String(a.code));
      });
      HIST.rows=rows;HIST.key=key;HIST.loading=false;
      if(HIST.reloadAfter){HIST.reloadAfter=false;
        HIST.rows=null;return loadHistory(true);}
      if(state.screen==="lich-su") rerender();
      return rows;
    }).catch(function(e){
      HIST.loading=false;HIST.key=key;
      if(HIST.reloadAfter){HIST.reloadAfter=false;
        HIST.rows=null;return loadHistory(true);}
      HIST.error=(e&&e.message)||"Chưa tải được lịch sử phiếu";
      if(state.screen==="lich-su") rerender();
      return [];
    });
  }
  window.vitot451ReloadHistory=function(){
    if(state.screen!=="lich-su"){
      HIST.dirty=true;return Promise.resolve(HIST.rows||[]);
    }
    return loadHistory(true);
  };
  function histCardSummary(x){
    var byUnit={},order=[],kg=0,hasKg=false;
    (x.lines||[]).forEach(function(l){
      var qty=num(l.qty),unit=String(l.unit||"").trim();
      if(qty){
        var key=unit||"ĐVT";
        if(byUnit[key]==null){byUnit[key]=0;order.push(key);}
        byUnit[key]+=qty;
      }
      var lineKg=num(l.kg);
      if(lineKg>0&&!/^kg$/i.test(unit)){
        kg+=Math.max(0,lineKg-num(l.bi||l.tare));hasKg=true;
      }
    });
    var totals=order.slice(0,3).map(function(unit){
      return fmt(byUnit[unit])+" "+unit;
    });
    if(hasKg&&kg>0)totals.push(fmt(kg)+" kg sau bì");
    return totals.join(" · ");
  }
  function histCardPhoto(x){
    var first=(x.photos||[])[0];
    if(!first)return "";
    var src=first.fileId
      ?"/api/legacy/"+(first.weigh
        ?"weigh/photo-file?size=view&fileId="
        :"photo-file?kind=kho&size=view&fileId=")
        +encodeURIComponent(first.fileId)
      :(first.url||"");
    if(src)return '<div class="vt-slip-card-photo"><img src="'
      +escHtml(src)+'" alt="Ảnh phiếu '+escHtml(x.code)
      +'" loading="lazy"></div>';
    return '<div class="vt-slip-card-photo is-empty"'
      +' aria-label="Có ảnh">'+ic("camera","sm")
      +'<span>Có ảnh</span></div>';
  }
  function histCard(x,idx){
    var lines=x.lines||[],first=lines[0]||{};
    var name=first.name||first.prod||first.finishedName
      ||"Chưa có sản phẩm";
    var more=lines.length>1
      ?" +"+(lines.length-1)+" sản phẩm":"";
    var summary=histCardSummary(x);
    var pc=x.posConfirm||{};
    var meta=[["Kho",x.warehouse],["Người tạo",x.by],
      ["Thời gian",x.time],
      x.kind==="out"?["Mục đích",x.extra||"Chưa ghi mục đích"]
        :["Nguồn",x.extra]]
      .filter(function(r){return r[1];});
    if(["in","out","process"].indexOf(x.kind)>=0){
      if(pc.confirmed&&pc.posSlipId){
        meta.push(["ID phiếu POS",pc.posSlipId]);
        meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);
        meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);
      }else if(pc.returned||pc.status==="returned_to_warehouse"){
        meta.push(["Lý do trả sửa",pc.reason||"—"]);
        meta.push(["Người xác nhận Kế toán",pc.by||"Chưa ghi nhận"]);
        meta.push(["Thời gian xác nhận",pc.at||"Chưa ghi nhận"]);
      }else if(pc.status==="not_required"){
        meta.push(["POS","Tự trừ tồn theo đơn"]);
      }else meta.push(["POS","Chưa đẩy POS"]);
    }
    return '<article class="vt452-hist-card vt-slip-list-card"'
      +' data-cat="'+escHtml(x.kind)+'" data-search="'
      +escHtml([x.code,name,x.by,x.warehouse,x.time,x.extra].join(" "))
      +'"><div class="vt-slip-card-head">'
      +'<div class="vt-slip-card-id"><span>'
      +escHtml(TYPE_LABEL[x.kind]||x.kind)+'</span><b>'
      +escHtml(x.code)+'</b></div>'
      +pill(x.status[0],x.status[1])+'</div>'
      +'<div class="vt-slip-card-main">'+histCardPhoto(x)
      +'<div class="vt-slip-card-product"><h4>'+escHtml(name)
      +(more?' <span>'+escHtml(more.trim())+'</span>':"")+'</h4>'
      +'<div class="vt-slip-card-summary"><span>'+lines.length
      +' dòng</span>'+(summary?'<b>'+escHtml(summary)+'</b>':"")
      +(x.photos.length?'<span>Có ảnh</span>':"")
      +'</div></div></div>'
      +'<dl class="vt-slip-card-meta">'
      +meta.map(function(r){
        return '<div><dt>'+escHtml(r[0])+'</dt><dd>'
          +escHtml(r[1])+'</dd></div>';
      }).join("")+'</dl>'
      +'<div class="row-actions vt-slip-card-actions">'
      +'<button type="button" class="btn gray sm"'
      +' data-vt451-hist-detail="'+idx+'">'+ic("eye","sm")
      +'<span class="btn-label">Chi tiết</span></button>'
      +(["in","out","process"].indexOf(x.kind)>=0&&canPosConfirm()
        &&pc.status!=="not_required"
        &&!(pc.confirmed&&pc.posSlipId)
        ?'<button type="button" class="btn primary sm"'
          +' data-vt451-pos-confirm="'+idx+'">'
          +'<span class="btn-label">Điền ID phiếu POS</span></button>'
          +'<button type="button" class="btn danger sm"'
          +' data-vt451-pos-return="'+idx+'">'
          +'<span class="btn-label">Trả Kho sửa</span></button>':"")
      +'</div></article>';
  }
  function historyHTML(){
    var b=histBounds(),key=b[0]+"|"+b[1];
    if((!HIST.rows||HIST.key!==key||HIST.dirty)&&!HIST.loading
        &&!(HIST.error&&HIST.key===key&&!HIST.dirty)&&authed())
      loadHistory(!!HIST.dirty).then(function(){HIST.dirty=false;});
    var rows=(HIST.key===key&&HIST.rows)?HIST.rows:[];
    var counts={in:0,out:0,process:0,weigh:0,check:0};
    rows.forEach(function(x){
      if(counts[x.kind]!=null) counts[x.kind]++;
    });
    var h='<div class="vt452-hist-sum" aria-label="Tổng phiếu theo kỳ">'
      +[["in","Phiếu nhập"],["out","Phiếu xuất"],
        ["process","Phiếu chế biến"],["weigh","Phiếu cân"],
        ["check","Phiếu kiểm"]].map(function(x){
        return '<div class="vt452-sum-cell"><b>'+counts[x[0]]
          +'</b><span>'+x[1]+'</span></div>';
      }).join("")+'</div>'
      +'<div class="vt-history-filter"'
      +' aria-label="Lọc lịch sử phiếu theo thời gian">'
      +'<div class="vt-history-ranges" role="group">'
      +HIST_RANGES.map(function(x){
        return '<button type="button" class="vt-history-range'
          +(HIST.range===x[0]?" on":"")+'"'
          +' data-vt451-hist-range="'+x[0]+'"'
          +' aria-pressed="'+(HIST.range===x[0])+'">'
          +x[1]+'</button>';
      }).join("")+'</div>'
      +'<div class="vt-history-custom"'
      +(HIST.range==="custom"?"":" hidden")+'>'
      +'<label>Từ <input type="date" data-vt451-hist-from'
      +' value="'+escHtml(HIST.from)+'"></label>'
      +'<label>Đến <input type="date" data-vt451-hist-to'
      +' value="'+escHtml(HIST.to)+'"></label></div></div>'
      +'<div class="vt-weigh-filter" style="margin-top:8px">'
      +'<div class="vt-weigh-tabs" role="tablist"'
      +' aria-label="Loại phiếu">'
      +HIST_TYPES.map(function(x){
        return '<button type="button" role="tab"'
          +' aria-selected="'+(HIST.type===x[0])+'"'
          +' class="vt-weigh-tab'
          +(HIST.type===x[0]?" on":"")+'"'
          +' data-vt451-hist-type="'+x[0]+'">'+x[1]
          +'</button>';
      }).join("")+'</div>'
      +'<div class="vt-weigh-tools">'
      +'<label class="vt-weigh-search">'+ic("search","sm")
      +'<input type="search" data-vt451-hist-q value="'
      +escHtml(HIST.q)
      +'" placeholder="Tìm mã phiếu, người tạo, sản phẩm…"'
      +' aria-label="Tìm mã phiếu, người tạo, sản phẩm">'
      +'</label></div></div>';
    if(HIST.truncated)
      h+='<p class="report-note">Kỳ này nhiều phiếu, đang hiện'
        +' 2.000 phiếu đầu; thu hẹp khoảng ngày để xem đủ.</p>';
    if(HIST.loading||HIST.key!==key)
      return h+'<div class="empty"><b>Đang tải lịch sử phiếu…'
        +'</b></div>';
    if(HIST.error&&!rows.length)
      return h+'<div class="empty"><b>Chưa tải được lịch sử'
        +' phiếu</b><p>'+escHtml(HIST.error)+'</p></div>';
    var q=norm(HIST.q);
    var shown=rows.map(function(x,i){return {x:x,i:i};})
      .filter(function(o){
        if(HIST.type!=="all"&&o.x.kind!==HIST.type)
          return false;
        if(!q) return true;
        var hay=norm(o.x.code+" "+o.x.by+" "
          +o.x.lines.map(function(l){
            return (l.name||l.prod||"")+" "
              +(l.sampleCode||l.code||"");}).join(" "));
        return q.split(" ").every(function(w){
          return hay.indexOf(w)>=0;});
      });
    if(!shown.length)
      return h+'<div class="empty"><b>Không có phiếu nào</b>'
        +'<p>Đổi khoảng thời gian, loại phiếu hoặc từ khóa.'
        +'</p></div>';
    return h+'<div class="vt452-hist-cards">'
      +shown.map(function(o){return histCard(o.x,o.i);})
      .join("")+'</div>';
  }
  if(typeof CUSTOM!=="undefined")
    CUSTOM.vt451History=historyHTML;
  if(typeof DYNAMIC!=="undefined"){
    ["kho:lich-su","admin:lich-su"].forEach(function(k){
      DYNAMIC[k]=function(){
        return {custom:"vt451History",items:null,
          search:null,filters:null,
          sub:"Lịch sử phiếu nhập / xuất / chế biến / cân /"
            +" kiểm · lọc phía máy chủ theo kỳ"};
      };
    });
  }
  function canPosConfirm(){
    var u=window.VITOT_AUTH_USER||{};
    var dept=String(u.dept||state.dept||"");
    return u.admin===true||dept==="admin"
      ||["ketoan","ketoanth","ketoannb","ketoan-th","ketoan-nb"].indexOf(dept)>=0
      ||state.dept==="admin"||["ketoan","ketoanth","ketoannb"].indexOf(state.dept)>=0;
  }
  function posConfirmAction(x,action){
    if(!x||["in","out","process"].indexOf(x.kind)<0) return;
    var isConfirm=action==="confirm";
    openModal(isConfirm?"Kế toán xác nhận đẩy POS":"Trả Kho sửa",
      (TYPE_LABEL[x.kind]||"Phiếu kho")+" "+x.code,
      fieldHTML(isConfirm
        ?["posSlipId","ID phiếu POS","text","","",1]
        :["reason","Lý do trả Kho sửa","textarea","","",1]),
      isConfirm?"Xác nhận hoàn thành":"Trả Kho sửa",function(){
        var fname=isConfirm?"posSlipId":"reason";
        var els=document.querySelectorAll('#scrim.on #modalBody [data-field="'+fname+'"] input,#scrim.on #modalBody [data-field="'+fname+'"] textarea');
        var el=els.length?els[els.length-1]:document.getElementById("f_"+fname);
        var val=el?String(el.value||"").trim():"";
        var v=val?{}:null; if(v)v[fname]=val;
        if(!v){
          toast("err",isConfirm
            ?"Kế toán phải điền ID phiếu POS"
            :"Chưa nhập lý do trả Kho sửa");
          return;
        }
        var payload={code:x.code,action:action};
        if(isConfirm) payload.posSlipId=String(v.posSlipId||"").trim();
        else payload.reason=String(v.reason||"").trim();
        api("/api/legacy/kho/slips/pos-confirm",payload)
          .then(function(j){
            closeModal();
            toast("ok",isConfirm
              ?"Đã đẩy POS · ID phiếu "+(j.posSlipId||payload.posSlipId)
              :"Đã trả Kho sửa phiếu "+x.code);
            HIST.rows=null;HIST.dirty=true;
            loadHistory(true).then(function(){rerender();});
          }).catch(function(e){
            toast("err",(e&&e.message)
              ||"Chưa xác nhận được, đã báo Admin");
          });
      });
  }
  function histDetail(x){
    var rows="";
    x.photos.forEach(function(ph){
      var src=ph.fileId
        ?"/api/legacy/"+(ph.weigh
          ?"weigh/photo-file?size=full&fileId="
          :"photo-file?kind=kho&size=view&fileId=")
          +encodeURIComponent(ph.fileId)
        :ph.url;
      if(src) rows+='<div class="stock-detail-photo">'
        +'<img src="'+escHtml(src)+'" alt="Ảnh phiếu '
        +escHtml(x.code)+'"></div>';
    });
    if(x.lines.length){
      rows+='<table class="kho-lines" aria-label="Dòng phiếu '
        +escHtml(x.code)+'"><thead><tr><th>Sản phẩm</th>'
        +'<th>Số lượng</th><th>ĐVT</th><th>Ghi chú</th></tr>'
        +'</thead><tbody>'
        +x.lines.map(function(l){
          var name=l.name||l.prod||l.productName||"—";
          var code=l.sampleCode||l.code||"";
          var qty=l.qty!=null?l.qty
            :(l.counted!=null?l.counted
            :(l.inputQty!=null?l.inputQty:""));
          var extra=[];
          if(l.finishedQty!=null)
            extra.push("Thành phẩm "+fmt(l.finishedQty));
          if(l.usable!=null)
            extra.push("Thành phẩm "+fmt(l.usable));
          if(l.discard!=null&&num(l.discard)>0)
            extra.push("Hủy "+fmt(l.discard));
          if(l.leftover!=null&&num(l.leftover)>0)
            extra.push("Dư "+fmt(l.leftover));
          if(l.note) extra.push(l.note);
          if(l.status) extra.push(l.status);
          return '<tr><td data-label="Sản phẩm"><b>'
            +escHtml(name)+'</b>'
            +(code?' <span class="vt451-code">'
              +escHtml(code)+'</span>':"")
            +'</td><td data-label="Số lượng">'
            +escHtml(qty===""?"—":fmt(qty))+'</td>'
            +'<td data-label="ĐVT">'+escHtml(l.unit||"")
            +'</td><td data-label="Ghi chú">'
            +escHtml(extra.join(" · "))+'</td></tr>';
        }).join("")+'</tbody></table>';
    }
    rows+='<div class="d-row"><span>Người tạo</span><b>'
      +escHtml(x.by||"—")+'</b></div>'
      +'<div class="d-row"><span>Ngày giờ</span><b>'
      +escHtml(x.time||"—")+'</b></div>'
      +'<div class="d-row"><span>Trạng thái</span><b>'
      +escHtml(x.status[0])+'</b></div>'
      +(x.warehouse?'<div class="d-row"><span>Kho</span><b>'
        +escHtml(x.warehouse)+'</b></div>':"")
      +(x.kind==="out"
        ?'<div class="d-row"><span>Mục đích</span><b>'
          +escHtml(x.extra||"Chưa ghi mục đích")+'</b></div>'
        :(x.extra?'<div class="d-row"><span>Thông tin</span><b>'
          +escHtml(x.extra)+'</b></div>':""))
      +(["in","out","process"].indexOf(x.kind)>=0?(function(){
          var pc=x.posConfirm||{};
          if(pc.confirmed&&pc.posSlipId)
            return '<div class="d-row"><span>ID phiếu POS</span><b>'
              +escHtml(pc.posSlipId)+'</b></div>'
              +'<div class="d-row"><span>Người xác nhận Kế toán</span><b>'
              +escHtml(pc.by||"Chưa ghi nhận")+'</b></div>'
              +'<div class="d-row"><span>Thời gian xác nhận</span><b>'
              +escHtml(pc.at||"Chưa ghi nhận")+'</b></div>';
          if(pc.returned||pc.status==="returned_to_warehouse")
            return '<div class="d-row"><span>Lý do trả sửa</span><b>'
              +escHtml(pc.reason||"—")+'</b></div>'
              +'<div class="d-row"><span>Người xác nhận Kế toán</span><b>'
              +escHtml(pc.by||"Chưa ghi nhận")+'</b></div>'
              +'<div class="d-row"><span>Thời gian xác nhận</span><b>'
              +escHtml(pc.at||"Chưa ghi nhận")+'</b></div>';
          return '<div class="d-row"><span>POS</span><b>'+(pc.status==="not_required"?"Tự trừ tồn theo đơn":"Chưa đẩy POS")+'</b></div>';
        })():"")
      +(x.note?'<div class="vt451-note"><b>Ghi chú:</b> '
        +escHtml(x.note)+'</div>':"");
    openModal(x.code,(TYPE_LABEL[x.kind]||x.kind)+" · "
      +(x.by||"")+" tạo · "+(x.time||""),rows,"",null);
    var modal=document.querySelector(".modal");
    if(modal) modal.classList.add("wide");
  }

  /* ================= 5. CÀI ĐẶT KHO ================= */
  var SET={warehouses:null,loading:false};
  function loadWarehouses(force){
    if(SET.loading||(SET.warehouses&&!force))
      return Promise.resolve(SET.warehouses||[]);
    SET.loading=true;
    return api("/api/legacy/kho/warehouses")
      .then(function(j){
        var names=[];
        ((j&&j.warehouses)||[]).concat(
          (j&&j.warehouseItems)||[]).forEach(function(w){
          var n=typeof w==="string"?w:(w&&(w.name||w.address));
          if(n&&names.indexOf(n)<0) names.push(n);
        });
        SET.warehouses=names;
        if(SET.warehouses.length)
          state.khoWarehouses=SET.warehouses.slice();
        if(j&&j.defaultWarehouse)
          state.khoDefaultWarehouse=j.defaultWarehouse;
        SET.loading=false;
        return SET.warehouses;
      })
      .catch(function(){
        SET.loading=false;
        SET.warehouses=(state.khoWarehouses||[]).slice();
        return SET.warehouses;
      });
  }
  function settingsUnits(){
    var units=((state.khoSettings&&state.khoSettings.units)
      ||[]).slice();
    Object.keys(INV.thresholds||{}).forEach(function(k){
      var u=INV.thresholds[k].unit;
      if(units.indexOf(u)<0) units.push(u);
    });
    return units;
  }
  function settingsPanelHTML(){
    var units=settingsUnits();
    var whs=SET.warehouses||state.khoWarehouses||[];
    return '<div class="vt452-set-grid" data-vt451-kho-settings>'
      +'<div class="vt452-set-card">'
      +"<h4>Danh sách kho vận hành</h4>"
      +"<p>Kho/địa chỉ kho mới hiện trong phiếu nhập/xuất/"
      +"kiểm và tra cứu tồn</p>"
      +(whs.length?whs.map(function(w){
          return '<div class="vt452-wh-item"><b>'
            +escHtml(w)+"</b>"+pill("Hoạt động","green")
            +"</div>";
        }).join(""):"")
      +'<div class="vt451-set-row">'
      +'<input type="text" data-vt451-new-warehouse'
      +' maxlength="160" placeholder="Tên kho / địa chỉ kho"'
      +' aria-label="Kho mới">'
      +'<button type="button" class="btn primary sm"'
      +' data-vt451-add-warehouse>'+ic("plus","sm")
      +'<span class="btn-label">Thêm kho</span></button>'
      +"</div></div>"
      +'<div class="vt452-set-card">'
      +"<h4>Ngưỡng cảnh báo sắp hết theo ĐVT</h4>"
      +"<p>Để trống = chưa đặt ngưỡng cho ĐVT đó, tab Sắp hết"
      +" không hiện sản phẩm của ĐVT chưa đặt</p>"
      +(units.length?units.map(function(u){
          var thr=INV.thresholds
            ?INV.thresholds[norm(u)]:null;
          return '<div class="vt451-thr"><b>'+escHtml(u)
            +'</b><input type="number" min="0" step="any"'
            +' data-vt451-thr-unit="'+escHtml(u)+'" value="'
            +(thr?escHtml(thr.threshold):"")
            +'" placeholder="Chưa đặt"'
            +' aria-label="Ngưỡng sắp hết ĐVT '+escHtml(u)+'">'
            +'<button type="button" class="btn tinted sm"'
            +' data-vt451-thr-save="'+escHtml(u)+'">'
            +ic("check","sm")
            +'<span class="btn-label">Lưu ngưỡng</span>'
            +'</button></div>';
        }).join("")
        :'<span>Chưa tải được danh mục ĐVT</span>')
      +"</div></div>";
  }
  function refreshSettingsPanel(){
    document.querySelectorAll("[data-vt451-kho-settings]")
      .forEach(function(panel){
        var wrap=document.createElement("div");
        wrap.innerHTML=settingsPanelHTML();
        panel.replaceWith(wrap.firstChild);
      });
  }
  function decorateSettings(){
    /* June chốt 22/12/2026: cài đặt chỉ trong khung Cài đặt,
       không hiện ngoài màn vận hành/tổng quan. Panel kho/ngưỡng
       chỉ ở Cấu hình nghiệp vụ (cai-dat-nghiep-vu); màn cũ
       cai-dat chỉ khi có thẻ ĐVT trong khung. Ngoài ra gỡ. */
    var inBizSettings=state.screen==="cai-dat-nghiep-vu"
      ||(state.screen==="cai-dat"
        &&document.querySelector("[data-vt-units]"));
    if(!inBizSettings){
      document.querySelectorAll(
        "[data-vt451-kho-settings]").forEach(function(el){
          el.remove();});
      return;
    }
    var allowed=canKhoSettings();
    /* Đóng gói (Kho không phải quản lí) không thấy phần thêm
       ĐVT/kho/ngưỡng, kể cả nút Thêm ĐVT sẵn có của 0401. */
    if(!allowed){
      document.querySelectorAll(
        "[data-vt451-kho-settings]").forEach(function(el){
          el.remove();});
      if(me().dept==="kho"||state.dept==="kho"){
        document.querySelectorAll(
          '[data-act="vt-unit-add"],[data-vt-unit-edit],'
          +'[data-vt-unit-del],[data-vt-unit-addbox],'
          +'[data-vt-unit-menu]').forEach(function(el){
            el.style.display="none";});
      }
      return;
    }
    if(document.querySelector("[data-vt451-kho-settings]"))
      return;
    var anchor=null;
    var unitsBox=document.querySelector("[data-vt-units]");
    if(unitsBox) anchor=unitsBox.closest(".vt-unit-card,.row");
    if(!anchor){
      var subs=document.querySelectorAll(".set-sub,h3,h4");
      for(var i=0;i<subs.length;i++){
        if(/Cài đặt Kho|Kho & cân hàng/.test(
            subs[i].textContent||"")){
          anchor=subs[i];break;
        }
      }
    }
    if(!anchor) return;
    var wrap=document.createElement("div");
    wrap.innerHTML=settingsPanelHTML();
    anchor.insertAdjacentElement("afterend",wrap.firstChild);
    Promise.all([loadThresholds(false),loadWarehouses(false),
      window.vitotLoadKhoConfig
        ?window.vitotLoadKhoConfig(false)
        :Promise.resolve()])
      .then(refreshSettingsPanel);
  }
  function addUnit(btn){
    if(!canKhoSettings()){
      toast("err","Chỉ Admin/Giám đốc/Quản lí kho thêm ĐVT");
      return;
    }
    var input=document.querySelector("[data-vt451-new-unit]");
    var name=input?input.value.trim().replace(/\s+/g," "):"";
    if(!name){toast("err","Nhập tên ĐVT");return;}
    if(btn) btn.disabled=true;
    api("/api/legacy/kho/units",{unit:name,name:name})
      .then(function(j){
        state.khoSettings=state.khoSettings||{};
        if(j&&Array.isArray(j.units)&&j.units.length)
          state.khoSettings.units=j.units.slice();
        else if((state.khoSettings.units||[]).indexOf(name)<0)
          state.khoSettings.units=
            (state.khoSettings.units||[]).concat([name]);
        toast("ok","Đã thêm ĐVT “"+name+"”");
        refreshSettingsPanel();
        if(window.vitotLoadKhoConfig)
          window.vitotLoadKhoConfig(true);
      })
      .catch(function(e){
        toast("err",(e&&e.message)
          ||"Chưa thêm được ĐVT, báo Admin");
      })
      .then(function(){
        if(btn&&btn.isConnected) btn.disabled=false;
      });
  }
  function addWarehouse(btn){
    if(!canKhoSettings()){
      toast("err","Chỉ Admin/Giám đốc/Quản lí kho thêm kho");
      return;
    }
    var input=document.querySelector(
      "[data-vt451-new-warehouse]");
    var name=input?input.value.trim().replace(/\s+/g," "):"";
    if(!name){toast("err","Nhập tên kho");return;}
    if(btn) btn.disabled=true;
    api("/api/legacy/kho/warehouses",
      {name:name,warehouse:name})
      .then(function(j){
        if(j&&Array.isArray(j.warehouses)&&j.warehouses.length)
          SET.warehouses=j.warehouses.slice();
        else{
          SET.warehouses=(SET.warehouses||[]).slice();
          if(SET.warehouses.indexOf(name)<0)
            SET.warehouses.push(name);
        }
        state.khoWarehouses=SET.warehouses.slice();
        toast("ok","Đã thêm kho “"+name+"”");
        refreshSettingsPanel();
      })
      .catch(function(e){
        toast("err",(e&&e.message)
          ||"Chưa thêm được kho, báo Admin");
      })
      .then(function(){
        if(btn&&btn.isConnected) btn.disabled=false;
      });
  }
  function saveThreshold(unit,btn){
    if(!canKhoSettings()){
      toast("err",
        "Chỉ Admin/Giám đốc/Quản lí kho đặt ngưỡng sắp hết");
      return;
    }
    var input=null;
    document.querySelectorAll("[data-vt451-thr-unit]")
      .forEach(function(el){
        if(el.getAttribute("data-vt451-thr-unit")===unit)
          input=el;
      });
    var raw=input?input.value.trim():"";
    var value=raw===""?null:num(raw);
    if(value!=null&&!(value>=0)){
      toast("err","Ngưỡng sắp hết phải từ 0 trở lên");return;
    }
    if(btn) btn.disabled=true;
    var thresholds={};thresholds[unit]=value;
    api("/api/legacy/kho/unit-thresholds",
      {unit:unit,threshold:value,thresholds:thresholds})
      .then(function(j){
        if(j&&(j.thresholds||j.rows||j.units))
          INV.thresholds=normThresholds(j);
        else{
          INV.thresholds=INV.thresholds||{};
          if(value==null) delete INV.thresholds[norm(unit)];
          else INV.thresholds[norm(unit)]=
            {unit:unit,threshold:value};
        }
        toast("ok",value==null
          ?"Đã xóa ngưỡng sắp hết ĐVT "+unit
          :"Đã đặt ngưỡng sắp hết "+unit+": "+fmt(value));
        refreshSettingsPanel();
        if(state.screen==="tra-cuu-ton") rerender();
      })
      .catch(function(e){
        toast("err",(e&&e.message)
          ||"Chưa lưu được ngưỡng, báo Admin");
      })
      .then(function(){
        if(btn&&btn.isConnected) btn.disabled=false;
      });
  }

  function paintHistSelection(){
    document.querySelectorAll("[data-vt451-hist-range]")
      .forEach(function(b){
        var on=b.getAttribute("data-vt451-hist-range")===HIST.range;
        b.classList.toggle("on",on);
        b.setAttribute("aria-pressed",String(on));
      });
    document.querySelectorAll("[data-vt451-hist-type]")
      .forEach(function(b){
        var on=b.getAttribute("data-vt451-hist-type")===HIST.type;
        b.classList.toggle("on",on);
        b.setAttribute("aria-selected",String(on));
      });
    /* Thanh lọc cũ 0409 (khác trạng thái) không được sống
       cạnh thanh 0451 — nguồn hai nút kỳ cùng sáng. */
    document.querySelectorAll("[data-vt-history-range]")
      .forEach(function(b){
        var bar=b.closest(".vt-history-filter");
        if(bar) bar.remove();
      });
  }
  /* ================= SỰ KIỆN CHUNG ================= */
  document.addEventListener("click",function(e){
    var el=e.target.closest&&e.target.closest(
      "[data-vt451-inv-tab],[data-vt451-inv-reload],"
      +"[data-vt451-propose],[data-vt451-prop-decide],"
      +"[data-vt451-hist-range],[data-vt451-hist-type],"
      +"[data-vt451-hist-detail],[data-vt451-pos-confirm],"
      +"[data-vt451-pos-return],[data-vt451-add-unit],"
      +"[data-vt451-add-warehouse],[data-vt451-thr-save]");
    if(!el) return;
    if(el.hasAttribute("data-vt451-inv-tab")){
      INV.tab=el.getAttribute("data-vt451-inv-tab");rerender();
    }else if(el.hasAttribute("data-vt451-inv-reload")){
      loadInventory(true);
    }else if(el.hasAttribute("data-vt451-propose")){
      var r=(INV.rows||[])[Number(
        el.getAttribute("data-vt451-propose"))];
      if(r) openProposalForm(r);
    }else if(el.hasAttribute("data-vt451-prop-decide")){
      var p=String(el.getAttribute("data-vt451-prop-decide"))
        .split("|");
      decideProposal(p[1],p[0]);
    }else if(el.hasAttribute("data-vt451-hist-range")){
      HIST.range=el.getAttribute("data-vt451-hist-range");
      HIST.rows=null;paintHistSelection();
      loadHistory(true);rerender();paintHistSelection();
    }else if(el.hasAttribute("data-vt451-hist-type")){
      HIST.type=el.getAttribute("data-vt451-hist-type");
      paintHistSelection();rerender();paintHistSelection();
    }else if(el.hasAttribute("data-vt451-hist-detail")){
      var x=(HIST.rows||[])[Number(
        el.getAttribute("data-vt451-hist-detail"))];
      if(x) histDetail(x);
    }else if(el.hasAttribute("data-vt451-pos-confirm")){
      var pcx=(HIST.rows||[])[Number(
        el.getAttribute("data-vt451-pos-confirm"))];
      if(pcx) posConfirmAction(pcx,"confirm");
    }else if(el.hasAttribute("data-vt451-pos-return")){
      var prx=(HIST.rows||[])[Number(
        el.getAttribute("data-vt451-pos-return"))];
      if(prx) posConfirmAction(prx,"return");
    }else if(el.hasAttribute("data-vt451-add-unit")){
      addUnit(el);
    }else if(el.hasAttribute("data-vt451-add-warehouse")){
      addWarehouse(el);
    }else if(el.hasAttribute("data-vt451-thr-save")){
      saveThreshold(el.getAttribute("data-vt451-thr-save"),el);
    }
  });
  var invQTimer=null,histQTimer=null;
  document.addEventListener("input",function(e){
    var el=e.target;
    if(!el||!el.hasAttribute) return;
    if(el.hasAttribute("data-vt451-inv-q")){
      INV.q=el.value;
      clearTimeout(invQTimer);
      invQTimer=setTimeout(function(){
        var caret=el.selectionStart||0;
        rerender();
        var q=document.querySelector("[data-vt451-inv-q]");
        if(q){q.focus();
          try{q.setSelectionRange(caret,caret);}catch(err){}}
      },250);
    }else if(el.hasAttribute("data-vt451-hist-q")){
      HIST.q=el.value;
      clearTimeout(histQTimer);
      histQTimer=setTimeout(function(){
        var caret=el.selectionStart||0;
        rerender();
        var q=document.querySelector("[data-vt451-hist-q]");
        if(q){q.focus();
          try{q.setSelectionRange(caret,caret);}catch(err){}}
      },250);
    }
  });
  document.addEventListener("change",function(e){
    var el=e.target;
    if(!el||!el.hasAttribute) return;
    if(el.hasAttribute("data-vt451-hist-from")){
      HIST.from=el.value;HIST.range="custom";
      HIST.rows=null;paintHistSelection();
      loadHistory(true);rerender();paintHistSelection();
    }else if(el.hasAttribute("data-vt451-hist-to")){
      HIST.to=el.value;HIST.range="custom";
      HIST.rows=null;paintHistSelection();
      loadHistory(true);rerender();paintHistSelection();
    }
  });
  var decoTimer=0;
  function decorate(){
    if(document.querySelector("[data-vt451-hist-range]"))
      paintHistSelection();
    decorateWeigh();
    decorateSettings();
  }
  new MutationObserver(function(){
    clearTimeout(decoTimer);
    decoTimer=setTimeout(decorate,40);
  }).observe(document.documentElement,
    {childList:true,subtree:true});
  setTimeout(decorate,0) /* v58 nút hiện ngay */;
})();
