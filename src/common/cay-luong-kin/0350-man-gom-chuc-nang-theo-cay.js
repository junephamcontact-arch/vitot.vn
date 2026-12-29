"use strict";
state.wsOpenFrom="att";
var INLINE_ANCHOR_SEL="tr,.cod-row,.bill-thumb,.row,.card,"
  +".item-card,.set-row,.conn-card,article,li,.kpi,"
  +".dept-block";
function inlineAnchorOf(el){
  if(!el||!el.closest) return null;
  if(el.matches&&el.matches(INLINE_ANCHOR_SEL)) return el;
  return el.closest(INLINE_ANCHOR_SEL)||el;
}
function inlineCandidates(kind,arg){
  var out=[], seen=[];
  content.querySelectorAll("[data-detail-act],[data-act]")
    .forEach(function(el){
      var k=el.getAttribute("data-detail-act")
        ||el.getAttribute("data-act");
      var a=el.hasAttribute("data-detail-act")
        ?(el.getAttribute("data-detail-arg")||"")
        :(el.getAttribute("data-arg")||"");
      if(k!==kind||a!==String(arg||"")) return;
      var anchor=inlineAnchorOf(el);
      if(anchor&&seen.indexOf(anchor)<0){
        seen.push(anchor); out.push(anchor);
      }
    });
  return out;
}
function inlineOccurrence(kind,arg,anchor){
  var list=inlineCandidates(kind,arg), i=list.indexOf(anchor);
  return i<0?0:i;
}
function inlineRemoveDom(){
  content.querySelectorAll(".inline-detail").forEach(
    function(el){ el.remove(); });
  content.querySelectorAll(".inline-open").forEach(
    function(el){
      if(!el.classList.contains("kt-open")
          &&!el.classList.contains("row-open"))
        el.classList.remove("inline-open");
    });
}
function inlineInsert(anchor){
  var d=state.inlineDetail;
  if(!d||!anchor||!anchor.parentNode) return;
  inlineRemoveDom();
  var html='<div class="panel-head">'
    +'<span class="chip green">'+ic("eye")+'</span><h3>'
    +esc(d.title)+'</h3></div>'
    +(d.sub?'<div class="inline-detail-sub">'+esc(d.sub)
      +'</div>':"")
    +d.body;
  var box;
  if(anchor.tagName==="TR"){
    box=document.createElement("tr");
    box.className="inline-detail-row";
    var td=document.createElement("td");
    td.colSpan=Math.max(1,anchor.children.length);
    var panel=document.createElement("div");
    panel.className="panel kt-detail detail-below "
      +"inline-detail";
    panel.setAttribute("role","region");
    panel.setAttribute("aria-label",d.title);
    panel.innerHTML=html;
    td.appendChild(panel); box.appendChild(td);
  }else{
    box=document.createElement("div");
    box.className="panel kt-detail detail-below "
      +"inline-detail";
    box.setAttribute("role","region");
    box.setAttribute("aria-label",d.title);
    box.innerHTML=html;
  }
  anchor.parentNode.insertBefore(box,anchor.nextSibling);
  anchor.classList.add("inline-open");
  anchor.setAttribute("aria-expanded","true");
}
function inlineCloseDetail(){
  state.inlineDetail=null;
  inlineRemoveDom();
  inlineSyncAria();
}
function inlineRestoreDetail(){
  var d=state.inlineDetail;
  /* June 28/12: phiếu nhập/xuất chỉ mở centered modal;
     trạng thái inline cũ không được khôi phục sau render. */
  if(d&&d.kind==="stock-detail"){
    state.inlineDetail=null;
    inlineRemoveDom();
    return;
  }
  if(!d||d.dept!==state.dept||d.screen!==state.screen)
    return;
  if(content.querySelector(".inline-detail")) return;
  var list=inlineCandidates(d.kind,d.arg);
  var anchor=list[d.occ]||list[0];
  if(anchor) inlineInsert(anchor);
}
/* Panel chi tiết vốn nằm dưới cả bảng (Kế toán/HCNS/Thu
   ngân/Quản trị/MKT/Shopee, Doanh thu 4 luồng, Đối soát đối
   tác, Giám sát ship, Dữ liệu hệ thống, Chấm công Chung,
   Lịch làm việc Chung) được đưa về ngay dưới hàng đang mở */
function inlinePanelRow(panel){
  if(panel.id==="shipDetailPanel"&&state.shipMonDetail){
    var found=null;
    content.querySelectorAll(
      '[data-act="ship-mon-detail"]').forEach(function(btn){
      var p=String(btn.getAttribute("data-arg")||"")
        .split("|");
      if(p[0]===state.shipMonDetail.name
          &&p[1]===state.shipMonDetail.key)
        found=btn.closest("tr");
    });
    if(found) return found;
  }
  if(state.screen==="lich-lam-viec"&&state.wsOpen){
    var person=content.querySelector(
      'tr[data-ws-person="'+state.wsOpen+'"]');
    var att=content.querySelector(
      'tr[data-ws-att="'+state.wsOpen+'"]');
    if(state.wsOpenFrom==="person"&&person) return person;
    if(att) return att;
    if(person) return person;
  }
  var rows=Array.prototype.filter.call(
    content.querySelectorAll("tr.kt-open,tr.row-open"),
    function(tr){ return !panel.contains(tr); });
  if(rows.length===1) return rows[0];
  if(rows.length>1){
    var before=rows.filter(function(tr){
      return !!(tr.compareDocumentPosition(panel)
        &Node.DOCUMENT_POSITION_FOLLOWING);
    });
    return before.length?before[before.length-1]:rows[0];
  }
  return null;
}
function inlineRelocatePanels(){
  content.querySelectorAll(".kt-detail,.detail-below")
    .forEach(function(panel){
      if(panel.classList.contains("inline-detail")) return;
      if(panel.closest(".inline-detail-row")) return;
      var row=inlinePanelRow(panel);
      if(!row||!row.parentNode) return;
      var tr=document.createElement("tr");
      tr.className="inline-detail-row";
      var td=document.createElement("td");
      td.colSpan=Math.max(1,row.children.length);
      panel.classList.add("inline-detail-panel");
      td.appendChild(panel); tr.appendChild(td);
      row.parentNode.insertBefore(tr,row.nextSibling);
      row.classList.add("inline-open");
      row.setAttribute("aria-expanded","true");
    });
}
function inlineSyncAria(){
  content.querySelectorAll(
    ".item-openable,tr[data-rev3-row],tr[data-ws-att],"
    +"tr[data-ws-person],tr[data-kt-row],"
    +"tr[data-common-att]").forEach(function(el){
      var open=el.classList.contains("kt-open")
        ||el.classList.contains("row-open")
        ||el.classList.contains("inline-open");
      el.setAttribute("aria-expanded",String(!!open));
      if(el.hasAttribute("data-kt-row")
          &&!el.hasAttribute("tabindex"))
        el.setAttribute("tabindex","0");
    });
  content.querySelectorAll("[data-act]").forEach(
    function(btn){
      var kind=btn.getAttribute("data-act");
      if(["detail","stock-detail","inv-detail",
          "dispatch-detail","bill-view","photo-view",
          "weigh-photo","ship-mon-detail"].indexOf(kind)<0)
        return;
      var anchor=inlineAnchorOf(btn);
      var open=!!(anchor
        &&anchor.classList.contains("inline-open"));
      btn.setAttribute("aria-expanded",String(open));
    });
}
function inlineAfterRender(){
  inlineRelocatePanels();
  inlineRestoreDetail();
  inlineSyncAria();
}
var inlineOrigRenderScreen=renderScreen;
renderScreen=function(opts){
  inlineOrigRenderScreen(opts);
  inlineAfterRender();
};
/* Phân trang/lọc không tính hàng chi tiết là dòng dữ liệu;
   hàng chi tiết hiện/ẩn theo đúng hàng/thẻ của nó */
function inlineSyncVisibility(scope){
  if(!scope||!scope.querySelectorAll) return;
  scope.querySelectorAll(
    ".inline-detail-row,.inline-detail").forEach(
    function(el){
      var anchor=el.previousElementSibling;
      if(anchor)
        el.style.display=
          anchor.style.display==="none"?"none":"";
    });
}
var inlineOrigPagedCards=pagedCards;
pagedCards=function(box){
  return inlineOrigPagedCards(box).filter(function(el){
    return !el.classList.contains("inline-detail-row")
      &&!el.classList.contains("inline-detail");
  });
};
var inlineOrigApplyPaged=applyPaged;
applyPaged=function(box){
  inlineOrigApplyPaged(box);
  inlineSyncVisibility(box);
};
var inlineOrigApplyRowFilter=applyRowFilter;
applyRowFilter=function(box){
  var r=inlineOrigApplyRowFilter(box);
  inlineSyncVisibility(box);
  return r;
};
/* Lịch làm việc Chung: đang mở chi tiết ở bảng Chấm công mà
   bấm cùng người ở bảng tuần (hoặc ngược lại) thì chuyển
   chi tiết xuống ngay dưới hàng vừa bấm, không đóng mất */
function inlineWsMove(e){
  if(state.screen!=="lich-lam-viec") return false;
  if(document.body.classList.contains("cfg-text-on"))
    return false;
  if(!e.target.closest) return false;
  if(e.target.closest("button,a,input,select,textarea,label"))
    return false;
  var tr=e.target.closest("tr[data-ws-att],tr[data-ws-person]");
  if(!tr) return false;
  var from=tr.hasAttribute("data-ws-person")?"person":"att";
  var key=tr.getAttribute("data-ws-att")
    ||tr.getAttribute("data-ws-person");
  if(state.wsOpen===key&&state.wsOpenFrom!==from){
    e.preventDefault(); e.stopPropagation();
    state.wsOpenFrom=from;
    renderPreservingScroll();
    return true;
  }
  state.wsOpenFrom=from;
  return false;
}
document.addEventListener("click",inlineWsMove,true);
document.addEventListener("keydown",function(e){
  if(e.key!=="Enter"&&e.key!==" ") return;
  inlineWsMove(e);
},true);
/* Bấm lại chính hàng/thẻ đang mở chi tiết dạng xem (nút Xem
   ảnh cân, Xem vết sửa…) thì đóng tại chỗ */
document.addEventListener("click",function(e){
  if(!state.inlineDetail||!e.target.closest) return;
  if(e.target.closest("button,a,input,select,textarea,label,"
      +".inline-detail,.inline-detail-row")) return;
  var anchor=e.target.closest(".inline-open");
  if(!anchor||anchor.classList.contains("item-openable"))
    return;
  if(anchor.hasAttribute("data-go")
      ||anchor.hasAttribute("data-act")
      ||anchor.hasAttribute("data-kt-row")
      ||anchor.hasAttribute("data-rev3-row")
      ||anchor.hasAttribute("data-ws-att")
      ||anchor.hasAttribute("data-ws-person")
      ||anchor.hasAttribute("data-common-att")) return;
  inlineCloseDetail();
});
/* Xem chi tiết không mở hộp thoại nữa: giữ lại nội dung hộp
   thoại cũ rồi mở rộng ngay dưới hàng/thẻ được bấm. Biểu
   mẫu, xác nhận, quét mã, PIN/key không qua đường này. */
var inlineCapture=null;
var inlineOrigOpenModal=openModal;
openModal=function(title,sub,bodyHTML,okLabel,onOk){
  if(inlineCapture){
    inlineCapture={title:title,sub:sub||"",
      body:bodyHTML||"",ok:okLabel||""};
    return;
  }
  inlineOrigOpenModal(title,sub,bodyHTML,okLabel,onOk);
};
var INLINE_DETAIL_KINDS={"detail":1,
  "inv-detail":1,"dispatch-detail":1,"bill-view":1,
  "photo-view":1,"weigh-photo":1};
/* Một lần bấm có thể tới qua hai bộ điều phối click của
   demo: thao tác đóng/mở và bước kỳ chỉ xử lí một lần */
var INLINE_DEDUPE_KINDS={"detail":1,"stock-detail":1,
  "inv-detail":1,"dispatch-detail":1,"bill-view":1,
  "photo-view":1,"weigh-photo":1,"kt-detail":1,
  "partner-detail":1,"data-open":1,"common-att-detail":1,
  "ship-mon-detail":1,"ship-mon-close":1,"lk-toggle":1,
  "ship-items":1,"rev3-mode":1,"rev3-step":1,
  "ws-week-step":1,"ws-cal-nav":1};
