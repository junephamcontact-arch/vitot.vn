"use strict";
if(RULES.hcns&&!RULES.hcns.rules.some(function(r){
    return r.indexOf("Hợp đồng & hồ sơ thao tác")>=0; }))
  RULES.hcns.rules.push("Hợp đồng & hồ sơ thao tác từng "
    +"người: Sửa loại hợp đồng/ngày hết hạn, Gia hạn, "
    +"Hồ sơ tick từng giấy tờ đã có, ô chưa tick lưu xong tự nhắc nhân sự bổ sung đúng ô đó kèm hạn. "
    +"HCNS/Admin sửa; Giám đốc xem và nhắc HCNS. Mọi sửa "
    +"giữ vết người sửa và hiện ở Nhân sự/Tổng quan.");
if(RULES.hcns){
  RULES.hcns.steps=(RULES.hcns.steps||[]).map(function(step){
    if(step[0]==="Nhân sự mới")
      return ["Nhân sự mới",
        "thêm nhân sự ghi rõ họ tên, bộ phận, vai trò; "
        +"nhắc nhân viên tự điền SĐT, ngày sinh, địa chỉ, "
        +"Gmail và ngày vào làm ở Cài đặt cá nhân."];
    return step;
  });
  RULES.hcns.rules=RULES.hcns.rules.filter(function(r){
    return r.indexOf("PIN và key POS chỉ hiện trạng thái")<0;
  });
  if(!RULES.hcns.rules.some(function(r){
      return r.indexOf("Nhân sự HCNS hiện đầy đủ")>=0; }))
    RULES.hcns.rules.push("Nhân sự HCNS hiện đầy đủ họ tên, "
      +"SĐT, ngày sinh, địa chỉ, Gmail, bộ phận, vai trò và "
      +"ngày vào làm do nhân viên tự điền; bấm dòng mở chi "
      +"tiết. Trạng thái chỉ Đang làm/Nghỉ việc. PIN và Key "
      +"POS chỉ Admin hệ thống thấy, HCNS không thấy hai cột này.");
}

/* ---------- Điều phối thao tác HCNS ---------- */
var hrOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="kt-add-staff"||kind==="form:staff"){
    hrOpenAddStaff(); return;
  }
  if(kind==="hr-go"){
    var q=String(arg||"").split("|");
    var screen=q[0], rest=q.slice(1).join("|");
    if(screen==="hop-dong"){
      state.hrContractFilter="all";
      hrGo(screen,"hop-dong",rest);
    }
    else if(screen==="nhan-su"){
      state.hrStaffPreset="";
      hrGo(screen,"nhan-su",rest);
    }
    else if(screen==="nghi-phep"&&rest)
      hrGo(screen,"nghi-phep",rest);
    else go(screen);
    return;
  }
  if(kind==="hr-go-dept"){
    state.hrStaffPreset=arg;
    go("nhan-su");
    return;
  }
  if(kind==="hr-contract-filter"){
    state.hrContractFilter=arg;
    renderPreservingScroll();
    return;
  }
  if(kind==="hr-staff-edit"){ hrOpenEditStaff(arg); return; }
  if(kind==="hr-contract-edit"){
    hrOpenContractEdit(arg,false); return; }
  if(kind==="hr-doc-edit"){
    hrOpenContractEdit(arg,true); return; }
  if(kind==="hr-contract-renew"){ hrOpenRenew(arg); return; }
  if(kind==="hr-remind"){
    var rp=String(arg||"").split("|");
    hrRemind(rp[0],rp.slice(1).join("|"));
    return;
  }
  if(kind==="hr-remind-leave"){ hrRemindLeave(arg); return; }
  if(kind==="hr-remind-all-contract"){
    hrRemindAllContract(); return; }
  if(kind==="hr-att-edit"){ hrOpenAttEdit(arg); return; }
  if(kind==="hr-pay-edit"){ hrOpenPayEdit(arg); return; }
  if(kind==="hr-pay-confirm"){
    hrPayConfirm(arg,false); return; }
  if(kind==="hr-pay-reopen"){
    hrPayConfirm(arg,true); return; }
  if(kind==="hr-cong-edit"){ hrOpenCongEdit(arg); return; }
  return hrOrigHandleAct(kind,arg,label,el);
};

