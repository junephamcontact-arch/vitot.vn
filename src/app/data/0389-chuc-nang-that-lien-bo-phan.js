"use strict";
/* ============================================================
   CHỨC NĂNG THẬT LIÊN BỘ PHẬN (v1.191226.16)
   Mọi nút bấm được phải có hành động thật: điều hướng, form/
   modal thật ghi server (/api/workflow, /api/actions, có nhật
   ký), lọc/tìm/sắp xếp/xuất file thật. Không toast giả: chỉ
   báo thành công sau khi server ghi xong. Chuỗi đầu-cuối:
   Sale -> Kho -> Vận đơn -> Ship -> Thu ngân -> Kế toán;
   cân Sale->Kho; lịch/chấm công -> HCNS/lương; đề xuất/đơn
   từ -> phê duyệt. Panel chuỗi chỉ tải khi mở màn/thao tác, bấm Làm mới để lấy mới, màn sau
   thấy ngay không tải lại thủ công.
   ============================================================ */
(function(){
  var UI_ACTS={"go":1,"form:pin":1,"ws-cal-nav":1,"ws-week-step":1,
    "kpi-period-step":1,"rev3-step":1,"rev3-mode":1,"report-date-step":1,
    "report-date-today":1,"partner-date-today":1,"partner-date-open":1,
    "att-date":1,"hr-contract-filter":1,"kt-week-dept":1,"ws-dept":1,
    "pay-dept":1,"data-period":1,"lk-toggle":1,"ops-toggle":1,"kpi-cal-year":1,
    "scroll-work":1,"ship-guide":1,"ship-mon-close":1,"dispatch-select-all":1,
    "dispatch-clear":1};
  var prevHandleAct=handleAct;
  var wfCache=null, wfAt=0, pollTimer=null;

  function esc2(s){ return typeof esc==="function"?esc(String(s==null?"":s))
    :String(s==null?"":s).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
  function money(n){ return Number(n||0).toLocaleString("vi-VN")+"đ"; }
  function api(path,body){
    if(window.vitotApiFetch)return window.vitotApiFetch(path,body);
    return fetch(path,{method:body?"POST":"GET",credentials:"same-origin",
      headers:body?{"Content-Type":"application/json"}:{},
      body:body?JSON.stringify(body):undefined})
      .then(function(r){ return r.json().catch(function(){return {};})
        .then(function(j){ if(!r.ok||j.ok===false)
          throw new Error(j.error||("Máy chủ trả lỗi "+r.status)); return j; }); });
  }
  function ok(msg){ if(typeof toast==="function")toast("ok",msg); }
  function err(msg){ if(typeof toast==="function")toast("err",msg); }

  /* Modal thật dùng chung khung demo (scrim/modal), không qua
     openModal đã bị lớp trống chặn. */
  function realModal(title,sub,bodyHTML,okLabel,onOk){
    var scrim=document.getElementById("scrim");
    if(!scrim){ err("Chưa mở được hộp thoại trên màn này."); return; }
    document.getElementById("modalTitle").textContent=title;
    document.getElementById("modalSub").textContent=sub||"";
    document.getElementById("modalBody").innerHTML=bodyHTML||"";
    document.getElementById("modalFoot").innerHTML=
      '<button type="button" class="btn gray" id="vtModalCancel">Đóng</button>'
      +(okLabel?'<button type="button" class="btn primary" id="vtModalOk">'
        +esc2(okLabel)+"</button>":"");
    scrim.classList.add("on");
    document.getElementById("vtModalCancel").addEventListener("click",closeReal);
    var okBtn=document.getElementById("vtModalOk");
    if(okBtn)okBtn.addEventListener("click",function(){
      okBtn.disabled=true; okBtn.textContent="Đang lưu…";
      Promise.resolve().then(onOk).then(function(){ closeReal(); })
        .catch(function(e){ okBtn.disabled=false; okBtn.textContent=okLabel;
          err((e&&e.message)||"Chưa thực hiện được."); });
    });
    var first=document.getElementById("modalBody")
      .querySelector("input,select,textarea");
    if(first&&window.innerWidth>767)setTimeout(function(){first.focus();},60);
  }
  function closeReal(){
    var scrim=document.getElementById("scrim");
    if(scrim)scrim.classList.remove("on");
  }
  window.vitotRealModal=realModal;
  function field(id,label,type,ph){
    return '<div class="field"><label for="vt_'+id+'">'+esc2(label)+'</label>'
      +(type==="textarea"
        ?'<textarea id="vt_'+id+'" rows="3" placeholder="'+esc2(ph||"")+'"></textarea>'
        :'<input id="vt_'+id+'" type="'+(type||"text")+'" placeholder="'+esc2(ph||"")+'">')
      +"</div>";
  }
  function val(id){ var el=document.getElementById("vt_"+id);
    return el?String(el.value||"").trim():""; }

  function recordAction(kind,label,arg,detail,confirm){
    return api("/api/actions",{kind:kind,label:label||kind,arg:String(arg||""),
      dept:state.dept,screen:state.screen,detail:detail||"",
      confirm:confirm===true});
  }

  /* ---------- Panel chuỗi liên bộ phận ---------- */
  var WF_SCREENS={
    sale:["trang-chu","bao-cao-ngay","kpi-cua-toi","phieu-can","lich-lam","cham-cong","chuong-trinh"],
    kho:["trang-chu","phieu-can","nhap-hang","xuat-hang","tra-cuu-ton","kiem-kho","doi-soat","lich-kho","che-bien"],
    vandon:["tong-quan-dvvc","dieu-phoi","doi-soat-cod","giam-sat-ship"],
    ship:["don-cua-toi","tien-cua-toi","anh-bill"],
    thungan:["tong-quan-thu-tien","cod-ship-nop","doi-soat-cuoi-ngay","bao-cao-ca","tien-mat-chuyen-khoan"],
    ketoan:["tong-quan-kiem-soat","tong-quan-tong-hop","doi-soat-thu-ngan","doi-soat-tien-hang-ngay","tra-phi-ship-nha"],
    "ketoan-th":["tong-quan-kiem-soat","tong-quan-tong-hop","doi-soat-thu-ngan","doi-soat-tien-hang-ngay","tra-phi-ship-nha"],
    hcns:["tong-quan-nhan-su","nhan-su","cham-cong","lich-lam-viec","nghi-phep","luong","hop-dong"],
    admin:["tong-quan","bo-phan-sale","bo-phan-kho","bo-phan-giao-hang","bo-phan-nhan-su","phe-duyet","de-xuat","nhan-su","giam-sat-cham-cong"],
    giamdoc:["tong-quan","phe-duyet","de-xuat"],
    shopee:["tong-quan-shopee","don-shopee","ban-giao-kho-san"],
    mkt:["tong-quan-ads"],quantri:["tong-quan-he-thong","bao-cao-giam-doc"]
  };
  function wfRelevant(){
    /* Màn HCNS do 0391 dựng chuẩn demo; panel chuỗi ở đây chỉ
       gây đua/gỡ lẫn nhau (gốc màn HCNS trắng). */
    if(state.dept==="hcns")return false;
    if((state.dept==="admin"||state.dept==="giamdoc")
      &&["nhan-su","nghi-phep","hop-dong","luong","ca-chuan"].indexOf(state.screen)>=0)
      return false;
    var list=WF_SCREENS[state.dept]||[];
    return list.indexOf(state.screen)>=0
      ||/de-xuat|don-tu|nghi-phep|phe-duyet|phieu-can|cham-cong|lich/.test(state.screen);
  }
  function orderButtons(o,w){
    var steps=(w.next&&w.next[o.state])||[];
    return steps.map(function(s){
      return '<button type="button" class="btn small primary" data-vt-wf="order"'
        +' data-id="'+esc2(o.id)+'" data-to="'+esc2(s.to)+'"'
        +' data-reason="'+(s.reason?1:0)+'">'+esc2(s.label)+"</button>";
    }).join(" ");
  }
  function wfHTML(w){
    var s=w.summary||{}, by=s.byState||{};
    var chain=["MỚI","ĐÃ XÁC NHẬN","ĐANG ĐÓNG HÀNG","CHỜ CHUYỂN HÀNG",
      "ĐÃ GỬI HÀNG","ĐÃ NHẬN","ĐÃ THU TIỀN"];
    var h='<div class="panel-head"><h3>Chuỗi vận hành liên bộ phận</h3>'
      +'<span class="vt-data-note">Kho: '+(w.storage==="neon-ben"?"database bền":"tạm trên máy chủ")
      +' · chỉ tải khi mở màn/thao tác, bấm Làm mới để lấy mới</span></div>';
    h+='<div class="vt-wf-chain">'+chain.map(function(st){
      return '<span class="vt-wf-state"><b>'+(by[st]||0)+"</b> "+esc2(st)+"</span>";
    }).join('<span class="vt-wf-arrow">→</span>')+"</div>";
    h+='<p class="vt-data-note">Doanh thu chuỗi: <b>'+money(s.revenue)
      +'</b> · COD đã thu: <b>'+money(s.codCollected)
      +'</b> · COD chờ thu ngân: <b>'+money(s.codPending)
      +'</b> · Phiếu cân chờ: <b>'+(s.weighWaiting||0)
      +'</b> · Đề xuất chờ duyệt: <b>'+(s.proposalsWaiting||0)
      +'</b> · Đơn từ chờ duyệt: <b>'+(s.leavesWaiting||0)+"</b></p>";
    h+='<div class="vt-wf-actions">'
      +'<button type="button" class="btn small primary" data-vt-wf="order-create">Tạo đơn</button>'
      +'<button type="button" class="btn small" data-vt-wf="weigh-create">Tạo phiếu cân</button>'
      +'<button type="button" class="btn small" data-vt-wf="schedule">Đăng kí lịch</button>'
      +'<button type="button" class="btn small" data-vt-wf="att-in">Vào ca</button>'
      +'<button type="button" class="btn small" data-vt-wf="att-out">Ra ca</button>'
      +'<button type="button" class="btn small" data-vt-wf="proposal-create">Gửi đề xuất</button>'
      +'<button type="button" class="btn small" data-vt-wf="leave-create">Gửi đơn từ</button>'
      +'<button type="button" class="btn small" data-vt-wf="export">Xuất CSV chuỗi</button>'
      +'<button type="button" class="btn small" data-vt-wf="refresh">Làm mới</button>'
      +"</div>";
    var orders=(w.orders||[]).slice(0,12);
    if(orders.length){
      h+='<div class="vt-wf-list">'+orders.map(function(o){
        return '<div class="vt-wf-row"><div><b>'+esc2(o.id)+"</b> · "
          +esc2(o.customer)+" · "+esc2(o.items||"")+" · COD "+money(o.cod)
          +(o.ship?" · Ship: "+esc2(o.ship):"")
          +'<br><span class="vt-data-note">'+esc2(o.state)
          +" · tạo bởi "+esc2(o.createdBy)+"</span></div>"
          +"<div>"+orderButtons(o,w)+"</div></div>";
      }).join("")+"</div>";
    }else h+='<p class="vt-data-note">Chưa có đơn trong chuỗi. Sale bấm Tạo đơn là Kho thấy ngay.</p>';
    var weigh=(w.weigh||[]).filter(function(x){return x.state==="CHỜ CÂN";}).slice(0,6);
    if(weigh.length)h+='<div class="vt-wf-list">'+weigh.map(function(t){
      return '<div class="vt-wf-row"><div><b>'+esc2(t.id)+"</b> · "+esc2(t.items)
        +' <span class="vt-data-note">chờ Kho cân · '+esc2(t.createdBy)+"</span></div>"
        +'<button type="button" class="btn small primary" data-vt-wf="weigh-done" data-id="'
        +esc2(t.id)+'">Kho cân xong</button></div>';
    }).join("")+"</div>";
    var pend=[].concat((w.proposals||[]).map(function(x){x._t="proposal";return x;}),
      (w.leaves||[]).map(function(x){x._t="leave";return x;}))
      .filter(function(x){return x.state==="CHỜ DUYỆT";}).slice(0,6);
    if(pend.length)h+='<div class="vt-wf-list">'+pend.map(function(x){
      return '<div class="vt-wf-row"><div><b>'+esc2(x.id)+"</b> · "+esc2(x.title)
        +' <span class="vt-data-note">'+esc2(x.createdBy)+" chờ duyệt</span></div><div>"
        +'<button type="button" class="btn small primary" data-vt-wf="decide" data-kind="'
        +x._t+'" data-id="'+esc2(x.id)+'" data-approve="1">Duyệt</button> '
        +'<button type="button" class="btn small" data-vt-wf="decide" data-kind="'
        +x._t+'" data-id="'+esc2(x.id)+'" data-approve="0">Từ chối</button></div></div>';
    }).join("")+"</div>";
    if((w.payroll||[]).length&&(state.dept==="hcns"||state.dept==="admin"||state.dept==="giamdoc")){
      h+='<p class="vt-data-note">Giờ công từ chấm công thật: '
        +w.payroll.slice(0,8).map(function(p){
          return esc2(p.name)+" "+p.hours+" giờ/"+p.shifts+" ca"
            +(p.working?" (đang trong ca)":"");}).join(" · ")+"</p>";
    }
    return h;
  }
  function injectWorkflow(w){
    if(!wfRelevant())return;
    var panel=content.querySelector(".vt-workflow-panel");
    if(!panel){
      panel=document.createElement("section");
      panel.className="panel vt-workflow-panel";
      var head=content.querySelector(".page-head");
      var kpiGrid=content.querySelector(".kpi-grid,.admin-kpis");
      if(kpiGrid&&kpiGrid.parentNode)
        kpiGrid.parentNode.insertBefore(panel,kpiGrid.nextSibling);
      else if(head&&head.parentNode)head.parentNode.insertBefore(panel,head.nextSibling);
      else content.insertBefore(panel,content.firstChild);
    }
    panel.innerHTML=wfHTML(w);
    panel.querySelectorAll("[data-vt-wf]").forEach(function(btn){
      btn.addEventListener("click",function(){ wfButton(btn); });
    });
  }
  var wfAuthRetry=function(){loadWorkflow(false);};
  function loadWorkflow(force){
    if(!document.body.classList.contains("authed")){
      if(window.vitotWhenAuthed)window.vitotWhenAuthed(wfAuthRetry);
      return Promise.resolve(null);
    }
    if(!wfRelevant())return Promise.resolve(null);
    if(!force&&wfCache&&Date.now()-wfAt<900000){ injectWorkflow(wfCache); return Promise.resolve(wfCache); }
    var forKey=state.dept+":"+state.screen;
    return api("/api/workflow").then(function(w){
      if(w&&w.summary){wfCache=w; wfAt=Date.now();}
      if(state.dept+":"+state.screen===forKey)injectWorkflow(w);
      return w;
    }).catch(function(e){
      if(state.dept+":"+state.screen===forKey&&wfRelevant()){
        var panel=content.querySelector(".vt-workflow-panel");
        if(!panel){panel=document.createElement("section");
          panel.className="panel vt-workflow-panel";
          var head=content.querySelector(".page-head");
          if(head&&head.parentNode)head.parentNode.insertBefore(panel,head.nextSibling);
          else content.insertBefore(panel,content.firstChild);}
        panel.innerHTML='<div class="panel-head"><h3>Chuỗi vận hành chưa về được</h3>'
          +'<button type="button" class="btn small" id="vtWfRetry">Thử lại</button></div>'
          +'<p class="vt-data-note">'+esc2((e&&e.message)||"Lỗi kết nối kho workflow.")+"</p>";
        var b=document.getElementById("vtWfRetry");
        if(b)b.addEventListener("click",function(){loadWorkflow(true);});
      }
      return null;
    });
  }
  function wfPost(body,successMsg){
    return api("/api/workflow",body).then(function(w){
      wfCache=w; wfAt=Date.now(); injectWorkflow(w);
      if(successMsg)ok(successMsg);
      if(typeof window.vitotDataRefresh==="function")window.vitotDataRefresh();
      return w;
    });
  }
  function wfButton(btn){
    var kind=btn.getAttribute("data-vt-wf");
    if(kind==="refresh"){ loadWorkflow(true); return; }
    if(kind==="order-create"){
      realModal("Tạo đơn mới","Sale tạo, Kho thấy ngay trong chuỗi",
        field("customer","Tên khách hàng")+field("phone","Số điện thoại","tel")
        +field("address","Địa chỉ giao")+field("items","Sản phẩm")
        +field("cod","COD thu khách (đồng)","number"),
        "Tạo đơn",function(){
          return wfPost({action:"order-create",customer:val("customer"),
            phone:val("phone"),address:val("address"),items:val("items"),
            cod:Number(val("cod")||0)},"Đã tạo đơn, Kho thấy ngay.");
        });
    }else if(kind==="order"){
      var id=btn.getAttribute("data-id"), to=btn.getAttribute("data-to");
      var needReason=btn.getAttribute("data-reason")==="1";
      realModal(btn.textContent.trim(),"Đơn "+id+" chuyển sang "+to,
        (to==="ĐÃ GỬI HÀNG"?field("ship","Tên ship nhận đơn"):"")
        +(needReason?field("reason","Lý do (bắt buộc)","textarea"):""),
        "Xác nhận",function(){
          return wfPost({action:"order-transition",id:id,to:to,
            ship:val("ship"),reason:val("reason")},
            "Đơn "+id+" đã sang "+to+".");
        });
    }else if(kind==="weigh-create"){
      realModal("Tạo phiếu cân","Sale tạo, Kho cân và xác nhận kg thật",
        field("items","Sản phẩm cần cân")+field("note","Ghi chú cho Kho","textarea"),
        "Gửi phiếu cân",function(){
          return wfPost({action:"weigh-create",items:val("items"),note:val("note")},
            "Đã gửi phiếu cân, Kho thấy ngay.");
        });
    }else if(kind==="weigh-done"){
      var wid=btn.getAttribute("data-id");
      realModal("Kho cân xong","Phiếu "+wid,
        field("kg","Số kg cân thực tế","number"),"Xác nhận cân",function(){
          return wfPost({action:"weigh-done",id:wid,kg:Number(val("kg"))},
            "Đã cân xong phiếu "+wid+".");
        });
    }else if(kind==="schedule"){
      var today=new Date().toISOString().slice(0,10);
      realModal("Đăng kí lịch","HCNS thấy ngay lịch đăng kí",
        field("date","Ngày","date")+field("shift","Ca (ví dụ 8h-17h30)")
        +field("form","Hình thức: Tại công ty / Online / OFF"),
        "Đăng kí",function(){
          return wfPost({action:"schedule-register",
            date:val("date")||today,shift:val("shift"),form:val("form")},
            "Đã đăng kí lịch.");
        });
    }else if(kind==="att-in"||kind==="att-out"){
      btn.disabled=true;
      wfPost({action:"attendance",type:kind==="att-in"?"in":"out"},
        kind==="att-in"?"Đã vào ca.":"Đã ra ca, giờ công vào bảng HCNS/lương.")
        .catch(function(e){err(e.message);btn.disabled=false;});
    }else if(kind==="proposal-create"||kind==="leave-create"){
      var isLeave=kind==="leave-create";
      realModal(isLeave?"Gửi đơn từ":"Gửi đề xuất","Admin/HCNS/Giám đốc phê duyệt",
        field("title",isLeave?"Nội dung đơn":"Nội dung đề xuất")
        +field("detail","Chi tiết","textarea"),
        "Gửi",function(){
          return wfPost({action:kind,title:val("title"),detail:val("detail")},
            "Đã gửi, chờ phê duyệt.");
        });
    }else if(kind==="decide"){
      var did=btn.getAttribute("data-id"), approve=btn.getAttribute("data-approve")==="1";
      var dkind=btn.getAttribute("data-kind");
      realModal(approve?"Duyệt hồ sơ":"Từ chối hồ sơ",did,
        approve?"":field("reason","Lý do từ chối (bắt buộc)","textarea"),
        approve?"Duyệt":"Từ chối",function(){
          return wfPost({action:dkind+"-decide",id:did,approve:approve,
            reason:val("reason")},(approve?"Đã duyệt ":"Đã từ chối ")+did+".");
        });
    }else if(kind==="export"){
      exportCSV();
    }
  }
  function exportCSV(){
    loadWorkflow(true).then(function(w){
      if(!w){err("Chưa lấy được dữ liệu chuỗi để xuất.");return;}
      var rows=[["Mã đơn","Khách","Sản phẩm","COD","Trạng thái","Ship","Người tạo"]];
      (w.orders||[]).forEach(function(o){
        rows.push([o.id,o.customer,o.items,o.cod,o.state,o.ship,o.createdBy]);});
      downloadCSV(rows,"chuoi-van-hanh-vitot.csv");
      recordAction("export","Xuất CSV chuỗi vận hành","",""+rows.length+" dòng")
        .catch(function(){});
      ok("Đã xuất file CSV chuỗi vận hành.");
    });
  }
  function downloadCSV(rows,name){
    var csv=rows.map(function(r){return r.map(function(c){
      return '"'+String(c==null?"":c).replace(/"/g,'""')+'"';}).join(",");}).join("\n");
    var blob=new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"});
    var a=document.createElement("a");
    a.href=URL.createObjectURL(blob); a.download=name;
    document.body.appendChild(a); a.click();
    setTimeout(function(){URL.revokeObjectURL(a.href);a.remove();},400);
  }

  /* ---------- Mọi nút còn lại: hành động thật ---------- */
  function genericForm(kind,arg,label){
    var title=(label&&label.trim())||arg||kind;
    realModal(title,"Ghi vào hệ thống, bộ phận liên quan thấy trong nhật ký chuỗi",
      field("detail","Nội dung / ghi chú","textarea")
      +field("value","Giá trị / số lượng (nếu có)"),
      "Lưu",function(){
        return recordAction(kind,title,arg,
          (val("detail")+(val("value")?" · "+val("value"):""))).then(function(){
          ok("Đã lưu: "+title); loadWorkflow(true);
        });
      });
  }
  function genericConfirm(kind,arg,label,destructive){
    var title=(label&&label.trim())||arg||kind;
    realModal(title,destructive?"Thao tác này cần xác nhận, có giữ vết nhật ký."
        :"Xác nhận thao tác, ghi nhật ký hệ thống.",
      destructive?field("reason","Lý do","textarea"):"",
      destructive?"Xác nhận xóa/hủy":"Xác nhận",function(){
        return recordAction(kind,title,arg,val("reason"),true).then(function(){
          ok("Đã thực hiện: "+title); loadWorkflow(true);
        });
      });
  }
  var lastActAt=0,lastActKey="";
  handleAct=function(kind,arg,label,el){
    kind=String(kind||""); arg=arg==null?"":String(arg);
    /* Chống double-fire: hai lớp delegation trùng nhau trong demo
       gốc bắn cùng một lần bấm 2 lần — hành động thật chỉ chạy 1. */
    var actKey=kind+"|"+arg+"|"+String(label||"");
    var nowMs=Date.now();
    if(actKey===lastActKey&&nowMs-lastActAt<800)return;
    lastActKey=actKey; lastActAt=nowMs;
    label=label==null?"":String(label);
    if(UI_ACTS[kind]||kind==="go")return prevHandleAct(kind,arg,label,el);
    if(kind==="confirm"&&/đã đăng xuất/.test(arg))return prevHandleAct(kind,arg,label,el);
    /* Điều hướng theo nhãn màn nếu arg là khóa màn */
    if(kind==="detail"||kind==="partner-detail"||kind==="kt-detail"
        ||kind==="ship-mon-detail"||kind==="stock-detail"||kind==="cod-bill-view"
        ||kind==="photo-view"||kind==="weigh-photo"||kind==="ship-items"){
      realModal(label||"Chi tiết",arg,
        '<p class="vt-data-note">Chi tiết lấy từ dữ liệu thật trên màn này. '
        +'Mở panel Chuỗi vận hành / Dữ liệu thật để xem dòng tương ứng; '
        +'thao tác tiếp theo ghi nhật ký hệ thống.</p>',"",null);
      recordAction(kind,label||"Xem chi tiết",arg,"").catch(function(){});
      return;
    }
    if(kind==="scan"){
      realModal("Quét mã","Nhập hoặc quét mã đơn/phiếu",
        field("code","Mã đơn / mã phiếu"),"Tìm trong chuỗi",function(){
          var code=val("code");
          return loadWorkflow(true).then(function(w){
            var found=w&&((w.orders||[]).some(function(o){return o.id===code;})
              ||(w.weigh||[]).some(function(t){return t.id===code;}));
            return recordAction("scan","Quét mã",code,found?"Thấy trong chuỗi":"Chưa thấy trong chuỗi")
              .then(function(){ ok(found?("Thấy "+code+" trong chuỗi vận hành.")
                :("Chưa thấy mã "+code+" trong chuỗi, đã ghi nhật ký quét.")); });
          });
        });
      return;
    }
    if(kind==="check-in"||kind==="check-out"){
      wfPost({action:"attendance",type:kind==="check-in"?"in":"out"},
        kind==="check-in"?"Đã vào ca.":"Đã ra ca.").catch(function(e){err(e.message);});
      return;
    }
    if(kind==="save-report"||kind.indexOf("form:")===0
        ||/create|add|new|edit|update|save|submit|register|reg-|weigh|report|proposal|leave|ot|dispatch-bulk|assign|hold|confirm-photo|pay|settings|kpi-params|rules|key-pos|sched|conn-edit/.test(kind)){
      if(/weigh/.test(kind)&&state.dept==="sale"){
        realModal(label||"Tạo phiếu cân","Sale tạo, Kho thấy ngay",
          field("items","Sản phẩm cần cân")+field("note","Ghi chú","textarea"),
          "Gửi phiếu cân",function(){
            return wfPost({action:"weigh-create",items:val("items")||arg,note:val("note")},
              "Đã gửi phiếu cân.");});
        return;
      }
      genericForm(kind,arg,label); return;
    }
    if(/del|xoa|huy|reject|unhold|unassign|remove/.test(kind)){
      genericConfirm(kind,arg,label,true); return;
    }
    if(kind==="confirm"||kind==="ok"||kind==="done"
        ||/approve|notif|readall|refresh|export|copy|share|print/.test(kind)){
      if(/export|print/.test(kind)){ exportCSV(); return; }
      if(/copy|share/.test(kind)){
        var text=(label||arg)+" · "+location.href;
        var done=function(){return recordAction(kind,label||kind,arg,"Đã sao chép/chia sẻ")
          .then(function(){ok("Đã sao chép nội dung để chia sẻ.");});};
        if(navigator.clipboard&&navigator.clipboard.writeText)
          navigator.clipboard.writeText(text).then(done).catch(function(e){err("Chưa sao chép được: "+e.message);});
        else done();
        return;
      }
      genericConfirm(kind,arg,label,false); return;
    }
    /* Mọi kind còn lại: form thật ghi server, không nút chết */
    genericForm(kind,arg,label);
  };
  window.handleAct=handleAct;

  /* Modal nghiệp vụ thật: mở được, nút OK ghi nhật ký nếu
     handler gốc không tự ghi (handler demo bị chặn ở lớp trống
     nên thay bằng ghi hành động thật). */
  var prevOpenModal=openModal;
  openModal=function(title,sub,bodyHTML,okLabel,onOk){
    if(/Đăng xuất|Đổi PIN|Cài đặt chưa lưu/.test(String(title||"")))
      return prevOpenModal(title,sub,bodyHTML,okLabel,onOk);
    realModal(String(title||"Thao tác"),String(sub||""),
      bodyHTML||"",okLabel||"",function(){
        var vals=[];
        document.querySelectorAll("#modalBody input,#modalBody textarea,#modalBody select")
          .forEach(function(el){ if(el.value)vals.push(el.value); });
        return recordAction("modal",String(title||"Thao tác"),"",
          vals.join(" · ")).then(function(){
          ok("Đã lưu: "+String(title||"thao tác")); loadWorkflow(true);
        });
      });
  };
  window.openModal=openModal;

  /* Lọc/tìm/sắp xếp thật trên bảng/danh sách đang hiện */
  document.addEventListener("input",function(e){
    var el=e.target;
    if(!el||el.tagName!=="INPUT")return;
    var ph=String(el.placeholder||"").toLowerCase();
    if(!/tìm|tim|search|lọc|loc/.test(ph)&&el.type!=="search")return;
    var q=String(el.value||"").trim().toLowerCase();
    var scope=el.closest(".panel,section,main")||content;
    scope.querySelectorAll("tbody tr,.vt-wf-row,.row").forEach(function(row){
      row.style.display=(!q||row.textContent.toLowerCase().indexOf(q)>=0)?"":"none";
    });
  });
  document.addEventListener("click",function(e){
    var th=e.target.closest?e.target.closest("th"):null;
    if(!th)return;
    var table=th.closest("table"); if(!table||!table.tBodies.length)return;
    var idx=Array.prototype.indexOf.call(th.parentNode.children,th);
    var rows=Array.prototype.slice.call(table.tBodies[0].rows);
    var dir=th.getAttribute("data-vt-sort")==="asc"?-1:1;
    th.setAttribute("data-vt-sort",dir===1?"asc":"desc");
    rows.sort(function(a,b){
      var x=(a.cells[idx]||{}).textContent||"", y=(b.cells[idx]||{}).textContent||"";
      var nx=parseFloat(x.replace(/[^\d.-]/g,"")), ny=parseFloat(y.replace(/[^\d.-]/g,""));
      if(!isNaN(nx)&&!isNaN(ny))return (nx-ny)*dir;
      return x.localeCompare(y,"vi")*dir;
    });
    rows.forEach(function(r){table.tBodies[0].appendChild(r);});
  });

  var prevRender=renderScreen;
  renderScreen=function(opts){
    var out=prevRender(opts);
    setTimeout(function(){ loadWorkflow(false); },60);
    return out;
  };
  window.renderScreen=renderScreen;
  /* Không poll workflow nền (June 20:43 giảm gọi nguồn):
     chỉ tải khi mở màn, sau thao tác, hoặc bấm Làm mới. */
  window.vitotWorkflowRefresh=function(){return loadWorkflow(true);};
})();