var inlineOrigHandleAct=handleAct;
var inlineLastAct={key:"",at:0};
handleAct=function(kind,arg,label,el){
  if(INLINE_DEDUPE_KINDS[kind]){
    var now=Date.now(), key=kind+"|"+String(arg||"");
    if(inlineLastAct.key===key&&now-inlineLastAct.at<60)
      return;
    inlineLastAct={key:key,at:now};
    if(el){
      if(el._inlineBusy) return;
      el._inlineBusy=true;
      setTimeout(function(){ el._inlineBusy=false; },0);
    }
  }
  if(kind==="ship-mon-detail"){
    var p=String(arg||"").split("|");
    if(state.shipMonDetail
        &&state.shipMonDetail.name===p[0]
        &&state.shipMonDetail.key===p[1])
      state.shipMonDetail=null;
    else
      state.shipMonDetail={name:p[0],key:p[1],
        count:Number(p[2])||0};
    renderPreservingScroll();
    return;
  }
  if(kind==="ship-mon-close"){
    state.shipMonDetail=null;
    renderPreservingScroll();
    return;
  }
  /* June 28/12: chi tiết phiếu nhập/xuất mở centered modal.
     Lớp inline cũ từng bắt openModal trước lớp 0477 nên modal
     không bao giờ hiện; đi thẳng handler gốc và dọn panel cũ. */
  if(kind==="stock-detail"){
    inlineCloseDetail();
    inlineOrigHandleAct(kind,arg,label,el);
    return;
  }
  /* June 27/12: chi tiết đơn Ví Ship mở centered modal,
     không xổ inline dưới dòng như các chi tiết xem khác. */
  if(kind==="detail"&&el&&el.closest
      &&el.closest("[data-wallet-order]")){
    inlineCloseDetail();
    inlineOrigHandleAct(kind,arg,label,el);
    return;
  }
  if(INLINE_DETAIL_KINDS[kind]){
    var anchor=inlineAnchorOf(el);
    var occ=anchor?inlineOccurrence(kind,arg,anchor):0;
    var cur=state.inlineDetail;
    if(cur&&cur.dept===state.dept
        &&cur.screen===state.screen&&cur.kind===kind
        &&cur.arg===String(arg||"")&&cur.occ===occ){
      inlineCloseDetail();
      return;
    }
    inlineCapture={};
    inlineOrigHandleAct(kind,arg,label,el);
    var cap=inlineCapture;
    inlineCapture=null;
    if(cap&&cap.title!=null&&!cap.ok){
      state.inlineDetail={dept:state.dept,
        screen:state.screen,kind:kind,
        arg:String(arg||""),occ:occ,
        title:cap.title,sub:cap.sub,body:cap.body};
      if(anchor) inlineInsert(anchor);
      inlineSyncAria();
      return;
    }
    if(cap&&cap.title!=null&&cap.ok){
      /* Chi tiết có nút xác nhận thì giữ hộp thoại thao tác */
      inlineOrigHandleAct(kind,arg,label,el);
      return;
    }
    return;
  }
  inlineOrigHandleAct(kind,arg,label,el);
};


/* ===== LUỒNG VẬN HÀNH LIÊN BỘ PHẬN (June lệnh 10:52 18/12/2026) =====
   Một chỗ duy nhất ở CHUNG · Cây vận hành · Luồng kín: 4 nguồn
   Shopee/Online/Cửa hàng/Sỉ, Online và Sỉ 7 trạng thái, Sale xác nhận,
   Kho đóng 1 bill, Vận đơn chỉ điều phối ở CHỜ CHUYỂN HÀNG,
   Ship quét/giữ ảnh, Thu ngân COD/phí, Kế toán kiểm soát,
   HCNS, Quản trị & Tối ưu, Giám đốc chốt vòng, Admin quyền
   cao nhất ngoài chuỗi. Mỗi bàn giao mở rộng ngay dưới dòng:
   điều kiện · người chịu trách nhiệm · thời hạn · số kiểm
   soát · ngoại lệ quay về đâu. Chi tiết thao tác từng bộ phận
   ở màn của bộ phận đó, không lặp lại ở đây. */