/* ===== Bỏ tiêu đề/panel trùng lặp (June chốt 15:10
   18/12/2026): mỗi màn một tiêu đề chính; panel con trùng
   tên màn hoặc trùng panel trước thì bỏ tiêu đề, giữ
   nút/nhãn số; panel chỉ có đầu mục thì gộp nút/nhãn vào
   panel nội dung kế tiếp, không để hai khung cùng tên. ===== */
function dedupeNormTitle(t){
  return String(t||"").replace(/\s+/g," ").trim()
    .replace(/\s*\(\d+\)$/,"").toUpperCase();
}
function dedupeTitles(){
  var root=document.getElementById("content");
  if(!root) return;
  var h1=root.querySelector(".page-head h1")
    ||root.querySelector("h1");
  var seen={};
  if(h1) seen[dedupeNormTitle(h1.textContent)]=1;
  var panels=Array.prototype.slice.call(
    root.querySelectorAll(".panel"));
  panels.forEach(function(panel,idx){
    if(!panel.isConnected) return;
    if(panel.classList.contains("kt-detail")
        ||panel.classList.contains("detail-below")
        ||panel.classList.contains("inline-detail"))
      return;
    var head=null;
    Array.prototype.forEach.call(panel.children,
      function(c){
        if(!head&&c.classList
            &&c.classList.contains("panel-head")) head=c;
      });
    if(!head) return;
    var h3=head.querySelector("h3");
    if(!h3) return;
    var title=dedupeNormTitle(h3.textContent);
    if(!title) return;
    if(!seen[title]){ seen[title]=1; return; }
    var chip=head.querySelector(".chip");
    if(chip) chip.remove();
    h3.remove();
    var hasBody=Array.prototype.some.call(panel.children,
      function(c){
        return c!==head&&(c.textContent.trim()
          ||c.querySelector("button,input,select,table,"
            +"textarea,a"));
      });
    if(!hasBody){
      var next=null;
      for(var j=idx+1;j<panels.length;j++){
        var cand=panels[j];
        if(!cand.isConnected) continue;
        if(cand.classList.contains("kt-detail")
            ||cand.classList.contains("detail-below"))
          continue;
        var ch=null;
        Array.prototype.forEach.call(cand.children,
          function(c){
            if(!ch&&c.classList
                &&c.classList.contains("panel-head"))
              ch=c;
          });
        if(ch){ next=ch; break; }
      }
      if(next){
        Array.prototype.slice.call(head.children)
          .forEach(function(c){ next.appendChild(c); });
        panel.remove();
        return;
      }
      if(!head.children.length){ panel.remove(); return; }
    }
    if(!head.children.length) head.remove();
    else head.classList.add("no-title");
  });
}
var dedupeOrigRenderScreen=renderScreen;
renderScreen=function(opts){
  dedupeOrigRenderScreen(opts);
  dedupeTitles();
};

/* ===== Icon bóng đèn cạnh tiêu đề (June chốt 15:24
   18/12/2026): công thức, nguồn dữ liệu và hướng dẫn thao
   tác ẩn sau bóng đèn, bấm mới mở. Mặt chính chỉ tiêu đề
   IN HOA, số, bảng và nút. Số liệu thật (snap-line, đơn vị
   tiền) và cảnh báo cần xử lí ngay vẫn hiện trên mặt chính;
   chi tiết đã mở bằng cách bấm hàng/thẻ giữ nguyên. ===== */
var INFO_GROUP_FORMULA="Công thức & cách tính";
var INFO_GROUP_SOURCE="Nguồn dữ liệu";
var INFO_GROUP_GUIDE="Hướng dẫn thao tác";
var INFO_GROUP_NOTE="Nhận định & lưu ý";
var INFO_META_RE=/=|công thức|cơ sở|snapshot|nguồn dữ liệu|tự lấy|lấy từ|đồng bộ|bấm .* để|chọn .* để|nhập .* để|cần thiết|chỉ .* mới|không được|giữ vết|cộng các dòng|trung bình đội|chênh lệch|giờ làm|thành tiền|tổng trọng số|mỗi mục|thang 20|hạn mức|chỉ admin thấy|chỉ .* thấy đầy đủ|phục vụ:|dữ liệu demo|chỉ đọc|chú thích/i;
var infoBulbState={key:"",title:"",items:[],shipGuide:false};
var infoBulbModalOpen=false;
var infoCfgHintText="";
if(typeof CFG_SMALL_SEL==="string")
  CFG_SMALL_SEL=CFG_SMALL_SEL.split(",").filter(function(sel){
    return ["#content .snap-line","#content .r-amt small",
      "#content .ic-amt small"].indexOf(sel)<0;
  }).join(",");
