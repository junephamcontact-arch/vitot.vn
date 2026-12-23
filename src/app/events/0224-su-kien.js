"use strict";
function handleAct(kind,arg,label,el){
  if(handleActSaleKho(kind,arg,label,el)) return;
  if(kind==="ok"){ pushActivity(DEPTS[state.dept].user,arg,""); toast("ok",arg); return; }
  if(kind==="done"){
    pushActivity(DEPTS[state.dept].user,arg,"");
    toast("ok",arg);
    var row=el.closest(".row,.card"); if(row){ row.style.opacity=".55"; }
    el.disabled=true; return;
  }
  if(kind==="approve-suggest"||kind==="reject-suggest"){
    var sp=String(arg).split("|"), prod=sp[0], proposer=sp[1]||MY_KHO;
    if(kind==="approve-suggest"){
      pushNotif("kho","he-thong","June (Admin) đã duyệt đề xuất nhập "+prod,
        proposer+" đề xuất · Kho tạo phiếu nhập khi hàng về");
      pushActivity(MY_ADMIN,"Duyệt đề xuất nhập "+prod,proposer+" đề xuất");
      toast("ok","June (Admin) đã duyệt đề xuất nhập "+prod+" của "+proposer);
      var arow=el.closest(".row,.card"); if(arow) arow.style.opacity=".55";
      el.disabled=true;
    }else{
      openReason("Từ chối đề xuất nhập "+prod,
        "June (Admin) đã từ chối đề xuất nhập "+prod+" của "+proposer,false);
      pushNotif("kho","he-thong","June (Admin) đã từ chối đề xuất nhập "+prod,
        proposer+" đề xuất · xem lý do trong nhật ký thao tác");
    }
    return;
  }
  if(kind==="go"){ var p=arg.split(":"); if(p.length===2){
      if(isDirector()&&p[0]==="admin"){ go(p[1]); return; }
      state.dept=p[0]; state.screen=p[1]; syncDeptSeg(); renderScreen();
    } else go(arg); return; }
  if(kind==="detail"){ openDetail(arg); return; }
  if(kind==="confirm"){
    openModal(label,"Xác nhận thao tác này?","",'Xác nhận',function(){
      closeModal(); pushActivity(DEPTS[state.dept].user,arg,""); toast("ok",arg); renderScreen(); });
    return;
  }
  if(kind==="kho-del"){
    var kd=String(arg).split("|"); openKhoDelete(kd[0],kd[1]); return;
  }
  if(kind==="confirm-del"){
    if(state.dept==="kho"){ toast("err","Kho không tự xóa phiếu, chỉ Admin mới xóa được"); return; }
    openModal("Xóa "+arg,"Thao tác này cần xác nhận. Dữ liệu đã xóa vẫn giữ vết để đối soát.","",'Xóa',function(){
      closeModal();
      pushActivity(DEPTS[state.dept].user,"Xóa "+arg,"Có giữ vết để đối soát");
      toast("ok",DEPTS[state.dept].user+" đã xóa "+arg+" (có giữ vết)"); renderScreen(); });
    return;
  }
  if(kind==="reason"){ openReason(label,arg,false); return; }
  if(kind==="photo-reason"){ openReason(label,arg,true); return; }
  if(kind==="photo-view"){
    openModal(arg,"Ảnh đã lưu kèm mã đơn/phiếu",
      '<div class="photo-box done"><div>'+ic("img")+'<div>'+esc(arg)+'</div></div></div>',"",null);
    return;
  }
  if(kind==="stock-detail"){
    var sp2=String(arg).split("|");
    openStockDetail(sp2[0],sp2[1]);
    return;
  }
  if(kind==="weigh-photo"){
    var wt=state.weighTickets.filter(function(x){return x.id===arg;})[0];
    var wTitle="Ảnh cân phiếu "+arg;
    openModal(wTitle,wt?((wt.khoBy||MY_KHO)+" cân · Sale "+wt.sale+" tạo phiếu lúc "+(wt.created||"")+(wt.kg?" · "+wt.kg+" kg":"")):"",
      wt&&wt.photo
        ?'<img class="bill-view-img" src="'+esc(wt.photo)+'" alt="'+esc(wTitle)+'">'
        :'<div class="photo-box done"><div>'+ic("img")+'<div>'+esc(wTitle+(wt?" · "+(wt.khoBy||MY_KHO)+" cân":""))+'</div></div></div>',
      "",null);
    var wModal=document.querySelector(".modal");
    if(wModal&&wt&&wt.photo) wModal.classList.add("wide");
    return;
  }
  if(kind.indexOf("form:")===0){ openForm(kind.slice(5),arg); return; }
  if(kind==="scan"){ openScan(arg||state.dept); return; }
  if(kind==="notif-done"||kind==="notif-read"){
    var np=String(arg).split("|"), nDept=np.length>1?np[0]:"admin", nIdx=Number(np[np.length-1]);
    var nList=nDept==="admin"?state.adminNotifs:(state.deptNotifs[nDept]||[]);
    var n=nList[nIdx];
    if(n){ n.unread=false; if(kind==="notif-done") nList.splice(nIdx,1); }
    state.notifUnread=unreadFor("admin");
    toast("ok",kind==="notif-done"?"Đã xử lí thông báo lỗi":"Đã đánh dấu đã đọc");
    renderScreen(); return;
  }
  if(kind==="dispatch-unassign"){
    var uo=findOrder(arg);
    if(!uo||!uo.ship||uo.stage==="done") return;
    openModal("Hủy gán đơn "+uo.code+"?","Đơn sẽ rời Đơn của tôi của "+uo.ship+" và quay về hồ "+(uo.stage==="sent"?"Chờ chuyển hàng":stageLabel(uo))+". Người hủy gán: "+MY_VANDON+".",
      '<div class="d-row"><span>Khách</span><b>'+esc(uo.cust)+' · '+esc(uo.phone)+'</b></div>'
      +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(uo.cod))+(uo.paid?" · khách đã thanh toán":"")+'</b></div>',
      "Hủy gán",function(){
        var prev=unassignOrder(uo,false);
        if(prev===MY_SHIP) pushNotif("ship","he-thong",MY_VANDON+" đã hủy gán đơn "+uo.code+" của "+prev,
          "Đơn đã rời Đơn của tôi của "+prev+" và quay về "+stageLabel(uo));
        pushNotif("admin","he-thong",MY_VANDON+" hủy gán đơn "+uo.code+" của "+prev,uo.cust);
        pushActivity(MY_VANDON,"Hủy gán đơn "+uo.code+" của "+prev,uo.cust);
        closeModal();
        toast("ok",MY_VANDON+" đã hủy gán đơn "+uo.code+" — đơn quay về "+stageLabel(uo));
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="cod-pay-self"){
    var held=0;
    todayOrders().forEach(function(o){
      if(o.ship===MY_SHIP&&o.stage==="done") held+=o.codCollected||0;
    });
    var remain=held-Math.min(held,state.codPaid[MY_SHIP]||0);
    if(remain<=0){ toast("ok","Đã nộp đủ COD hôm nay"); return; }
    state.codPaid[MY_SHIP]=held;
    pushNotif("vandon","he-thong","Ship "+MY_SHIP+" đã nộp COD "+fmtMoney(remain),
      "COD hôm nay đã nộp đủ "+fmtMoney(held)+" · "+MY_VANDON+" đối soát");
    pushActivity(MY_SHIP,"Nộp COD "+fmtMoney(remain),"COD hôm nay đã nộp đủ "+fmtMoney(held));
    toast("ok","Đã ghi nhận "+MY_SHIP+" nộp COD "+fmtMoney(remain)+", thu ngân sẽ đối soát");
    renderScreen(); return;
  }
  if(kind==="save-report"){
    var d=$("repDate").value, o=$("repOrders").value;
    if(!d||o===""){ toast("err","Chưa đủ ngày và số đơn, kiểm tra lại"); return; }
    pushActivity(MY_SALE,"Nộp báo cáo ngày "+d.split("-").reverse().join("/"),o+" đơn");
    pushNotif("admin","he-thong",MY_SALE+" nộp báo cáo ngày "+d.split("-").reverse().join("/"),o+" đơn chốt");
    toast("ok",MY_SALE+" đã lưu báo cáo ngày "+d.split("-").reverse().join("/")+" · "+o+" đơn (sửa trực tiếp, không cộng dồn)");
    return;
  }
  if(kind==="check-in"){
    state.attendanceIn=true; state.checkedOut=false;
    pushActivity(MY_SALE,"Vào ca","Offline");
    toast("ok",MY_SALE+" đã vào ca thành công"); renderScreen(); return;
  }
  if(kind==="check-out"){
    openModal("Ra ca","Xác nhận ra ca hôm nay? Giờ làm tính từ lúc vào ca.","",'Ra ca',function(){
      state.checkedOut=true; closeModal();
      pushActivity(MY_SALE,"Ra ca","Tổng giờ hôm nay đã ghi nhận");
      toast("ok",MY_SALE+" đã ra ca · tổng giờ hôm nay đã ghi nhận"); renderScreen(); });
    return;
  }
  if(kind==="add-weigh-line"){
    var box=$("weighLines"); box.insertAdjacentHTML("beforeend",weighLineHTML("Tôm sú",""));
    toast("ok","Đã thêm một dòng sản phẩm vào phiếu cân"); return;
  }
  if(kind==="submit-weigh"){
    var lines=document.querySelectorAll(".weigh-line").length;
    var nowD=new Date();
    state.saleTickets.unshift({id:"PC-1044",prod:"Phiếu mới "+lines+" sản phẩm",status:"Chờ Kho cân",khoBy:"",
      lines:[["Sản phẩm dòng 1","Chờ Kho cân"]]});
    state.weighTickets.unshift({id:"PC-1044",sale:MY_SALE,khoBy:"",prod:"Phiếu mới",note:"",kg:"",status:"Chờ cân",
      created:nowTime(),createdMin:nowD.getHours()*60+nowD.getMinutes(),wait:"vừa tạo",photo:""});
    pushNotif("kho","he-thong",MY_SALE+" tạo phiếu cân PC-1044 chờ cân",lines+" sản phẩm · tạo lúc "+nowTime());
    pushActivity(MY_SALE,"Tạo phiếu cân PC-1044",lines+" sản phẩm · tạo lúc "+nowTime());
    toast("ok",MY_SALE+" đã gửi phiếu cân "+lines+" sản phẩm, Kho nghe báo có phiếu chờ cân");
    renderScreen(); return;
  }
  if(kind==="ship-hold"){
    var o=findOrder(arg);
    if(!o||o.ship||o.stage==="done"||o.stage==="sent") return;
    holdShipOrder(o,false);
    return;
  }
  if(kind==="ship-confirm-photo"){
    openShipConfirmPhoto(findShipOrder(arg));
    return;
  }
  if(kind==="ship-items"){
    var openNow=!state.shipItemsOpen[arg];
    state.shipItemsOpen[arg]=openNow;
    var btn=document.querySelector('.ship-items-toggle[data-arg="'+arg+'"]');
    if(btn){
      withKeptPosition(function(){
        btn.setAttribute("aria-expanded",String(openNow));
        btn.setAttribute("aria-label",(openNow?"Thu gọn":"Xem")+" sản phẩm đơn "+arg);
        var list=btn.nextElementSibling;
        if(list&&list.classList.contains("ship-items")) list.classList.toggle("open",openNow);
      },btn);
    }
    return;
  }
  if(kind==="ship-unhold"){
    var ou=findOrder(arg); if(!ou||ou.ship!==MY_SHIP||ou.stage==="done") return;
    openModal("Hủy giữ đơn "+ou.code+"?","Đơn sẽ rời Đơn của tôi của "+MY_SHIP+" và quay về hồ "+(ou.stage==="sent"?"Chờ chuyển hàng":stageLabel(ou))+". "+MY_VANDON+" sẽ thấy đơn chưa gán ship.",
      '<div class="d-row"><span>Khách</span><b>'+esc(ou.cust)+' · '+esc(ou.phone)+'</b></div>'
      +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(ou.cod))+(ou.paid?" · khách đã thanh toán":"")+'</b></div>',
      "Hủy giữ",function(){
        unassignOrder(ou,true);
        pushNotif("vandon","he-thong","Ship "+MY_SHIP+" hủy giữ đơn "+ou.code,
          ou.cust+" · đơn quay về "+stageLabel(ou)+", chưa gán ship");
        pushActivity(MY_SHIP,"Hủy giữ đơn "+ou.code,ou.cust);
        closeModal();
        toast("ok",MY_SHIP+" đã hủy giữ đơn "+ou.code+" — đơn đã quay về "+stageLabel(ou));
        renderScreen();
      });
    return;
  }
  if(kind==="ship-refresh"){
    if(!el||el.disabled) return;
    el.disabled=true;
    el.classList.add("spinning");
    el.setAttribute("aria-busy","true");
    setTimeout(function(){
      el.classList.remove("spinning");
      el.disabled=false;
      el.removeAttribute("aria-busy");
      if(el.isConnected!==false) toast("ok","Đã cập nhật dữ liệu đơn mới nhất");
    },650);
    return;
  }
  if(kind==="ship-guide"){
    openModal("Hướng dẫn thao tác cho ship","2 hình thức nhận hàng: quét QR hiện nút ngay · giữ đơn cần chụp ảnh đơn hàng",
      '<ol class="guide-list">'
      +'<li><b>Làm mới dữ liệu:</b> bấm icon <b>làm mới</b> cạnh bóng đèn hướng dẫn để cập nhật đơn mới nhất, vẫn ở nguyên tab đang xem.</li>'
      +'<li><b>Nhận trực tiếp bằng quét QR:</b> dùng nút <b>Quét mã</b> ở tab giữa, quét đúng mã đơn là đơn vào <b>Đơn của tôi</b>; app báo Kho chuyển <b>Đã gửi hàng</b>, POS sang Đã gửi hàng mới hiện 4 nút.</li>'
      +'<li><b>Giữ đơn:</b> ở <b>Đang đóng hàng</b> hoặc <b>Chờ chuyển hàng</b>, bấm <b>Giữ đơn</b> là đơn sang <b>Đơn của tôi</b> nhưng chưa hiện nút thao tác, chỉ có nút <b>Chụp ảnh đơn hàng</b> và icon <b>×</b> hủy giữ.</li>'
      +'<li><b>Chụp ảnh đơn hàng:</b> với đơn giữ, chụp hoặc tải ảnh đơn hàng xong app báo Kho chuyển <b>Đã gửi hàng</b>; POS sang Đã gửi hàng mới hiện 4 nút.</li>'
      +'<li><b>Thông tin khách:</b> tên khách, địa chỉ và ghi chú hiện đầy đủ ngay trên thẻ đơn; bấm <b>SĐT xanh</b> để gọi khách.</li><li><b>Sản phẩm:</b> tên sản phẩm ẩn trên thẻ cho gọn, bấm dòng <b>Sản phẩm (n món)</b> để mở danh sách và số lượng, bấm lại để thu vào.</li>'
      +'<li><b>Ghi chú:</b> ghi chú của đơn hiện đầy đủ dưới dòng Sản phẩm trên nền vàng. Đơn không có ghi chú thì không hiện dòng này.</li>'
      +'<li><b>Xếp theo chuyến:</b> kéo tay cầm <b>6 chấm</b> ở mép trái thẻ lên/xuống để đổi thứ tự, hoặc bấm mũi tên <b>lên/xuống</b> dưới tay cầm. Số tròn xanh là thứ tự giao ở Đơn của tôi, thứ tự giữ nguyên khi chuyển tab qua lại.</li>'
      +'<li><b>Hủy giữ:</b> ở Đơn của tôi, bấm icon <b>×</b> ở góc phải trên của thẻ rồi xác nhận, đơn quay về Chờ chuyển hàng, không cần nhập lý do.</li>'
      +'<li><b>Xác nhận kết quả:</b> chỉ khi POS đã ở <b>Đã gửi hàng</b> và 4 nút Đã nhận / Hủy / Hoàn / Hoàn 1 phần đã hiện mới chọn kết quả. Ship chưa có Key POS riêng không xác nhận được. Hủy, Hoàn và Hoàn 1 phần nhập lý do.</li>'
      +'<li><b>Đơn đã chuyển trạng thái trên POS:</b> thẻ đơn hiện rõ trạng thái trên POS (ví dụ <b>Đã thu tiền</b>). Nút kết quả đã hiện thì bấm ghi luôn, POS ghi nền — bấm <b>Báo cáo quản lí</b> để gửi thông báo cho Vận đơn và Admin kèm tên tài khoản của bạn.</li>'
      +'<li><b>COD cần thu 0đ:</b> khách đã thanh toán rồi, không thu tiền khách.</li>'
      +'<li><b>COD:</b> nộp đủ 100% COD theo bill trước 22:00, phí ship trả riêng.</li>'
      +'<li><b>Ảnh bill:</b> ảnh đơn hàng của đơn giữ được lưu ở tab Ảnh bill, gắn mã đơn và lưu 7 ngày.</li>'
      +'</ol>',"",null);
    return;
  }
  if(kind==="ship-result"){
    var p2=arg.split("|"), o2=findOrder(p2[0]);
    if(o2&&o2.posStatus){ openPosBlocked(o2); return; }
    if(!o2||!(window.vitotShipResultReady&&window.vitotShipResultReady(o2))){ toast("err","Đơn chưa đủ điều kiện xác nhận POS"); return; }
    openModal(p2[1]+" đơn "+p2[0],"Xác nhận kết quả giao hàng?",
      '<div class="d-row"><span>Khách</span><b>'+esc(o2.cust)+' · '+esc(o2.phone)+'</b></div>'
      +'<div class="d-row"><span>COD đã thu</span><b>'+esc(fmtMoney(o2.cod))+(o2.paid?" · khách đã thanh toán":"")+'</b></div>'
      +'<div class="d-row"><span>Phí ship</span><b>'+esc(fmtMoney(o2.fee))+'</b></div>',
      'Xác nhận',function(){
        completeOrder(o2,p2[1],"",o2.cod);
        closeModal();
        toast("ok",MY_SHIP+" đã ghi kết quả "+p2[1]+" cho đơn "+p2[0]+" — đơn đã vào Ví tiền, "+MY_VANDON+" đã cập nhật");
        renderScreen();
      });
    return;
  }
  if(kind==="ship-result-reason"){
    var p3=arg.split("|"), o3=findOrder(p3[0]);
    if(o3&&o3.posStatus){ openPosBlocked(o3); return; }
    if(!o3||!(window.vitotShipResultReady&&window.vitotShipResultReady(o3))){ toast("err","Đơn chưa đủ điều kiện xác nhận POS"); return; }
    var isPartial=p3[1]==="Hoàn 1 phần";
    var body3='<div class="d-row"><span>Khách</span><b>'+esc(o3.cust)+' · '+esc(o3.phone)+'</b></div>'
      +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(o3.cod))+'</b></div>'
      +(isPartial?'<div style="margin-top:10px">'+fieldHTML(["codGot","COD đã thu được (đ)","number",String(Math.round(o3.cod/2/1000)*1000),"",1])+'</div>':"")
      +fieldHTML(["reason","Lý do (cần nhập)","textarea","","Nhập lý do cụ thể",1]);
    openModal(p3[1]+" đơn "+p3[0],"Ghi lý do rồi bấm Xác nhận",body3,"Xác nhận",function(){
      var v=readForm([["reason","Lý do","textarea","","",1]]);
      if(!v){ toast("err","Chưa nhập lý do"); return; }
      var codGot=0;
      if(isPartial){
        var cg=$("f_codGot"); codGot=cg?Number(cg.value):0;
        if(isNaN(codGot)||codGot<0||codGot>o3.cod){
          toast("err","COD đã thu cần từ 0 đến "+fmtMoney(o3.cod)); return;
        }
      }
      completeOrder(o3,p3[1],v.reason,codGot);
      closeModal();
      toast("ok",MY_SHIP+" đã ghi kết quả "+p3[1]+" cho đơn "+p3[0]+" — "+MY_VANDON+" đã cập nhật");
      renderScreen();
    });
    return;
  }
  if(kind==="promo-download"){
    promoCanvas(arg).toBlob(function(b){ downloadBlob(b,"chuong-trinh-vitot.png"); toast("ok","Đã tải ảnh chương trình để gửi khách"); });
    return;
  }
  if(kind==="promo-copy"){
    var txt="VITOT FOOD — "+arg+". Liên hệ Sale để đặt hàng hôm nay.";
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt).then(function(){toast("ok","Đã sao chép nội dung chương trình");},
        function(){toast("err","Chưa sao chép được, thử lại sau");});
    }else toast("err","Chưa sao chép được trên máy này, dùng Tải ảnh hoặc Chia sẻ");
    return;
  }
  if(kind==="promo-share"){
    var txt2="VITOT FOOD — "+arg;
    if(navigator.share){ navigator.share({title:"Chương trình Vitot",text:txt2}).then(function(){toast("ok","Đã chia sẻ chương trình");},function(){}); }
    else if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(txt2).then(function(){toast("ok","Đã sao chép nội dung để bạn gửi khách");});
    }else toast("err","Chưa chia sẻ được trên máy này, dùng Tải ảnh");
    return;
  }
  if(kind==="ship-mon-search"){
    var qEl=$("smQuery"), sEl=$("smShip");
    state.shipMon.query=qEl?qEl.value:"";
    state.shipMon.ship=sEl?sEl.value:"all";
    renderScreen();
    toast("ok","Đã lọc giám sát ship theo điều kiện tìm");
    return;
  }
  if(kind==="ship-mon-detail"){
    var mp=arg.split("|");
    openShipMonDetail(mp[0],mp[1],Number(mp[2])||0);
    return;
  }
  if(kind==="bill-capture"){ openBillCapture(); return; }
  if(kind==="bill-view"){ openBillView(arg); return; }
  if(kind==="partner-date-open"){ openPartnerRangePicker(); return; }
  if(kind==="partner-date-today"){
    if(state.partnerFrom===PARTNER_TODAY_DATE&&state.partnerTo===PARTNER_TODAY_DATE) return;
    state.partnerFrom=PARTNER_TODAY_DATE; state.partnerTo=PARTNER_TODAY_DATE;
    renderPreservingScroll();
    toast("ok","Đã về hôm nay "+fmtPartnerDate(PARTNER_TODAY_DATE));
    var todayBtn=content.querySelector(".partner-range-btn");
    if(todayBtn&&todayBtn.focus){
      focusNoScroll(todayBtn);
    }
    return;
  }
  if(kind==="partner-detail"){ openPartnerDetail(arg); return; }
  if(kind==="dispatch-select-all"){
    dispatchList().forEach(function(o){
      if(!o.ship) state.dispatchSelected[o.code]=true;
    });
    refreshDispatchBulk();
    return;
  }
  if(kind==="dispatch-clear"){
    state.dispatchSelected={};
    refreshDispatchBulk();
    return;
  }
  if(kind==="dispatch-bulk-assign"){ openDispatchBulkAssign(); return; }
  if(kind==="rules-add"){ openRuleForm(arg,null); return; }
  if(kind==="rules-edit"){
    var rp=arg.split("|"); openRuleForm(rp[0],Number(rp[1])); return;
  }
  if(kind==="rules-del"){
    var rd=arg.split("|"); openRuleDelete(rd[0],Number(rd[1])); return;
  }
  if(kind==="dispatch-detail"){ openDispatchDetail(arg); return; }
  if(kind==="export-ship"){ exportShipMonitorExcel(); return; }
  toast("err","Chưa thực hiện được, đã báo Admin");
  reportToAdmin(DEPTS[state.dept].user+" thao tác không thành công: "+label);
}