state.opsOpen=state.opsOpen||"nguon";
var OPS_PHASES=[
 {id:"nguon-chot",icon:"in",tone:"green",title:"Nguồn vào & chốt đơn"},
 {id:"dong-giao",icon:"box",tone:"orange",title:"Đóng hàng & giao hàng"},
 {id:"tien-kiem-soat",icon:"wallet",tone:"purple",title:"Tiền & kiểm soát"},
 {id:"nguoi-chot-vong",icon:"users",tone:"blue",title:"Con người, hệ thống & chốt vòng"}
];
var OPS_FLOW=[
 {id:"nguon",phase:"nguon-chot",icon:"in",tone:"green",
  title:"4 nguồn vào một hệ thống",route:"Shopee · Online (Facebook/Zalo/TikTok) · Cửa hàng · Sỉ → POS Pancake",
  st:["Hôm nay 165 đơn · 94.737.112đ · gồm Sỉ demo","green"],depts:["mkt","sale","shopee","quantri"],
  cond:"Đơn vào POS được gắn đúng nguồn ngay từ đầu: Shopee theo trạng thái sàn, Online theo nền tảng Facebook/Zalo/TikTok, Cửa hàng mua tại quầy, Sỉ là đơn bán sỉ tách riêng khỏi Online. Nguồn quyết định quy trình đi tiếp, không trộn lẫn.",
  owner:"Shopee giữ kênh sàn · MKT Ads tạo lead Online · Sale chốt Online, Sỉ và Cửa hàng · Quản trị & Tối ưu giữ đúng phân luồng dữ liệu.",
  due:"Đơn vào xử lí trong ca; cuối ngày đối chiếu đủ 4 luồng với POS.",
  control:"Hôm nay Shopee 32 đơn · Online 110 đơn · Cửa hàng 18 đơn · Sỉ 5 đơn (số demo của luồng mới). Báo cáo doanh thu tách từng luồng, từng nền tảng, trạng thái cuối cùng trên POS.",
  exc:"Đơn không rõ nguồn hoặc trùng đơn quay về Sale xác minh với khách trước khi xác nhận, không đẩy xuống Kho."},
 {id:"mkt-sale",phase:"nguon-chot",icon:"megaphone",tone:"orange",
  title:"MKT Ads → Sale",route:"Lead theo chiến dịch → Sale liên hệ, chốt đơn → kết quả quay về MKT Ads",
  st:["24 lead chưa liên hệ","amber"],depts:["mkt","sale"],
  cond:"Lead bàn giao ghi rõ chiến dịch, nền tảng và Sale phụ trách. Sale báo lại kết quả từng lead: đã liên hệ, đơn chốt, doanh thu.",
  owner:"MKT Ads chịu trách nhiệm lead và chi phí quảng cáo, ngang Sale · Sale chịu trách nhiệm liên hệ và chốt.",
  due:"Lead mới liên hệ trong ca; lead chưa liên hệ hiện rõ từng Sale cuối ca.",
  control:"Tỉ lệ chốt, chi phí/đơn và doanh thu trên chi phí quảng cáo theo từng chiến dịch và nền tảng.",
  exc:"Lead kém quay về MKT Ads đổi nguồn, giảm ngân sách hoặc tắt chiến dịch. Lead chưa liên hệ quay về đúng Sale."},
 {id:"sale-xac-nhan",phase:"nguon-chot",icon:"check",tone:"green",
  title:"Sale xác nhận đơn Online và Sỉ",route:"MỚI → ĐÃ XÁC NHẬN · bước 1–2 trong 7 trạng thái",
  st:["17 đơn Mới đang tồn","amber"],depts:["sale"],
  cond:"Đủ sản phẩm, số lượng/kg, SĐT, địa chỉ, COD và phí ship báo khách (shipping_fee) mới chuyển ĐÃ XÁC NHẬN. Hàng cân tạo phiếu cân kèm ghi chú từng dòng cho Kho.",
  owner:"Sale chốt đến ĐÃ XÁC NHẬN và chịu trách nhiệm thông tin đơn, phí báo khách, mã POS từng dòng cân.",
  due:"Xác nhận trong ca; đơn Mới tồn cuối ngày cần có lý do và hẹn xử lí.",
  control:"Đơn Mới tồn, đơn hủy/hoàn và doanh thu từng Sale tính tự động theo thông số KPI, không nhập tay mục tiêu.",
  exc:"Thiếu hàng hoặc cân lệch: Sale báo khách đổi dòng/hẹn lại, giữ đơn ở trạng thái đúng, không xác nhận cho qua."},
 {id:"cua-hang",phase:"nguon-chot",icon:"store",tone:"teal",
  title:"Khách tại cửa hàng",route:"MỚI → ĐÃ THU TIỀN · chỉ 2 trạng thái, không qua Vận đơn/Ship",
  st:["Hôm nay 18 đơn · 3.639.000đ","green"],depts:["sale","kho","thungan"],
  cond:"Khách mua tại quầy: Sale/quầy chốt đơn, Kho lấy hoặc cân hàng nếu cần, Thu ngân thu tiền tại quầy rồi mới sang ĐÃ THU TIỀN.",
  owner:"Sale chịu trách nhiệm đơn tại quầy · Kho chịu trách nhiệm hàng/cân · Thu ngân chịu trách nhiệm tiền thu.",
  due:"Thu tiền ngay khi khách nhận hàng; cuối ca đối chiếu tiền quầy.",
  control:"Đơn Cửa hàng tách riêng trong báo cáo 4 luồng, không lẫn COD giao hàng.",
  exc:"Khách đổi/trả tại quầy ghi rõ lý do, hàng quay về Kho kiểm lại, tiền hoàn qua Thu ngân và Kế toán đối soát."},
 {id:"sale-kho",phase:"dong-giao",icon:"box",tone:"orange",
  title:"Sale → Kho đóng hàng",route:"ĐÃ XÁC NHẬN → ĐANG ĐÓNG HÀNG · xuống thẳng Kho, không qua Vận đơn",
  st:["10 đơn đã xác nhận chờ Kho","amber"],depts:["sale","kho"],
  cond:"Đơn ĐÃ XÁC NHẬN tự xuống Kho. Quản lí Kho nhận đơn, in đúng 1 bill duy nhất; người nhặt hàng và người đóng gói làm theo bill, đóng xong để bill vào gói cho khách.",
  owner:"Quản lí Kho nhận/in đơn và điều phối trong Kho · 1 người nhặt hàng · 1 người đóng gói. Kho chỉ vận hành trên POS.",
  due:"Đóng theo thứ tự ưu tiên và hạn từng đơn, đơn Shopee theo hạn đóng của sàn.",
  control:"Đơn chờ Kho, đang đóng và quá hạn đóng hiện theo trạng thái; các bộ phận khác theo dõi trên POS/app, không qua bill giấy.",
  exc:"Thiếu/sai hàng quay về Kho đóng lại, Sale báo khách. Bill trong gói cập nhật theo đơn đã sửa, không in thêm bill phụ."},
 {id:"kho-cho-chuyen",phase:"dong-giao",icon:"box",tone:"orange",
  title:"Kho → CHỜ CHUYỂN HÀNG",route:"ĐANG ĐÓNG HÀNG → CHỜ CHUYỂN HÀNG · điểm bàn giao cho Vận đơn",
  st:["Gói xong mới chuyển trạng thái","green"],depts:["kho","vandon"],
  cond:"Đóng đủ hàng, bill duy nhất nằm trong gói, quản lí Kho xác nhận đóng xong mới chuyển CHỜ CHUYỂN HÀNG. Đây là điểm Vận đơn bắt đầu điều phối.",
  owner:"Quản lí Kho xác nhận đóng xong và phân phối ship theo điều phối của Vận đơn.",
  due:"Chuyển trạng thái ngay khi gói xong để Vận đơn gán ship trong ngày.",
  control:"Số đơn CHỜ CHUYỂN HÀNG chưa gán ship là số Vận đơn cần xử lí, không để qua ngày không lý do.",
  exc:"Gói lỗi phát hiện trước khi giao quay về Kho đóng lại; đơn giữ đúng trạng thái, không chuyển cho qua."},
 {id:"shopee-giao",phase:"dong-giao",icon:"store",tone:"orange",
  title:"Shopee: Kho → đối tác sàn",route:"Chờ Kho đóng → Đang đóng → Đối tác đang giao → Đã giao / Hoàn hủy",
  st:["6 đơn chờ Kho đóng","amber"],depts:["shopee","kho","vandon"],
  cond:"Đơn Shopee đóng tại Kho như đơn thường, đóng xong bàn giao đối tác của sàn lấy giao, không gán ship nhà.",
  owner:"Shopee giữ kênh sàn và hạn đóng · Kho đóng hàng · đối tác sàn giao · Vận đơn chỉ theo dõi ngoại lệ.",
  due:"Đóng trước hạn của sàn từng đơn; hoàn/hủy kiểm hàng ngay khi hàng về.",
  control:"Giao thành công, hoàn, hủy và tiền sàn từng đợt đối soát ở Thu ngân/Kế toán.",
  exc:"Hàng hoàn về Kho kiểm lại trước khi nhập tồn. Đối tác không lấy hàng báo Vận đơn theo dõi, không tự chuyển ship nhà."},
 {id:"vandon-dieu-phoi",phase:"dong-giao",icon:"route",tone:"blue",
  title:"Vận đơn điều phối ship",route:"Chỉ ở CHỜ CHUYỂN HÀNG · gán ship nhà hoặc book đối tác · không in đơn",
  st:["Điều phối chỉ ship nhà theo tuyến","green"],depts:["vandon","ship"],
  cond:"Đơn đã CHỜ CHUYỂN HÀNG, gói và bill sẵn sàng mới gán ship. Book đối tác ghi chi phí thật partner_fee, tách khỏi phí Sale báo khách.",
  owner:"Vận đơn chịu trách nhiệm tuyến, gán đúng ship và chi phí book. Ship nhà là đối tác ngoài POS cốt lõi, Vitot quản lí tuyến và kỷ luật.",
  due:"Gán ngay khi đơn chờ chuyển; đơn chưa gán cuối ngày báo rõ lý do.",
  control:"Đơn chưa gán, phí book chênh lệch lớn và ship quá tải hiện để điều phối lại trong ngày.",
  exc:"Không có ship nhà phù hợp thì book đối tác/app, phí trả tại quầy ngay sau giao. Giao không được quay về Vận đơn điều phối lại."},
 {id:"ship-nhan",phase:"dong-giao",icon:"scan",tone:"teal",
  title:"Ship nhận đơn",route:"Quét trực tiếp hoặc Giữ đơn kèm ảnh bằng chứng",
  st:["Một đơn một kết quả","green"],depts:["ship","vandon"],
  cond:"Quét trực tiếp đơn CHỜ CHUYỂN HÀNG hiện nút kết quả ngay, không cần ảnh. Bấm Giữ đơn cần chụp ảnh bằng chứng lưu vào Ảnh bill gắn mã đơn mới hiện nút, khi giữ đơn ảnh vẫn đi kèm như thường.",
  owner:"Ship nhận bằng key POS riêng của mình để POS ghi đúng người; giữ đơn là giữ chỗ, ship khác không thấy đơn đã giữ.",
  due:"Nhận và giao trong ngày; đơn giữ quá lâu không giao báo Vận đơn.",
  control:"Thẻ đơn hiện khách, SĐT đầy đủ bấm gọi, địa chỉ, ghi chú, COD và sản phẩm. Ảnh bill lưu 7 ngày, ship không giữ bill giấy.",
  exc:"POS mất kết nối ship vẫn quét nhận và xác nhận trên app, ghi Chờ ghi POS; POS hồi tự ghi bù bằng key của chính ship, không ghi trùng."},
 {id:"ship-giao",phase:"dong-giao",icon:"truck",tone:"teal",
  title:"Ship giao hàng",route:"ĐÃ GỬI HÀNG → ĐÃ NHẬN · xác nhận kết quả trên app",
  st:["55 đơn đã gửi hàng","green"],depts:["ship","vandon","sale"],
  cond:"Ship giao đúng khách, thu COD theo bill nếu có, xác nhận kết quả trên app. Ship không xác nhận trên POS web.",
  owner:"Ship chịu trách nhiệm giao, COD thu và kết quả từng đơn của mình · Vận đơn theo dõi đơn kẹt.",
  due:"Kết quả giao cập nhật trong ngày; khách hẹn lại ghi rõ lịch giao mới.",
  control:"Đơn ĐÃ GỬI chưa có kết quả, đơn ĐÃ NHẬN chưa thu tiền và tỉ lệ giao thành công từng ship.",
  exc:"Giao không được, sai địa chỉ, khách hẹn lại quay về Vận đơn điều phối lại; hủy/hoàn ghi lý do, Sale báo khách."},
 {id:"cod-thu-ngan",phase:"tien-kiem-soat",icon:"wallet",tone:"purple",
  title:"Ship → Thu ngân: COD",route:"ĐÃ NHẬN → ĐÃ THU TIỀN khi COD nộp đủ",
  st:["Còn thiếu 2.960.000đ · hạn 22:00","amber"],depts:["ship","thungan"],
  cond:"Ship nộp 100% COD theo bill vào tài khoản công ty trước 22:00 cùng ngày. Phí ship trả riêng, không trừ vào COD.",
  owner:"Ship nộp đủ COD của mình · Thu ngân nhắc nộp đủ, theo dõi thiếu đích danh từng ship và số tiền.",
  due:"Trước 22:00 cùng ngày giao; thiếu sau hạn ghi rõ người chịu trách nhiệm.",
  control:"COD chưa thu 39.964.330đ; còn thiếu hiện từng ship, hôm nay Nguyễn Bá Dần 1.460.000đ và Nguyễn Xuân Hoàng 1.500.000đ.",
  exc:"Thiếu COD quay về đúng ship bổ sung, Thu ngân theo dõi đến khi đủ mới khép ĐÃ THU TIỀN."},
 {id:"thu-ngan-chot-ca",phase:"tien-kiem-soat",icon:"money",tone:"purple",
  title:"Thu ngân chốt ca",route:"COD · tiền mặt · chuyển khoản · phí trả tại quầy → Kế toán",
  st:["Chốt ca cuối ngày","green"],depts:["thungan","ketoan"],
  cond:"Đối chiếu COD ship nộp, tiền mặt kiểm đếm, chuyển khoản theo sao kê và phí book-app đã trả tại quầy. Thu ngân chỉ sửa partner_fee, không sửa shipping_fee.",
  owner:"Thu ngân chịu trách nhiệm số chốt ca · Kế toán đối soát lại độc lập.",
  due:"Chốt cuối ca mỗi ngày, chênh lệch ghi rõ hạng mục trước khi bàn giao.",
  control:"Bảng đối soát cuối ngày khớp từng hạng mục; phần còn lệch không tự sửa số.",
  exc:"Lệch tiền quay về Thu ngân kiểm đếm, đối chiếu sao kê lại; vẫn lệch báo Kế toán và Giám đốc."},
 {id:"ke-toan-kiem-soat",phase:"tien-kiem-soat",icon:"shield",tone:"purple",
  title:"Kế toán kiểm soát nội bộ",route:"Đối soát thu ngân · trả phí ship nhà · tiền hằng ngày · nhập xuất kho",
  st:["Phí ship nhà 2.160.000đ trả 16/12","amber"],depts:["ketoan","thungan","ship","kho"],
  cond:"Kế toán chỉ kiểm soát nội bộ đúng 4 phần, độc lập và báo cáo thẳng Giám đốc: đối soát thu ngân, trả phí ship cho ship nhà, đối soát tiền hằng ngày, kiểm soát nhập xuất kho.",
  owner:"Kế toán chịu trách nhiệm số kiểm soát và trả phí ship nhà ngày hôm sau theo đơn đã giao, xác nhận từng ship.",
  due:"Tiền đối soát hằng ngày; phí ship nhà trả ngày hôm sau, không trừ vào COD.",
  control:"Chênh lệch phí khách trả so chi phí book hiện từng đơn vị; chênh lớn cần có lý do. Tiền cần thu so tiền thực về từng ngày.",
  exc:"Số lệch quay về đúng bộ phận giữ số: Thu ngân, Vận đơn, Kho hoặc ship; Kế toán ghi phần còn lệch, không chốt cho khớp."},
 {id:"kho-ke-toan",phase:"tien-kiem-soat",icon:"box",tone:"blue",
  title:"Kho nhập xuất → Kế toán",route:"Phiếu nhập/xuất/chế biến/kiểm kho · chốt phiên mới trừ kho",
  st:["Cua thịt Y8 lệch −0,5 kg chờ giải trình","amber"],depts:["kho","ketoan"],
  cond:"Nhập nhiều dòng, ĐVT tùy chỉnh, hàng tươi sống cân kg thực tế trừ bì. Trong lúc quét/kiểm không trừ kho; chính Kho chốt phiên đối soát hệ thống mới tạo phiếu xuất trừ kho.",
  owner:"Kho ghi phiếu và chốt phiên · Kế toán kiểm soát tồn sổ so tồn thực tế và xác nhận chốt chênh lệch.",
  due:"Phiếu ghi trong ngày phát sinh; lệch tồn giải trình trước khi chốt kỳ.",
  control:"Tồn thực tế lệch tồn sổ từng mặt hàng; dòng không khớp sản phẩm kho vào hàng chờ xử lí, không trừ kho.",
  exc:"Lệch tồn quay về Kho giải trình kèm phiếu kiểm. Hàng hủy chế biến kèm ảnh và lý do; phần dư còn dùng ghi riêng, không gộp hao hụt."},
 {id:"hcns",phase:"nguoi-chot-vong",icon:"users",tone:"blue",
  title:"HCNS: người, lịch, lương",route:"Lịch/Chấm công ở CHUNG · HCNS giám sát tính lương, lỗi và phạt",
  st:["Giờ làm = Ra ca − Vào ca","green"],depts:["hcns"],
  cond:"Mọi bộ phận đăng kí lịch từng ngày Offline/Online/Parttime/Nghỉ và chấm Vào/Ra ở phần Chung. HCNS giám sát giờ làm tính lương, hình thức mặc định, nghỉ phép, hợp đồng, lương thưởng phạt.",
  owner:"Nhân viên tự đăng kí và chấm đúng · HCNS giám sát, xử lí cờ chấm công có nhật ký, duyệt lỗi và trừ lương thưởng theo kỳ.",
  due:"Chấm đúng giờ ca; thiếu một lần nhấn là 0 giờ. Lương chốt theo kỳ sau khi lỗi/phạt đã duyệt.",
  control:"Chưa vào ca, đang làm, đã hoàn thành, nghỉ và cờ vị trí/wifi trên một màn giám sát; mã lỗi Sale L01–L19, Kho K01–K10, Vận đơn VD01–VD08, Ship SH01–SH10.",
  exc:"Thiếu chấm, khiếu nại lỗi/phạt quay về nhân viên và bộ phận ghi lỗi; HCNS cập nhật kết quả, không trừ âm thầm."},
 {id:"quantri",phase:"nguoi-chot-vong",icon:"settings",tone:"teal",
  title:"Quản trị & Tối ưu hệ thống",route:"Quy trình · app · dữ liệu · điểm nghẽn · cải tiến liên tục",
  st:["Không giữ việc vận hành hằng ngày","green"],depts:["quantri"],
  cond:"Theo dõi luồng có khép không, điểm nghẽn ở đâu, vấn đề hệ thống mức nào và cải tiến gì tiếp theo. Không thay bộ phận giữ đơn, tiền hay người.",
  owner:"Quản trị & Tối ưu chịu trách nhiệm quy trình, dữ liệu và đề xuất tối ưu; bộ phận vẫn chịu trách nhiệm việc của mình.",
  due:"Vấn đề mức cao rõ hạn chốt; cải tiến duyệt xong mới đưa vào quy trình/app.",
  control:"Điểm nghẽn theo bộ phận, việc tồn quá hạn và vấn đề hệ thống chưa khép hiện để Giám đốc quyết.",
  exc:"Luồng tắc quay về đúng bộ phận giữ việc xử lí trước; lỗi quy trình/hệ thống Quản trị & Tối ưu sửa gốc, không vá lẻ."},
 {id:"giamdoc-chot-vong",phase:"nguoi-chot-vong",icon:"eye",tone:"grey",
  title:"Giám đốc chốt vòng",route:"Ngoại lệ · phê duyệt · việc chưa khép → quay về bộ phận cho ngày mới",
  st:["Chốt cuối ngày","green"],depts:["giamdoc","hcns","ketoan","quantri"],
  cond:"Cuối ngày Giám đốc xem doanh thu 4 luồng, ngoại lệ, phê duyệt, tiền còn lệch, việc chưa khép và quyết việc lớn. Việc chưa xong quay về đúng bộ phận, không rơi ra ngoài vòng.",
  owner:"Giám đốc giám sát toàn bộ và chốt vòng · HCNS, Kế toán, Quản trị & Tối ưu báo cáo 3 nhánh kiểm soát ngang nhau.",
  due:"Chốt cuối ngày; việc tồn sang ngày mới có bộ phận chịu trách nhiệm và hạn rõ.",
  control:"Doanh thu 4 luồng, COD chưa thu, đơn tồn từng trạng thái, lỗi/phạt và điểm nghẽn trong một màn tổng quan.",
  exc:"Việc vượt thẩm quyền bộ phận Giám đốc phân xử; kết quả quay về bộ phận thực hiện và báo lại khi khép."},
 {id:"admin-ngoai-chuoi",phase:"nguoi-chot-vong",icon:"key",tone:"grey",
  title:"Admin ngoài chuỗi",route:"Quyền cao nhất app · tài khoản · phân quyền · kết nối",
  st:["Không giữ đơn, tiền, việc vận hành","grey"],depts:["admin"],
  cond:"Admin ngang Giám đốc về quyền hệ thống, cao nhất về quản trị app: tài khoản, PIN, phân quyền, key POS, kết nối và dữ liệu hệ thống. Admin không nằm trong chuỗi vận hành.",
  owner:"Admin chịu trách nhiệm app chạy đúng và quyền truy cập đúng người; vận hành hằng ngày thuộc các bộ phận và Giám đốc chốt vòng.",
  due:"Sự cố hệ thống xử lí ngay; thay đổi quyền/kết nối ghi nhật ký truy vết theo tên tài khoản.",
  control:"Tài khoản đang online, trạng thái kết nối và thao tác quản trị hiện để kiểm soát; thông tin kỹ thuật ẩn khỏi màn nhân viên.",
  exc:"Lỗi hệ thống báo Admin xử lí kỹ thuật; việc vận hành vẫn quay về bộ phận chịu trách nhiệm, Admin không làm thay."}
];
/* Luồng 2 chiều khi khách hoàn/hủy (June lệnh 16:56 18/12/2026):
   chiều đi theo chuỗi liên bộ phận ở trên; chiều về hàng quay
   về Kho kiểm, tiền qua Thu ngân, số khép ở Kế toán. Đường về
   rẽ theo mốc trạng thái lúc khách hủy/hoàn: trước khi đóng,
   đã đóng/chờ chuyển, đang giao không nhận, đã nhận rồi hoàn.
   Shopee và Cửa hàng đi theo nhịp riêng ghi ở dòng cuối panel. */
