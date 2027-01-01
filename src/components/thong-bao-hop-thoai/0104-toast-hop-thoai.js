"use strict";
function openBillView(id){
  var bill=state.shipProofBills.filter(function(b){return b[3]===id;})[0];
  if(!bill||!bill[2]){ toast("err","Chưa mở được ảnh bill này"); return; }
  var title=bill[0]?"Ảnh bill đơn "+bill[0]:"Ảnh bill chưa gắn mã";
  openModal(title,(bill[1]||"Vừa xong")+" · "+MY_SHIP+" chụp · ảnh lưu 7 ngày rồi tự xóa",
    '<img class="bill-view-img" src="'+esc(bill[2])+'" alt="'+esc(title)+'">',"",null);
  var modal=document.querySelector(".modal");
  if(modal) modal.classList.add("wide");
}

/* ================= Toast & hộp thoại ================= */
function toast(kind,msg){
  var box=$("toasts"), t=document.createElement("div");
  t.className="toast"+(kind==="err"?" err":kind==="warn"?" warn":kind==="info"?" info":"");
  t.innerHTML='<span class="t-ic">'+ic(kind==="err"?"x":kind==="warn"?"alert":kind==="info"?"bell":"check","xs")+'</span><b>'+esc(msg)+'</b>'
    +'<button type="button" class="t-x" aria-label="Đóng thông báo">'+ic("x","sm")+'</button>';
  box.appendChild(t);
  function dismiss(){ t.classList.add("out"); setTimeout(function(){t.remove();},230); }
  t.querySelector(".t-x").addEventListener("click",dismiss);
  /* v61: thông báo tự tắt 3–4 giây; lỗi quan trọng tối đa 5 giây. */
  setTimeout(dismiss, kind==="err"?4750:kind==="warn"?3800:3200);
}
function reportToAdmin(title){
  pushNotif("admin","loi",title,DEPTS[state.dept].user+" · vừa xong · đã báo June (Admin)");
}
/* Ship bấm kết quả mà đơn đã chuyển trạng thái trên POS (ví dụ Đã thu
   tiền): không xác nhận được, báo rõ trạng thái POS và cho ship báo
   cáo quản lí — thông báo gửi Vận đơn + Admin, ghi tên tài khoản ship. */