/* ================= Sự kiện ================= */
document.addEventListener("click",function(e){
  var deptBtn=e.target.closest("[data-dept]");
  if(deptBtn){ setDept(deptBtn.getAttribute("data-dept")); return; }
  var navToggle=e.target.closest("[data-nav-toggle]");
  if(navToggle){
    var gi=Number(navToggle.getAttribute("data-nav-toggle"));
    var isOpen=navToggle.getAttribute("aria-expanded")==="true";
    state.navOpen[state.dept+":"+gi]=!isOpen; renderNav();
    var againToggle=$("sideNav").querySelector('[data-nav-toggle="'+gi+'"]');
    if(againToggle) focusNoScroll(againToggle);
    return;
  }
  var goBtn=e.target.closest("[data-go]");
  if(goBtn){ go(goBtn.getAttribute("data-go")); return; }
  var deptBlock=e.target.closest("[data-open-dept]");
  if(deptBlock){ go(deptBlock.getAttribute("data-open-dept")); return; }
  var actBtnEl=e.target.closest("[data-act]");
  if(actBtnEl){ handleAct(actBtnEl.getAttribute("data-act"),actBtnEl.getAttribute("data-arg")||"",actBtnEl.getAttribute("data-label")||actBtnEl.textContent.trim(),actBtnEl); return; }
  var accHead=e.target.closest(".acc-head");
  if(accHead){
    /* Mở/thu thẻ: thẻ phía trên thu lại cũng không xô đầu thẻ đang bấm */
    withKeptPosition(function(){
      var accPanel=accHead.closest(".acc"), willOpen=accPanel.classList.contains("closed");
      accPanel.classList.toggle("closed",!willOpen);
      var tg=accPanel.querySelector(".acc-toggle");
      if(tg) tg.setAttribute("aria-expanded",String(willOpen));
    },accHead);
    return;
  }
  var pgBtn=e.target.closest("[data-page-go],[data-page-prev],[data-page-next]");
  if(pgBtn){
    if(pgBtn.disabled) return;
    var pagerEl=pgBtn.closest(".pager");
    var pagedBox=boxForPager(pagerEl);
    if(pagedBox&&pagedBox.hasAttribute("data-paged")){
      var curPage=Number(pagedBox.getAttribute("data-page"))||1;
      if(pgBtn.hasAttribute("data-page-prev")) curPage--;
      else if(pgBtn.hasAttribute("data-page-next")) curPage++;
      else curPage=Number(pgBtn.getAttribute("data-page-go"))||1;
      /* Phân trang giữ nguyên vị trí cuộn, không nhảy lên đầu danh sách */
      withKeptPosition(function(){
        pagedBox.setAttribute("data-page",String(curPage));
        applyPaged(pagedBox);
      },pagerEl);
      if(!document.activeElement||document.activeElement===document.body){
        var pgAgain=pagerEl.querySelector('[data-page-go="'+curPage+'"]')
          ||pagerEl.querySelector("[data-page-next]:not([disabled])")
          ||pagerEl.querySelector("[data-page-prev]:not([disabled])");
        if(pgAgain) focusNoScroll(pgAgain);
      }
    }
    return;
  }
  /* Chỉ chip lọc thật: hộp danh sách phân trang cũng mang data-filter
     nên bấm vào thẻ trong hộp không được nhận nhầm thành bấm chip */
  var fchip=e.target.closest(".fchip[data-filter]");
  if(fchip){
    var row=fchip.closest(".filter-row");
    /* Lọc giữ nguyên vị trí hàng chip đang bấm */
    withKeptPosition(function(){
      row.querySelectorAll("[data-filter]").forEach(function(b){b.setAttribute("aria-pressed",b===fchip?"true":"false");});
      var val=fchip.getAttribute("data-filter");
      var screenEl=fchip.closest(".screen");
      var pagedList=pagedBoxForControl(row);
      if(pagedList){
        pagedList.setAttribute("data-filter",val);
        pagedList.setAttribute("data-page","1");
        applyPaged(pagedList);
        return;
      }
      var rowsBox=screenEl?screenEl.querySelector("[data-rows]"):content.querySelector("[data-rows]");
      if(rowsBox){
        rowsBox.setAttribute("data-filter",val);
        applyRowFilter(rowsBox);
      }
    },row);
    return;
  }
  var shipPeriod=e.target.closest("[data-ship-period]");
  if(shipPeriod){
    var pk=shipPeriod.getAttribute("data-ship-period");
    if(pk==="custom"){
      openModal("Chọn kỳ giám sát","Chọn ngày bắt đầu và ngày kết thúc",
        '<div class="form-grid">'
        +fieldHTML(["from","Từ ngày","date","2026-12-09","",1])
        +fieldHTML(["to","Đến ngày","date","2026-12-15","",1])+'</div>',
        "Áp dụng",function(){
          var v=readForm([["from","Từ ngày","date","","",1],["to","Đến ngày","date","","",1]]);
          if(!v){toast("err","Chưa chọn đủ ngày");return;}
          function fmtD(x){return x.split("-").reverse().join("/");}
          state.shipMon.period="custom";
          state.shipMon.range=fmtD(v.from)+" → "+fmtD(v.to);
          closeModal(); renderScreen();
        });
      return;
    }
    state.shipMon.period=pk; renderScreen(); return;
  }
  var setJump=e.target.closest("[data-set-jump]");
  if(setJump){
    var jumpBlock=setJump.getAttribute("data-set-jump");
    var target=$("set-"+jumpBlock);
    if(target){
      /* Nhóm đang bị ẩn bởi tìm kiếm thì xóa tìm kiếm trước khi tới */
      if(target.style.display==="none"){
        var sInput=$("settingsSearch");
        if(sInput){ sInput.value=""; applySettingsSearch(); }
      }
      content.querySelectorAll("[data-set-nav]").forEach(function(item){
        item.classList.toggle("active",
          item.getAttribute("data-set-nav")===jumpBlock);
      });
      target.scrollIntoView({behavior:(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"),block:"start"});
    }
    return;
  }
  var errDeptBtn=e.target.closest("[data-err-dept]");
  if(errDeptBtn){
    errDeptFilter=errDeptBtn.getAttribute("data-err-dept");
    renderScreen();
    return;
  }
  var rulesDeptBtn=e.target.closest("[data-rules-dept]");
  if(rulesDeptBtn){
    state.rulesDept=rulesDeptBtn.getAttribute("data-rules-dept");
    renderScreen();
    return;
  }
  var shipTab=e.target.closest("[data-ship-tab]");
  if(shipTab){ state.shipTab=shipTab.getAttribute("data-ship-tab"); renderScreen({preserve:true,user:true}); return; }
  var moneyTab=e.target.closest("[data-money-tab]");
  if(moneyTab){
    withKeptPosition(function(){
      document.querySelectorAll("[data-money-tab]").forEach(function(b){b.setAttribute("aria-pressed",b===moneyTab?"true":"false");});
      $("moneyPanel").innerHTML=moneyRows(moneyTab.getAttribute("data-money-tab")==="today");
    },moneyTab);
    return;
  }
  var teamWeekBtn=e.target.closest("[data-team-week]");
  if(teamWeekBtn){
    var tw=Number(teamWeekBtn.getAttribute("data-team-week"));
    teamWeekOffset=(tw===0)?0:teamWeekOffset+tw;
    renderScreen(); return;
  }
  var calNav=e.target.closest("[data-cal-nav]");
  if(calNav){
    var step=Number(calNav.getAttribute("data-cal-nav"));
    state.calMonth+=step;
    if(state.calMonth<0){state.calMonth=11;state.calYear--;}
    if(state.calMonth>11){state.calMonth=0;state.calYear++;}
    renderScreen(); return;
  }
  var calModeBtn=e.target.closest("[data-cal-mode]");
  if(calModeBtn){
    var cp=calModeBtn.getAttribute("data-cal-date").split("|");
    var cy=Number(cp[0]),cm=Number(cp[1]),cd=Number(cp[2]);
    state.calModes[calKey(cy,cm,cd)]=calModeBtn.getAttribute("data-cal-mode");
    if(cy===2026&&cm===11&&cd>=15&&cd<=21&&state.scheduleWeek[MY_SALE])
      state.scheduleWeek[MY_SALE][cd-15]=calModeBtn.getAttribute("data-cal-mode");
    if(cm!==state.calMonth||cy!==state.calYear){state.calMonth=cm;state.calYear=cy;}
    closeModal();
    pushActivity(MY_SALE,"Đăng ký lịch "+calFmt(cy,cm,cd),CAL_MODES[state.calModes[calKey(cy,cm,cd)]][0]);
    toast("ok",MY_SALE+" đã đăng ký "+calFmt(cy,cm,cd)+": "+CAL_MODES[state.calModes[calKey(cy,cm,cd)]][0]);
    renderScreen(); return;
  }
  var calDay=e.target.closest("[data-cal-day]");
  if(calDay){
    var dp=calDay.getAttribute("data-cal-day").split("|");
    openCalDay(Number(dp[0]),Number(dp[1]),Number(dp[2]));
    return;
  }
  var sched=e.target.closest("[data-sched]");
  if(sched){
    sched.parentElement.querySelectorAll("[data-sched]").forEach(function(b){b.setAttribute("aria-pressed",b===sched?"true":"false");});
    toast("ok","Đã đăng ký "+sched.getAttribute("data-day")+": "+sched.getAttribute("data-sched"));
    return;
  }
});
/* Tìm kiếm trong danh sách: lọc theo tên tài khoản, mã đơn, mã phiếu
   (không dấu), kết hợp với chip lọc và phân trang hiện có */
document.addEventListener("input",function(e){
  if(e.target.id==="repOrders"||e.target.id==="repNew"||e.target.id==="f_orders"||e.target.id==="f_newOrders"){
    var isAdmin=e.target.id.indexOf("f_")===0;
    var oEl=$(isAdmin?"f_orders":"repOrders"), nEl=$(isAdmin?"f_newOrders":"repNew"),
        tEl=$(isAdmin?"fOldTxt":"repOldTxt");
    if(oEl&&nEl&&tEl) tEl.textContent=(oEl.value===""||nEl.value==="")
      ?"—":Math.max(0,Number(oEl.value)-Number(nEl.value));
    return;
  }
  if(!e.target.hasAttribute||!e.target.hasAttribute("data-list-search")) return;
  var screen=e.target.closest(".screen");
  var box=pagedBoxForControl(e.target);
  var q=normText(e.target.value.trim());
  /* Gõ tìm kiếm: ô tìm và con trỏ đứng yên, danh sách lọc tại chỗ */
  withKeptPosition(function(){
    if(box){
      box.setAttribute("data-q",q);
      box.setAttribute("data-page","1");
      applyPaged(box);
      return;
    }
    var rowsBox=screen?screen.querySelector("[data-rows]"):null;
    if(rowsBox){
      rowsBox.setAttribute("data-q",q);
      applyRowFilter(rowsBox);
    }
  },e.target);
});
function refreshSetDirty(el){
  var panel=el&&el.closest?el.closest("[data-set-block]"):null;
  if(!panel) return;
  var block=panel.getAttribute("data-set-block");
  var dirty=!!(SET_BLOCKS[block]&&setBlockDirty(block));
  var pillEl=panel.querySelector("[data-set-dirty]");
  if(pillEl) pillEl.hidden=!dirty;
  panel.classList.toggle("set-dirty",dirty);
  var footSt=panel.querySelector("[data-set-foot-st]");
  if(footSt) footSt.innerHTML=ic(dirty?"alert":"check","sm")
    +(dirty?"Có thay đổi chưa lưu":"Đã lưu");
  var navItem=content.querySelector('[data-set-nav="'+block+'"]');
  var dot=navItem?navItem.querySelector("[data-set-dot]"):null;
  if(dot) dot.hidden=!dirty;
  panel.querySelectorAll('[data-act="settings-save"],[data-act="settings-revert"]')
    .forEach(function(b){ b.disabled=!dirty; });
}
function onSettingsInput(el){
  var key=el.getAttribute("data-set-key");
  if(typeof markSettingsTouched==="function")markSettingsTouched(key);
  var d=settingsDraft();
  d[key]=el.type==="checkbox"?el.checked
    :el.type==="number"?(el.value===""?"":Number(el.value)):el.value;
  /* Chữ Bật/Tắt cạnh công tắc đổi ngay theo trạng thái mới */
  if(el.type==="checkbox"){
    var ctl=el.closest(".set-ctl");
    var st=ctl?ctl.querySelector("[data-set-state]"):null;
    if(st){
      st.textContent=el.checked?"Bật":"Tắt";
      st.classList.toggle("on",el.checked);
    }
  }
  refreshSetDirty(el);
}
/* Tìm kiếm cài đặt + xóa tìm kiếm: lọc tại chỗ, không vẽ lại màn */
document.addEventListener("input",function(e){
  if(e.target.id==="settingsSearch") applySettingsSearch();
});
document.addEventListener("click",function(e){
  var clear=e.target.closest?e.target.closest("[data-settings-clear]"):null;
  if(!clear) return;
  var input=$("settingsSearch");
  if(input){ input.value=""; applySettingsSearch(); input.focus({preventScroll:true}); }
});
document.addEventListener("change",function(e){
  if(!e.target.hasAttribute||!e.target.hasAttribute("data-settings-jump-select")) return;
  var target=$("set-"+e.target.value);
  if(!target) return;
  if(target.style.display==="none"){
    var sInput=$("settingsSearch");
    if(sInput){ sInput.value=""; applySettingsSearch(); }
  }
  target.scrollIntoView({behavior:(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"),block:"start"});
});
/* Điều hướng nhóm cài đặt nổi theo vị trí cuộn */
window.addEventListener("scroll",function(){
  var nav=content.querySelector(".set-nav");
  if(!nav) return;
  var active=null;
  content.querySelectorAll("[data-set-block]").forEach(function(panel){
    if(panel.style.display==="none") return;
    if(panel.getBoundingClientRect().top<=(state.mobile?300:180))
      active=panel.getAttribute("data-set-block");
  });
  nav.querySelectorAll("[data-set-nav]").forEach(function(item){
    item.classList.toggle("active",
      item.getAttribute("data-set-nav")===active);
  });
  var sel=nav.querySelector("[data-settings-jump-select]");
  if(sel&&active&&sel.value!==active) sel.value=active;
},{passive:true});
document.addEventListener("input",function(e){
  if(e.target.hasAttribute&&e.target.hasAttribute("data-set-key")
     &&e.target.type!=="checkbox") onSettingsInput(e.target);
});
document.addEventListener("change",function(e){
  if(e.target.hasAttribute&&e.target.hasAttribute("data-set-key")){
    onSettingsInput(e.target);
    return;
  }
  if(e.target.hasAttribute&&e.target.hasAttribute("data-dispatch-check")){
    var dCode=e.target.getAttribute("data-dispatch-check");
    if(e.target.checked) state.dispatchSelected[dCode]=true;
    else delete state.dispatchSelected[dCode];
    refreshDispatchBulk();
    return;
  }
  if(e.target.hasAttribute&&e.target.hasAttribute("data-page-size")){
    var pagerEl2=e.target.closest(".pager");
    var box2=boxForPager(pagerEl2);
    if(box2&&box2.hasAttribute("data-paged")){
      withKeptPosition(function(){
        box2.setAttribute("data-per-page",e.target.value==="50"?"50":"30");
        box2.setAttribute("data-page","1");
        applyPaged(box2);
      },pagerEl2);
    }
    return;
  }
  if(e.target.id==="setTheme"){ setTheme(e.target.checked); return; }
  if(e.target.hasAttribute&&e.target.hasAttribute("data-setting")){
    toast("ok","Đã "+(e.target.checked?"bật":"tắt")+" "+e.target.getAttribute("data-setting"));
    return;
  }
  if(e.target.hasAttribute&&e.target.hasAttribute("data-perm-level")){
    if(typeof markSettingsTouched==="function")markSettingsTouched("permLevels");
    settingsDraft().permLevels[e.target.getAttribute("data-perm-level")]=e.target.value;
    refreshSetDirty(e.target);
  }
});
function setTheme(dark){
  document.documentElement.setAttribute("data-theme",dark?"dark":"light");
  if($("themeLbl"))$("themeLbl").textContent=dark?"Sáng":"Tối";
  document.querySelectorAll("#setTheme").forEach(function(s){s.checked=dark;});
  document.querySelectorAll("[data-theme-state]").forEach(function(s){
    s.textContent=dark?"Bật":"Tắt";
    s.classList.toggle("on",dark);
  });
}
if($("themeBtn"))$("themeBtn").addEventListener("click",function(){
  setTheme(document.documentElement.getAttribute("data-theme")!=="dark");
});
function setMode(mobile){
  /* Đổi PC/mobile là cùng một màn: chụp vị trí trước khi đổi bố cục,
     vẽ lại xong neo về đúng thẻ đang xem */
  var saved=lastRenderedKey?captureViewState():null;
  state.mobile=mobile;
  shell.classList.toggle("mobile",mobile);
  document.body.classList.toggle("mobile-mode",mobile);
  if($("modePc"))$("modePc").setAttribute("aria-pressed",mobile?"false":"true");
  if($("modeMobile"))$("modeMobile").setAttribute("aria-pressed",mobile?"true":"false");
  if(saved) renderScreen({preserve:true,saved:saved});
  else renderScreen();
}
if($("modePc"))$("modePc").addEventListener("click",function(){setMode(false);});
if($("modeMobile"))$("modeMobile").addEventListener("click",function(){setMode(true);});
function bellGo(){ go(DEPTS[state.dept].bell); }
$("pcBell").addEventListener("click",bellGo);
$("mBell").addEventListener("click",bellGo);
$("headAcct").addEventListener("click",function(){ go(DEPTS[state.dept].acct); });
document.addEventListener("keydown",function(e){
  if(e.key==="Enter"&&e.target&&e.target.id==="smQuery"){
    e.preventDefault();
    handleAct("ship-mon-search","","Tìm",e.target);
  }
});
/* Tìm kiếm toàn cục: mã đơn, hoặc tên tài khoản để truy tìm mọi đơn,
   phiếu cân, thông báo và nhật ký liên quan tới tài khoản đó */
function openAccountSearch(query){
  var q=normText(query);
  if(!q) return;
  var orders=state.orders.filter(function(o){
    return normText(orderActorText(o)+" "+o.code+" "+o.cust).indexOf(q)>=0;
  });
  var tickets=state.weighTickets.filter(function(t){
    return normText(t.sale+" "+(t.khoBy||"")+" "+t.id+" "+t.prod).indexOf(q)>=0;
  });
  var notifs=[];
  [["Admin",state.adminNotifs],["Sale",state.deptNotifs.sale],["Kho",state.deptNotifs.kho],
   ["Vận đơn",state.deptNotifs.vandon],["Ship",state.deptNotifs.ship]].forEach(function(pair){
    (pair[1]||[]).forEach(function(n){
      if(normText(n.t+" "+n.s).indexOf(q)>=0) notifs.push({dept:pair[0],t:n.t,s:n.s});
    });
  });
  var acts=state.activityLog.filter(function(a){
    return normText(a.actor+" "+a.action+" "+a.detail).indexOf(q)>=0;
  });
  if(!orders.length&&!tickets.length&&!notifs.length&&!acts.length){
    toast("err","Không tìm thấy mã đơn hoặc tên tài khoản “"+query+"”. Chưa thực hiện được, đã báo Admin");
    reportToAdmin(DEPTS[state.dept].user+" tìm không thấy: "+query);
    return;
  }
  var summary='<div class="partner-summary">'
    +'<div class="ps"><b>'+orders.length+' đơn</b><span>Đơn liên quan</span></div>'
    +'<div class="ps"><b>'+tickets.length+' phiếu</b><span>Phiếu cân liên quan</span></div>'
    +'<div class="ps"><b>'+notifs.length+' thông báo</b><span>Thông báo liên quan</span></div>'
    +'<div class="ps"><b>'+acts.length+' thao tác</b><span>Nhật ký liên quan</span></div></div>';
  if(tickets.length) summary+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scale")+'</span><h3>Phiếu cân liên quan</h3></div><div class="rows">'
    +tickets.map(function(t){
      return rowHTML({t:t.id+" · "+t.prod,
        s:"Sale "+t.sale+" tạo phiếu"+(t.khoBy?" · Kho cân: "+t.khoBy:" · chờ Kho cân")+" · "+t.status+(t.kg?" · "+t.kg+" kg":""),
        badge:[t.status,t.status==="Đã cân xong"?"green":"amber"],acts:[]});
    }).join("")+'</div></div>';
  if(notifs.length) summary+='<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("bell")+'</span><h3>Thông báo liên quan</h3></div><div class="rows">'
    +notifs.slice(0,8).map(function(n){
      return rowHTML({t:n.t,s:n.dept+" · "+n.s,acts:[]});
    }).join("")+'</div></div>';
  if(acts.length) summary+='<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("history")+'</span><h3>Nhật ký thao tác</h3></div><div class="rows">'
    +acts.slice(0,8).map(function(a){
      return rowHTML({t:a.actor+" · "+a.action,s:a.dept+" · "+a.time+(a.detail?" · "+a.detail:""),badge:a.badge,acts:[]});
    }).join("")+'</div></div>';
  openOrderDetails("Kết quả tìm: "+query,
    "Đơn, phiếu, thông báo và nhật ký theo tên tài khoản / mã đơn",
    orders.slice(0,20).map(function(o){return orderDetailOf(o,o.ship||"Chưa gán ship");}),
    orders.length,summary,"Ship");
}
if($("globalSearch")) $("globalSearch").addEventListener("keydown",function(e){
  if(e.key!=="Enter") return;
  var raw=e.target.value.trim();
  if(!raw) return;
  var code="#"+raw.replace(/^#/,"").trim();
  var found=findOrder(code);
  if(found) openDetail(code+"|Trạng thái:"+stageLabel(found)+"|Khách:"+found.cust+" · "+found.phone
    +"|Địa chỉ:"+found.addr+"|COD:"+fmtMoney(found.stage==="done"?(found.codCollected||0):found.cod)
    +(found.ship?"|Ship:"+found.ship:"|Ship:Chưa gán")
    +(found.assignedBy?"|Người gán:"+found.assignedBy:"")
    +(found.packedBy?"|Đóng gói:"+found.packedBy:"")
    +(found.sale?"|Sale tạo đơn:"+found.sale:""));
  else openAccountSearch(raw);
});
var pagedResizeTimer=null, lastPcLayout=null;
window.addEventListener("resize",function(){
  clearTimeout(pagedResizeTimer);
  pagedResizeTimer=setTimeout(function(){
    var pc=isPcLayout();
    if(lastPcLayout!=null&&pc!==lastPcLayout){
      /* Qua mốc PC/mobile: phân trang ẩn/hiện, giữ thẻ đang nhìn */
      withKeptPosition(applyAllPaged);
    }else applyAllPaged();
    lastPcLayout=pc;
  },120);
});
/* Chuột cần (PC) / giữ lâu (mobile) trên mục sidebar, tab dưới và
   lưới Chức năng: menu Đổi tên · Hủy. Giữ lâu xong không kích hoạt
   cú bấm chuyển màn ngay sau đó. */
document.addEventListener("contextmenu",function(e){
  var t=e.target.closest("[data-rename]");
  if(!t) return;
  e.preventDefault();
  if(navMenuEl&&navMenuTarget&&navMenuTarget.el===t) return;
  openNavMenu(t,e.clientX,e.clientY);
});
var navPressTimer=null, navPressStart=null;
function cancelNavPress(){
  if(navPressTimer){ clearTimeout(navPressTimer); navPressTimer=null; }
  navPressStart=null;
}
document.addEventListener("pointerdown",function(e){
  if(e.pointerType!=="touch"&&e.pointerType!=="pen") return;
  var t=e.target.closest("[data-rename]");
  if(!t) return;
  cancelNavPress();
  navPressStart={x:e.clientX,y:e.clientY};
  navPressTimer=setTimeout(function(){
    navPressTimer=null;
    navSuppressClickUntil=Date.now()+700;
    openNavMenu(t,navPressStart?navPressStart.x:e.clientX,
      navPressStart?navPressStart.y:e.clientY);
  },550);
},true);
document.addEventListener("pointermove",function(e){
  if(navPressStart&&Math.hypot(e.clientX-navPressStart.x,e.clientY-navPressStart.y)>10)
    cancelNavPress();
},true);
["pointerup","pointercancel"].forEach(function(ev){
  document.addEventListener(ev,cancelNavPress,true);
});
document.addEventListener("scroll",function(){ cancelNavPress(); },true);
document.addEventListener("click",function(e){
  var menuBtn=e.target.closest("[data-nav-menu]");
  if(menuBtn){
    e.preventDefault(); e.stopPropagation();
    if(menuBtn.getAttribute("data-nav-menu")==="rename") openNavRename();
    else closeNavMenu();
    return;
  }
  if(Date.now()<navSuppressClickUntil){
    navSuppressClickUntil=0;
    e.preventDefault(); e.stopPropagation();
    return;
  }
  if(navMenuEl){
    closeNavMenu();
    e.preventDefault(); e.stopPropagation();
  }
},true);
document.addEventListener("keydown",function(e){
  if(e.key==="Escape"&&navMenuEl) closeNavMenu();
});
window.addEventListener("resize",closeNavMenu);
/* Đặt lại dữ liệu về snapshot ban đầu để test nhiều vòng:
   khôi phục toàn bộ state trong trang, giữ bộ phận/màn/chế độ
   PC-mobile đang xem. Không ghi gì ra hệ thống thật. */

/* ================= KẾ TOÁN · HCNS · THU NGÂN =================
   Ba bộ phận tách riêng, mỗi bộ phận một màn hình, menu riêng,
   tab dưới Mobile riêng, thông báo và Quy trình & Quy định riêng.
   Cùng nhân bản khung bộ phận mẫu chuẩn: sidebar xanh Vitot đậm
   liền nội dung sáng PC, 5 số chính ở Tổng quan, Cần chú ý, bảng
   dt-table có TỔNG theo lọc, chip lọc, tìm không dấu, phân trang
   dùng chung. Bấm một dòng mở chi tiết mở rộng ngay bên dưới bảng. */
DEPTS.ketoan={name:"Kế toán", user:"Bùi Linh", role:"Kế toán", initial:"B",
  home:"tong-quan-kiem-soat", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-kiem-soat","Tổng quan","shield"],["doi-soat-thu-ngan","Thu ngân","receipt"],
        ["tra-phi-ship-nha","Phí ship","truck"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["Kiểm soát nội bộ",[["tong-quan-kiem-soat","Tổng quan kiểm soát","shield"],
      ["doi-soat-thu-ngan","Đối soát thu ngân","receipt"],
      ["tra-phi-ship-nha","Phí ship nhà","truck"],
      ["doi-soat-tien-hang-ngay","Đối soát tiền ngày","money"],
      ["kiem-soat-nhap-xuat-kho","Kiểm soát kho","box"]],"shield"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
DEPTS.hcns={name:"HCNS", user:"Bùi Linh", role:"HCNS", initial:"B",
  home:"tong-quan-nhan-su", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-nhan-su","Tổng quan","users"],["cham-cong","Chấm công","clock"],
        ["nghi-phep","Nghỉ phép","flag"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["HCNS",[["tong-quan-nhan-su","Tổng quan nhân sự","users"],
      ["nhan-su","Nhân sự","users"],["cham-cong","Chấm công","clock"],
      ["lich-lam-viec","Lịch làm việc","cal"],["nghi-phep","Nghỉ phép","flag"],
      ["hop-dong","Hợp đồng & hồ sơ","file"],["luong","Lương thưởng/phạt","money"]],"users"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
DEPTS.thungan={name:"Thu ngân", user:"Thu ngân trực ca", role:"Thu ngân", initial:"T",
  home:"tong-quan-thu-tien", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-thu-tien","Tổng quan","wallet"],["cod-ship-nop","COD","receipt"],
        ["doi-soat-cuoi-ngay","Đối soát","check"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["Thu ngân",[["tong-quan-thu-tien","Tổng quan thu tiền","wallet"],
      ["cod-ship-nop","COD ship nộp","receipt"],
      ["tien-mat-chuyen-khoan","Tiền mặt · CK","money"],
      ["doi-soat-cuoi-ngay","Đối soát cuối ngày","check"],
      ["phi-ship-quay","Phí ship tại quầy","truck"],
      ["bao-cao-ca","Báo cáo ca","chart"]],"wallet"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
["ketoan","hcns","thungan"].forEach(function(dk){
  DEPTS[dk].groups.forEach(function(g){ g[1].forEach(function(it){
    TITLES[dk+":"+it[0]]=it[1]; }); });
  TITLES[dk+":chuc-nang"]="Tất cả chức năng";
});
state.deptNotifs.ketoan=[
  {type:"he-thong",t:"COD còn thiếu 2.960.000đ",s:"Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · hạn nộp đủ trước 22:00",unread:true},
  {type:"he-thong",t:"Phí ship nhà hôm nay cần trả 2.160.000đ",s:"54 đơn của 5 ship nhà · trả ngày hôm sau 16/12, không trừ vào COD",unread:true},
  {type:"he-thong",t:"Kho chênh lệch Cua thịt Y8 −0,5 kg",s:"Phiếu kiểm KK-1512-01 · Bùi Thúy Hằng chờ giải trình, Kế toán theo dõi chốt",unread:false}
];
state.deptNotifs.hcns=[
  {type:"he-thong",t:"3 đơn nghỉ phép chờ duyệt",s:"Hà Thị Kim, Giang Ngọc Bích, Đỗ Văn Chiến · Bùi Linh duyệt trong hôm nay",unread:true},
  {type:"he-thong",t:"Hợp đồng Hoàng Thị Quỳnh hết hạn 31/12/2026",s:"Còn 16 ngày · Bùi Linh chuẩn bị gia hạn và bổ sung hồ sơ",unread:true},
  {type:"he-thong",t:"Hà Thị Kim chưa đặt PIN đăng nhập",s:"Sale · chưa đặt PIN, chưa cài key POS · nhắc đặt PIN trong hôm nay",unread:false}
];
state.deptNotifs.thungan=[
  {type:"he-thong",t:"2 ship còn thiếu COD 2.960.000đ",s:"Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · chốt trước 22:00",unread:true},
  {type:"he-thong",t:"Phí ship book còn cần trả tại quầy 360.500đ",s:"Ahamove còn 322.500đ · GrabExpress còn 38.000đ",unread:true},
  {type:"he-thong",t:"Đối soát cuối ngày chưa chốt",s:"Thu ngân trực ca chốt tiền mặt, chuyển khoản, COD và phí trả quầy trước khi bàn giao ca",unread:false}
];
RULES.ketoan={
  process:[
    ["Đối soát thu ngân","đối chiếu COD ship nộp, tiền mặt tại quầy, chuyển khoản khách và phí ship book thu ngân đã trả tại quầy với số hệ thống; còn lệch ghi rõ hạng mục, số tiền, tên tài khoản liên quan và hạn chốt trong ngày."],
    ["Trả phí ship cho ship nhà","phí ship nhà tính theo đơn đã giao của từng ship, trả ngày hôm sau; xác nhận đã trả từng ship, ghi rõ số tiền và ngày trả."],
    ["Đối soát tiền ngày","mỗi ngày đối chiếu tiền hệ thống cần thu với tiền thực tế đã về tài khoản công ty và tại quầy; chênh lệch cần rõ nguyên nhân trước khi chốt ngày."],
    ["Kiểm soát nhập xuất của kho","theo dõi phiếu nhập, phiếu xuất và kiểm kho từng mặt hàng; tồn thực tế lệch tồn sổ cần có giải trình của Kho, Kế toán xác nhận chốt chênh lệch."]
  ],
  rules:[
    "Kế toán chỉ kiểm soát nội bộ 4 phần: đối soát thu ngân, trả phí ship ship nhà, đối soát tiền hằng ngày và kiểm soát nhập xuất kho.",
    "COD nộp đủ 100% theo bill trước 22:00 cùng ngày; phí ship trả riêng, không trừ vào COD.",
    "Phí ship nhà trả ngày hôm sau theo từng ship; chưa trả ghi rõ còn cần trả, không gộp chung một khoản.",
    "Mọi đối soát, xác nhận trả phí và chốt chênh lệch đều ghi tên tài khoản người thực hiện để truy tìm khi cần.",
    "Số tiền hiển thị đầy đủ dấu .000, dòng TỔNG cộng đúng các dòng đang hiện sau lọc và tìm kiếm."
  ]
};
RULES.hcns={
  process:[
    ["Chấm công và lịch làm việc","theo dõi vào ca, ra ca mọi bộ phận; giờ làm = ra ca − vào ca, thiếu 1 lần nhấn là 0 giờ; lịch tuần Offline / Online / Parttime / Nghỉ rõ theo từng người."],
    ["Nghỉ phép","duyệt hoặc từ chối đơn nghỉ trong ngày, ghi rõ người duyệt; đơn đã duyệt hiện ngay trên chấm công và lịch làm việc."],
    ["Hợp đồng & hồ sơ","hợp đồng sắp hết hạn nhắc trước 45 ngày để gia hạn; hồ sơ thiếu giấy tờ ghi rõ mục thiếu và hạn bổ sung."],
    ["Lương thưởng/phạt","bảng lương 13 cột: (1) lương cơ bản, (2) ngày công tự lấy chấm công, (3) lương ngày công, (4) giờ OT duyệt, (5) trực trưa, (6) tiền làm thêm, (7) KPI thưởng doanh thu, (8) đánh giá quản lí, (9) phụ cấp, (10) tạm ứng, (11) phạt âm kho/âm quỹ tự lấy lỗi, (12) BHXH, (13) tổng tiền."],
    ["Nhân sự mới","thêm nhân sự ghi rõ tên tài khoản, bộ phận, vai trò; nhắc đặt PIN và cài key POS ngay trong ngày đầu."]
  ],
  rules:[
    "PIN và key POS chỉ hiện trạng thái Đã đặt, Đã cài hay Chưa cài, không hiện giá trị.",
    "Hồ sơ nhân sự thiếu giấy tờ cần ghi rõ mục thiếu và hạn bổ sung, không để trống trạng thái.",
    "Giờ làm = ra ca − vào ca; thiếu 1 lần nhấn chấm công là 0 giờ, không tính công.",
    "Mọi duyệt nghỉ, chốt lương và sửa hồ sơ đều ghi tên tài khoản người thực hiện để truy tìm khi cần."
  ]
};
RULES.thungan={
  process:[
    ["Nhận COD ship nộp","ship nộp đủ 100% vào tài khoản công ty trước 22:00 kèm bill chuyển khoản hoặc ảnh chụp bill; Thu ngân xác nhận COD kèm bill trên từng ship, còn thiếu nhắc nộp và ghi rõ tên tài khoản ship, số tiền, hạn bổ sung trong ngày."],
    ["Thu tiền mặt / chuyển khoản tại quầy","tiền mặt kiểm đếm thực tế ngay khi nhận, bàn giao quỹ ghi rõ số tiền và người nhận; chuyển khoản đối chiếu sao kê rồi mới ghi đã thu; thu công nợ khách sỉ ghi rõ số tiền, hình thức thu và phần còn nợ."],
    ["Trả phí ship book tại quầy","phí book đối tác trả tại quầy ngay sau giao, ghi rõ đơn vị và số tiền đã trả; phí ship nhà trả ngày hôm sau, không trả tại quầy."],
    ["Đối soát cuối ngày","đối chiếu tiền mặt, chuyển khoản, COD ship nộp và phí ship đã trả tại quầy với hệ thống; còn lệch ghi rõ hạng mục, số tiền và việc cần làm trước khi chốt."],
    ["Báo cáo ca và bàn giao","chốt ca kèm bàn giao quỹ ghi rõ số quỹ và người nhận; báo cáo ca gửi Kế toán hoặc tải CSV; mọi thao tác hiện trong Nhật ký thao tác Thu ngân với tên người thực hiện và giờ."]
  ],
  rules:[
    "COD nộp đủ 100% theo bill trước 22:00 cùng ngày; phí ship trả riêng, không trừ vào COD.",
    "Tiền mặt tại quầy kiểm đếm khi nhận và khi bàn giao ca; lệch quỹ báo ngay Kế toán và June (Admin), không tự sửa số.",
    "Chuyển khoản chỉ ghi đã thu khi đã đối chiếu sao kê ngân hàng.",
    "Mọi thao tác kiểm đếm, bàn giao quỹ, đối chiếu sao kê, xác nhận COD, thu công nợ, trả phí, chốt ca và chốt đối soát đều ghi tên tài khoản người thực hiện và giờ trong Nhật ký thao tác Thu ngân.",
    "Số tiền hiển thị đầy đủ dấu .000, dòng TỔNG cộng đúng các dòng đang hiện sau lọc và tìm kiếm."
  ]
};

/* ----- Dữ liệu Kế toán · HCNS · Thu ngân (state để Đặt lại dữ liệu khôi phục) ----- */
state.ktOpen={};            /* màn -> id dòng đang mở chi tiết dưới bảng */
state.ktWeekDept="all";     /* lọc bộ phận ở Lịch làm việc */
state.ktCod=[
  {id:"son",ship:"Lê Tuấn Sơn",orders:12,must:6240000,paid:6240000,st:"Đã nộp đủ",tone:"green",
   detail:[["Đơn đã giao","12 đơn"],["COD cần nộp","6.240.000đ"],["Đã nộp","6.240.000đ lúc 19:48"],["Người đối soát","Bùi Linh"]]},
  {id:"chien",ship:"Đỗ Văn Chiến",orders:9,must:4815000,paid:4815000,st:"Đã nộp đủ",tone:"green",
   detail:[["Đơn đã giao","9 đơn"],["COD cần nộp","4.815.000đ"],["Đã nộp","4.815.000đ lúc 19:35"],["Người đối soát","Bùi Linh"]]},
  {id:"dan",ship:"Nguyễn Bá Dần",orders:14,must:7930000,paid:6470000,st:"Còn thiếu",tone:"amber",
   detail:[["Đơn đã giao","14 đơn"],["COD cần nộp","7.930.000đ"],["Đã nộp","6.470.000đ lúc 20:05"],["Còn thiếu","1.460.000đ · đơn #251121 COD 860.000đ, #251134 COD 600.000đ"],["Hạn bổ sung","Trước 22:00 hôm nay"],["Người đối soát","Bùi Linh"]]},
  {id:"bao",ship:"Nguyễn Gia Bảo",orders:8,must:3965000,paid:3965000,st:"Đã nộp đủ",tone:"green",
   detail:[["Đơn đã giao","8 đơn"],["COD cần nộp","3.965.000đ"],["Đã nộp","3.965.000đ lúc 18:57"],["Người đối soát","Bùi Linh"]]},
  {id:"hoang",ship:"Nguyễn Xuân Hoàng",orders:11,must:5612500,paid:4112500,st:"Còn thiếu",tone:"amber",
   detail:[["Đơn đã giao","11 đơn"],["COD cần nộp","5.612.500đ"],["Đã nộp","4.112.500đ lúc 20:12"],["Còn thiếu","1.500.000đ · đơn #251098 COD 1.500.000đ khách hẹn chuyển khoản"],["Hạn bổ sung","Trước 22:00 hôm nay"],["Người đối soát","Bùi Linh"]]}
];
/* Phí ship nhà: phí theo đơn đã giao của từng ship
   (40.000đ/đơn · 54 đơn = 2.160.000đ, khớp SHIP VITOT hôm nay),
   trả ngày hôm sau, không trừ vào COD */
state.ktShipPay=state.ktCod.map(function(x){
  return {id:x.id,ship:x.ship,orders:x.orders,fee:x.orders*40000,paid:0,
    payDay:"16/12/2026",st:"Chờ trả ngày hôm sau",tone:"amber"};
});
/* Đối soát thu ngân: số hệ thống so với thu ngân báo / thực tế */
state.ktCashier=[
  {id:"tn-cod",name:"COD ship nộp",src:"5 ship nhà nộp vào tài khoản công ty",sys:28562500,real:25602500,st:"Còn thiếu",tone:"amber",
   detail:[["Số hệ thống","28.562.500đ COD cần nộp theo bill"],["Thu ngân báo đã nộp","25.602.500đ vào tài khoản công ty"],["Còn thiếu","2.960.000đ · Nguyễn Bá Dần 1.460.000đ, Nguyễn Xuân Hoàng 1.500.000đ"],["Hạn bổ sung","Trước 22:00 hôm nay"],["Người thu ngân","Thu ngân trực ca"],["Kế toán đối soát","Bùi Linh"]]},
  {id:"tn-tien-mat",name:"Tiền mặt tại quầy",src:"Khách mua tại cửa hàng · phiếu thu PT-1512-03",sys:2418000,real:2418000,st:"Khớp",tone:"green",
   detail:[["Số hệ thống","2.418.000đ phiếu thu tiền mặt"],["Thực tế kiểm đếm","2.418.000đ"],["Chênh lệch","0đ"],["Người thu ngân","Thu ngân trực ca"],["Kế toán đối soát","Bùi Linh"]]},
  {id:"tn-ck",name:"Chuyển khoản khách hàng",src:"41 giao dịch · sao kê ngân hàng 11:40",sys:16920580,real:16920580,st:"Khớp",tone:"green",
   detail:[["Số hệ thống","16.920.580đ · 41 giao dịch"],["Sao kê ngân hàng","16.920.580đ"],["Chênh lệch","0đ"],["Người thu ngân","Thu ngân trực ca"],["Kế toán đối soát","Bùi Linh"]]},
  {id:"tn-phi-quay",name:"Phí ship book thu ngân đã trả tại quầy",src:"SHIP NỘI THÀNH, Ahamove, GrabExpress",sys:1645500,real:1285000,st:"Còn cần trả",tone:"amber",
   detail:[["Phí book thực tế đối tác","1.645.500đ"],["Thu ngân đã trả tại quầy","1.285.000đ"],["Còn cần trả","360.500đ · Ahamove 322.500đ, GrabExpress 38.000đ"],["Việc cần làm","Thu ngân trả nốt tại quầy ngay khi đối tác giao xong"],["Người thu ngân","Thu ngân trực ca"],["Kế toán đối soát","Bùi Linh"]]}
];
/* Đối soát tiền ngày: hệ thống cần thu (COD + tiền mặt +
   chuyển khoản) so với tiền thực tế đã về; hôm nay khớp số
   đối soát thu ngân ở trên */
state.ktDaily=[
  {id:"d15",day:"15/12/2026",codSys:28562500,codReal:25602500,cash:2418000,bank:16920580,st:"Chưa chốt",tone:"amber"},
  {id:"d14",day:"14/12/2026",codSys:26120000,codReal:24920000,cash:2865000,bank:15000000,st:"Đã chốt còn lệch",tone:"amber"},
  {id:"d13",day:"13/12/2026",codSys:25940000,codReal:25940000,cash:3120000,bank:15650000,st:"Đã chốt khớp",tone:"green"},
  {id:"d12",day:"12/12/2026",codSys:23480000,codReal:23480000,cash:2640000,bank:14120000,st:"Đã chốt khớp",tone:"green"},
  {id:"d11",day:"11/12/2026",codSys:19850000,codReal:19000000,cash:2310000,bank:11640000,st:"Đã chốt còn lệch",tone:"amber"},
  {id:"d10",day:"10/12/2026",codSys:20460000,codReal:20460000,cash:2480000,bank:13540000,st:"Đã chốt khớp",tone:"green"},
  {id:"d09",day:"09/12/2026",codSys:19120000,codReal:19120000,cash:2190000,bank:12810000,st:"Đã chốt khớp",tone:"green"}
];
/* Nhân sự: tên tài khoản hiện rõ, trạng thái hôm nay khớp màn Chấm công */
var KT_DEPT_LBL={quantri:"Quản trị & Tối ưu",mkt:"MKT Ads",sale:"Sale",shopee:"Shopee",kho:"Kho",vandon:"Vận đơn",ship:"Ship",ketoan:"Kế toán",hcns:"HCNS",thungan:"Thu ngân",admin:"Admin"};
var KT_DEPT_TONE={quantri:"teal",mkt:"orange",sale:"blue",shopee:"orange",kho:"green",vandon:"amber",ship:"orange",ketoan:"teal",hcns:"blue",thungan:"blue",admin:"purple"};
function ktPerson(name,dept,role,pin,key,mode,inT,flag,contractEnd,doc){
  return {name:name,dept:dept,role:role,pin:pin,key:key,mode:mode,in:inT,flag:flag||"",
    contractEnd:contractEnd,doc:doc||"Đủ hồ sơ"};
}
state.ktRoster=SALE9.map(function(n){
    var a=state.attendanceToday[n]||{mode:"",in:"",flag:""};
    var ends={"Hoàng Thị Quỳnh":"31/12/2026","Vũ Thùy Linh":"30/06/2027","Giang Ngọc Bích":"31/03/2027",
      "Nguyễn Thị Thanh Trúc":"30/04/2027","Lê Thị Tâm":"31/05/2027","Hà Thị Kim":"28/02/2027",
      "Nguyễn Thị Mai Phương":"31/07/2027","Bùi Ngọc Trúc Linh":"31/08/2027","Mai Thị Viện":"30/09/2027"};
    var keys={"Vũ Thùy Linh":"Đã cài","Giang Ngọc Bích":"Đã cài","Lê Thị Tâm":"Đã cài"};
    return ktPerson(n,"sale","Sale",n==="Hà Thị Kim"?"Chưa đặt":"Đã đặt",
      keys[n]||"Chưa cài",a.mode,a.in,a.flag,ends[n],
      n==="Hoàng Thị Quỳnh"?"Thiếu bản sao CCCD":"Đủ hồ sơ");
  }).concat([
    ktPerson("Đoàn Thị Phương Mai","kho","Quản lí Kho","Đã đặt","Đã cài","Offline","07:45","","30/06/2027"),
    ktPerson("Bùi Thúy Hằng","kho","Kho","Đã đặt","Chưa cài","Offline","07:50","","15/01/2027","Thiếu giấy khám sức khỏe"),
    ktPerson("Đoàn Thị Lành","kho","Kho","Đã đặt","Chưa cài","Offline","07:52","","31/03/2027"),
    ktPerson("Vận đơn trực ca","vandon","Điều phối giao hàng","Đã đặt","Đã cài","Offline","07:30","","30/04/2027"),
    ktPerson("Lê Tuấn Sơn","ship","Ship nhà","Đã đặt","Đã cài","Offline","07:15","","31/05/2027"),
    ktPerson("Đỗ Văn Chiến","ship","Ship nhà","Đã đặt","Đã cài","Offline","07:20","","30/06/2027"),
    ktPerson("Nguyễn Bá Dần","ship","Ship nhà","Đã đặt","Đã cài","Offline","07:10","","31/07/2027"),
    ktPerson("Nguyễn Gia Bảo","ship","Ship nhà","Đã đặt","Đã cài","Offline","07:25","","31/01/2027"),
    ktPerson("Nguyễn Xuân Hoàng","ship","Ship nhà","Đã đặt","Đã cài","Offline","07:18","","31/08/2027"),
    ktPerson("Bùi Linh","ketoan","Kế toán","Đã đặt","Đã cài","Offline","08:00","","31/12/2027"),
    ktPerson("Thu ngân trực ca","thungan","Thu ngân","Đã đặt","Đã cài","Offline","07:40","","31/12/2027"),
    ktPerson("June","quantri","Quản trị & Tối ưu","Đã đặt","Đã cài","Offline","08:10","","—"),
    ktPerson("MKT Ads trực ca","mkt","Quảng cáo & lead","Đã đặt","Đã cài","Offline","08:05","","31/12/2027"),
    ktPerson("Shopee trực ca","shopee","Kênh bán Shopee","Đã đặt","Đã cài","Offline","08:05","","31/12/2027"),
    ktPerson("June","admin","Admin","Đã đặt","Đã cài","Offline","08:10","","—")
  ]);
state.ktLeave=[
  {id:"np1",name:"Hà Thị Kim",dept:"sale",from:"22/12/2026",to:"23/12/2026",days:2,reason:"Việc gia đình",st:"Chờ duyệt",by:""},
  {id:"np2",name:"Giang Ngọc Bích",dept:"sale",from:"24/12/2026",to:"24/12/2026",days:1,reason:"Khám sức khỏe",st:"Chờ duyệt",by:""},
  {id:"np3",name:"Đỗ Văn Chiến",dept:"ship",from:"28/12/2026",to:"29/12/2026",days:2,reason:"Về quê",st:"Chờ duyệt",by:""},
  {id:"np4",name:"Hà Thị Kim",dept:"sale",from:"15/12/2026",to:"15/12/2026",days:1,reason:"Nghỉ phép hôm nay",st:"Đã duyệt",by:"Bùi Linh"},
  {id:"np7",name:"Đoàn Thị Lành",dept:"kho",from:"28/12/2026",to:"30/12/2026",days:3,reason:"Việc gia đình",st:"Chờ duyệt",by:""},
  {id:"np5",name:"Bùi Thúy Hằng",dept:"kho",from:"10/12/2026",to:"10/12/2026",days:1,reason:"Việc riêng",st:"Đã duyệt",by:"Bùi Linh"},
  {id:"np6",name:"Nguyễn Xuân Hoàng",dept:"ship",from:"20/12/2026",to:"21/12/2026",days:2,reason:"Việc gia đình",st:"Từ chối",by:"Bùi Linh"}
];
state.ktSalary=[
  {id:"l1",name:"Vũ Thùy Linh",dept:"sale",base:9000000,bonus:4200000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l2",name:"Giang Ngọc Bích",dept:"sale",base:8500000,bonus:3100000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l3",name:"Hoàng Thị Quỳnh",dept:"sale",base:8000000,bonus:1200000,fine:200000,st:"Còn phạt chưa nộp",tone:"amber"},
  {id:"l4",name:"Đoàn Thị Phương Mai",dept:"kho",base:11000000,bonus:1500000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l5",name:"Bùi Thúy Hằng",dept:"kho",base:8000000,bonus:900000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l6",name:"Vận đơn trực ca",dept:"vandon",base:10000000,bonus:1000000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l7",name:"Lê Tuấn Sơn",dept:"ship",base:7000000,bonus:2600000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l8",name:"Nguyễn Bá Dần",dept:"ship",base:7000000,bonus:3400000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l9",name:"Bùi Linh",dept:"ketoan",base:12000000,bonus:1000000,fine:0,st:"Đã chi",tone:"green"},
  {id:"l10",name:"Thu ngân trực ca",dept:"thungan",base:8500000,bonus:600000,fine:0,st:"Đã chi",tone:"green"}
];

/* ----- Hàm dùng chung của bộ phận ----- */
function ktSum(list,key){ return list.reduce(function(t,x){return t+(x[key]||0);},0); }
function ktMoneyCell(label,v,cls){
  return '<td class="dt-num '+(cls||"")+'" data-label="'+esc(label)+'">'
    +(v?esc(fmtMoney(v)):"—")+'</td>';
}
function ktSigned(v){
  if(!v) return "0đ";
  return (v>0?"+":"−")+fmtMoney(Math.abs(v));
}
function ktKpis(list){
  return '<div class="kpi-grid admin-kpis">'+list.map(kpiHTML).join("")+'</div>';
}
function ktAttention(rows){
  return '<div class="attention"><h3>'+ic("alert")+'Cần chú ý</h3><div class="rows">'
    +rows.map(function(a){
      return '<div class="row"><div class="r-main"><b>'+esc(a[0])+'</b><span>'+esc(a[1])
        +'</span></div><div class="row-actions"><button type="button" class="btn tinted sm" data-go="'
        +esc(a[2])+'"><span class="btn-label">'+esc(a[3])+'</span></button></div></div>';
    }).join("")+'</div></div>';
}
function ktFilters(list){
  return '<div class="filter-row" role="group" aria-label="Lọc danh sách">'
    +list.map(function(f,i){
      return '<button type="button" class="fchip" data-filter="'+esc(f[0])
        +'" aria-pressed="'+(i===0)+'">'+esc(f[1])+'</button>';
    }).join("")+'</div>';
}
function ktDetailBtn(screen,id,open){
  return actBtn([open?"Thu gọn":"Chi tiết","kt-detail",screen+"|"+id,
    open?"gray":"tinted",open?"chev-up":"eye"],true);
}
/* Chi tiết mở rộng hết ngay bên dưới bảng, không mở box hẹp */
function ktDetailPanel(title,sub,rows){
  return '<div class="panel kt-detail"><div class="panel-head"><span class="chip green">'
    +ic("eye")+'</span><h3>'+esc(title)+'</h3>'
    +(sub?pill(sub,"grey"):"")+'</div>'
    +rows.map(function(r){
      return '<div class="d-row"><span>'+esc(r[0])+'</span><b>'+esc(r[1])+'</b></div>';
    }).join("")+'</div>';
}
function ktTableScreen(o){
  var h=(o.filters?ktFilters(o.filters):"");
  h+=dtPanel(o.icon,o.tone,o.title,o.headPill||"",
    listSearchHTML(o.search)+dtPagedWrap(o.table,o.empty||"Chưa có dòng nào"));
  if(o.detail) h+=o.detail;
  return h;
}
function ktStatusOf(p){
  if(p.employmentStatus==="Đã nghỉ"||p.active===false) return ["Đã nghỉ","grey","nghi"];
  if(p.mode==="Nghỉ phép"||p.mode==="Nghỉ") return ["Nghỉ","grey","nghi"];
  if(p.in) return ["Đang làm","green","dang-lam"];
  return ["Chưa vào ca","amber","chua-vao"];
}
function ktLeaveWait(){ return state.ktLeave.filter(function(x){return x.st==="Chờ duyệt";}); }
function ktContractSoon(){
  var soon={"31/12/2026":16,"15/01/2027":31,"31/01/2027":47};
  return state.ktRoster.filter(function(p){return soon[p.contractEnd]!=null&&soon[p.contractEnd]<=45;});
}

/* ----- Tổng quan kiểm soát nội bộ ----- */
function ktDailySys(x){ return x.codSys+x.cash+x.bank; }
function ktDailyReal(x){ return x.codReal+x.cash+x.bank; }
function ktKhoDiffItems(){
  return state.inventory.filter(function(x){return x.real!==x.book;});
}
function ktSlipsToday(list){
  return list.filter(function(x){
    return !x.cancelled&&String(x.time||"").indexOf("hôm nay")>=0; });
}
CUSTOM.ktHome=function(){
  var codThieu=state.ktCod.reduce(function(t,x){return t+(x.must-x.paid);},0);
  var shipThieu=state.ktCod.filter(function(x){return x.must>x.paid;}).length;
  var feeTotal=ktSum(state.ktShipPay,"fee");
  var feeCon=state.ktShipPay.reduce(function(t,x){return t+(x.fee-x.paid);},0);
  var feeOrders=ktSum(state.ktShipPay,"orders");
  var today=state.ktDaily[0];
  var diffItems=ktKhoDiffItems();
  var inToday=ktSlipsToday(state.stockIn), outToday=ktSlipsToday(state.stockOut);
  var inDone=inToday.filter(function(x){return x.status==="Đã nhập";}).length;
  var inWait=inToday.length-inDone;
  var h=ktKpis([
    ["receipt","COD còn thiếu",fmtMoney(codThieu).replace("đ","<small>đ</small>"),
      shipThieu+" ship chưa nộp đủ · hạn 22:00 hôm nay","warn","",""],
    ["truck","Phí ship nhà",fmtMoney(feeCon).replace("đ","<small>đ</small>"),
      feeOrders+" đơn của "+state.ktShipPay.length+" ship · trả 16/12","","",""],
    ["money","Tiền đã về",fmtMoney(ktDailyReal(today)).replace("đ","<small>đ</small>"),
      "Cần thu "+fmtMoney(ktDailySys(today))+" · còn thiếu "+fmtMoney(codThieu),"warn","",""],
    ["box","Kho chênh lệch",diffItems.length+" <small>mặt hàng</small>",
      diffItems.length?diffItems.map(function(x){
        return x.prod+" "+(x.real-x.book>0?"+":"−")+fmtQty(Math.abs(x.real-x.book))+" "+x.unit;
      }).join(" · ")+" · chờ Kho giải trình":"Tồn thực tế khớp tồn sổ",
      diffItems.length?"warn":"","",""],
    ["list","Phiếu nhập / xuất",(inToday.length+outToday.length)+" <small>phiếu</small>",
      inDone+" nhập đã về"+(inWait?" · "+inWait+" chờ hàng về":"")+" · "+outToday.length+" xuất","","",""]
  ]);
  h+=ktAttention([
    ["COD còn thiếu "+fmtMoney(codThieu)+" của "+shipThieu+" ship",
     "Nguyễn Bá Dần thiếu 1.460.000đ · Nguyễn Xuân Hoàng thiếu 1.500.000đ · chốt trước 22:00",
     "doi-soat-thu-ngan","Đối soát thu ngân"],
    ["Phí ship nhà còn cần trả "+fmtMoney(feeCon),
     feeOrders+" đơn của 5 ship nhà · trả ngày hôm sau 16/12, không trừ vào COD",
     "tra-phi-ship-nha","Trả phí ship"],
    ["Kho chênh lệch "+diffItems.length+" mặt hàng chờ giải trình",
     "Cua thịt Y8 tồn sổ 42 kg, thực tế 41,5 kg · phiếu kiểm KK-1512-01",
     "kiem-soat-nhap-xuat-kho","Kiểm soát kho"]
  ]);
  h+='<div class="bento">'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("money")
    +'</span><h3>Đối soát tiền</h3><button type="button" class="link-btn" data-go="doi-soat-tien-hang-ngay">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>Cần thu</span></div><div class="r-amt">'
    +esc(fmtMoney(ktDailySys(today)))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Tiền thực tế đã về</span></div><div class="r-amt">'
    +esc(fmtMoney(ktDailyReal(today)))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Chênh lệch · COD ship chưa nộp đủ</span></div><div class="r-amt">'
    +esc(ktSigned(ktDailyReal(today)-ktDailySys(today)))+'</div></div>'
    +'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("box")
    +'</span><h3>Kiểm soát kho</h3><button type="button" class="link-btn" data-go="kiem-soat-nhap-xuat-kho">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>Phiếu nhập đã về / chờ hàng về</span></div><div class="r-amt">'
    +inDone+" / "+inWait+' phiếu</div></div>'
    +'<div class="row"><div class="r-main"><span>Phiếu xuất hôm nay</span></div><div class="r-amt">'
    +outToday.length+' phiếu</div></div>'
    +'<div class="row"><div class="r-main"><span>Mặt hàng tồn lệch chờ giải trình</span></div><div class="r-amt">'
    +diffItems.length+' mặt hàng</div></div>'
    +'</div></div></div>';
  return h;
};

/* ----- Đối soát thu ngân ----- */
CUSTOM.ktCashier=function(){
  var open=state.ktOpen["doi-soat-thu-ngan"];
  var rows=state.ktCashier.map(function(x){
    var lech=x.real-x.sys;
    return '<tr data-cat="'+(lech?"con-lech":"khop")+'" data-kt-row="doi-soat-thu-ngan|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.src+" "+x.st+" Thu ngân trực ca Bùi Linh")
      +'" data-sys="'+x.sys+'" data-real="'+x.real+'" data-lech="'+lech+'">'
      +dtNameCell("Hạng mục",x.name,x.src)
      +ktMoneyCell("Số hệ thống",x.sys)
      +ktMoneyCell("Báo / thực tế",x.real)
      +'<td class="dt-num" data-label="Chênh lệch">'
      +(lech?'<span class="kt-num-neg">'+esc(ktSigned(lech))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","doi-soat-thu-ngan|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.ktCashier.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"receipt",tone:"green",title:"Đối soát thu ngân · 15/12/2026",
    headPill:pill("Thu ngân trực ca","grey"),
    search:"Tìm hạng mục, nguồn tiền, tên tài khoản…",
    filters:[["all","Tất cả"],["khop","Đã khớp"],["con-lech","Còn lệch"]],
    empty:"Chưa có hạng mục đối soát nào",
    table:dtTable("Bảng đối soát thu ngân",
      [["Hạng mục","dt-left"],["Số hệ thống"],["Báo / thực tế"],
       ["Chênh lệch"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("hạng mục",state.ktCashier.length,"Chênh lệch = thực tế − số hệ thống")
      +'<td class="dt-num" data-label="Số hệ thống" data-total="sys" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktCashier,"sys")))+'</td>'
      +'<td class="dt-num" data-label="Báo / thực tế" data-total="real" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktCashier,"real")))+'</td>'
      +'<td class="dt-num" data-label="Chênh lệch" data-total="lech" data-total-format="money">'
      +esc(fmtMoney(state.ktCashier.reduce(function(t,x){return t+(x.real-x.sys);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.st,cur.detail):""
  });
};

/* ----- Trả phí ship cho ship nhà ----- */
CUSTOM.ktShipPay=function(){
  var open=state.ktOpen["tra-phi-ship-nha"];
  var rows=state.ktShipPay.map(function(x){
    var con=x.fee-x.paid;
    var acts=[[open===x.id?"Thu gọn":"Chi tiết","kt-detail","tra-phi-ship-nha|"+x.id,
      open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]];
    if(con>0) acts.push(["Xác nhận đã trả","kt-pay-ship",x.id,"primary","check"]);
    return '<tr data-cat="'+(con?"cho-tra":"da-tra")+'" data-kt-row="tra-phi-ship-nha|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.ship+" ship nhà phí ship "+x.st)+'" data-orders="'+x.orders
      +'" data-fee="'+x.fee+'" data-paid="'+x.paid+'" data-con="'+con+'">'
      +dtNameCell("Ship",x.ship,"Ship nhà · 40.000đ/đơn đã giao")
      +dtCell("Đơn đã giao",x.orders+" đơn")
      +ktMoneyCell("Phí cần trả",x.fee)
      +ktMoneyCell("Đã trả",x.paid)
      +'<td class="dt-num" data-label="Còn cần trả">'
      +(con?'<span class="kt-num-neg">'+esc(fmtMoney(con))+'</span>':"—")+'</td>'
      +dtCell("Ngày trả",esc(x.payDay),"dt-center")
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell(acts)
      +'</tr>';
  }).join("");
  var cur=state.ktShipPay.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"truck",tone:"green",title:"Phí ship nhà · đơn 15/12/2026",
    headPill:pill("Trả ngày hôm sau","amber"),
    search:"Tìm theo tên tài khoản ship…",
    filters:[["all","Tất cả"],["cho-tra","Chờ trả"],["da-tra","Đã trả"]],
    empty:"Chưa có ship nhà nào",
    table:dtTable("Bảng trả phí ship theo từng ship nhà",
      [["Ship","dt-left"],["Đơn đã giao"],["Phí cần trả"],["Đã trả"],
       ["Còn cần trả"],["Ngày trả","dt-center"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("ship",state.ktShipPay.length,"Phí ship trả riêng, không trừ vào COD")
      +'<td class="dt-num" data-label="Đơn đã giao" data-total="orders" data-total-format="don">'
      +ktSum(state.ktShipPay,"orders")+' đơn</td>'
      +'<td class="dt-num" data-label="Phí cần trả" data-total="fee" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktShipPay,"fee")))+'</td>'
      +'<td class="dt-num" data-label="Đã trả" data-total="paid" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktShipPay,"paid")))+'</td>'
      +'<td class="dt-num" data-label="Còn cần trả" data-total="con" data-total-format="money">'
      +esc(fmtMoney(state.ktShipPay.reduce(function(t,x){return t+(x.fee-x.paid);},0)))+'</td>'
      +dtCell("Ngày trả","—","dt-center")+dtCell("Trạng thái","—","dt-center")
      +dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel("Phí ship của "+cur.ship,cur.st,[
      ["Đơn đã giao",cur.orders+" đơn · 40.000đ/đơn"],
      ["Phí cần trả",fmtMoney(cur.fee)],
      ["Đã trả",cur.paid?fmtMoney(cur.paid):"0đ"],
      ["Còn cần trả",fmtMoney(cur.fee-cur.paid)],
      ["Ngày trả",cur.payDay+" · trả ngày hôm sau, không trả tại quầy"],
      ["COD","Nộp riêng 100% theo bill trước 22:00, không trừ phí ship vào COD"],
      ["Kế toán xác nhận","Bùi Linh"]]):""
  });
};

/* ----- Đối soát COD ----- */
CUSTOM.ktCod=function(title,cashier){
  var open=state.ktOpen["doi-soat-cod"];
  var rows=state.ktCod.map(function(x){
    var thieu=x.must-x.paid;
    return '<tr data-cat="'+(thieu?"con-thieu":"du")+'" data-kt-row="doi-soat-cod|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.ship+" "+x.st+" COD")+'" data-orders="'+x.orders
      +'" data-must="'+x.must+'" data-paid="'+x.paid+'" data-thieu="'+thieu+'">'
      +dtNameCell("Ship",x.ship,"Ship nhà · hạn nộp đủ trước 22:00")
      +dtCell("Đơn đã giao",x.orders+" đơn")
      +ktMoneyCell("COD cần nộp",x.must)
      +ktMoneyCell("Đã nộp",x.paid)
      +'<td class="dt-num" data-label="Còn thiếu">'
      +(thieu?'<span class="kt-num-neg">'+esc(fmtMoney(thieu))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell((cashier?(thieu
          ?[["Xác nhận COD","tn-cod-confirm",x.id,"primary","receipt"],
            ["Nhắc nộp","tn-cod-remind",x.id,"gray","bell"]]
          :[x.billUrl?["Xem bill","tn-cod-bill-view",x.id,"tinted","img"]
            :["Kèm bill","tn-cod-bill-add",x.id,"tinted","receipt"]]):[])
        .concat([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","doi-soat-cod|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]]))
      +'</tr>';
  }).join("");
  var cur=state.ktCod.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"receipt",tone:"green",title:title||"Đối soát COD ship nhà · 15/12/2026",
    headPill:pill("Hạn 22:00","amber"),
    search:"Tìm theo tên tài khoản ship…",
    filters:[["all","Tất cả"],["con-thieu","Còn thiếu"],["du","Đã nộp đủ"]],
    empty:"Chưa có ship nào",
    table:dtTable("Bảng đối soát COD theo ship",
      [["Ship","dt-left"],["Đơn đã giao"],["COD cần nộp"],["Đã nộp"],
       ["Còn thiếu"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("ship",state.ktCod.length,"COD nộp đủ 100% theo bill, phí ship trả riêng")
      +'<td class="dt-num" data-label="Đơn đã giao" data-total="orders" data-total-format="don">'
      +ktSum(state.ktCod,"orders")+' đơn</td>'
      +'<td class="dt-num" data-label="COD cần nộp" data-total="must" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktCod,"must")))+'</td>'
      +'<td class="dt-num" data-label="Đã nộp" data-total="paid" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.ktCod,"paid")))+'</td>'
      +'<td class="dt-num" data-label="Còn thiếu" data-total="thieu" data-total-format="money">'
      +esc(fmtMoney(state.ktCod.reduce(function(t,x){return t+(x.must-x.paid);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel("COD của "+cur.ship,cur.st,cur.detail):""
  });
};

/* ----- Đối soát tiền ngày ----- */
CUSTOM.ktDaily=function(){
  var open=state.ktOpen["doi-soat-tien-hang-ngay"];
  var rows=state.ktDaily.map(function(x){
    var sys=ktDailySys(x), real=ktDailyReal(x), lech=real-sys;
    return '<tr data-cat="'+(lech?"con-lech":"khop")+'" data-kt-row="doi-soat-tien-hang-ngay|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.day+" "+x.st)+'" data-sys="'+sys+'" data-real="'+real
      +'" data-lech="'+lech+'">'
      +dtNameCell("Ngày",x.day,x.id==="d15"?"Hôm nay · COD còn thiếu, chưa chốt":"Đối soát tiền trong ngày")
      +ktMoneyCell("Cần thu",sys)
      +ktMoneyCell("Thực tế đã về",real)
      +'<td class="dt-num" data-label="Chênh lệch">'
      +(lech?'<span class="kt-num-neg">'+esc(ktSigned(lech))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([[open===x.id?"Thu gọn":"Chi tiết","kt-detail","doi-soat-tien-hang-ngay|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.ktDaily.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"money",tone:"green",title:"Đối soát tiền ngày · 09–15/12/2026",
    headPill:pill("7 ngày","grey"),
    search:"Tìm theo ngày…",
    filters:[["all","Tất cả"],["khop","Đã khớp"],["con-lech","Còn lệch"]],
    empty:"Chưa có ngày đối soát nào",
    table:dtTable("Bảng đối soát tiền hằng ngày",
      [["Ngày","dt-left"],["Cần thu"],["Thực tế đã về"],
       ["Chênh lệch"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("ngày",state.ktDaily.length,"Cần thu = COD + tiền mặt + chuyển khoản")
      +'<td class="dt-num" data-label="Cần thu" data-total="sys" data-total-format="money">'
      +esc(fmtMoney(state.ktDaily.reduce(function(t,x){return t+ktDailySys(x);},0)))+'</td>'
      +'<td class="dt-num" data-label="Thực tế đã về" data-total="real" data-total-format="money">'
      +esc(fmtMoney(state.ktDaily.reduce(function(t,x){return t+ktDailyReal(x);},0)))+'</td>'
      +'<td class="dt-num" data-label="Chênh lệch" data-total="lech" data-total-format="money">'
      +esc(fmtMoney(state.ktDaily.reduce(function(t,x){return t+ktDailyReal(x)-ktDailySys(x);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel("Tiền ngày "+cur.day,cur.st,[
      ["COD cần nộp",fmtMoney(cur.codSys)],
      ["COD thực tế đã nộp",fmtMoney(cur.codReal)],
      ["Tiền mặt tại quầy",fmtMoney(cur.cash)+" · đã kiểm đếm khớp"],
      ["Chuyển khoản khách hàng",fmtMoney(cur.bank)+" · đã đối chiếu sao kê khớp"],
      ["Cần thu",fmtMoney(ktDailySys(cur))],
      ["Thực tế đã về",fmtMoney(ktDailyReal(cur))],
      ["Chênh lệch",ktSigned(ktDailyReal(cur)-ktDailySys(cur))
        +(cur.codReal<cur.codSys?" · COD ship chưa nộp đủ":"")],
      ["Kế toán đối soát","Bùi Linh"]]):""
  });
};

/* ----- Kiểm soát nhập xuất của kho ----- */