function opsReturnHTML(){
  var lane=[["Khách hủy / hoàn","x","red","Báo Sale hoặc không nhận hàng"],
    ["Sale xác nhận","check","green","Lý do hủy/hoàn · hẹn thu hồi"],
    ["Ship · Vận đơn","truck","teal","Thu hồi hàng về · ghi kết quả, lý do"],
    ["Kho kiểm hàng","box","orange","Nhập lại tồn hoặc phiếu hủy"],
    ["Thu ngân · Kế toán","wallet","purple","Hoàn tiền · đối soát, khép số"]];
  var branch=[
   ["x","1 · Hủy trước khi đóng","MỚI · ĐÃ XÁC NHẬN",
    [["Hàng","Sale hủy đơn và báo Kho dừng đóng nếu đơn đã xuống Kho; hàng ở nguyên trong Kho, chưa xuất tồn."],
     ["Tiền","Chưa phát sinh COD và phí ship. Đơn sang ĐÃ HỦY, không tính vào doanh thu."],
     ["Chịu trách nhiệm","Sale ghi rõ lý do hủy và báo khách."]]],
   ["box","2 · Hủy khi đã đóng, chờ chuyển","ĐANG ĐÓNG HÀNG · CHỜ CHUYỂN HÀNG",
    [["Hàng","Vận đơn gỡ gán ship, gói quay về Kho mở kiểm và nhập lại tồn; bill trong gói hủy theo đơn."],
     ["Tiền","Chưa thu COD. Đã book đối tác thì phí phát sinh ghi riêng cho Thu ngân và Kế toán đối soát."],
     ["Chịu trách nhiệm","Vận đơn gỡ điều phối · Kho kiểm hàng và nhập lại tồn."]]],
   ["truck","3 · Khách không nhận khi đang giao","ĐÃ GỬI HÀNG",
    [["Hàng","Ship ghi kết quả hoàn/hủy kèm lý do trên app rồi mang hàng về Kho kiểm; đơn đối tác giao, Vận đơn theo dõi hàng hoàn về Kho."],
     ["Tiền","COD chưa thu thì không nằm trong số ship nộp. Phí chuyến và phí book ghi riêng, không trừ vào COD."],
     ["Chịu trách nhiệm","Ship ghi đúng một kết quả cho đơn · Sale liên hệ khách xác nhận lý do."]]],
   ["refresh","4 · Đã nhận hàng rồi hoàn","ĐÃ NHẬN · ĐÃ THU TIỀN",
    [["Hàng","Sale hẹn thu hồi, Vận đơn điều phối ship hoặc đối tác lấy hàng về Kho kiểm; còn dùng được nhập lại tồn, hư hỏng lập phiếu hủy kèm ảnh và lý do."],
     ["Tiền","Kho kiểm xong, Thu ngân hoàn tiền khách; Kế toán đối soát phần doanh thu và COD đã ghi, phí ship xử lí riêng."],
     ["Chịu trách nhiệm","Sale tiếp nhận hoàn · Thu ngân hoàn tiền · Kế toán khép số."]]]
  ];
  return '<div class="panel"><div class="panel-head"><span class="chip red">'+ic("refresh")
    +'</span><h3>Luồng 2 chiều · Khách hoàn / hủy</h3>'
    +pill("Hàng về Kho · tiền qua Thu ngân","amber")+'</div>'
    +'<div class="lk-lane-lbl">'+ic("refresh")+'<b>CHIỀU VỀ</b>'
    +'<span>Chiều đi theo chuỗi trên; khách hủy/hoàn ở mốc nào, hàng và tiền quay về theo mốc đó ở dưới.</span></div>'
    +'<div class="lk-loop rev">'+lane.map(function(n,i){
      return (i?'<span class="lk-arrow">'+ic("chev")+'</span>':"")
        +'<div class="lk-node"><span class="chip '+n[2]+'">'+ic(n[1])+'</span><b>'+esc(n[0])
        +'</b><span>'+esc(n[3])+'</span></div>';
    }).join("")+'</div>'
    +'<div class="lk-info lk-branch">'+branch.map(function(b){
      return '<div class="lk-cell"><h4>'+ic(b[0])+esc(b[1])+'</h4>'
        +'<div class="lk-branch-st">'+pill(b[2],"amber")+'</div>'
        +'<div class="lk-branch-body">'+b[3].map(function(l){
          return '<div class="lk-line"><b>'+esc(l[0])+':</b> '+esc(l[1])+'</div>';
        }).join("")+'</div></div>';
    }).join("")+'</div>'
    +'<div class="lk-return-note">'+ic("store")
    +'<span><b>Shopee:</b> hoàn/hủy theo quy trình sàn, đối tác mang hàng về Kho kiểm; '
    +'23:30 cập nhật POS hủy/hoàn và phí vận chuyển rồi lưu trữ, tiền sàn Thu ngân và Kế toán đối soát theo đợt. '
    +'<b>Sỉ:</b> hủy/hoàn theo cùng mốc trạng thái như Online, hàng về Kho kiểm, tiền qua Thu ngân. '
    +'<b>Cửa hàng:</b> khách đổi/trả tại quầy, hàng về Kho kiểm, Thu ngân hoàn tiền tại quầy.</span></div></div>';
}
function opsFlowHTML(){
  var dept=state.dept, no=0;
  var chain=[["Shopee · Online · Cửa hàng · Sỉ","in","green","4 nguồn vào POS"],
    ["Sale","chart","green","Xác nhận đơn"],
    ["Kho","box","orange","Đóng hàng · 1 bill"],
    ["Vận đơn","route","blue","Điều phối ở Chờ chuyển hàng"],
    ["Ship","truck","teal","Quét/giữ ảnh · giao · COD"],
    ["Thu ngân","wallet","purple","COD · chốt ca"],
    ["Kế toán","shield","purple","Kiểm soát tiền · kho"],
    ["HCNS","users","blue","Người · lịch · lương"],
    ["Giám đốc","eye","grey","Chốt vòng"]];
  var h='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("route")
    +'</span><h3>Luồng vận hành liên bộ phận</h3>'
    +pill("4 nguồn · 1 vòng kín","green")+'</div>'
    +'<div class="lk-loop">'+chain.map(function(n,i){
      return (i?'<span class="lk-arrow">'+ic("chev")+'</span>':"")
        +'<div class="lk-node"><span class="chip '+n[2]+'">'+ic(n[1])+'</span><b>'+esc(n[0])
        +'</b><span>'+esc(n[3])+'</span></div>';
    }).join("")+'</div>'
    +'<div class="lk-return">'+ic("refresh")
    +'<span>Giám đốc chốt vòng cuối ngày: việc chưa khép, lịch, KPI và lỗi quay về đúng bộ phận cho ngày mới. '
    +'Quản trị &amp; Tối ưu giữ quy trình, app, dữ liệu và điểm nghẽn. '
    +'Admin quyền cao nhất về app nhưng đứng ngoài chuỗi, không giữ đơn, tiền hay việc vận hành.</span></div>'
    +'<div class="tree-cross"><button type="button" class="btn tinted sm" data-go="cay-van-hanh">'
    +ic("tree","sm")+'<span class="btn-label">Xem sơ đồ cây vận hành</span>'+ic("chev","sm")+'</button></div></div>';
  h+=opsReturnHTML();
  h+='<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("list")
    +'</span><h3>Trạng thái theo nguồn</h3>'
    +pill("Bấm từng bàn giao mở chi tiết ngay dưới dòng đó","grey")+'</div>'
    +[["Shopee",["Chờ Kho đóng","Đang đóng hàng","Đang giao","Đã giao","Hoàn / hủy"],0],
      ["Online · 7 trạng thái",["MỚI","ĐÃ XÁC NHẬN","ĐANG ĐÓNG HÀNG","CHỜ CHUYỂN HÀNG","ĐÃ GỬI HÀNG","ĐÃ NHẬN","ĐÃ THU TIỀN"],3],
      ["Cửa hàng",["MỚI","ĐÃ THU TIỀN"],1],
      ["Sỉ · 7 trạng thái",["MỚI","ĐÃ XÁC NHẬN","ĐANG ĐÓNG HÀNG","CHỜ CHUYỂN HÀNG","ĐÃ GỬI HÀNG","ĐÃ NHẬN","ĐÃ THU TIỀN"],3]].map(function(r){
      return '<div class="lk-body" style="padding:10px 12px"><b>'+esc(r[0])+'</b>'
        +'<div class="lk-steps" style="margin-top:8px">'
        +r[1].map(function(stp,si){
          return (si?'<span class="lk-arrow">'+ic("chev")+'</span>':"")
            +'<span class="lk-step'+(si===r[2]?" hot":"")+'">'+esc(stp)+'</span>';
        }).join("")+'</div></div>';
    }).join("")+'</div>';
  OPS_PHASES.forEach(function(ph){
    h+='<div class="panel-head" style="margin:14px 2px 10px"><span class="chip '+ph.tone+'">'
      +ic(ph.icon)+'</span><h3>'+esc(ph.title)+'</h3></div>';
    h+=OPS_FLOW.filter(function(f){return f.phase===ph.id;}).map(function(f){
      no++;
      var open=state.opsOpen===f.id;
      var mine=!isAdminLike()&&f.depts.indexOf(dept)>=0;
      var body="";
      if(open){
        body='<div class="lk-body"><div class="lk-info">'
          +[["check","Điều kiện bàn giao",f.cond,""],
             ["users","Chịu trách nhiệm",f.owner,""],
             ["clock","Thời hạn",f.due,""],
             ["shield","Số kiểm soát",f.control,""],
             ["refresh","Ngoại lệ quay về đâu",f.exc,"exc"]].map(function(c){
            return '<div class="lk-cell '+c[3]+'"><h4>'+ic(c[0])+esc(c[1])+'</h4><p>'
              +esc(c[2])+'</p></div>';
          }).join("")+'</div></div>';
      }
      return '<div class="panel lk-flow'+(open?" open":"")+'">'
        +'<button type="button" class="lk-flow-head" data-act="ops-toggle" data-arg="'+f.id
        +'" aria-expanded="'+open+'"><span class="lk-no">'+no+'</span>'
        +'<span class="chip '+f.tone+'">'+ic(f.icon)+'</span>'
        +'<span class="lk-t"><b>'+esc(f.title)
        +(mine?' '+pill("Liên quan bộ phận bạn","green"):"")
        +'</b><span>'+esc(f.route)+'</span></span>'
        +pill(f.st[0],f.st[1])
        +'<span class="lk-chev">'+ic("chev")+'</span></button>'+body+'</div>';
    }).join("");
  });
  return h;
}
CUSTOM.lkHome=opsFlowHTML;
["admin","giamdoc","sale","kho","vandon","ship","ketoan","hcns","thungan","quantri","mkt","shopee"].forEach(function(dk){
  def(dk+":luong-kin-van-hanh",{sub:"4 nguồn Shopee/Online/Cửa hàng/Sỉ · Online và Sỉ 7 trạng thái · luồng 2 chiều khi khách hoàn/hủy · mỗi bàn giao bấm mở ngay dưới dòng · Admin ngoài chuỗi",src:"demo",custom:"lkHome"});
});
var opsPrevHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="ops-toggle"){
    if(el){ if(el._opsBusy) return; el._opsBusy=true;
      setTimeout(function(){ el._opsBusy=false; },0); }
    state.opsOpen=state.opsOpen===arg?"":arg;
    renderPreservingScroll();
    return;
  }
  return opsPrevHandleAct(kind,arg,label,el);
};

/* Hai bộ điều phối click cũ cùng gọi ktToggleDetail trực tiếp
   cho một lần bấm hàng: chỉ xử lí một lần trong 60ms */
var opsOrigKtToggle=ktToggleDetail;
var opsLastKt={arg:"",at:0};
ktToggleDetail=function(arg){
  var now=Date.now();
  if(opsLastKt.arg===String(arg||"")&&now-opsLastKt.at<60)
    return;
  opsLastKt={arg:String(arg||""),at:now};
  opsOrigKtToggle(arg);
};
/* Bấm chính hàng bảng Kế toán/HCNS/Thu ngân/Quản trị/MKT/
   Shopee mở chi tiết ngay dưới hàng đó, bấm lại đóng tại chỗ */