function openPosBlocked(o){
  var reported=!!o.posReported;
  openModal("Không xác nhận được đơn "+o.code,"Trạng thái trên POS đã thay đổi",
    '<p class="pos-blocked-msg">Đơn '+esc(o.code)+' đã chuyển sang '+esc(o.posStatus)+' trên POS, không xác nhận được.</p>'
    +'<div class="d-row"><span>Khách</span><b>'+esc(o.cust)+' · '+esc(o.phone)+'</b></div>'
    +'<div class="d-row"><span>Trạng thái trên POS</span><b>'+esc(o.posStatus)+'</b></div>'
    +'<div class="d-row"><span>Tài khoản ship</span><b>'+esc(o.ship||MY_SHIP)+'</b></div>'
    +(reported?'<div class="d-row"><span>Báo cáo quản lí</span><b>Đã báo lúc '+esc(o.posReported)+' hôm nay</b></div>':""),
    reported?"":"Báo cáo quản lí",reported?null:function(){
      o.posReported=nowTime();
      var title="Ship "+(o.ship||MY_SHIP)+" báo cáo đơn "+o.code+" đã chuyển sang "+o.posStatus+" trên POS";
      var detail=o.cust+" · tài khoản ship "+(o.ship||MY_SHIP)+" không xác nhận được kết quả · chờ quản lí xử lí";
      pushNotif("vandon","loi",title,detail);
      pushNotif("admin","loi",title,detail);
      pushActivity(o.ship||MY_SHIP,"Báo cáo quản lí đơn "+o.code,
        "Đơn đã chuyển sang "+o.posStatus+" trên POS, không xác nhận được · "+o.cust);
      closeModal();
      toast("ok","Đã báo cáo quản lí: đơn "+o.code+" đã chuyển sang "+o.posStatus+" trên POS · tài khoản ship "+(o.ship||MY_SHIP));
      renderPreservingScroll();
    });
}
var modalOk=null;
function openModal(title,sub,bodyHTML,okLabel,onOk){
  var modalEl=document.querySelector(".modal");
  if(modalEl){
    modalEl.classList.remove("wide");
    modalEl.classList.remove("report-wide");
    modalEl.classList.remove("vt-order-detail-modal");
    modalEl.scrollTop=0;
    modalEl.setAttribute("tabindex","-1");
    modalEl.setAttribute("role","dialog");
    modalEl.setAttribute("aria-modal","true");
    modalEl.setAttribute("aria-labelledby","modalTitle");
  }
  if($("modalBody")) $("modalBody").scrollTop=0;
  /* Neo thẻ đang thao tác: lưu/đóng hộp thoại xong quay về đúng thẻ */
  if(lastAnchorInfo){
    lastAnchorAt=Date.now();
    lastAnchorScrollY=window.scrollY||0;
  }
  $("modalTitle").textContent=title; $("modalSub").textContent=sub||"";
  $("modalBody").innerHTML=bodyHTML||"";
  $("modalFoot").innerHTML='<button type="button" class="btn gray" id="modalCancel">Đóng</button>'
    +(okLabel?'<button type="button" class="btn primary" id="modalOk">'+esc(okLabel)+'</button>':"");
  modalOk=onOk||null;
  $("scrim").classList.add("on");
  /* Delegation bền trên chân hộp: nội dung chân hộp bị vẽ lại
     bởi lớp trang trí/kết nối vẫn bấm Hủy/Rời đi được, không
     phụ thuộc listener gắn vào nút cũ đã bị thay. */
  var foot=$("modalFoot");
  if(foot&&!foot.dataset.vtModalBound){
    foot.dataset.vtModalBound="1";
    foot.addEventListener("click",function(e){
      var btn=e.target.closest?e.target.closest("button"):null;
      if(!btn||btn.disabled) return;
      if(btn.id==="modalCancel"){ e.preventDefault(); closeModal(); }
      else if(btn.id==="modalOk"&&modalOk){ e.preventDefault(); modalOk(); }
    });
  }
  var first=$("modalBody").querySelector("input,select,textarea");
  if(first&&first.hasAttribute("data-prod-input"))
    first.setAttribute("data-suppress-open","1");
  /* Desktop chuột thật: focus ô đầu. Mobile/cảm ứng: không tự
     mở bàn phím hay zoom; người dùng chạm ô nào nhập ô đó. */
  var finePointer=window.matchMedia
    &&window.matchMedia("(pointer:fine)").matches;
  var touchLike=window.matchMedia
    &&window.matchMedia("(pointer:coarse)").matches;
  setTimeout(function(){
    if(!$("scrim").classList.contains("on")) return;
    if(first&&finePointer&&!touchLike&&!state.mobile
        &&window.innerWidth>767) focusNoScroll(first);
    else if(modalEl) focusNoScroll(modalEl);
  },60);
}
function closeModal(){
  if(!$("scrim").classList.contains("on")){ modalOk=null; return; }
  $("scrim").classList.remove("on"); modalOk=null;
  if(lastAnchorInfo){
    lastAnchorAt=Date.now();
    lastAnchorScrollY=window.scrollY||0;
  }
}
$("scrim").addEventListener("click",function(e){ if(e.target===$("scrim")) closeModal(); });
document.addEventListener("keydown",function(e){ if(e.key==="Escape") closeModal(); });