function infoTextOf(el){
  if(!el) return "";
  var c=el.cloneNode(true);
  c.querySelectorAll("button,a,input,select,textarea,svg,.cfg-ctl,.pill")
    .forEach(function(x){ x.remove(); });
  c.querySelectorAll("span,b,strong,small,li,p,div,br")
    .forEach(function(x){
      x.appendChild(document.createTextNode(" "));
    });
  return c.textContent.replace(/\s+/g," ").trim()
    .replace(/\s+([·,;:%)])/g,"$1")
    .replace(/([(])\s+/g,"$1")
    .replace(/^[·\-–—]\s*/,"");
}
function infoInDetail(el){
  return !!(el&&el.closest&&el.closest(
    ".detail-below,.kt-detail,.inline-detail,"
    +".inline-detail-row,.scrim,.overlay,.cfg-bar,"
    +".toolbar,#sideNav,#tabbar"));
}
function infoContextLabel(el){
  var box,labelEl;
  box=el.closest(".kpi");
  if(box){ labelEl=box.querySelector(".lbl");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".ps");
  if(box){ labelEl=box.querySelector(".ps-lbl")
      ||box.querySelector("span:not(.ps-sub)");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".dept-metric");
  if(box){ labelEl=box.querySelector(".dm-lbl");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".hero");
  if(box){ labelEl=box.querySelector(".h-lbl");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".set-row");
  if(box){ labelEl=box.querySelector("b");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".conn-card");
  if(box){ labelEl=box.querySelector(".conn-title b")
      ||box.querySelector(".conn-title")
      ||box.querySelector("h4,h3,b");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".func-row,.lk-flow,.lk-cell,.tree-node,.dept-block");
  if(box){ labelEl=box.querySelector("b,h4,h3");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest("table");
  if(box&&box.getAttribute("aria-label"))
    return box.getAttribute("aria-label");
  box=el.closest(".panel");
  if(box){ labelEl=box.querySelector(".panel-head h3");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".insight");
  if(box){ labelEl=box.querySelector("h3");
    if(labelEl) return infoTextOf(labelEl); }
  box=el.closest(".page-head");
  if(box){ labelEl=box.querySelector("h1");
    if(labelEl) return infoTextOf(labelEl); }
  return "";
}
function infoGroupFor(text,force){
  if(force) return force;
  var t=String(text||"").toLowerCase();
  if(/=|công thức|cơ sở đếm|cộng các dòng|trung bình|tỉ lệ|tỷ lệ|chênh lệch|giờ làm|thành tiền|tổng trọng số|thang 20|mỗi mục 0|chỉ tính|tính khi|tính bằng|quy đổi|đơn giá|cấu hình hcns|ngày công chuẩn/.test(t))
    return INFO_GROUP_FORMULA;
  if(/snapshot|nguồn|dữ liệu|tự lấy|lấy từ|đồng bộ|pos|neon|sheets|drive|chỉ đọc|hạn mức|lượt gọi|truyền dữ liệu|phục vụ:|kỳ 01|15\/12|demo/.test(t))
    return INFO_GROUP_SOURCE;
  if(/bấm|chọn|nhập|gõ|quét|chụp|tải|đăng kí|đăng ký|tạo phiếu|tạo đơn|sửa .* rồi|duyệt .* tại|cần thiết|chỉ .* mới|không được|không cần|phải|hãy|giữ vết|nhắc|khóa sửa|mở lại|thao tác|hướng dẫn|chú thích|mã lỗi|quy định/.test(t))
    return INFO_GROUP_GUIDE;
  return INFO_GROUP_NOTE;
}
function infoAdd(items,label,text,force){
  text=String(text||"").replace(/\s+/g," ").trim();
  label=String(label||"").replace(/\s+/g," ").trim();
  if(text.length<2) return;
  if(label===text) label="";
  var group=infoGroupFor(text,force);
  var dup=false;
  items.forEach(function(x){
    if(x.label!==label) return;
    if(x.text===text||x.text.indexOf(text)===0) dup=true;
    else if(text.indexOf(x.text)===0){
      x.text=text; x.group=group; dup=true;
    }
  });
  if(!dup) items.push({group:group,label:label,text:text});
}
function infoExtractButtons(el){
  var btns=Array.prototype.slice.call(
    el.querySelectorAll("button,a.btn"));
  if(!btns.length) return;
  var target=document.querySelector(
    "#content .page-head .row-actions");
  if(!target){
    var ph=document.querySelector("#content .page-head");
    if(ph){
      target=document.createElement("div");
      target.className="row-actions";
      ph.appendChild(target);
    }
  }
  if(!target){
    var panel=el.closest(".panel");
    target=panel?panel.querySelector(".panel-head"):null;
  }
  btns.forEach(function(btn){
    if(target) target.appendChild(btn);
    else if(el.parentNode) el.parentNode.insertBefore(btn,el);
  });
}
function infoCollectEl(items,el,force,label){
  if(!el||!el.isConnected||infoInDetail(el)) return;
  if(el.querySelector("input,select,textarea")) return;
  var text=infoTextOf(el);
  if(!text) return;
  infoExtractButtons(el);
  infoAdd(items,label||infoContextLabel(el),text,force);
  el.remove();
}
function infoForceFor(el){
  if(el.classList.contains("salary-formula"))
    return INFO_GROUP_FORMULA;
  if(el.classList.contains("salary-lock-note"))
    return INFO_GROUP_NOTE;
  if(el.classList.contains("conn-meta")
      ||el.classList.contains("conn-dept"))
    return INFO_GROUP_SOURCE;
  if(el.closest(".set-row")) return INFO_GROUP_GUIDE;
  if(el.closest(".fr-main,.lk-t,.lk-cell,.tree-node"))
    return INFO_GROUP_NOTE;
  return "";
}
function infoHasFresh(root){
  var els=root.querySelectorAll(
    ".page-head p,.salary-formula,.admin-note,.report-note,"
    +".insight,.tree-notes-panel,.cal-legend,.shift-legend,"
    +".weigh-status-legend,.kpi .sub,.hero .h-sub,"
    +".set-row > div > span,.conn-meta,.fr-main > span");
  return Array.prototype.some.call(els,function(el){
    return !infoInDetail(el);
  });
}
function infoScreenTitle(root){
  var h=root.querySelector(".page-head h1")
    ||root.querySelector(".sm-top h2")
    ||root.querySelector(".panel-head h3")
    ||root.querySelector("h2,h3");
  return h?infoTextOf(h):"Màn hình";
}
function infoCollectScreen(){
  var root=document.getElementById("content");
  if(!root) return infoBulbState;
  var key=state.dept+":"+state.screen;
  var existing=root.querySelector(".info-bulb-btn");
  if(existing&&infoBulbState.key===key&&!infoHasFresh(root))
    return infoBulbState;
  var items=[];
  var shipGuide=!!root.querySelector(
    '.guide-btn[data-act="ship-guide"]');
  /* Nhận định / thang xử lí: câu chữ giải thích vào bóng đèn */
  root.querySelectorAll("#content .insight").forEach(function(el){
    if(infoInDetail(el)) return;
    var label=infoContextLabel(el);
    infoExtractButtons(el);
    var lis=el.querySelectorAll("li");
    if(lis.length) lis.forEach(function(li){
      infoAdd(items,label,infoTextOf(li),INFO_GROUP_NOTE);
    });
    else infoAdd(items,label,infoTextOf(el),INFO_GROUP_NOTE);
    el.remove();
  });
  /* Ghi chú cây vận hành */
  root.querySelectorAll("#content .tree-notes-panel")
    .forEach(function(el){
      if(infoInDetail(el)) return;
      var panelLabel=infoContextLabel(el);
      infoExtractButtons(el);
      el.querySelectorAll(".tree-note").forEach(function(note){
        var h=note.querySelector("h4"), p=note.querySelector("p");
        infoAdd(items,h?infoTextOf(h):panelLabel,
          p?infoTextOf(p):infoTextOf(note),INFO_GROUP_NOTE);
      });
      el.querySelectorAll(".lk-return").forEach(function(ret){
        infoAdd(items,panelLabel,infoTextOf(ret),INFO_GROUP_NOTE);
      });
      el.remove();
    });
  root.querySelectorAll("#content .tree-admin-note")
    .forEach(function(el){
      if(infoInDetail(el)) return;
      var b=el.querySelector("b"), p=el.querySelector("p");
      infoExtractButtons(el);
      infoAdd(items,b?infoTextOf(b):infoContextLabel(el),
        p?infoTextOf(p):infoTextOf(el),INFO_GROUP_NOTE);
      el.remove();
    });
  /* Chú thích mã/màu trạng thái */
  root.querySelectorAll(
    "#content .cal-legend,#content .shift-legend,"
    +"#content .weigh-status-legend").forEach(function(el){
      if(infoInDetail(el)) return;
      var label=infoContextLabel(el);
      var parts=Array.prototype.map.call(
        el.querySelectorAll(".lg"),function(x){
          return infoTextOf(x);
        }).filter(Boolean);
      infoAdd(items,(label?label+" · ":"")+"Chú thích",
        parts.length?parts.join(" · "):infoTextOf(el),
        INFO_GROUP_GUIDE);
      el.remove();
    });
  /* Cảnh báo vị trí cần xử lí ngay giữ trên mặt chính */
  root.querySelectorAll("#content .attention .hint")
    .forEach(function(el){
      el.classList.remove("hint");
      el.classList.add("attention-hint");
    });
  root.querySelectorAll("#content .hint").forEach(function(el){
    infoCollectEl(items,el,INFO_GROUP_GUIDE);
  });
  root.querySelectorAll("#content .common-sum")
    .forEach(function(el){
      if(!/ngày chưa đăng kí/i.test(infoTextOf(el))) return;
      var box=el.closest(".reg-bulk");
      var b=box?box.querySelector("b"):null;
      infoCollectEl(items,el,INFO_GROUP_GUIDE,
        b?infoTextOf(b):infoContextLabel(el));
    });
  /* Công thức lương, mô tả màn, nguồn, hướng dẫn, chỉ số phụ,
     mô tả cài đặt/kết nối/chức năng/luồng */
  root.querySelectorAll(
    "#content .salary-formula,#content .salary-lock-note,"
    +"#content .page-head p,#content .admin-note,"
    +"#content .report-note,#content .rule-sub,"
    +"#content .bill-note,#content .set-head-txt p,"
    +"#content .set-note,#content .set-sum,"
    +"#content .set-locked-note,#content .conn-meta,"
    +"#content .conn-dept,#content .tree-flow-note,"
    +"#content .lk-return,"
    +"#content .sched-banner .sb-main span,"
    +"#content .reg-note p,#content .proof-note,"
    +"#content .hero .h-sub,#content .kpi .sub,"
    +"#content .ps-sub,#content .dm-sub,#content .sm-sub,"
    +"#content .set-row > div > span,"
    +"#content .fr-main > span,#content .lk-t > span,"
    +"#content .tree-role,#content .lk-cell > p,"
    +"#content .panel > p,#content .screen > p")
    .forEach(function(el){
      if(el.closest(".empty")) return;
      infoCollectEl(items,el,infoForceFor(el));
    });
  /* Trạng thái trống đang hiện: tiêu đề giữ lại, giải thích
     vào bóng đèn; hộp trống đang ẩn (bảng có dòng) không thu */
  root.querySelectorAll("#content .empty p").forEach(function(el){
    var box=el.closest(".empty");
    if(box&&box.hidden) return;
    var b=box?box.querySelector("b"):null;
    infoCollectEl(items,el,INFO_GROUP_NOTE,
      b?infoTextOf(b):infoContextLabel(el));
  });
  /* Dòng TỔNG trong bảng: công thức/cơ sở cộng vào bóng đèn */
  root.querySelectorAll("#content tfoot .dt-name > span")
    .forEach(function(el){
      var table=el.closest("table");
      var label=table&&table.getAttribute("aria-label")
        ?table.getAttribute("aria-label")+" · TỔNG"
        :infoContextLabel(el);
      infoCollectEl(items,el,"",label);
    });
  /* Dòng phụ còn lại chỉ thu khi đúng công thức/nguồn/hướng
     dẫn; dữ liệu phụ của từng dòng giữ nguyên cách xử lí cũ */
  root.querySelectorAll(
    "#content .r-main > span,"
    +"#content .dept-hl > div > span,"
    +"#content .dt-sub,#content .c-sub,"
    +"#content .dt-name > span,#content .wk-name > span")
    .forEach(function(el){
      if(!el.isConnected||infoInDetail(el)) return;
      if(el.querySelector("button,a,input,select,textarea"))
        return;
      if(el.matches(".r-main > span")
          &&typeof cfgIsSmallDesc==="function"
          &&!cfgIsSmallDesc(el)) return;
      if(!INFO_META_RE.test(infoTextOf(el))) return;
      infoCollectEl(items,el,"");
    });
  infoBulbState={key:key,title:infoScreenTitle(root),
    items:items,shipGuide:shipGuide};
  return infoBulbState;
}
function infoInsertBulb(info){
  var root=document.getElementById("content");
  if(!root||!info) return;
  if(!info.items.length&&!info.shipGuide) return;
  var titleEl=root.querySelector(".page-head h1")
    ||root.querySelector(".sm-top h2")
    ||root.querySelector(".panel-head h3")
    ||root.querySelector("h2,h3");
  if(!titleEl) return;
  var btn=root.querySelector(".info-bulb-btn")
    ||root.querySelector('.guide-btn[data-act="ship-guide"]');
  if(!btn){
    btn=document.createElement("button");
    btn.type="button";
    btn.innerHTML=ic("bulb");
  }
  btn.classList.add("guide-btn","info-bulb-btn");
  btn.removeAttribute("data-act");
  btn.setAttribute("aria-label",
    "Công thức, nguồn dữ liệu và hướng dẫn thao tác");
  btn.setAttribute("title",
    "Công thức, nguồn dữ liệu và hướng dẫn thao tác");
  btn.setAttribute("aria-haspopup","dialog");
  if(titleEl.closest(".panel-head")){
    titleEl.insertAdjacentElement("afterend",btn);
    return;
  }
  var wrap=titleEl.parentElement;
  if(wrap&&wrap.classList.contains("info-title-wrap")){
    wrap.appendChild(btn);
    return;
  }
  wrap=document.createElement("span");
  wrap.className="info-title-wrap";
  titleEl.parentNode.insertBefore(wrap,titleEl);
  wrap.appendChild(titleEl);
  wrap.appendChild(btn);
}
function infoOpenBulb(){
  var info=infoBulbState;
  if(!info.items.length&&!info.shipGuide) return;
  var order=[INFO_GROUP_FORMULA,INFO_GROUP_SOURCE,
    INFO_GROUP_GUIDE,INFO_GROUP_NOTE];
  var guideHTML="";
  if(info.shipGuide){
    var captured=null, realOpen=openModal;
    openModal=function(t,s,b){
      captured={title:t,sub:s||"",body:b||""};
    };
    try{
      handleAct("ship-guide","","Hướng dẫn thao tác",null);
    }catch(e){}
    openModal=realOpen;
    if(captured)
      guideHTML=(captured.sub
        ?"<ul><li>"+esc(captured.sub)+"</li></ul>":"")
        +captured.body;
  }
  var body='<div class="info-bulb-body">'
    +order.map(function(group){
      var list=info.items.filter(function(x){
        return x.group===group;
      });
      var extra=group===INFO_GROUP_GUIDE?guideHTML:"";
      if(!list.length&&!extra) return "";
      return "<h4>"+esc(group)+"</h4>"
        +(list.length?"<ul>"+list.map(function(x){
          var label=x.label&&x.label!==info.title
            ?"<b>"+esc(x.label)+":</b> ":"";
          return "<li>"+label+esc(x.text)+"</li>";
        }).join("")+"</ul>":"")+extra;
    }).join("")+"</div>";
  infoBulbModalOpen=true;
  openModal("Thông tin · "+info.title,"",body,"",null);
  infoBulbModalOpen=false;
  var cancel=document.getElementById("modalCancel");
  if(cancel) cancel.focus({preventScroll:true});
}
var infoOrigCfgDecorateDetails=cfgDecorateDetails;
cfgDecorateDetails=function(){
  var info=infoCollectScreen();
  infoOrigCfgDecorateDetails();
  infoInsertBulb(info);
};
/* Hộp thoại: công thức/nguồn/hướng dẫn dài sau bóng đèn cạnh
   tiêu đề hộp thoại; dữ liệu xác nhận vẫn hiện rõ */
function infoModalSubIsInfo(title,sub){
  var t=String(sub||"").trim();
  if(!t) return false;
  if(/^thông tin ·|^hướng dẫn/i.test(String(title||"")))
    return false;
  if(t.indexOf("?")>=0) return false;
  if(/^(xác nhận|đơn sẽ|toàn bộ thao tác|bạn chắc)/i.test(t))
    return false;
  if(/sẽ rời|sẽ thấy|không bị ảnh hưởng/i.test(t)) return false;
  if(/=|tự lấy|cơ sở đếm|snapshot|nguồn dữ liệu|dữ liệu demo|chỉ đọc/i.test(t))
    return true;
  return t.length>=100
    &&/bấm|chọn|nhập|cần thiết|chỉ |không |hướng dẫn|thao tác|giữ vết|hết hạn|lưu sẽ|đổi xong|tự tính/i.test(t);
}
function infoDecorateModal(title,sub){
  var scrim=document.getElementById("scrim");
  var modal=document.querySelector(".modal");
  if(!scrim||!modal||!scrim.classList.contains("on")) return;
  modal.querySelectorAll(".modal-info-bulb,.modal-info-box")
    .forEach(function(el){ el.remove(); });
  var items=[];
  var subEl=document.getElementById("modalSub");
  if(infoModalSubIsInfo(title,sub)){
    items.push(String(sub).trim());
    if(subEl) subEl.textContent="";
  }
  modal.querySelectorAll(
    ".report-note,.admin-note,.salary-formula,"
    +".cfg-modal-note,.rule-sub,.bill-note")
    .forEach(function(el){
      if(el.querySelector("input,select,textarea")) return;
      var text=infoTextOf(el);
      if(text) items.push(text);
      el.remove();
    });
  if(!items.length) return;
  var titleEl=document.getElementById("modalTitle");
  if(!titleEl) return;
  var row=titleEl.parentElement;
  if(!row||!row.classList.contains("modal-title-row")){
    row=document.createElement("div");
    row.className="modal-title-row";
    titleEl.parentNode.insertBefore(row,titleEl);
    row.appendChild(titleEl);
  }
  var btn=document.createElement("button");
  btn.type="button";
  btn.className="guide-btn info-bulb-btn modal-info-bulb";
  btn.innerHTML=ic("bulb");
  btn.setAttribute("aria-label",
    "Công thức, nguồn dữ liệu và hướng dẫn thao tác");
  btn.setAttribute("title",
    "Công thức, nguồn dữ liệu và hướng dẫn thao tác");
  btn.setAttribute("aria-expanded","false");
  row.appendChild(btn);
  var box=document.createElement("div");
  box.className="modal-info-box";
  box.hidden=true;
  box.innerHTML="<ul>"+items.map(function(x){
    return "<li>"+esc(x)+"</li>";
  }).join("")+"</ul>";
  row.insertAdjacentElement("afterend",box);
}
var infoOrigOpenModal=openModal;
openModal=function(title,sub,bodyHTML,okLabel,onOk){
  infoOrigOpenModal(title,sub,bodyHTML,okLabel,onOk);
  if(infoBulbModalOpen) return;
  if(typeof inlineCapture!=="undefined"&&inlineCapture) return;
  infoDecorateModal(title,sub);
};
/* Thanh tùy chỉnh: hướng dẫn dài sau bóng đèn cạnh tiêu đề */