document.addEventListener("click",function(e){
  if(!e.target.closest) return;
  if(document.body.classList.contains("cfg-text-on")) return;
  if(e.target.closest("button,a,input,select,textarea,label"))
    return;
  var tr=e.target.closest("tr[data-kt-row]");
  if(!tr) return;
  e.preventDefault(); e.stopPropagation();
  ktToggleDetail(tr.getAttribute("data-kt-row"));
},true);
document.addEventListener("keydown",function(e){
  if(e.key!=="Enter"&&e.key!==" ") return;
  var tr=e.target.closest?e.target.closest("tr[data-kt-row]"):null;
  if(!tr||e.target!==tr) return;
  e.preventDefault();
  ktToggleDetail(tr.getAttribute("data-kt-row"));
},true);
/* ===== KIẾN TRÚC DỮ LIỆU POS (June chốt 11:16 18/12/2026) =====
   Chỉ Ship vận hành song song POS. Kho kéo POS một lần đầu kỳ
   làm mốc rồi tự quản lí riêng, chỉ cập nhật sản phẩm mới.
   Shopee chốt cập nhật POS cuối ngày 23:30 (đơn thành công,
   COD, phí vận chuyển, hủy/hoàn) rồi lưu trữ. Còn lại vận
   hành nội bộ, đối soát độc lập với POS theo kỳ — không vẽ
   kéo POS liên tục cho Kho/Sale/HCNS/Kế toán. Chỉ demo. */
function dataArchHTML(){
  var rows=[
    ["Ship","Vận đơn điều phối trên hồ đơn Ship",
     "Song song POS trong ngày","green",
     "Đơn Chờ chuyển hàng, giữ đơn, partner, kết quả giao và COD ghi theo key của từng ship",
     "Vận đơn/Thu ngân đối soát trong ngày; POS lỗi ghi Chờ ghi POS, POS hồi ghi bù, không ghi trùng"],
    ["Kho","Tự quản lí sau mốc đầu kỳ",
     "Kéo POS 1 lần đầu kỳ + sản phẩm mới","orange",
     "Mốc tồn và danh mục đầu kỳ; sau đó nhập/xuất/kiểm/chế biến/cân tự quản lí, chỉ cập nhật khi có sản phẩm mới",
     "Kế toán đối soát độc lập theo kỳ, lệch cần giải trình; không kéo tồn POS liên tục"],
    ["Shopee","Kênh sàn riêng",
     "Chốt cập nhật POS 23:30","amber",
     "Cuối ngày cập nhật POS: đơn thành công, COD, phí vận chuyển, hủy/hoàn; cập nhật xong lưu trữ đợt",
     "Thu ngân/Kế toán đối soát tiền sàn theo đợt; trong ngày vận hành nội bộ"],
    ["Còn lại","Sale · HCNS · Kế toán · Thu ngân · MKT Ads · Quản trị & Tối ưu",
     "Nội bộ · độc lập POS","blue",
     "Báo cáo/KPI Sale, lịch/chấm công/lương, tiền và kiểm soát kho, lead quảng cáo đều ghi nhận nội bộ",
     "Đối soát độc lập với POS theo kỳ; số lệch quay về đúng bộ phận giữ số, không tự sửa cho khớp"]
  ].map(function(r){
    return '<tr data-search="'+esc(r[0]+" "+r[2]+" "+r[4])+'">'
      +dtNameCell("Bộ phận",r[0],r[1])
      +dtCell("Nhịp với POS",pill(r[2],r[3]),"dt-left dt-wrap")
      +dtCell("Dữ liệu đi",esc(r[4]),"dt-left dt-wrap")
      +dtCell("Đối soát",esc(r[5]),"dt-left dt-wrap")+'</tr>';
  }).join("");
  return dtPanel("route","green","Kiến trúc dữ liệu POS",
    pill("4 nhịp · không kéo POS liên tục","green"),
    dtTable("Bảng kiến trúc dữ liệu POS theo bộ phận",
      [["Bộ phận","dt-left"],["Nhịp với POS","dt-left"],
       ["Dữ liệu đi","dt-left"],["Đối soát","dt-left"]],rows));
}
function dataArchNote(icon,tone,title,txt){
  return '<div class="panel"><div class="panel-head"><span class="chip '+tone+'">'
    +ic(icon)+'</span><h3>'+esc(title)+'</h3></div>'
    +'<p class="report-note" style="margin:0">'+esc(txt)+'</p></div>';
}
/* Cổng POS trong Cài đặt + Dữ liệu hệ thống: đúng 4 nhịp */
(state.connections||[]).forEach(function(c){
  if(c.id==="pos"){
    c.dept="Ship song song · Shopee 23:30 · Kho đầu kỳ/sản phẩm mới";
    c.note="Chỉ Ship vận hành song song POS; Shopee chốt 23:30 rồi lưu trữ; "
      +"Kho mốc đầu kỳ + sản phẩm mới; còn lại đối soát nội bộ độc lập POS";
    c.lastKind="kiểm tra";
  }
  if(c.id==="sheets")
    c.note="Lưu trữ đợt Shopee sau chốt 23:30 · bản chụp báo cáo · nhật ký khẩn cấp";
  if(c.id==="neon-kho")
    c.note="Dữ liệu Kho tự quản lí sau mốc đầu kỳ · chỉ cập nhật sản phẩm mới từ POS";
  if(c.id==="neon-sale")
    c.note="Dữ liệu Sale nội bộ, độc lập POS · báo cáo, KPI, lịch Sale";
  if(c.id==="neon-nhanvien")
    c.note="Dữ liệu nhân viên nội bộ, độc lập POS · nhân sự, chấm công, phân quyền";
});
(state.qtConnections||[]).forEach(function(c){
  if(c.id==="cn-pos"){
    c.use="Ship song song POS · Shopee chốt 23:30 · Kho mốc đầu kỳ + sản phẩm mới";
    c.todo="Giữ đúng 4 nhịp, không kéo POS liên tục cho Kho/Sale/HCNS/Kế toán";
  }
  if(c.id==="cn-db-kho") c.use="Kho tự quản lí sau mốc đầu kỳ · phiếu nhập xuất, cân, chế biến";
  if(c.id==="cn-db-sale") c.use="Sale nội bộ độc lập POS · báo cáo, KPI, lịch";
  if(c.id==="cn-db-nv") c.use="Nhân viên nội bộ độc lập POS · nhân sự, PIN, lịch, chấm công";
});
if(typeof DATA_CALLS!=="undefined") DATA_CALLS.forEach(function(x){
  if(x[0]==="POS Pancake"){
    x[1]="Ship song song trong ngày · Shopee chốt 23:30 · Kho mốc đầu kỳ/sản phẩm mới";
    x[4]="Hồ đơn Ship trong ngày; Shopee/Kho không kéo liên tục";
  }
  if(x[0]==="Neon · Kho") x[1]="Kho tự quản lí sau mốc đầu kỳ · phiếu kho, tồn, cân hàng";
  if(x[0]==="Neon · Sale") x[1]="Sale nội bộ độc lập POS · báo cáo, KPI, lịch Sale";
  if(x[0]==="Neon · Nhân viên") x[1]="Nhân viên nội bộ độc lập POS · nhân sự, chấm công, phân quyền";
  if(x[0]==="Google Sheets"){ x[1]="Lưu trữ Shopee sau 23:30, bản chụp báo cáo, nhật ký";
    x[4]="Lưu trữ theo đợt, không kéo POS liên tục"; }
});
if(typeof DATA_SHEETS!=="undefined") DATA_SHEETS.forEach(function(x){
  if(x[0]==="Danh mục sản phẩm"){
    x[0]="Sản phẩm mới cho Kho";
    x[1]="Chỉ cập nhật khi có sản phẩm mới; tồn Kho tự quản lí sau mốc đầu kỳ";
  }
});
if(S["admin:du-lieu-ket-noi"])
  S["admin:du-lieu-ket-noi"].sub="Ship song song POS · Kho mốc đầu kỳ · Shopee chốt 23:30 · còn lại đối soát nội bộ độc lập";
if(S["quantri:app-du-lieu-ket-noi"])
  S["quantri:app-du-lieu-ket-noi"].sub="Kiến trúc dữ liệu POS 4 nhịp, dữ liệu từng bộ phận, Sheets lưu trữ và Drive ảnh";
if(S["shopee:tong-quan-shopee"])
  S["shopee:tong-quan-shopee"].sub="Đơn sàn, Kho đóng, đối tác sàn giao · chốt cập nhật POS 23:30 rồi lưu trữ · dữ liệu demo 15/12/2026";
if(S["shopee:don-shopee"])
  S["shopee:don-shopee"].sub="Đơn sàn → Kho đóng → đối tác sàn giao · cuối ngày 23:30 cập nhật POS rồi lưu trữ";
Object.keys(S).forEach(function(k){
  if(/:luong-kin-van-hanh$/.test(k))
    S[k].sub="4 nguồn Shopee/Online/Cửa hàng/Sỉ · luồng 2 chiều khi khách hoàn/hủy · chỉ Ship song song POS · Kho mốc đầu kỳ · Shopee chốt 23:30 · còn lại đối soát nội bộ độc lập";
});
if(typeof ADMIN_FUNC_DESC!=="undefined")
  ADMIN_FUNC_DESC["du-lieu-ket-noi"]="Kiến trúc POS 4 nhịp, lượt gọi, hạn mức và điểm tốn truyền";