function fieldHTML(f){
  var id="f_"+f[0];
  if(f[2]==="product") return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])+'</label>'
    +productComboHTML({id:id,value:f[3]||"",placeholder:f[4]
      ||"Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8",
      ariaLabel:f[1],allowCampaign:f[0]==="name"})
    +'<span class="err-msg">Gõ tìm rồi chọn sản phẩm từ gợi ý</span></div>';
  if(f[2]==="search-select") return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])+'</label>'
    +productComboHTML({id:id,options:f[3]||[],
      selectedValue:f[4]!=null?f[4]:((f[3]||[])[0]
        &&((f[3][0].value!=null)?f[3][0].value:f[3][0])),
      placeholder:f[5]&&typeof f[5]==="string"?f[5]
        :"Gõ tên sản phẩm, mã mẫu hoặc mã phiếu",
      emptyText:f[0]==="slip"
        ?"Không thấy phiếu sang chế biến còn tồn khớp “{q}”. Tạo phiếu xuất Sang chế biến trước, hoặc kiểm tra lại tên/mã phiếu."
        :(f[0]==="line"
          ?"Không thấy dòng sản phẩm cân khớp “{q}” trong phiếu này. Kiểm tra lại tên hoặc mã mẫu."
          :""),
      ariaLabel:f[1]})
    +'<span class="err-msg">Gõ tìm rồi chọn đúng dòng từ gợi ý</span></div>';
  if(f[2]==="unit"){
    /* ĐVT chọn sẵn từ danh sách đã lưu hoặc gõ đơn vị mới,
       lưu lại để lần sau chọn luôn */
    var savedUnits=(state.khoSettings&&state.khoSettings.units)||[];
    var unitOpts=savedUnits.slice();
    (Array.isArray(f[3])?f[3]:[]).forEach(function(o){
      if(!unitOpts.some(function(x){return normText(x)===normText(o);})) unitOpts.push(o);
    });
    var unitVal=f[4]!=null&&f[4]!==""?f[4]
      :(typeof f[3]==="string"?f[3]:(unitOpts.indexOf("kg")>=0?"kg":(unitOpts[0]||"")));
    return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])
      +'</label><input id="'+id+'" type="text" list="'+id+'_list" value="'+esc(unitVal)
      +'" placeholder="Chọn hoặc gõ ĐVT mới, lưu lại để dùng lần sau" aria-label="'+esc(f[1])+'">'
      +'<datalist id="'+id+'_list">'+unitOpts.map(function(o){
        return '<option value="'+esc(o)+'"></option>';}).join("")+'</datalist>'
      +'<span class="err-msg">Chọn hoặc gõ đơn vị tính</span></div>';
  }
  if(f[2]==="select") return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])+'</label><select id="'+id+'">'
    +f[3].map(function(o){return '<option'+(f[4]!=null&&String(o)===String(f[4])?' selected':"")+'>'+esc(o)+'</option>';}).join("")+'</select><span class="err-msg">Vui lòng chọn mục này</span></div>';
  if(f[2]==="textarea"){
    /* f[3]=giá trị thật (trống nếu chưa nhập), f[4]=placeholder;
       bản cũ để ví dụ ở f[3] và f[4] trống thì ví dụ chỉ là
       placeholder, không thành giá trị gửi đi */
    var taVal=f[4]?String(f[3]||""):"";
    var taPh=f[4]||f[3]||"";
    return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])+'</label><textarea id="'+id+'" placeholder="'+esc(taPh)+'">'+esc(taVal)+'</textarea><span class="err-msg">Vui lòng nhập nội dung này</span></div>';
  }
  var isMoney=f[2]==="number"&&(/\(đ\)|doanh thu|giá|cod|tiền|phí|lương|thưởng|phạt/i.test(f[1])
    ||["price","sale","rev","got","codGot"].indexOf(f[0])>=0);
  if(isMoney){
    var mv=f[3]!=null&&f[3]!==""&&!isNaN(Number(f[3]))
      ?Number(f[3]).toLocaleString("vi-VN"):esc(f[3]||"");
    return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])
      +'</label><input id="'+id+'" type="text" inputmode="numeric" data-money="1" value="'+mv
      +'" placeholder="'+esc(f[4]||"Ví dụ: 1.000.000")+'"><span class="err-msg">Vui lòng nhập đúng số tiền</span></div>';
  }
  return '<div class="field" data-field="'+f[0]+'"><label for="'+id+'">'+esc(f[1])+'</label><input id="'+id+'" type="'+(f[2]||"text")+'"'
    +(f[2]==="number"?' step="any" inputmode="decimal"':"")
    +' value="'+esc(f[3]||"")+'" placeholder="'+esc(f[4]||"")+'"><span class="err-msg">Vui lòng nhập đúng nội dung này</span></div>';
}
function fillSelect(el,opts){
  if(!el) return;
  el.innerHTML=opts.map(function(o){return '<option>'+esc(o)+'</option>';}).join("");
}
function readForm(fields){
  var out={}, valid=true;
  fields.forEach(function(f){
    var wrap=document.querySelector('[data-field="'+f[0]+'"]'), el=$("f_"+f[0]), v=el?el.value.trim():"";
    if(el&&el.hasAttribute("data-prod-input")){
      var selected=el.getAttribute("data-selected")||"";
      if(f[2]==="search-select") v=selected;
      else if(f[0]!=="name") v=selected;
      if(f[5]&&!selected) v="";
    }
    if(f[2]==="number"){
      /* v86: chỉ tiền/số nguyên mới bỏ dấu chấm ngăn nghìn.
         Kg máy quét 1.555/0.890 là thập phân 3 chữ số, bản cũ
         biến thành 1555/890 rồi máy chủ báo số cân chưa đúng. */
      v=v.replace(/\s/g,"");
      var isMoneyField=/\(đ\)|doanh thu|giá|cod|tiền|phí|lương|thưởng|phạt/i.test(f[1])
        ||["price","sale","rev","got","codGot","orders","lead","newOrders"].indexOf(f[0])>=0;
      if(isMoneyField&&/^-?\d{1,3}(\.\d{3})+$/.test(v)) v=v.replace(/\./g,"");
      else v=v.replace(",",".");
    }
    if(f[2]==="unit"&&v) v=khoRememberUnit(v);
    var bad = f[5] && (!v || (f[2]==="number" && (isNaN(Number(v)) || Number(v)<0)));
    if(wrap) wrap.classList.toggle("invalid",!!bad);
    if(bad) valid=false;
    out[f[0]]=v;
  });
  return valid?out:null;
}
var FORMS={
  "remind":{t:"Tạo / giao nhắc việc",fields:[["title","Nội dung việc","text","","Ví dụ: Rà soát đơn tồn cuối ca",1],["who","Giao cho tài khoản","select",["Vũ Thùy Linh (Sale)","Đoàn Thị Phương Mai (Kho)","Vận đơn trực ca (Vận đơn)","Lê Tuấn Sơn (Ship)","June (Admin)"]],["due","Hạn xong","text","","Ví dụ: 12:00 hôm nay",1]],
    done:function(v){return DEPTS[state.dept].user+" đã giao việc “"+v.title+"” cho "+v.who;}},
  "kpiplan":{t:"Sửa kế hoạch KPI",fields:[["rev","Mục tiêu tháng (đ)","number","600000000","",1],["orders","Mục tiêu số đơn chốt","number","1800","",1]],
    done:function(v){return "Đã cập nhật kế hoạch KPI: "+fmtMoney(Number(v.rev))+", "+v.orders+" đơn";}},
  "report-edit":{t:"Sửa báo cáo",fields:[["date","Ngày báo cáo","date","2026-12-15","",1],["orders","Tổng đơn","number","","",1],["lead","Lead","number","","",1],["newOrders","Đơn lead mới","number","","",1],["rev","Doanh thu (đ)","number","","",1],["reason","Lý do sửa (bắt buộc, ghi nhật ký)","textarea","","Ví dụ: Sale điền nhầm số…",1]],
    done:function(){return "Đã sửa báo cáo và giữ vết sửa, KPI tính lại";}},
  "sale-mode":{t:"Sửa hình thức mặc định",fields:[["mode","Hình thức mặc định","select",["Offline","Online","Parttime"]]],
    done:function(v){return "Đã cập nhật hình thức mặc định: "+v.mode;}},
  "schedule-edit":{t:"Sửa đăng ký lịch",fields:[["day","Ngày","text","","Ví dụ: Thứ 7 · 20/12",1],["mode","Hình thức","select",["Offline","Online","Parttime","Nghỉ"]]],
    done:function(v){return "Đã đổi đăng ký "+v.day+" thành "+v.mode;}},
  "penalty":{t:"Ghi lỗi",fields:[["who","Nhân viên","select",SALE9],["code","Mã lỗi","select",Array.from({length:19},function(_,i){return "L"+(i<9?"0":"")+(i+1);})],["note","Mô tả lỗi","textarea","","",1]],
    done:function(v){return "Đã ghi lỗi "+v.code+" cho "+v.who;}},
  "attitude":{t:"Chấm thái độ 4 mục",fields:[["who","Sale","select",SALE9],["a1","Thái độ với khách (0–10)","number","9","",1],["a2","Tuân thủ quy trình (0–10)","number","8","",1],["a3","Phối hợp đội (0–10)","number","9","",1],["a4","Chủ động báo cáo (0–10)","number","8","",1]],
    done:function(v){return "Đã chấm thái độ cho "+v.who;}},
  "review":{t:"Đánh giá năng lực",fields:[["who","Sale","select",SALE9],["score","Điểm (0–10)","number","","",1],["note","Nhận xét","textarea","","",1]],
    done:function(v){return "Đã lưu đánh giá "+v.score+"/10 cho "+v.who;}},
  "promo":{t:"Chương trình Sale",sub:"Tên chương trình, giá thường, giá khuyến mại, hình ảnh, ngày bắt đầu, ngày kết thúc, trạng thái, ghi chú",
    fields:[["programName","Tên chương trình","text","","Ví dụ: Tôm sú ưu đãi cuối tuần",1],["price","Giá thường (đ)","number","","",1],["sale","Giá KM (đ)","number","","",1],
            ["img","Hình ảnh","select",["Ảnh cua thịt","Ảnh bào ngư","Ảnh tôm sú"]],["from","Ngày bắt đầu","date","2026-12-15","",1],
            ["to","Ngày kết thúc","date","2026-12-17","",1],["status","Trạng thái","select",["Đang chạy","Sắp chạy","Đã kết thúc"]],["note","Ghi chú","textarea","",""]],
    done:function(v){return "Đã lưu chương trình “"+v.programName+"”";}},
  "mismatch":{t:"Xử lí dòng không khớp",fields:[["how","Cách xử lí","select",["Khớp lại đúng sản phẩm","Báo Kho kiểm lại","Hủy dòng này"]],["note","Ghi chú","textarea","","",1]],
    done:function(){return "Đã xử lí dòng không khớp, kho chỉ trừ khi khớp đúng";}},
  "staff":{t:"Nhân sự",fields:[["name","Họ tên","text","","",1],["dept","Bộ phận","select",["Sale","Kho","Vận đơn","Ship"]],["role","Vai trò","text","","",1]],
    done:function(v){return "Đã lưu nhân sự "+v.name+" · "+v.dept;}},
  "department":{t:"Thêm bộ phận",sub:"Bộ phận mới hiện ngay trong lọc nhân sự và ô chọn bộ phận khi thêm nhân sự",
    fields:[["name","Tên bộ phận","text","","Ví dụ: Thu ngân",1]],
    done:function(v){return "Đã thêm bộ phận "+v.name.trim();}},
  "profile":{t:"Thông tin cá nhân",fields:[["name","Họ tên","text","June","",1],["phone","Số điện thoại","tel","","",1]],
    done:function(){return "Đã cập nhật thông tin cá nhân";}},
  "pin":{t:"Đổi PIN",fields:[["old","PIN hiện tại","password","","",1],["next","PIN mới (4–6 số)","password","","",1],["again","Nhập lại PIN mới","password","","",1]],
    check:function(v){return v.next===v.again && /^[0-9]{4,6}$/.test(v.next) ? "" : "PIN mới gồm 4–6 số và nhập lại khớp nhau";},
    done:function(){return "Đã đổi PIN thành công";}},
  "temp-pin":{t:"Cấp PIN tạm quên PIN",fields:[["who","Nhân viên","select",SALE9.concat(KHO_STAFF,[MY_VANDON],SHIP5)]],
    done:function(v){return "Đã cấp PIN tạm cho "+v.who+" · dùng một lần, hết hạn 30 phút";}},
  "ot":{t:"Đăng ký OT",fields:[["day","Ngày","date","2026-12-15","",1],["from","Từ giờ","text","17:30","",1],["to","Đến giờ","text","19:30","",1],["why","Lý do","textarea","","",1]],
    done:function(v){return "Đã đăng ký OT "+v.from+"–"+v.to+", chờ duyệt";}},
  "weigh-take":{t:"Xác nhận lấy hàng cân",fields:[["order","Mã đơn gắn với dòng này","text","","Ví dụ: 251101",1]],
    done:function(v){return "Đã xác nhận lấy và trừ kho theo mã đơn "+v.order;}},
  "weigh-do":{t:"Cân hàng + chụp ảnh",sub:"Chụp ảnh cân, máy tự quét số kg rồi lưu · chưa quét được thì chụp lại",
    fields:[["kg","Số kg máy quét","number","","Chụp ảnh cân để quét",1]],
    photo:true,photoText:"ảnh cân",done:function(v){return "Đã cân xong "+v.kg+" kg kèm ảnh cân, Sale đã nghe báo";}},
  "stock-in":{t:"Tạo phiếu nhập hàng",sub:"Ảnh nhập hàng chụp trực tiếp hoặc tải lên, tùy chọn · không có ảnh vẫn lưu được phiếu",
    fields:[["prod","Sản phẩm","select",["Cua thịt Y8","Bào ngư sống","Tôm sú","Mực ống"]],["qty","Số lượng","number","","",1],["unit","Đơn vị tính","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]]],
    photo:true,photoOptional:true,photoText:"ảnh nhập hàng",done:function(v){return "Đã tạo phiếu nhập "+v.prod+" · "+v.qty+" "+v.unit;}},
  "stock-out":{t:"Tạo phiếu xuất hàng",sub:"Ảnh xuất hàng chụp trực tiếp hoặc tải lên, tùy chọn · không có ảnh vẫn lưu được phiếu",
    fields:[["prod","Sản phẩm","select",["Cua thịt Y8","Bào ngư sống","Tôm sú","Mực ống"]],["qty","Số lượng","number","","",1],["unit","Đơn vị tính","unit",["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]],["why","Mục đích xuất *","select",["","Sang chế biến","Xuất bán","Hủy hàng hỏng","Chuyển kho"]]],
    photo:true,photoOptional:true,photoText:"ảnh xuất hàng",done:function(v){return "Đã tạo phiếu xuất "+v.prod+" · "+v.qty+" "+v.unit;}},
  "stock-check":{t:"Tạo phiếu kiểm kho",fields:[["prod","Sản phẩm","select",["Cua thịt Y8","Bào ngư sống","Tôm sú","Mực ống"]],["real","Tồn thực tế đếm được","number","","",1]],
    done:function(v){return "Đã ghi kiểm kho "+v.prod+": thực tế "+v.real;}},
  "process":{t:"Phiếu sang chế biến",fields:[["prod","Sản phẩm","select",["Cua thịt Y8","Bào ngư sống","Tôm sú"]],["kg","Kg đưa vào chế biến","number","","",1]],
    done:function(v){return "Đã tạo phiếu sang chế biến "+v.prod+" · "+v.kg+" kg";}},
  "process-kg":{t:"Ghi kg cân thực tế",fields:[["out","Kg thành phẩm","number","","2 số thập phân",1]],
    done:function(v){return "Đã ghi thành phẩm "+v.out+" kg";}},
  "process-left":{t:"Ghi phần dư còn dùng",fields:[["left","Kg phần dư","number","","Ghi riêng, không gộp hao hụt",1]],
    done:function(v){return "Đã ghi phần dư "+v.left+" kg riêng, không gộp vào hao hụt";}},
  "suggest":{t:"Đề xuất nhập",fields:[["prod","Sản phẩm","select",["Cua thịt Y8","Bào ngư sống","Tôm sú","Mực ống"]],["qty","Số lượng đề xuất","number","","",1],["why","Lý do","textarea","","",1]],
    done:function(v){return "Đã gửi đề xuất nhập "+v.prod+" cho Admin duyệt";}},
  "assign":{t:"Gán ship giao đơn",fields:[["ship","Ship nhà","select",SHIP5],["note","Ghi chú giao","textarea","",""]],
    done:function(v){return "Đã gán đơn cho "+v.ship;}},
  "cod-check":{t:"Đối soát COD của ship",fields:[["got","COD ship đã nộp (đ)","number","","",1],["note","Ghi chú lệch","textarea","",""]],
    done:function(v){return "Đã đối soát COD nộp "+v.got+"đ";}}
};
/* Thêm bộ phận: khóa lọc sinh từ tên (bỏ dấu), trùng tên thì không thêm */
function deptKeyFromLabel(label){
  var s=String(label).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"")
    .replace(/đ/g,"d").replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"");
  return s||"bo-phan";
}
function addDepartment(rawLabel){
  var label=String(rawLabel||"").trim().replace(/\s+/g," ");
  if(!label) return null;
  var exists=state.departments.some(function(d){return d.label.toLowerCase()===label.toLowerCase();});
  if(exists) return null;
  var key=deptKeyFromLabel(label), base=key, n=2;
  while(state.departments.some(function(d){return d.key===key;})){ key=base+"-"+n; n++; }
  var tones=["blue","green","amber","grey"];
  var dept={key:key,label:label,tone:tones[state.departments.length%tones.length]};
  state.departments.push(dept);
  return dept;
}
function openForm(name,arg){
  var f=FORMS[name]; if(!f){ toast("err","Chưa thực hiện được, đã báo Admin"); reportToAdmin("Mở biểu mẫu không thành công"); return; }
  if(name==="staff"){
    /* Ô chọn bộ phận luôn gồm cả bộ phận Admin vừa thêm */
    f={t:f.t,sub:f.sub,done:f.done,check:f.check,photo:f.photo,photoOptional:f.photoOptional,photoText:f.photoText,
      fields:f.fields.map(function(fd){
        return fd[0]==="dept"
          ? [fd[0],fd[1],fd[2],state.departments.map(function(d){return d.label;})]
          : fd;
      })};
  }
  f=formDefaults(name,arg,f);
  /* Ảnh chụp kèm theo: chụp trực tiếp hoặc tải ảnh thật, xem
     trước/xóa được. Nhập/xuất hàng ảnh tùy chọn, không có ảnh
     vẫn lưu được phiếu; cân hàng/hàng hủy vẫn cần ảnh */
  var photoState={done:false,url:""};
  var photoText=f.photoText||"ảnh";
  var body=(f.photo?'<div class="photo-box" id="photoBox" style="margin-bottom:10px"><div id="photoInner">'+ic("camera")
      +'<div>Chưa có '+esc(photoText)+(f.photoOptional?" (tùy chọn) · chụp trực tiếp hoặc tải ảnh lên, không có ảnh vẫn lưu được":"")+'</div>'
      +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp ảnh</button>'
      +'<button type="button" class="btn gray sm" id="photoUpload">'+ic("img")+'Tải ảnh</button></div></div></div>'
      +'<input type="file" id="photoCaptureInput" accept="image/*" capture="environment" hidden>'
      +'<input type="file" id="photoUploadInput" accept="image/*" hidden>':"")
    +(name==="report-edit"
      ?'<div class="form-grid report-grid">'+f.fields.map(fieldHTML).join("")+'</div>'

      :f.fields.map(fieldHTML).join(""));
  openModal(arg&&name==="promo"
    ?(state.promos[Number(arg)]?"Sửa chương trình Sale":arg)
    :(name==="report-edit"&&arg?"Sửa báo cáo · "+arg:(f.t+(arg&&name==="assign"?" "+arg:""))), f.sub||"Điền thông tin rồi bấm lưu", body, name==="report-edit"?"Lưu sửa báo cáo":"Lưu", function(){
    var v=readForm(f.fields); if(!v){ toast("err","Chưa đủ thông tin, kiểm tra lại các ô báo đỏ"); return; }
    if(f.photo&&!f.photoOptional&&!photoState.done){ toast("err","Chưa có "+photoText+", chụp hoặc tải ảnh rồi mới lưu được"); return; }
    if(f.check){ var msg=f.check(v); if(msg){ toast("err",msg); return; } }
    var hookRes=formSaveHook(name,arg,v,photoState);
    if(hookRes==="stop") return;
    if(name==="department"&&!addDepartment(v.name)){
      toast("err","Bộ phận “"+v.name.trim()+"” đã có rồi"); return;
    }
    if(name==="assign"&&arg){
      var ao=findOrder(arg);
      if(ao){
        var prevShip=ao.ship;
        if(!assignOrder(ao,v.ship)){ toast("err","Đơn "+arg+" đã gán cho "+v.ship+" rồi"); return; }
        pushNotif("admin","he-thong",
          MY_VANDON+(prevShip?" đổi đơn "+arg+" từ "+prevShip+" sang ":" gán đơn "+arg+" cho ")+v.ship,
          ao.cust+" · "+stageLabel(ao)+" · COD "+fmtMoney(ao.cod));
        pushActivity(MY_VANDON,(prevShip?"Đổi đơn "+arg+" từ "+prevShip+" sang ":"Gán đơn "+arg+" cho ")+v.ship,
          ao.cust+" · COD "+fmtMoney(ao.cod));
      }
    }
    if(name==="cod-check"&&arg){
      state.codPaid[arg]=(state.codPaid[arg]||0)+Number(v.got||0);
      pushNotif("admin","he-thong",MY_VANDON+" đối soát COD của "+arg,
        arg+" đã nộp "+fmtMoney(Number(v.got||0))+(v.note?" · "+v.note:""));
      pushActivity(MY_VANDON,"Đối soát COD của "+arg,"Đã nộp "+fmtMoney(Number(v.got||0)));
    }
    if(name==="staff"&&arg==="add"){
      var sd=state.departments.filter(function(d){return d.label===v.dept;})[0];
      state.staffList.push({name:v.name,role:v.role,dept:sd?sd.key:deptKeyFromLabel(v.dept)});
    }
    closeModal();
    if(hookRes!=="act"&&["pin","profile","weigh-do","stock-in","stock-out"].indexOf(name)<0)
      pushActivity(DEPTS[state.dept].user,f.done(v),"");
    /* schedule-edit: toast do đường lưu chuẩn bắn sau khi máy
       chủ xác nhận (0427), không toast lạc quan tại form. */
    if(name!=="schedule-edit")toast("ok",f.done(v));
    renderScreen();
  });
  if(name==="report-edit"){
    var rm=document.querySelector(".modal"); if(rm) rm.classList.add("report-wide");
    var rc=$("modalCancel"); if(rc) rc.textContent="Hủy";
    var ro=$("f_orders"), rn=$("f_newOrders"), rt=$("fOldTxt");
    if(ro&&rn&&rt) rt.textContent=Math.max(0,Number(ro.value||0)-Number(rn.value||0));
  }
  if(name==="penalty"){
    var deptSel=$("f_dept");
    if(deptSel) deptSel.addEventListener("change",function(){
      var k=errDeptKeyFromLabel(deptSel.value);
      fillSelect($("f_who"),errPeopleOf(k));
      fillSelect($("f_code"),errCodeOptions(k));
    });
  }
  if(f.photo){
    function pickPhoto(input){ input.value=""; input.click(); }
    function bindPhotoButtons(){
      var cap=$("photoCapture"),up=$("photoUpload"),del=$("photoDelete");
      if(cap) cap.addEventListener("click",function(){ pickPhoto($("photoCaptureInput")); });
      if(up) up.addEventListener("click",function(){ pickPhoto($("photoUploadInput")); });
      if(del) del.addEventListener("click",function(){
        if(photoState.url) URL.revokeObjectURL(photoState.url);
        photoState.url=""; photoState.done=false;
        $("photoBox").className="photo-box";
        $("photoInner").innerHTML=ic("camera")
          +'<div>Chưa có '+esc(photoText)+(f.photoOptional?" (tùy chọn) · chụp trực tiếp hoặc tải ảnh lên, không có ảnh vẫn lưu được":"")+'</div>'
          +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp ảnh</button>'
          +'<button type="button" class="btn gray sm" id="photoUpload">'+ic("img")+'Tải ảnh</button></div>';
        bindPhotoButtons();
      });
    }
    function onPhotoFile(input){
      var file=input.files&&input.files[0]; if(!file) return;
      if(file.type&&file.type.indexOf("image/")!==0){ toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác"); return; }
      if(photoState.url) URL.revokeObjectURL(photoState.url);
      photoState.url=URL.createObjectURL(file); photoState.done=true;
      $("photoBox").className="photo-box done";
      $("photoInner").innerHTML='<img class="proof-preview" src="'+photoState.url+'" alt="Ảnh vừa chụp">'
        +'<div>Đã có '+esc(photoText)+'</div>'
        +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="photoCapture">'+ic("camera")+'Chụp lại</button>'
        +'<button type="button" class="btn gray sm" id="photoUpload">'+ic("img")+'Tải ảnh khác</button>'
        +'<button type="button" class="btn danger-tinted sm" id="photoDelete">'+ic("trash","sm")+'Xóa ảnh</button></div>';
      bindPhotoButtons();
    }
    bindPhotoButtons();
    $("photoCaptureInput").addEventListener("change",function(){ onPhotoFile(this); });
    $("photoUploadInput").addEventListener("change",function(){ onPhotoFile(this); });
  }
}
function openReason(title,okMsg,requirePhoto){
  var photoState={done:false};
  var body=(requirePhoto?'<div class="photo-box" id="photoBox" style="margin-bottom:10px"><div>'+ic("camera")+'<div>Chưa có ảnh</div><button type="button" class="btn tinted sm" id="photoBtn" style="margin-top:8px">'+ic("camera")+'Chụp ảnh</button></div></div>':"")
    +fieldHTML(["reason","Lý do (cần nhập)","textarea","","Nhập lý do cụ thể",1]);
  openModal(title,"Ghi lý do rồi bấm Xác nhận",body,"Xác nhận",function(){
    var v=readForm([["reason","Lý do","textarea","","",1]]);
    if(!v){ toast("err","Chưa nhập lý do"); return; }
    if(requirePhoto&&!photoState.done){ toast("err","Chưa có ảnh, chụp ảnh rồi mới ghi được"); return; }
    closeModal();
    pushActivity(DEPTS[state.dept].user,okMsg,"Lý do: "+v.reason);
    toast("ok",okMsg);
  });
  if(requirePhoto) $("photoBtn").addEventListener("click",function(){
    photoState.done=true; $("photoBox").className="photo-box done";
    $("photoBox").innerHTML="<div>"+ic("check")+"<div>Đã chụp ảnh</div></div>";
  });
}