/* Luồng kín: sửa từng bàn giao đúng nhịp dữ liệu */
if(typeof OPS_FLOW!=="undefined") OPS_FLOW.forEach(function(f){
  if(f.id==="nguon"){
    f.route="Shopee · Online (Facebook/Zalo/TikTok) · Cửa hàng · Sỉ → vận hành nội bộ · chỉ Ship song song POS";
    f.cond="Đơn gắn đúng nguồn ngay từ đầu: Shopee theo trạng thái sàn, Online theo nền tảng Facebook/Zalo/TikTok, Cửa hàng mua tại quầy. "
      +"Dữ liệu vận hành ghi nhận nội bộ; chỉ Ship đi song song POS trong ngày, Kho lấy mốc đầu kỳ, Shopee chốt 23:30, còn lại đối soát độc lập POS theo kỳ.";
    f.due="Đơn vào xử lí trong ca; Shopee chốt cập nhật POS 23:30 rồi lưu trữ, các bộ phận còn lại đối soát nội bộ theo kỳ.";
    f.control="Hôm nay Shopee 32 đơn · Online 110 đơn · Cửa hàng 18 đơn. Báo cáo doanh thu tách từng luồng, từng nền tảng; số đối soát độc lập với POS, lệch ghi rõ bộ phận giữ số.";
  }
  if(f.id==="sale-xac-nhan")
    f.control="Sale chỉ ghi input dữ liệu độc lập, không kết nối POS: báo cáo ngày 5 trường, KPI tự tính theo thông số, quản lí nắm thông tin từng người.";
  if(f.id==="sale-kho"){
    f.owner="Quản lí Kho nhận/in đơn và điều phối trong Kho · 1 người nhặt hàng · 1 người đóng gói. "
      +"Kho tự quản lí tồn và phiếu sau mốc đầu kỳ, chỉ cập nhật sản phẩm mới từ POS.";
    f.control="Đơn chờ Kho, đang đóng và quá hạn đóng theo dữ liệu nội bộ; không kéo đơn/tồn POS liên tục cho Kho.";
  }
  if(f.id==="kho-cho-chuyen")
    f.control="Số đơn CHỜ CHUYỂN HÀNG chưa gán ship là số Vận đơn cần xử lí. Từ điểm này hồ đơn đi theo nhịp Ship song song POS.";
  if(f.id==="shopee-giao"){
    f.cond="Đơn Shopee đóng tại Kho như đơn thường, đóng xong bàn giao đối tác của sàn lấy giao, không gán ship nhà. "
      +"Trong ngày vận hành nội bộ; cuối ngày 23:30 cập nhật POS đơn thành công, COD, phí vận chuyển, hủy/hoàn rồi lưu trữ đợt.";
    f.due="Đóng trước hạn của sàn từng đơn; 23:30 chốt cập nhật POS và lưu trữ; hoàn/hủy kiểm hàng ngay khi hàng về.";
    f.control="Đơn thành công, COD, phí vận chuyển, hủy/hoàn của đợt 23:30 khớp số lưu trữ; tiền sàn đối soát ở Thu ngân/Kế toán.";
  }
  if(f.id==="vandon-dieu-phoi")
    f.cond="Đơn đã CHỜ CHUYỂN HÀNG, gói và bill sẵn sàng mới gán ship. Vận đơn điều phối trên hồ đơn Ship song song POS, không tự kéo POS liên tục. "
      +"Book đối tác ghi chi phí thật partner_fee, tách khỏi phí Sale báo khách.";
  if(f.id==="ship-nhan"){
    f.title="Ship nhận đơn · song song POS";
    f.route="Bộ phận duy nhất vận hành song song POS · quét trực tiếp hoặc Giữ đơn kèm ảnh bằng chứng";
    f.cond="Ship là bộ phận duy nhất vận hành song song POS trong ngày. Quét trực tiếp đơn CHỜ CHUYỂN HÀNG hiện nút kết quả ngay, không cần ảnh. "
      +"Bấm Giữ đơn cần chụp ảnh bằng chứng lưu vào Ảnh bill gắn mã đơn mới hiện nút, khi giữ đơn ảnh vẫn đi kèm như thường.";
  }
  if(f.id==="ship-giao")
    f.cond="Ship giao đúng khách, thu COD theo bill nếu có, xác nhận kết quả trên app và ghi song song POS bằng key của chính ship. Ship không xác nhận trên POS web.";
  if(f.id==="ke-toan-kiem-soat")
    f.cond="Kế toán chỉ kiểm soát nội bộ đúng 4 phần, độc lập và báo cáo thẳng Giám đốc: đối soát thu ngân, trả phí ship cho ship nhà, "
      +"đối soát tiền hằng ngày, kiểm soát nhập xuất kho. Kế toán không kéo POS liên tục, đối soát độc lập với POS theo kỳ.";
  if(f.id==="kho-ke-toan"){
    f.cond="Kho kéo POS một lần đầu kỳ làm mốc tồn/danh mục rồi tự quản lí riêng, chỉ cập nhật sản phẩm mới. "
      +"Nhập nhiều dòng, ĐVT tùy chỉnh, hàng tươi sống cân kg thực tế trừ bì. Trong lúc quét/kiểm không trừ kho; chính Kho chốt phiên đối soát hệ thống mới tạo phiếu xuất trừ kho.";
    f.control="Tồn thực tế lệch tồn sổ từng mặt hàng; Kế toán đối soát độc lập theo kỳ, không kéo tồn POS liên tục. Dòng không khớp sản phẩm kho vào hàng chờ xử lí, không trừ kho.";
  }
  if(f.id==="hcns")
    f.cond="Mọi bộ phận đăng kí lịch từng ngày Offline/Online/Parttime/Nghỉ và chấm Vào/Ra ở phần Chung. "
      +"HCNS giám sát giờ làm tính lương, hình thức mặc định, nghỉ phép, hợp đồng, lương thưởng phạt. Dữ liệu HCNS nội bộ, độc lập POS.";
  if(f.id==="quantri")
    f.cond="Theo dõi luồng có khép không, điểm nghẽn ở đâu, vấn đề hệ thống mức nào và cải tiến gì tiếp theo. "
      +"Giữ đúng kiến trúc dữ liệu: chỉ Ship song song POS, Kho mốc đầu kỳ + sản phẩm mới, Shopee chốt 23:30, còn lại đối soát nội bộ độc lập. "
      +"Không thay bộ phận giữ đơn, tiền hay người.";
});
/* Gắn bảng kiến trúc vào đúng các màn luồng/dữ liệu */
var archOrigDataConn=CUSTOM.dataConn;
if(archOrigDataConn) CUSTOM.dataConn=function(sc){
  return dataArchHTML()+archOrigDataConn(sc);
};
var archOrigAppConn=CUSTOM.appConn;
if(archOrigAppConn) CUSTOM.appConn=function(sc){
  return dataArchHTML()+archOrigAppConn(sc);
};
var archOrigQtConn=CUSTOM.qtConnections;
if(archOrigQtConn) CUSTOM.qtConnections=function(sc){
  return dataArchHTML()+archOrigQtConn(sc);
};
var archOrigLkHome=CUSTOM.lkHome;
if(archOrigLkHome) CUSTOM.lkHome=function(sc){
  return dataArchHTML()+archOrigLkHome(sc)
    .replace("4 nguồn vào POS","4 nguồn · vận hành nội bộ");
};
var archShopeeNote=function(){
  return dataArchNote("clock","amber","Chốt Shopee 23:30",
    "Cuối ngày 23:30 cập nhật POS: đơn thành công, COD, phí vận chuyển, hủy/hoàn; "
    +"cập nhật xong lưu trữ đợt. Trong ngày Shopee và Kho vận hành nội bộ, không kéo POS liên tục.");
};
["spHome","spRecon"].forEach(function(k){
  var orig=CUSTOM[k];
  if(orig) CUSTOM[k]=function(sc){ return archShopeeNote()+orig(sc); };
});
var archKhoNote=function(){
  return dataArchNote("box","orange","Kho tự quản lí sau mốc đầu kỳ",
    "Kho kéo POS một lần đầu kỳ làm mốc tồn/danh mục rồi tự quản lí riêng, chỉ cập nhật sản phẩm mới. "
    +"Kế toán đối soát độc lập theo kỳ, lệch cần giải trình; không kéo tồn POS liên tục.");
};
["adminKho","ktKhoControl"].forEach(function(k){
  var orig=CUSTOM[k];
  if(orig) CUSTOM[k]=function(sc){ return archKhoNote()+orig(sc); };
});

/* ===== PHIẾU CÂN: THẺ TÁCH RÕ + HỦY LẤY (June 11:19 18/12/2026) =====
   Mỗi phiếu một thẻ riêng, đầu thẻ nhuộm màu theo trạng thái,
   từng dòng là ô riêng. Sale hủy lấy được mọi dòng chưa xác
   nhận lấy (chờ cân/đã cân xong/hết hàng/đã đặt hàng), bắt
   buộc lý do, Kho nhận thông báo; dòng đã xác nhận lấy đã trừ
   kho nên không hủy lấy được. Nút nhỏ đúng trạng thái từng
   dòng. Chỉ demo. */
weighLineStatus=function(l){
  return {cho:["Chờ cân","amber"],"da-can":["Đã cân xong","green"],het:["Hết hàng","red"],
    "da-dat":["Đã mua","green"],"da-dat-hang":["Đã đặt hàng","blue"],"da-lay":["Đã xác nhận lấy","grey"],
    "huy-lay":["Hủy","grey"]}[l.st]||[l.st,"grey"];
};
updateWeighStatus=function(t){
  var sts=t.lines.map(function(l){return l.st;});
  var active=sts.filter(function(s){return s!=="huy-lay";});
  /* June 29/12/2026: nhãn tiến độ mua x/y — khách lấy 1 phần
     hiện "Đã mua 1/3 · còn 2 dòng"; còn dòng chờ vẫn ưu tiên
     Chờ cân/Chờ xác nhận kèm tiến độ mua. */
  var bought=sts.filter(function(s){return s==="da-dat";}).length;
  var total=sts.length;
  var progress=bought>0
    ?"Đã mua "+bought+"/"+total
      +(bought<total?" · còn "+(total-bought)+" dòng":""):"";
  var openCho=active.some(function(s){
    return s==="cho"||s==="het"||s==="da-dat-hang";});
  var openConfirm=active.some(function(s){
    return s==="da-can"||s==="cho-xac-nhan";});
  if(!active.length) t.status="Hủy";
  else if(openCho)
    t.status=bought>0?"Chờ cân · "+progress
      :active.indexOf("cho")>=0?"Chờ cân"
      :active.indexOf("het")>=0?"Hết hàng":"Đã đặt hàng";
  else if(openConfirm)
    t.status=bought>0?"Chờ xác nhận · "+progress:"Đã cân xong";
  else if(bought>0) t.status=progress;
  else t.status="Đã cân xong";
  t.prod=!t.lines.length?"":t.lines.length===1?t.lines[0].prod:t.lines[0].prod+" +"+(t.lines.length-1)+" sản phẩm";
  var weighed=t.lines.filter(function(l){return l.kg&&l.st!=="huy-lay";});
  t.kg=weighed.length?fmtKg(weighed.reduce(function(s,l){
    return s+Number(String(l.kg).replace(",","."));},0)):"";
  var lastKho=t.lines.filter(function(l){return l.khoBy;}).slice(-1)[0];
  t.khoBy=lastKho?lastKho.khoBy:"";
  return t;
};
function weighTicketTone(t){
  var s=String(t.status||"");
  return s==="Đã cân xong"||s.indexOf("Đã mua")===0?"green"
    :s==="Hết hàng"?"red":s==="Đã đặt hàng"?"blue"
    :(s==="Hủy"||s==="Đã hủy lấy")?"grey":"amber";
}
function weighTicketClass(t){
  var sts=t.lines.map(function(l){return l.st;});
  if(sts.every(function(s){return s==="huy-lay";})) return "st-huy-lay";
  if(sts.every(function(s){return s==="da-lay"||s==="huy-lay";})) return "st-da-lay";
  if(t.status==="Đã cân xong") return "st-da-can";
  if(t.status==="Hết hàng") return "st-het";
  if(t.status==="Đã đặt hàng"
    ||String(t.status||"").indexOf("Đã mua")===0) return "st-da-dat";
  if(t.status==="Hủy"||t.status==="Đã hủy lấy") return "st-huy-lay";
  return "st-cho";
}
function weighSortForSale(list){
  function rank(t){
    var sts=t.lines.map(function(l){return l.st;});
    if(sts.indexOf("da-can")>=0) return 0;   /* chờ Sale xác nhận lấy */
    if(sts.indexOf("cho")>=0) return 1;      /* chờ Kho cân */
    if(sts.indexOf("het")>=0||sts.indexOf("da-dat-hang")>=0) return 2;
    return 3;                                 /* đã lấy / đã hủy lấy */
  }
  return list.slice().sort(function(a,b){
    var d=rank(a)-rank(b);
    return d||((a.createdMin||0)-(b.createdMin||0));
  });
}
function weighLineActsHTML(t,l,i,mine){
  if(!mine) return "";
  var acts=[];
  if(l.st==="da-can"||l.st==="cho-xac-nhan"){
    acts.push(["Xác nhận lấy","form:weigh-take",t.id+"|"+i,"primary","check"]);
    acts.push(["Hủy lấy","weigh-cancel-take",t.id+"|"+i,"danger-tinted","x"]);
    acts.push(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"]);
    if(l.recall<2) acts.push(["Gọi lại cân","weigh-recall",t.id+"|"+i,"gray","refresh"]);
  }else if(l.st==="cho"){
    acts.push(["Hủy lấy","weigh-cancel-take",t.id+"|"+i,"danger-tinted","x"]);
  }else if(l.st==="het"){
    acts.push(["Đã đặt hàng","weigh-ordered",t.id+"|"+i,"primary","in"]);
    acts.push(["Hủy lấy","weigh-cancel-take",t.id+"|"+i,"danger-tinted","x"]);
    if(l.recall<2) acts.push(["Gọi lại cân","weigh-recall",t.id+"|"+i,"gray","refresh"]);
  }else if(l.st==="da-dat"||l.st==="da-dat-hang"||l.st==="huy-lay"){
    /* June 20/12/2026: Đã đặt hàng và Hủy không còn nút thao tác. */
    return "";
  }
  if(!acts.length) return "";
  return '<div class="weigh-tline-acts">'
    +acts.map(function(a){return actBtn(a,true);}).join("")+'</div>';
}
function weighTicketCardHTML(t,mine){
  updateWeighStatus(t);
  var lines=t.lines.map(function(l,i){
    var st=weighLineStatus(l);
    var meta=[];
    if(l.note) meta.push("Ghi chú: "+l.note);
    if(l.khoBy) meta.push("Kho: "+l.khoBy);
    if(l.order) meta.push("Đơn "+l.order);
    if(l.takenBy) meta.push("Lấy bởi "+l.takenBy);
    if(l.hetReason&&l.st==="het") meta.push(l.hetReason);
    if(l.cancelReason) meta.push("Lý do hủy: "+l.cancelReason
      +(l.cancelledBy?" · "+l.cancelledBy:""));
    if(l.recall) meta.push("Đã gọi lại cân "+l.recall+"/2 lần");
    return '<div class="weigh-tline st-'+esc(l.st)+'" data-key="line-'+esc(l.id||l.prod)+'">'
      +'<div class="weigh-tline-top"><b>'+esc(l.prod)+'</b>'
      +(l.kg?'<span class="weigh-tline-kg">'+esc(l.kg)+' <small>kg</small></span>':"")
      +'</div>'
      +'<div class="weigh-tline-meta">'+pill(st[0],st[1])
      +(meta.length?' '+esc(meta.join(" · ")):"")+'</div>'
      +weighLineActsHTML(t,l,i,mine)
      +'</div>';
  }).join("");
  return '<article data-key="ticket-'+esc(t.id)+'" class="weigh-ticket '+weighTicketClass(t)
    +'" data-search="'+esc(t.id+" "+t.sale+" "
      +t.lines.map(function(l){return l.prod;}).join(" ")+" "+t.status)+'">'
    +'<div class="weigh-ticket-head"><div><h4>'+esc(t.id)+' · '+esc(t.prod)+'</h4>'
    +'<div class="weigh-ticket-meta">Sale '+esc(t.sale)+' · tạo lúc '+esc(t.created||"")
    +(t.wait&&t.status==="Chờ cân"?' · '+esc(t.wait):"")
    +' · '+t.lines.length+' dòng</div></div>'
    +pill(t.status,weighTicketTone(t))+'</div>'
    +'<div class="weigh-ticket-lines">'+lines+'</div></article>';
}
function weighLegendHTML(){
  return '<div class="weigh-status-legend">'
    +pill("Đã cân xong · chờ xác nhận lấy","green")
    +pill("Chờ cân","amber")+pill("Hết hàng","red")
    +pill("Đã đặt hàng","blue")+pill("Đã xác nhận lấy","grey")
    +pill("Đã hủy lấy","grey")+'</div>';
}
CUSTOM.saleWeigh=function(){if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon(true);
  var h='<div class="panel"><div class="panel-head"><span class="chip green">'
    +ic("scale")+'</span><h3>Tạo phiếu cân mới</h3></div>'
    +'<div id="weighLines">'
    +weighLineHTML("Cua thịt Y8","Cân đúng con lớn")
    +weighLineHTML("Bào ngư sống","Đếm đủ con")
    +'</div><div class="row-actions weigh-form-actions">'
    +actBtn(["Thêm dòng","add-weigh-line","","gray","plus"],true)
    +actBtn(["Gửi phiếu cân","submit-weigh","","primary","check"],true)
    +'</div></div>';
  var mine=weighSortForSale(state.weighTickets.filter(function(t){
    return t.sale===MY_SALE;}));
  var team=weighSortForSale(state.weighTickets.filter(function(t){
    return t.sale!==MY_SALE;}));
  var waitTake=mine.filter(function(t){
    return t.lines.some(function(l){return l.st==="da-can";});}).length;
  h+='<div class="panel"><div class="panel-head"><span class="chip orange">'
    +ic("list")+'</span><h3>Phiếu cân của tôi ('+mine.length+')</h3>'
    +(waitTake?pill(waitTake+" phiếu chờ xác nhận lấy","green"):"")
    +'</div>'+weighLegendHTML()
    +(mine.length?'<div class="weigh-ticket-grid">'
        +mine.map(function(t){return weighTicketCardHTML(t,true);}).join("")+'</div>'
      :'<div class="empty"><b>Chưa có phiếu cân nào</b>'
        +'<p>Tạo phiếu cân phía trên để Kho cân hàng.</p></div>')
    +'</div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip blue">'
    +ic("users")+'</span><h3>Phiếu cân Sale ('+team.length+')</h3>'
    +pill("Chỉ xem","grey")+'</div>'
    +'<div class="weigh-ticket-grid">'
    +team.map(function(t){return weighTicketCardHTML(t,false);}).join("")
    +'</div></div>';
  return h;
};
/* Kho: cùng thẻ tách rõ, nút đúng trạng thái, thấy dòng hủy lấy */
CUSTOM.khoWeigh=function(){
  var list=weighSortForSale(state.weighTickets);
  var h=weighLegendHTML()+'<div class="weigh-ticket-grid" data-paged data-filter="all">';
  list.forEach(function(t){
    updateWeighStatus(t);
    var pend=pendingWeighLines(t);
    var het=t.lines.filter(function(l){return l.st==="het"||l.st==="da-dat-hang";});
    var doneLines=t.lines.filter(function(l){
      return l.st==="da-can"||l.st==="da-lay";});
    var acts="";
    if(pend.length)
      acts=actBtn(["Cân + chụp ảnh","form:weigh-do",t.id,"primary","camera"],true)
        +actBtn(["Báo hết hàng","weigh-out",t.id,"danger-tinted","alert"],true);
    else if(het.length)
      acts=actBtn(["Đã có hàng","weigh-restock",t.id,"primary","check"],true)
        +(doneLines.length?actBtn(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"],true):"");
    else if(doneLines.length)
      acts=actBtn(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"],true);
    var card=weighTicketCardHTML(t,false);
    if(acts) card=card.replace(/<\/article>$/,
      '<div class="weigh-ticket-lines" style="padding-top:0">'
      +'<div class="weigh-tline-acts" style="margin-top:0">'+acts
      +'</div></div></article>');
    h+=card;
  });
  return h+'<div class="empty" data-empty hidden><b>Chưa có phiếu cân nào</b>'
    +'<p>Phiếu cân Sale tạo sẽ hiện tại đây.</p></div></div>';
};
/* Hủy lấy: lý do đi kèm, giữ vết, báo Kho, không trừ kho */
var weighOrigHandleAct=handleAct;
handleAct=function(kind,arg,label,el){
  if(kind==="weigh-cancel-take"){
    var p=String(arg||"").split("|"), t=weighTicket(p[0]),
        l=t?t.lines[Number(p[1])]:null;
    if(!t||!l) return;
    if(t.sale!==MY_SALE){
      toast("err","Chỉ Sale tạo phiếu mới hủy lấy được phiếu "+t.id); return;
    }
    if(l.st==="da-lay"){
      toast("err","Dòng "+l.prod+" đã xác nhận lấy và trừ kho, không hủy lấy được"); return;
    }
    if(l.st==="huy-lay"){
      toast("err","Dòng "+l.prod+" đã hủy lấy rồi"); return;
    }
    var body=fieldHTML(["reason","Lý do hủy lấy (cần nhập)","textarea","",
      "Ví dụ: khách đổi món, không lấy dòng này nữa",1]);
    openModal("Hủy lấy · "+l.prod+" · phiếu "+t.id,
      (l.kg?"Đã cân "+l.kg+" kg · ":"")+"Hủy lấy giữ vết để đối soát, "
      +"Kho nhận thông báo ngay, dòng này không trừ kho.",
      body,"Hủy lấy",function(){
        var v=readForm([["reason","Lý do","textarea","","",1]]);
        if(!v){ toast("err","Chưa nhập lý do hủy lấy"); return; }
        l.st="huy-lay"; l.cancelReason=v.reason; l.cancelledBy=MY_SALE;
        updateWeighStatus(t); closeModal();
        pushNotif("kho","he-thong",
          MY_SALE+" hủy lấy "+l.prod+" phiếu "+t.id,
          "Lý do: "+v.reason+" · Kho không cần cân/giữ dòng này nữa");
        pushActivity(MY_SALE,"Hủy lấy hàng cân phiếu "+t.id,
          l.prod+(l.kg?" "+l.kg+" kg":"")+" · lý do: "+v.reason);
        toast("ok",MY_SALE+" đã hủy lấy "+l.prod+" phiếu "+t.id+" · đã báo Kho");
        renderPreservingScroll();
      });
    return;
  }
  return weighOrigHandleAct(kind,arg,label,el);
};


/* ============================================================
   THIẾT KẾ LẠI THEO VIỆC TỪNG BỘ PHẬN (June lệnh 11:22
   18/12/2026). Kiến trúc dữ liệu: Ship song song POS, Kho
   độc lập sau mốc đầu kỳ, Shopee chốt POS 23:30, còn lại
   nội bộ đối soát POS theo kỳ. Màn chính mỗi bộ phận
   (11:53 bỏ dải chip nhịp dữ liệu): 5 số chính, VIỆC CẦN LÀM NGAY
   (hàng việc thật, nút thao tác 1 bước tới đúng màn),
   BÀN GIAO NHẬN/GỬI, NGOẠI LỆ QUAY VỀ, BÁO CÁO.
   Chung tách riêng không trùng (đã gỡ trùng ở lớp trước),
   chi tiết mở ngay dưới dòng, tiêu đề IN HOA, bỏ chữ mô tả
   nhỏ, nút nhỏ, sáng; PC tùy chỉnh, Mobile tự theo.
   Chỉ demo, không đổi dữ liệu thật.
   ============================================================ */
/* June chốt 11:53 18/12/2026: bỏ hẳn dải chip nhịp dữ liệu
   ở Tổng quan Sale và mọi bộ phận (kể cả Admin/Giám đốc,
   banner Shopee/Kho) — màn chính mở thẳng 5 số chính rồi
   VIỆC CẦN LÀM NGAY. Không dựng lại dải này. */
/* Hàng việc thật theo bộ phận: [ưu tiên, việc, số, nút, màn] */
function workQueue(dept){
  var rows=[];
  function add(p,t,v,btn,go){ if(v!==null&&v!==false)
    rows.push([p,t,v,btn,go]); }
  if(dept==="sale"){
    var mine=(state.weighTickets||[]).filter(function(t){
      return t.sale===MY_SALE; });
    var waitTake=mine.filter(function(t){ return t.lines.some(
      function(l){ return l.st==="da-can"; }); }).length;
    var het=mine.filter(function(t){ return t.lines.some(
      function(l){ return l.st==="het"||l.st==="da-dat-hang"; }); }).length;
    add(1,"Nhập báo cáo ngày","3/9 Sale chưa nộp",
      "Nhập báo cáo","bao-cao-ngay");
    if(waitTake) add(1,"Phiếu cân đã cân xong, xác nhận lấy hoặc hủy lấy",
      waitTake+" phiếu","Mở phiếu cân","phieu-can");
    if(het) add(2,"Phiếu cân hết hàng, báo khách đổi dòng",
      het+" phiếu","Mở phiếu cân","phieu-can");
    add(2,"Nhắc Sale chưa nộp báo cáo","3/9 Sale","Báo cáo ngày",
      "bao-cao-ngay");
    add(3,"Chương trình Sale gửi khách","","Mở chương trình","chuong-trinh");
  }else if(dept==="kho"){
    var cho=(state.weighTickets||[]).filter(function(t){
      return t.lines.some(function(l){ return l.st==="cho"; }); });
    if(cho.length) add(1,"Phiếu chờ cân: cân + chụp ảnh",
      cho.length+" phiếu · "+cho.map(function(t){ return t.id; })
        .join(", "),"Cân ngay","phieu-can");
    add(1,"Đơn ĐÃ XÁC NHẬN chờ đóng, in 1 bill duy nhất",
      SNAP.xacNhan+" đơn · "+fmtMoney(SNAP.xacNhanSum),
      "Đóng hàng","trang-chu");
    add(2,"Đề xuất nhập chờ duyệt",
      deptWaitSuggest()+" đề xuất","Mở đề xuất","de-xuat-nhap");
    add(2,"Tôm sú hết hàng","Đề xuất nhập ngay","Đề xuất nhập",
      "de-xuat-nhap");
    add(2,"Cua thịt Y8 lệch tồn","−0,5 kg","Kiểm kho","kiem-kho");
    add(3,"Nhập hàng nhiều dòng, cân kg trừ bì","","Nhập hàng",
      "nhap-hang");
  }else if(dept==="vandon"){
    var st81=(typeof orderStats==="function")?orderStats():{};
    var un=st81.assignableCho||0;
    var choShip=st81.commonCho||0;
    add(1,"Đơn CHỜ CHUYỂN HÀNG chưa gán ship",un+" đơn",
      "Điều phối","dieu-phoi");
    add(1,"Hồ đơn chờ chuyển hàng",choShip+" đơn","Điều phối",
      "dieu-phoi");
    add(2,"Đơn ĐÃ GỬI HÀNG chưa có kết quả",SNAP.daGui+" đơn",
      "Giám sát ship","giam-sat-ship");
    add(2,"COD chưa thu, hạn 22:00",
      fmtMoney(SNAP.codDeliveredUnpaid),"Đối soát COD","doi-soat-cod");
  }else if(dept==="shopee"){
    add(1,"Đơn Shopee chờ Kho đóng, theo hạn sàn","6 đơn",
      "Đơn Shopee","don-shopee");
    add(2,"Hoàn / hủy chờ xử lí, hàng về Kho kiểm lại","3 đơn",
      "Hoàn / hủy","hoan-huy-san");
    add(2,"Tiền sàn lệch chờ đối soát",fmtMoney(185000),
      "Đối soát sàn","doi-soat-san");
    add(3,"Chốt 23:30: thành công · COD · phí · hủy/hoàn",
      "23:30","Đối soát sàn","doi-soat-san");
  }else if(dept==="mkt"){
    add(1,"Lead chưa liên hệ, Sale liên hệ trong ca","24 lead",
      "Lead bàn giao","lead-ban-giao");
    add(2,"Ngân sách quảng cáo sắp chạm trần",
      fmtMoney(4100000)+" / "+fmtMoney(4500000),
      "Chi phí","chi-phi-quang-cao");
    add(3,"Chiến dịch đang chạy","","Chiến dịch","chien-dich");
  }else if(dept==="hcns"){
    add(1,"Nghỉ phép chờ duyệt",deptWaitLeave()+" đơn",
      "Duyệt nghỉ","nghi-phep");
    add(2,"Chưa vào ca hôm nay","2 Sale","Giám sát tính lương",
      "cham-cong");
    add(2,"Hợp đồng sắp hết hạn","Hoàng Thị Quỳnh · 31/12/2026",
      "Hợp đồng","hop-dong");
    add(3,"Tài khoản chưa đặt PIN","1 tài khoản","Nhân sự","nhan-su");
  }else if(dept==="ketoan"){
    add(1,"Đối soát thu ngân: COD còn thiếu",fmtMoney(2960000),
      "Đối soát","doi-soat-thu-ngan");
    add(2,"Trả phí ship nhà, ngày hôm sau",fmtMoney(2160000),
      "Trả phí","tra-phi-ship-nha");
    add(2,"Đối soát tiền hằng ngày chưa chốt","Chưa chốt",
      "Chốt tiền","doi-soat-tien-hang-ngay");
    add(2,"Kiểm soát nhập xuất kho: lệch tồn","1 mặt hàng",
      "Kiểm soát kho","kiem-soat-nhap-xuat-kho");
  }else if(dept==="thungan"){
    add(1,"Ship thiếu COD, nhắc nộp đủ trước 22:00",
      fmtMoney(2960000),"COD ship nộp","cod-ship-nop");
    add(2,"Phí book-app còn trả tại quầy",fmtMoney(360500),
      "Phí tại quầy","phi-ship-quay");
    add(2,"Đối soát cuối ngày chưa chốt","Chưa chốt",
      "Chốt ca","doi-soat-cuoi-ngay");
    add(3,"Tiền mặt · chuyển khoản đối chiếu sao kê","",
      "Đối chiếu","tien-mat-chuyen-khoan");
  }else if(dept==="quantri"){
    add(1,"Điểm nghẽn luồng kín: đơn MỚI tồn ở Sale",
      SNAP.moi+" đơn","Điểm nghẽn","luong-kin-diem-nghen");
    add(1,"Vấn đề hệ thống mức cao","2 việc","Vấn đề",
      "van-de-he-thong");
    add(2,"Kết nối lỗi cần xử lí",
      (state.connections||[]).filter(function(c){
        return c.status==="error"; }).length+" cổng",
      "App & kết nối","app-du-lieu-ket-noi");
    add(3,"Chờ phê duyệt",approvalQueue().length+" việc",
      "Phê duyệt","tong-quan-he-thong");
  }
  return rows;
}
function workPanelHTML(dept){
  var rows=workQueue(dept);
  if(!rows.length) return "";
  var hot=rows.filter(function(r){ return r[0]===1; }).length;
  return '<div class="panel work-panel"><div class="panel-head">'
    +'<span class="chip orange">'+ic("flag")+'</span>'
    +'<h3>Việc cần làm ngay</h3>'
    +(hot?pill(hot+" việc ưu tiên","amber")
      :pill("Không có việc gấp","green"))
    +'</div><div>'
    +rows.map(function(r){
      return '<div class="work-row">'
        +'<span class="work-prio p'+r[0]+'" aria-hidden="true"></span>'
        +'<div class="work-main"><b>'+esc(r[1])+'</b></div>'
        +(r[2]?'<div class="work-val">'+esc(r[2])+'</div>':"<div></div>")
        +(r[4]===state.screen
          ?'<button type="button" class="btn '
            +(r[0]===1?"primary":"tinted")
            +' sm" data-act="scroll-work" data-arg="'
            +esc(r[3])+'"><span class="btn-label">'+esc(r[3])
            +'</span>'+ic("chev","sm")+'</button>'
          :'<button type="button" class="btn '
            +(r[0]===1?"primary":"tinted")+' sm" data-go="'
            +esc(r[4])+'"><span class="btn-label">'+esc(r[3])
            +'</span>'+ic("chev","sm")+'</button>')
        +'</div>';
    }).join("")+'</div></div>';
}
function handoffPanelHTML(cfg){
  var rows=[];
  (cfg.nhan||[]).forEach(function(r){ rows.push(["nhan",r]); });
  (cfg.gui||[]).forEach(function(r){ rows.push(["gui",r]); });
  if(!rows.length) return "";
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("route")+'</span>'
    +'<h3>Bàn giao</h3></div><div>'
    +rows.map(function(x){
      var r=x[1];
      return '<div class="hand-row">'
        +'<span class="dir-chip '+x[0]+'">'
        +(x[0]==="nhan"?"Nhận":"Gửi")+'</span>'
        +'<div class="hand-main"><b>'+esc(r[0])+'</b></div>'
        +(r[1]?'<div class="hand-val">'+esc(r[1])+'</div>':"<div></div>")
        +(r[2]?(r[2]===state.screen
          ?'<button type="button" class="btn tinted sm" '
            +'data-act="scroll-work" data-arg="'+esc(r[0])
            +'"><span class="btn-label">Mở'
            +'</span>'+ic("chev","sm")+'</button>'
          :'<button type="button" class="btn tinted sm" '
            +'data-go="'+esc(r[2])+'"><span class="btn-label">Mở'
            +'</span>'+ic("chev","sm")+'</button>'):"<div></div>")
        +'</div>';
    }).join("")+'</div></div>';
}
function exceptionPanelHTML(cfg){
  if(!cfg.ngoai||!cfg.ngoai.length) return "";
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip orange">'+ic("alert")+'</span>'
    +'<h3>Ngoại lệ quay về</h3></div><div>'
    +cfg.ngoai.map(function(r){
      return '<div class="hand-row">'
        +'<span class="dir-chip nhan">Quay về</span>'
        +'<div class="hand-main"><b>'+esc(r[0])+'</b></div>'
        +(r[1]?'<div class="hand-val">'+esc(r[1])+'</div>':"<div></div>")
        +(r[2]?(r[2]===state.screen
          ?'<button type="button" class="btn tinted sm" '
            +'data-act="scroll-work" data-arg="'+esc(r[0])
            +'"><span class="btn-label">Xử lí'
            +'</span>'+ic("chev","sm")+'</button>'
          :'<button type="button" class="btn tinted sm" '
            +'data-go="'+esc(r[2])+'"><span class="btn-label">Xử lí'
            +'</span>'+ic("chev","sm")+'</button>'):"<div></div>")
        +'</div>';
    }).join("")+'</div></div>';
}
function reportPanelHTML(cfg){
  if(!cfg.bao||!cfg.bao.length) return "";
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip purple">'+ic("chart")+'</span>'
    +'<h3>Báo cáo</h3></div><div class="report-chips">'
    +cfg.bao.map(function(b){
      if(b[1]===state.screen)
        return '<button type="button" class="btn tinted sm" '
          +'data-act="scroll-work" data-arg="'+esc(b[0])
          +'"><span class="btn-label">'
          +esc(b[0])+'</span>'+ic("chev","sm")+'</button>';
      return '<button type="button" class="btn tinted sm" '
        +'data-go="'+esc(b[1])+'"><span class="btn-label">'
        +esc(b[0])+'</span>'+ic("chev","sm")+'</button>';
    }).join("")+'</div></div>';
}
/* Màn chính từng bộ phận: 5 số chính, việc ngay,
   bàn giao, ngoại lệ, báo cáo. Ship: đơn thật ngay dưới
   5 số, quét/giữ thao tác tại chỗ. */
CUSTOM.deptHomeStd=function(sc){
  var cfg=DEPT_HOME[state.dept];
  if(!cfg) return "";
  /* Quản trị & Tối ưu: 5 thẻ KPI và panel Việc cần làm ngay
     nằm trong một grid duy nhất để tái bố trí không ô trống
     (PC 4 cột · tablet 3 cột · mobile 2 cột đúng 4 hàng);
     thẻ, số liệu và nút thao tác giữ nguyên như cũ. */
  if(state.dept==="quantri"){
    var qh='<div class="qt-dash-grid">'
      +cfg.metrics().slice(0,5).map(function(m){
        return kpiHTML([m[0],m[1],m[2],"",m[3]||"","",""]);
      }).join("")
      +workPanelHTML(state.dept)+'</div>';
    qh+='<div class="bento">'+handoffPanelHTML(cfg)
      +exceptionPanelHTML(cfg)+'</div>';
    qh+=reportPanelHTML(cfg);
    return qh;
  }
  var h='<div class="kpi-grid admin-kpis">'
    +cfg.metrics().slice(0,5).map(function(m){
      return kpiHTML([m[0],m[1],m[2],"",m[3]||"","",""]);
    }).join("")+'</div>';
  if(state.dept==="ship"){
    h+='<div class="panel work-panel"><div class="panel-head">'
      +'<span class="chip orange">'+ic("scan")+'</span>'
      +'<h3>Việc cần làm ngay · Quét / Giữ đơn</h3>'
      +pill("Song song POS","green")+'</div></div>';
    h+=(typeof commonOrigShipOrders==="function")
      ?commonOrigShipOrders(sc):CUSTOM.shipOrders(sc);
  }else{
    h+=workPanelHTML(state.dept);
  }
  h+='<div class="bento">'+handoffPanelHTML(cfg)
    +exceptionPanelHTML(cfg)+'</div>';
  h+=reportPanelHTML(cfg);
  if(state.dept==="thungan"&&typeof tnLogHTML==="function")
    h+=tnLogHTML(4);
  return h;
};
/* Admin/Giám đốc giữ nguyên Tổng quan gốc (5 số chính,
   doanh thu 4 luồng, việc cần làm) — không chèn dải chip. */
/* Banner nhịp dữ liệu ở màn Shopee/Kho cũng bỏ hẳn
   (11:53): không hiện chip, không quay lại panel chữ cũ. */
dataArchNote=function(){ return ""; };

/* ============================================================
   ĐĂNG KÍ LỊCH THÁNG + CHẤM CÔNG CÁ NHÂN (June chốt
   11:43 18/12/2026, ảnh Chấm công Sale thấy hết đội)
   1) CHUNG · Lịch làm việc: ĐĂNG KÍ LỊCH THÁNG ngay đầu màn,
      bấm từng ngày chọn Offline / Online / Parttime / Nghỉ, thấy rõ ngày
      đã đăng kí, đăng kí nhanh ngày chưa đăng kí. Dưới là
      lịch tuần mọi bộ phận chỉ hiện Offline/Online/Parttime/Nghỉ để
      phối hợp, không hiện giờ vào/ra của người khác.
   2) CHUNG · Chấm công: nhân viên thường chỉ thấy chấm công
      CỦA MÌNH — vào ca, ra ca, giờ làm hôm nay và lịch sử
      của mình. Bảng đội chỉ quản lí bộ phận (đội của mình),
      HCNS, Admin, Giám đốc (toàn bộ nhân viên) mới thấy.
      Bỏ bảng đội, bộ lọc đội và bảng tuần khỏi màn Chấm công
      của nhân viên thường. Chỉ demo.
   ============================================================ */
function attCanSeeTeam(){
  return isAdminLike()||state.dept==="hcns"||wsIsManager();
}
/* June chốt 15:56 18/12/2026: Giờ dư chưa tính bỏ khỏi
   màn nhân viên — chỉ quản lí bộ phận, HCNS, Admin, Giám
   đốc mới xem được (thẻ chấm công của mình, bảng đội,
   Giám sát tính lương). Nhân viên thường không thấy ô
   giờ dư, không thấy dòng dư trong lịch sử chấm công và
   không có nút giải trình kèm số dư; phần dư do quản lí/
   HCNS xử lí, duyệt OT kèm giải trình của nhân viên. */
function attCanSeeExcess(){
  return attCanSeeTeam()
    ||(typeof dtIsManager==="function"&&dtIsManager());
}
function attScopePill(){
  if(isAdminLike()||state.dept==="hcns")
    return pill("Thấy toàn bộ nhân viên","blue");
  if(wsIsManager())
    return pill("Quản lí · thấy đội "
      +WS_DEPT_LBL[state.dept],"blue");
  return pill("Chỉ chấm công của bạn","green");
}
function regIsRegistered(me,date){
  var iso=wsIso(date);
  return !!state.wsCalRegistered[wsKey(me)+"|"+iso]
    ||(me.dept==="sale"
      &&!!state.calRegistered[calKey(date.getFullYear(),
        date.getMonth(),date.getDate())]);
}
function regSetMode(me,date,mode){
  var iso=wsIso(date);
  state.wsCalModes[wsKey(me)+"|"+iso]=mode;
  state.wsCalRegistered[wsKey(me)+"|"+iso]=true;
  if(me.dept==="sale"){
    state.calModes[calKey(date.getFullYear(),
      date.getMonth(),date.getDate())]=mode;
    state.calRegistered[calKey(date.getFullYear(),
      date.getMonth(),date.getDate())]=true;
    if(wsIso(wsMonday(date))===wsIso(wsMonday(WS_TODAY))
        &&state.scheduleWeek[MY_SALE])
      state.scheduleWeek[MY_SALE][wsDow(date)]=mode;
  }
  if(iso===wsIso(wsAddDays(WS_TODAY,1)))
    state.commonAttTomorrow[
      (me.dept==="giamdoc"?"admin":me.dept)+"|"+me.name]
      =modeLabel(mode);
}
/* Đăng kí lịch tháng của chính mình: từng ngày một hình thức */
