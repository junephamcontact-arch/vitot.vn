"use strict";
function tnLogAdd(action,detail){
  state.tnLog.unshift({at:nowTime(),by:TN_ME,action:action,detail:detail||""});
  pushActivity(TN_ME,action,detail||"");
  if(state.tnClosed) state.tnClosed.stale=true;
}
function tnShipThieuText(){
  return state.ktCod.filter(function(x){return x.must>x.paid;})
    .map(function(x){return x.ship+" thiếu "+fmtMoney(x.must-x.paid);})
    .join(" · ");
}
function tnSync(){
  var codPaid=ktSum(state.ktCod,"paid"), codMust=ktSum(state.ktCod,"must"),
      codThieu=codMust-codPaid;
  var tm1=tnRow(state.tnTien,"tm1"), tm2=tnRow(state.tnTien,"tm2"),
      ck1=tnRow(state.tnTien,"ck1"), ck2=tnRow(state.tnTien,"ck2"),
      ck3=tnRow(state.tnTien,"ck3");
  var phiDoiTac=state.tnPhiQuay.filter(function(x){return x.type==="Đối tác";});
  var phiBook=ktSum(phiDoiTac,"feeBook"), phiPaid=ktSum(phiDoiTac,"paid"),
      phiCon=phiBook-phiPaid;
  /* COD từng ship */
  state.ktCod.forEach(function(x){
    var thieu=x.must-x.paid;
    x.st=thieu?"Còn thiếu":"Đã nộp đủ"; x.tone=thieu?"amber":"green";
    x.detail=[["Đơn đã giao",x.orders+" đơn"],
      ["COD cần nộp",fmtMoney(x.must)],
      ["Đã nộp",fmtMoney(x.paid)+(x.paidAt?" lúc "+x.paidAt:"")]];
    if(thieu){
      var extra=!x.confirmedBy&&x.id==="dan"
        ?" · đơn #251121 COD 860.000đ, #251134 COD 600.000đ"
        :!x.confirmedBy&&x.id==="hoang"
        ?" · đơn #251098 COD 1.500.000đ khách hẹn chuyển khoản":"";
      x.detail.push(["Còn thiếu",fmtMoney(thieu)+extra]);
      x.detail.push(["Hạn bổ sung","Trước 22:00 hôm nay"]);
    }
    x.detail.push(["Bill kèm theo",
      x.billVia?x.billVia+" · "+x.billAt+" hôm nay":"Chưa kèm bill"]);
    x.detail.push(["Người xác nhận COD",
      x.confirmedBy?x.confirmedBy+" · "+x.confirmedAt+" hôm nay":"Chưa xác nhận"]);
    x.detail.push(["Kế toán đối soát","Bùi Linh"]);
  });
  /* Tiền mặt · CK */
  tm1.st=tm1.counted===tm1.amount?"Đã kiểm đếm"
    :"Kiểm đếm lệch "+fmtMoney(Math.abs(tm1.counted-tm1.amount));
  tm1.tone=tm1.counted===tm1.amount?"green":"amber";
  tm1.detail=[["Nguồn thu","Tiền mặt khách mua tại cửa hàng"],
    ["Số hệ thống",fmtMoney(tm1.amount)+" phiếu thu tiền mặt"],
    ["Kiểm đếm thực tế",fmtMoney(tm1.counted)],
    ["Chênh lệch",ktSigned(tm1.counted-tm1.amount)],
    ["Người bàn giao","Vũ Thùy Linh"],["Chứng từ","Phiếu thu PT-1512-03"],
    ["Người kiểm đếm",tm1.countedBy+(tm1.countedAt?" · "+tm1.countedAt+" hôm nay":"")]];
  tm2.amount=tm2.fundAmount;
  tm2.st="Đã bàn giao"+(tm2.fundAt?" "+tm2.fundAt:""); tm2.tone="blue";
  tm2.src="Bàn giao quỹ "+(tm2.fundAt||"");
  tm2.detail=[["Nội dung","Quỹ tiền mặt tại quầy, dùng trả phí ship book và hoàn tiền khách"],
    ["Số quỹ bàn giao",fmtMoney(tm2.fundAmount)],
    ["Người bàn giao",tm2.fundBy],["Người nhận",tm2.fundTo],
    ["Bàn giao lúc",(tm2.fundAt||"")+" hôm nay"]];
  ck1.count=ck1.bankCount+" giao dịch";
  ck1.st=ck1.bank===ck1.amount?"Đã đối chiếu sao kê"
    :"Sao kê lệch "+fmtMoney(Math.abs(ck1.bank-ck1.amount));
  ck1.tone=ck1.bank===ck1.amount?"green":"amber";
  ck1.detail=[["Nguồn thu","Khách chuyển khoản vào tài khoản công ty"],
    ["Số hệ thống",fmtMoney(ck1.amount)],
    ["Sao kê ngân hàng",fmtMoney(ck1.bank)+" · "+ck1.bankCount+" giao dịch"],
    ["Chênh lệch",ktSigned(ck1.bank-ck1.amount)],
    ["Chứng từ","Sao kê ngân hàng "+ck1.bankAt],
    ["Người đối chiếu",ck1.bankBy+(ck1.bankAt?" · "+ck1.bankAt+" hôm nay":"")]];
  ck2.amount=codPaid;
  ck2.st=codThieu?"Còn thiếu "+fmtMoney(codThieu):"Đã nộp đủ COD";
  ck2.tone=codThieu?"amber":"green";
  ck2.detail=[["COD cần nộp",fmtMoney(codMust)],["Đã nộp",fmtMoney(codPaid)]];
  if(codThieu){
    ck2.detail.push(["Còn thiếu",fmtMoney(codThieu)+" · "+tnShipThieuText()]);
    ck2.detail.push(["Hạn bổ sung","Trước 22:00 hôm nay"]);
  }
  ck2.detail.push(["Người đối chiếu",TN_ME]);
  ck3.st=ck3.debtRemain?"Còn nợ "+fmtMoney(ck3.debtRemain):"Đã thu đủ công nợ";
  ck3.tone=ck3.debtRemain?"amber":"green";
  ck3.detail=[["Đối tượng","Nhà hàng khách sỉ"],
    ["Đã thu",fmtMoney(ck3.amount)],
    ["Còn cần thu",ck3.debtRemain
      ?fmtMoney(ck3.debtRemain)+" · hạn 20/12/2026 · Kế toán theo dõi":"0đ"],
    ["Người thu",ck3.debtBy+(ck3.debtAt?" · "+ck3.debtAt+" hôm nay":"")]];
  /* Đối soát cuối ngày */
  var ds={}; state.tnDoiSoat.forEach(function(x){ds[x.id]=x;});
  ds.ds1.sys=codMust; ds.ds1.real=codPaid;
  ds.ds1.st=codThieu?"Còn thiếu":"Khớp"; ds.ds1.tone=codThieu?"amber":"green";
  ds.ds1.detail=[["Số hệ thống",fmtMoney(codMust)+" COD cần nộp theo bill"],
    ["Thực tế đã nộp",fmtMoney(codPaid)+" vào tài khoản công ty"]];
  if(codThieu){
    ds.ds1.detail.push(["Còn thiếu",fmtMoney(codThieu)+" · "+tnShipThieuText()]);
    ds.ds1.detail.push(["Việc cần làm",
      "Nhắc ship bổ sung đủ trước 22:00, phí ship trả riêng không trừ vào COD"]);
  }
  ds.ds1.detail.push(["Người đối soát",TN_ME]);
  ds.ds2.sys=tm1.amount; ds.ds2.real=tm1.counted;
  ds.ds2.st=tm1.counted===tm1.amount?"Khớp":"Còn lệch";
  ds.ds2.tone=tm1.counted===tm1.amount?"green":"amber";
  ds.ds2.detail=[["Số hệ thống",fmtMoney(tm1.amount)+" phiếu thu tiền mặt"],
    ["Thực tế kiểm đếm",fmtMoney(tm1.counted)],
    ["Chênh lệch",ktSigned(tm1.counted-tm1.amount)],
    ["Người kiểm đếm",tm1.countedBy+(tm1.countedAt?" · "+tm1.countedAt+" hôm nay":"")]];
  ds.ds3.sys=ck1.amount; ds.ds3.real=ck1.bank;
  ds.ds3.st=ck1.bank===ck1.amount?"Khớp":"Còn lệch";
  ds.ds3.tone=ck1.bank===ck1.amount?"green":"amber";
  ds.ds3.detail=[["Số hệ thống",fmtMoney(ck1.amount)+" · "+ck1.bankCount+" giao dịch"],
    ["Sao kê ngân hàng",fmtMoney(ck1.bank)],
    ["Chênh lệch",ktSigned(ck1.bank-ck1.amount)],
    ["Người đối chiếu",ck1.bankBy+(ck1.bankAt?" · "+ck1.bankAt+" hôm nay":"")]];
  ds.ds4.sys=phiBook; ds.ds4.real=phiPaid;
  ds.ds4.st=phiCon?"Còn cần trả":"Khớp"; ds.ds4.tone=phiCon?"amber":"green";
  ds.ds4.detail=[["Phí book thực tế đối tác",fmtMoney(phiBook)],
    ["Đã trả tại quầy",fmtMoney(phiPaid)]];
  if(phiCon){
    ds.ds4.detail.push(["Còn cần trả",fmtMoney(phiCon)+" · "
      +phiDoiTac.filter(function(x){return x.feeBook>x.paid;})
        .map(function(x){return x.name+" "+fmtMoney(x.feeBook-x.paid);}).join(", ")]);
    ds.ds4.detail.push(["Việc cần làm",
      "Trả nốt tại quầy ngay khi đối tác giao xong, ghi rõ đơn vị"]);
  }
  ds.ds4.detail.push(["Người đối soát",TN_ME]);
  if(ds.ds5.confirmedBy)
    ds.ds5.detail=[["Đơn hàng","#251102 khách hủy trước giao"],
      ["Đã hoàn","860.000đ chuyển khoản"],["Người duyệt","June (Admin)"],
      ["Người xác nhận đối soát",ds.ds5.confirmedBy+" · "+ds.ds5.confirmedAt+" hôm nay"]];
  /* Phí ship tại quầy */
  state.tnPhiQuay.forEach(function(x){
    var con=x.feeBook-x.paid;
    if(x.type==="Ship nhà"){
      x.st="Trả ngày hôm sau"; x.tone="blue";
      x.detail=[["Đơn hôm nay",x.orders+" đơn"],
        ["Phí ship nhà",fmtMoney(x.feeBook)],
        ["Đã trả tại quầy","0đ · phí ship nhà trả ngày hôm sau, không trả tại quầy"],
        ["Người theo dõi",TN_ME]];
      if(x.remindedAt) x.detail.push(["Đã nhắc Kế toán trả phí",
        TN_ME+" · "+x.remindedAt+" hôm nay"]);
    }else{
      x.st=con?"Còn cần trả":"Đã trả đủ tại quầy";
      x.tone=con?"amber":"green";
      x.detail=[["Đơn hôm nay",x.orders+" đơn"],
        ["Phí book thực tế",fmtMoney(x.feeBook)],
        ["Đã trả tại quầy",fmtMoney(x.paid)
          +(x.paidAt?" · "+x.paidBy+" trả lúc "+x.paidAt+" hôm nay":" · trả ngay sau giao")],
        ["Còn cần trả",con?fmtMoney(con)+" · trả nốt khi đối tác giao xong các đơn còn lại":"0đ"],
        ["Người trả",x.paidBy]];
    }
  });
  /* Đồng bộ sang Kế toán: đối soát thu ngân + tiền ngày */
  var kc={}; (state.ktCashier||[]).forEach(function(x){kc[x.id]=x;});
  if(kc["tn-cod"]){ kc["tn-cod"].sys=codMust; kc["tn-cod"].real=codPaid;
    kc["tn-cod"].st=codThieu?"Còn thiếu":"Khớp";
    kc["tn-cod"].tone=codThieu?"amber":"green"; }
  if(kc["tn-tien-mat"]){ kc["tn-tien-mat"].real=tm1.counted;
    kc["tn-tien-mat"].st=tm1.counted===tm1.amount?"Khớp":"Còn lệch";
    kc["tn-tien-mat"].tone=tm1.counted===tm1.amount?"green":"amber"; }
  if(kc["tn-ck"]){ kc["tn-ck"].real=ck1.bank;
    kc["tn-ck"].st=ck1.bank===ck1.amount?"Khớp":"Còn lệch";
    kc["tn-ck"].tone=ck1.bank===ck1.amount?"green":"amber"; }
  if(kc["tn-phi-quay"]){ kc["tn-phi-quay"].sys=phiBook;
    kc["tn-phi-quay"].real=phiPaid;
    kc["tn-phi-quay"].st=phiCon?"Còn cần trả":"Khớp";
    kc["tn-phi-quay"].tone=phiCon?"amber":"green"; }
  if(state.ktDaily&&state.ktDaily[0]){
    state.ktDaily[0].codSys=codMust; state.ktDaily[0].codReal=codPaid;
    state.ktDaily[0].cash=tm1.counted; state.ktDaily[0].bank=ck1.bank;
  }
}
tnSync();
function tnLogHTML(limit){
  var list=limit?state.tnLog.slice(0,limit):state.tnLog;
  return '<div class="panel"><div class="panel-head"><span class="chip blue">'
    +ic("history")+'</span><h3>Nhật ký thao tác Thu ngân</h3>'
    +pill(state.tnLog.length+" thao tác · ghi tên người thực hiện","grey")+'</div>'
    +(list.length?'<div class="rows">'+list.map(function(l){
      return '<div class="row"><div class="r-main"><b>'+esc(l.action)+'</b>'
        +'<div class="tn-log-meta">'+esc(l.by)+" · "+esc(l.at)+" hôm nay"
        +(l.detail?" · "+esc(l.detail):"")+'</div></div></div>';
    }).join("")+'</div>'
    :'<div class="rows"><div class="row"><div class="r-main"><b>Chưa có thao tác nào trong ca</b>'
      +'<div class="tn-log-meta">Thao tác trên từng dòng sẽ ghi vết người thực hiện và giờ tại đây.</div></div></div></div>')
    +'</div>';
}
function tnMoneyField(name,label,value){
  return [name,label,"number",String(value||""),"Ví dụ: 1.000.000",1];
}
function tnNoteField(){
  return ["note","Ghi chú","textarea","","Ghi chú thêm nếu có",0];
}
function tnOpenCodConfirm(id,billOnly){
  var x=tnRow(state.ktCod,id); if(!x) return;
  var thieu=x.must-x.paid;
  if(!billOnly&&thieu<=0){ toast("ok",x.ship+" đã nộp đủ COD"); return; }
  var proof={done:false,url:"",via:""};
  var fields=billOnly?[tnNoteField()]
    :[tnMoneyField("amount","Số tiền COD nộp bổ sung (đ)",thieu),tnNoteField()];
  var body='<div class="d-row"><span>Ship</span><b>'+esc(x.ship)+'</b></div>'
    +'<div class="d-row"><span>COD cần nộp</span><b>'+esc(fmtMoney(x.must))+'</b></div>'
    +'<div class="d-row"><span>Đã nộp</span><b>'+esc(fmtMoney(x.paid))+'</b></div>'
    +(thieu?'<div class="d-row"><span>Còn thiếu</span><b>'+esc(fmtMoney(thieu))
      +' · hạn trước 22:00 hôm nay</b></div>':"")
    +fields.map(fieldHTML).join("")
    +'<p style="margin:10px 0;font-size:13px;color:var(--muted)">'
    +'Kèm bill chuyển khoản hoặc chụp lại bill để đối soát, có bill rồi bấm xác nhận.</p>'
    +'<div class="photo-box" id="tnBillBox"><div id="tnBillInner">'
    +ic("receipt")+'<div>Chưa có bill nộp COD</div>'
    +'<div class="proof-actions">'
    +'<button type="button" class="btn tinted sm" id="tnBillCapture">'
    +ic("camera")+'Chụp lại bill</button>'
    +'<button type="button" class="btn gray sm" id="tnBillUpload">'
    +ic("img")+'Tải bill chuyển khoản</button></div></div></div>'
    +'<input type="file" id="tnBillCaptureInput" accept="image/*" '
    +'capture="environment" hidden>'
    +'<input type="file" id="tnBillUploadInput" accept="image/*" hidden>';
  openModal(billOnly?"Kèm bill COD · "+x.ship:"Xác nhận COD kèm bill · "+x.ship,
    TN_ME+" xác nhận · phí ship trả riêng, không trừ vào COD",
    body,billOnly?"Lưu bill":"Xác nhận đã nhận COD",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập đủ số tiền COD"); return; }
      if(!proof.done){
        toast("err","Chưa có bill — tải bill chuyển khoản hoặc chụp lại bill rồi bấm xác nhận nhé");
        var cap=$("tnBillCapture"); if(cap) cap.focus({preventScroll:true});
        return;
      }
      var amount=billOnly?0:Number(v.amount);
      if(!billOnly&&(amount<=0||amount>thieu)){
        toast("err","Số tiền nộp từ 1đ đến "+fmtMoney(thieu)+" còn thiếu");
        return;
      }
      x.paid+=amount; x.paidAt=nowTime();
      x.billVia=proof.via; x.billAt=nowTime(); x.billUrl=proof.url;
      x.confirmedBy=TN_ME; x.confirmedAt=nowTime();
      tnSync();
      var con=x.must-x.paid;
      tnLogAdd(billOnly?"Kèm bill COD của "+x.ship
          :"Xác nhận COD "+fmtMoney(amount)+" của "+x.ship,
        proof.via+" kèm theo · đã nộp "+fmtMoney(x.paid)+"/"+fmtMoney(x.must)
        +(con?" · còn thiếu "+fmtMoney(con):" · đã nộp đủ")
        +(v.note?" · "+v.note.trim():""));
      pushNotif("ship","he-thong",
        TN_ME+" đã xác nhận COD của "+x.ship,
        (amount?fmtMoney(amount)+" kèm bill · ":"Bill kèm theo · ")
        +(con?"còn thiếu "+fmtMoney(con)+", hạn trước 22:00":"đã nộp đủ COD hôm nay"));
      pushNotif("ketoan","he-thong",
        "Thu ngân xác nhận COD của "+x.ship,
        "Đã nộp "+fmtMoney(x.paid)+"/"+fmtMoney(x.must)
        +(con?" · còn thiếu "+fmtMoney(con):" · đã nộp đủ"));
      closeModal();
      toast("ok",TN_ME+" đã xác nhận COD của "+x.ship
        +(con?" · còn thiếu "+fmtMoney(con):" · đã nộp đủ"));
      renderPreservingScroll();
    });
  function pick(input){ input.value=""; input.click(); }
  function bindBtns(){
    $("tnBillCapture").addEventListener("click",function(){
      pick($("tnBillCaptureInput")); });
    $("tnBillUpload").addEventListener("click",function(){
      pick($("tnBillUploadInput")); });
  }
  function onFile(input,via){
    var file=input.files&&input.files[0]; if(!file) return;
    if(file.type&&file.type.indexOf("image/")!==0){
      toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải bill khác");
      return;
    }
    if(proof.url) URL.revokeObjectURL(proof.url);
    proof.url=URL.createObjectURL(file); proof.done=true; proof.via=via;
    $("tnBillBox").className="photo-box done";
    $("tnBillInner").innerHTML='<img class="bill-capture-preview" src="'
      +proof.url+'" alt="Bill nộp COD vừa kèm">'
      +'<div>Đã có bill · '+esc(via)+'</div>'
      +'<div class="proof-actions">'
      +'<button type="button" class="btn tinted sm" id="tnBillCapture">'
      +ic("camera")+'Chụp lại bill</button>'
      +'<button type="button" class="btn gray sm" id="tnBillUpload">'
      +ic("img")+'Tải bill khác</button></div>';
    bindBtns();
  }
  bindBtns();
  $("tnBillCaptureInput").addEventListener("change",function(){
    onFile(this,"Ảnh chụp bill"); });
  $("tnBillUploadInput").addEventListener("change",function(){
    onFile(this,"Bill chuyển khoản"); });
}
function tnOpenCount(){
  var tm1=tnRow(state.tnTien,"tm1");
  var fields=[tnMoneyField("counted","Số tiền kiểm đếm thực tế (đ)",tm1.counted),
    tnNoteField()];
  openModal("Kiểm đếm tiền mặt tại quầy",
    "Số hệ thống "+fmtMoney(tm1.amount)+" · phiếu thu PT-1512-03 · người kiểm đếm "+TN_ME,
    fields.map(fieldHTML).join(""),"Lưu kiểm đếm",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập số tiền kiểm đếm"); return; }
      tm1.counted=Number(v.counted); tm1.countedBy=TN_ME;
      tm1.countedAt=nowTime(); tnSync();
      var lech=tm1.counted-tm1.amount;
      tnLogAdd("Kiểm đếm tiền mặt tại quầy",
        "Thực tế "+fmtMoney(tm1.counted)+" · hệ thống "+fmtMoney(tm1.amount)
        +" · chênh lệch "+ktSigned(lech)+(v.note?" · "+v.note.trim():""));
      if(lech) pushNotif("ketoan","he-thong",
        "Tiền mặt tại quầy lệch "+ktSigned(lech),
        TN_ME+" kiểm đếm thực tế "+fmtMoney(tm1.counted)
        +" · hệ thống "+fmtMoney(tm1.amount));
      closeModal();
      toast("ok",TN_ME+" đã kiểm đếm tiền mặt "+fmtMoney(tm1.counted)
        +(lech?" · lệch "+ktSigned(lech):" · khớp hệ thống"));
      renderPreservingScroll();
    });
}
function tnOpenFund(){
  var tm2=tnRow(state.tnTien,"tm2");
  var fields=[tnMoneyField("amount","Số quỹ tiền mặt bàn giao (đ)",tm2.fundAmount),
    ["to","Người nhận quỹ","select",
      ["Thu ngân ca sau","Kế toán · Bùi Linh","June (Admin)"]],
    tnNoteField()];
  openModal("Bàn giao quỹ tiền mặt",
    TN_ME+" bàn giao quỹ tại quầy, ghi rõ số tiền và người nhận",
    fields.map(fieldHTML).join(""),"Xác nhận bàn giao",function(){
      var v=readForm(fields);
      if(!v||Number(v.amount)<=0){ toast("err","Chưa nhập số quỹ bàn giao"); return; }
      tm2.fundAmount=Number(v.amount); tm2.fundBy=TN_ME;
      tm2.fundTo=v.to; tm2.fundAt=nowTime(); tnSync();
      tnLogAdd("Bàn giao quỹ tiền mặt "+fmtMoney(tm2.fundAmount),
        "Người nhận "+v.to+(v.note?" · "+v.note.trim():""));
      pushNotif("ketoan","he-thong",
        TN_ME+" đã bàn giao quỹ "+fmtMoney(tm2.fundAmount),
        "Người nhận "+v.to+" · "+tm2.fundAt+" hôm nay");
      closeModal();
      toast("ok",TN_ME+" đã bàn giao quỹ "+fmtMoney(tm2.fundAmount)+" cho "+v.to);
      renderPreservingScroll();
    });
}
function tnOpenBank(){
  var ck1=tnRow(state.tnTien,"ck1");
  var fields=[tnMoneyField("bank","Số tiền trên sao kê (đ)",ck1.bank),
    ["count","Số giao dịch trên sao kê","number",String(ck1.bankCount),"Ví dụ: 41",1],
    tnNoteField()];
  openModal("Đối chiếu sao kê chuyển khoản",
    "Số hệ thống "+fmtMoney(ck1.amount)+" · người đối chiếu "+TN_ME,
    fields.map(fieldHTML).join(""),"Lưu đối chiếu",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập đủ số sao kê và số giao dịch"); return; }
      ck1.bank=Number(v.bank); ck1.bankCount=Number(v.count);
      ck1.bankBy=TN_ME; ck1.bankAt=nowTime(); tnSync();
      var lech=ck1.bank-ck1.amount;
      tnLogAdd("Đối chiếu sao kê chuyển khoản khách hàng",
        "Sao kê "+fmtMoney(ck1.bank)+" · "+ck1.bankCount+" giao dịch"
        +" · chênh lệch "+ktSigned(lech)+(v.note?" · "+v.note.trim():""));
      if(lech) pushNotif("ketoan","he-thong",
        "Sao kê chuyển khoản lệch "+ktSigned(lech),
        TN_ME+" đối chiếu sao kê "+fmtMoney(ck1.bank)
        +" · hệ thống "+fmtMoney(ck1.amount));
      closeModal();
      toast("ok",TN_ME+" đã đối chiếu sao kê "+fmtMoney(ck1.bank)
        +(lech?" · lệch "+ktSigned(lech):" · khớp hệ thống"));
      renderPreservingScroll();
    });
}
function tnOpenDebt(){
  var ck3=tnRow(state.tnTien,"ck3");
  if(!ck3.debtRemain){ toast("ok","Công nợ khách sỉ đã thu đủ"); return; }
  var fields=[tnMoneyField("amount","Số tiền thu công nợ (đ)",ck3.debtRemain),
    ["how","Hình thức thu","select",["Chuyển khoản","Tiền mặt tại quầy"]],
    tnNoteField()];
  openModal("Thu công nợ khách sỉ",
    "Còn nợ "+fmtMoney(ck3.debtRemain)+" · hạn 20/12/2026 · người thu "+TN_ME,
    fields.map(fieldHTML).join(""),"Xác nhận đã thu",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập số tiền thu công nợ"); return; }
      var amount=Number(v.amount);
      if(amount<=0||amount>ck3.debtRemain){
        toast("err","Số tiền thu từ 1đ đến "+fmtMoney(ck3.debtRemain)+" còn nợ");
        return;
      }
      ck3.amount+=amount; ck3.debtRemain-=amount;
      ck3.debtBy=TN_ME; ck3.debtAt=nowTime(); tnSync();
      tnLogAdd("Thu công nợ khách sỉ "+fmtMoney(amount),
        v.how+" · đã thu "+fmtMoney(ck3.amount)
        +(ck3.debtRemain?" · còn nợ "+fmtMoney(ck3.debtRemain):" · đã thu đủ")
        +(v.note?" · "+v.note.trim():""));
      pushNotif("ketoan","he-thong",
        TN_ME+" đã thu công nợ khách sỉ "+fmtMoney(amount),
        v.how+(ck3.debtRemain?" · còn nợ "+fmtMoney(ck3.debtRemain)
          +" hạn 20/12/2026":" · đã thu đủ công nợ"));
      closeModal();
      toast("ok",TN_ME+" đã thu công nợ "+fmtMoney(amount)
        +(ck3.debtRemain?" · còn nợ "+fmtMoney(ck3.debtRemain):" · đã thu đủ"));
      renderPreservingScroll();
    });
}
function tnOpenPhiPay(id){
  var x=tnRow(state.tnPhiQuay,id); if(!x) return;
  var con=x.feeBook-x.paid;
  if(con<=0){ toast("ok",x.name+" đã trả đủ phí tại quầy"); return; }
  var fields=[tnMoneyField("amount","Số tiền trả phí tại quầy (đ)",con),
    ["how","Hình thức trả","select",["Tiền mặt quỹ tại quầy","Chuyển khoản"]],
    tnNoteField()];
  openModal("Trả phí ship tại quầy · "+x.name,
    "Phí book thực tế "+fmtMoney(x.feeBook)+" · đã trả "+fmtMoney(x.paid)
    +" · còn cần trả "+fmtMoney(con)+" · người trả "+TN_ME,
    fields.map(fieldHTML).join(""),"Xác nhận đã trả",function(){
      var v=readForm(fields);
      if(!v){ toast("err","Chưa nhập số tiền trả phí"); return; }
      var amount=Number(v.amount);
      if(amount<=0||amount>con){
        toast("err","Số tiền trả từ 1đ đến "+fmtMoney(con)+" còn cần trả");
        return;
      }
      x.paid+=amount; x.paidBy=TN_ME; x.paidAt=nowTime(); tnSync();
      var conLai=x.feeBook-x.paid;
      tnLogAdd("Trả phí ship tại quầy "+fmtMoney(amount)+" cho "+x.name,
        v.how+" · đã trả "+fmtMoney(x.paid)+"/"+fmtMoney(x.feeBook)
        +(conLai?" · còn cần trả "+fmtMoney(conLai):" · đã trả đủ")
        +(v.note?" · "+v.note.trim():""));
      pushNotif("vandon","he-thong",
        TN_ME+" đã trả phí tại quầy cho "+x.name,
        fmtMoney(amount)+" · "+v.how
        +(conLai?" · còn cần trả "+fmtMoney(conLai):" · đã trả đủ"));
      closeModal();
      toast("ok",TN_ME+" đã trả phí "+fmtMoney(amount)+" cho "+x.name
        +(conLai?" · còn "+fmtMoney(conLai):" · đã trả đủ"));
      renderPreservingScroll();
    });
}
function tnOpenPhiCheck(id){
  var x=tnRow(state.tnPhiQuay,id); if(!x) return;
  openModal("Đối chiếu phí tại quầy · "+x.name,
    "Phí book thực tế "+fmtMoney(x.feeBook)+" · đã trả tại quầy "
    +fmtMoney(x.paid)+" · "+x.orders+" đơn hôm nay",
    '<div class="d-row"><span>Người đối chiếu</span><b>'+esc(TN_ME)+'</b></div>'
    +'<div class="d-row"><span>Chênh lệch</span><b>'
    +esc(ktSigned(x.paid-x.feeBook))+'</b></div>',
    "Xác nhận đã đối chiếu",function(){
      x.paidBy=TN_ME; x.paidAt=nowTime(); tnSync();
      tnLogAdd("Đối chiếu phí tại quầy của "+x.name,
        "Phí book "+fmtMoney(x.feeBook)+" · đã trả "+fmtMoney(x.paid)+" · khớp");
      closeModal();
      toast("ok",TN_ME+" đã đối chiếu phí của "+x.name+" · khớp");
      renderPreservingScroll();
    });
}
function tnOpenCaClose(id){
  var x=tnRow(state.tnCa,id); if(!x) return;
  if(x.st!=="Đang trong ca"){ toast("ok",x.name+" · "+x.st); return; }
  var tm2=tnRow(state.tnTien,"tm2");
  var fields=[tnMoneyField("fund","Quỹ tiền mặt bàn giao cuối ca (đ)",tm2.fundAmount),
    ["to","Người nhận quỹ","select",
      ["Thu ngân ca sau","Kế toán · Bùi Linh","June (Admin)"]],
    tnNoteField()];
  var body='<div class="d-row"><span>Tổng thu ca</span><b>'+esc(fmtMoney(x.thu))+'</b></div>'
    +'<div class="d-row"><span>COD ship nộp</span><b>'+esc(fmtMoney(x.cod))+'</b></div>'
    +'<div class="d-row"><span>Tiền mặt · Chuyển khoản</span><b>'
    +esc(fmtMoney(x.tienMat))+" · "+esc(fmtMoney(x.chuyenKhoan))+'</b></div>'
    +'<div class="d-row"><span>Phí đã trả tại quầy</span><b>'+esc(fmtMoney(x.phiQuay))+'</b></div>'
    +fields.map(fieldHTML).join("");
  openModal("Chốt ca · "+x.name,
    TN_ME+" chốt ca và bàn giao quỹ, ghi rõ số quỹ và người nhận",
    body,"Chốt ca",function(){
      var v=readForm(fields);
      if(!v||Number(v.fund)<=0){ toast("err","Chưa nhập số quỹ bàn giao cuối ca"); return; }
      x.st="Đã chốt"; x.tone="green"; x.closedBy=TN_ME;
      x.closedAt=nowTime(); x.fundHandover=Number(v.fund); x.fundTo=v.to;
      tm2.fundAmount=Number(v.fund); tm2.fundBy=TN_ME;
      tm2.fundTo=v.to; tm2.fundAt=nowTime(); tnSync();
      tnLogAdd("Chốt ca "+x.name,
        "Tổng thu "+fmtMoney(x.thu)+" · quỹ bàn giao "
        +fmtMoney(x.fundHandover)+" cho "+v.to
        +(v.note?" · "+v.note.trim():""));
      pushNotif("ketoan","he-thong",
        TN_ME+" đã chốt ca "+x.name,
        "Tổng thu "+fmtMoney(x.thu)+" · quỹ bàn giao "
        +fmtMoney(x.fundHandover)+" cho "+v.to);
      closeModal();
      toast("ok",TN_ME+" đã chốt ca · quỹ bàn giao "
        +fmtMoney(x.fundHandover)+" cho "+v.to);
      renderPreservingScroll();
    });
}
function tnCaCSV(list){
  var lines=["Ca,Tổng thu,COD ship nộp,Tiền mặt,Chuyển khoản,Phí trả tại quầy,Trạng thái,Người thu"];
  list.forEach(function(x){
    lines.push([x.name,x.thu,x.cod,x.tienMat,x.chuyenKhoan,x.phiQuay,x.st,x.by].join(","));
  });
  return lines.join("\n");
}
function tnAct(kind,arg,el){
  if(kind==="tn-go"){ go(arg); return; }
  if(kind==="tn-cod-confirm"){ tnOpenCodConfirm(arg,false); return; }
  if(kind==="tn-cod-bill-add"){ tnOpenCodConfirm(arg,true); return; }
  if(kind==="tn-cod-bill-view"){
    var bx=tnRow(state.ktCod,arg);
    if(!bx||!bx.billUrl){ toast("err","Chưa mở được bill COD này"); return; }
    openModal("Bill COD của "+bx.ship,
      bx.billVia+" · "+bx.billAt+" hôm nay · "+bx.confirmedBy+" xác nhận",
      '<img class="bill-view-img" src="'+esc(bx.billUrl)
      +'" alt="Bill COD của '+esc(bx.ship)+'">',"",null);
    var modal=document.querySelector(".modal");
    if(modal) modal.classList.add("wide");
    return;
  }
  if(kind==="tn-cod-remind"){
    var rx=tnRow(state.ktCod,arg); if(!rx) return;
    var thieu=rx.must-rx.paid;
    if(thieu<=0){ toast("ok",rx.ship+" đã nộp đủ COD"); return; }
    tnLogAdd("Nhắc "+rx.ship+" nộp COD còn thiếu "+fmtMoney(thieu),
      "Hạn trước 22:00 hôm nay · phí ship trả riêng, không trừ vào COD");
    pushNotif("ship","he-thong",
      TN_ME+" nhắc "+rx.ship+" nộp COD còn thiếu "+fmtMoney(thieu),
      "Nộp đủ 100% theo bill trước 22:00 hôm nay, kèm bill chuyển khoản hoặc chụp lại bill");
    toast("ok","Đã nhắc "+rx.ship+" nộp COD còn thiếu "+fmtMoney(thieu));
    renderPreservingScroll(); return;
  }
  if(kind==="tn-count"){ tnOpenCount(); return; }
  if(kind==="tn-fund"){ tnOpenFund(); return; }
  if(kind==="tn-bank"){ tnOpenBank(); return; }
  if(kind==="tn-debt"){ tnOpenDebt(); return; }
  if(kind==="tn-ds-confirm"){
    var dx=tnRow(state.tnDoiSoat,arg); if(!dx) return;
    dx.confirmedBy=TN_ME; dx.confirmedAt=nowTime(); tnSync();
    tnLogAdd("Xác nhận đối soát "+dx.name,
      "Hệ thống "+fmtMoney(dx.sys)+" · thực tế "+fmtMoney(dx.real)
      +" · chênh lệch "+ktSigned(dx.real-dx.sys));
    toast("ok",TN_ME+" đã xác nhận đối soát "+dx.name);
    renderPreservingScroll(); return;
  }
  if(kind==="tn-phi-pay"){ tnOpenPhiPay(arg); return; }
  if(kind==="tn-phi-check"){ tnOpenPhiCheck(arg); return; }
  if(kind==="tn-phi-remind-kt"){
    var px=tnRow(state.tnPhiQuay,arg); if(!px) return;
    px.remindedAt=nowTime(); tnSync();
    tnLogAdd("Nhắc Kế toán trả phí ship nhà "+fmtMoney(px.feeBook),
      px.orders+" đơn hôm nay · trả ngày hôm sau 16/12/2026, không trả tại quầy");
    pushNotif("ketoan","he-thong",
      TN_ME+" nhắc trả phí ship nhà "+fmtMoney(px.feeBook),
      px.orders+" đơn ngày 15/12 · trả ngày hôm sau, không trừ vào COD");
    toast("ok","Đã nhắc Kế toán trả phí ship nhà "+fmtMoney(px.feeBook));
    renderPreservingScroll(); return;
  }
  if(kind==="tn-ca-close"){ tnOpenCaClose(arg); return; }
  if(kind==="tn-ca-send"){
    var sx=tnRow(state.tnCa,arg); if(!sx) return;
    sx.sentKtAt=nowTime();
    tnLogAdd("Gửi báo cáo ca cho Kế toán · "+sx.name,
      "Tổng thu "+fmtMoney(sx.thu)+" · COD "+fmtMoney(sx.cod)
      +" · phí trả quầy "+fmtMoney(sx.phiQuay));
    pushNotif("ketoan","he-thong",
      TN_ME+" đã gửi báo cáo ca "+sx.name,
      "Tổng thu "+fmtMoney(sx.thu)+" · trạng thái "+sx.st);
    toast("ok","Đã gửi báo cáo ca cho Kế toán · Bùi Linh");
    renderPreservingScroll(); return;
  }
  if(kind==="tn-ca-export"){
    var ex=tnRow(state.tnCa,arg); if(!ex) return;
    downloadBlob(new Blob(["\ufeff"+tnCaCSV([ex])],
      {type:"text/csv;charset=utf-8"}),"bao-cao-ca-thu-ngan.csv");
    tnLogAdd("Tải báo cáo ca "+ex.name,"Tổng thu "+fmtMoney(ex.thu));
    toast("ok","Đã tải báo cáo ca "+ex.name+" dạng CSV");
    renderPreservingScroll(); return;
  }
  if(kind==="tn-chot"){
    if(state.tnClosed&&!state.tnClosed.stale){
      toast("ok","Đối soát cuối ngày đã chốt lúc "+state.tnClosed.at
        +" bởi "+state.tnClosed.by);
      return;
    }
    var tm1=tnRow(state.tnTien,"tm1"), ck1=tnRow(state.tnTien,"ck1");
    openModal("Chốt đối soát cuối ngày",
      "COD còn thiếu "+fmtMoney(tnCodThieu())+" (hạn 22:00) · tiền mặt lệch "
      +ktSigned(tm1.counted-tm1.amount)+" · sao kê lệch "
      +ktSigned(ck1.bank-ck1.amount)+" · phí còn cần trả tại quầy "
      +fmtMoney(tnPhiConTra())
      +" · chốt xong ghi rõ phần còn lệch để ca sau theo dõi",
      "","Chốt đối soát",function(){
        tnLogAdd("Chốt đối soát cuối ngày 15/12/2026",
          "COD còn thiếu "+fmtMoney(tnCodThieu())
          +" · phí còn cần trả "+fmtMoney(tnPhiConTra())
          +" · tiền mặt lệch "+ktSigned(tm1.counted-tm1.amount)
          +" · sao kê lệch "+ktSigned(ck1.bank-ck1.amount));
        state.tnClosed={by:TN_ME,at:nowTime(),stale:false};
        pushNotif("ketoan","he-thong",
          TN_ME+" đã chốt đối soát cuối ngày 15/12/2026",
          "COD còn thiếu "+fmtMoney(tnCodThieu())
          +" · phí còn cần trả "+fmtMoney(tnPhiConTra()));
        closeModal();
        toast("ok",TN_ME+" đã chốt đối soát cuối ngày");
        renderPreservingScroll();
      });
    return;
  }
  if(kind==="tn-export"){
    downloadBlob(new Blob(["\ufeff"+tnCaCSV(state.tnCa)],
      {type:"text/csv;charset=utf-8"}),"bao-cao-ca-thu-ngan.csv");
    tnLogAdd("Xuất báo cáo ca thu ngân",state.tnCa.length+" ca");
    toast("ok","Đã xuất báo cáo ca thu ngân dạng CSV");
    renderPreservingScroll(); return;
  }
}

/* ----- Tổng quan thu tiền ----- */
CUSTOM.tnHome=function(){
  var codPaid=ktSum(state.ktCod,"paid"), codThieu=tnCodThieu();
  var shipThieu=state.ktCod.filter(function(x){return x.must>x.paid;}).length;
  var tm1=tnRow(state.tnTien,"tm1"), tm2=tnRow(state.tnTien,"tm2"),
      ck1=tnRow(state.tnTien,"ck1"), ck3=tnRow(state.tnTien,"ck3");
  var tienMat=tm1.counted, chuyenKhoan=ck1.bank;
  var phiPaid=ktSum(state.tnPhiQuay.filter(function(x){
        return x.type==="Đối tác";}),"paid"),
      phiCon=tnPhiConTra();
  var doiTacDu=state.tnPhiQuay.filter(function(x){
    return x.type==="Đối tác"&&x.feeBook<=x.paid;}).length;
  var caChieu=tnRow(state.tnCa,"ca2");
  var h=ktKpis([
    ["money","Tổng thu",fmtMoney(codPaid+tienMat+chuyenKhoan).replace("đ","<small>đ</small>"),
      "COD ship nộp, tiền mặt tại quầy và chuyển khoản khách","","",""],
    ["receipt","COD ship đã nộp",fmtMoney(codPaid).replace("đ","<small>đ</small>"),
      codThieu?"Còn thiếu "+fmtMoney(codThieu)+" của "+shipThieu+" ship · hạn 22:00"
        :"Đã nộp đủ COD của "+state.ktCod.length+" ship",
      codThieu?"warn":"","",""],
    ["wallet","Tiền mặt tại quầy",fmtMoney(tienMat).replace("đ","<small>đ</small>"),
      tm1.st+" · quỹ bàn giao "+fmtMoney(tm2.fundAmount),
      tm1.counted===tm1.amount?"":"warn","",""],
    ["check","Chuyển khoản khách",fmtMoney(chuyenKhoan).replace("đ","<small>đ</small>"),
      ck1.bankCount+" giao dịch · "+ck1.st,
      ck1.bank===ck1.amount?"":"warn","",""],
    ["truck","Phí ship tại quầy",fmtMoney(phiPaid).replace("đ","<small>đ</small>"),
      phiCon?"Còn cần trả "+fmtMoney(phiCon)+" cho đối tác"
        :"Đã trả đủ phí đối tác tại quầy",phiCon?"warn":"","",""]
  ]);
  var attn=[];
  if(codThieu) attn.push(["COD còn thiếu "+fmtMoney(codThieu)+" của "+shipThieu+" ship",
     tnShipThieuText()+" · chốt trước 22:00, xác nhận kèm bill",
     "cod-ship-nop","Xác nhận COD"]);
  if(phiCon) attn.push(["Phí ship book còn cần trả tại quầy "+fmtMoney(phiCon),
     state.tnPhiQuay.filter(function(x){
       return x.type==="Đối tác"&&x.feeBook>x.paid;})
       .map(function(x){return x.name+" còn "+fmtMoney(x.feeBook-x.paid);})
       .join(" · ")+" · trả ngay sau giao",
     "phi-ship-quay","Trả phí quầy"]);
  if(tm1.counted!==tm1.amount) attn.push([
     "Tiền mặt kiểm đếm lệch "+ktSigned(tm1.counted-tm1.amount),
     tm1.countedBy+" kiểm đếm thực tế "+fmtMoney(tm1.counted)
       +" · hệ thống "+fmtMoney(tm1.amount),
     "tien-mat-chuyen-khoan","Kiểm đếm lại"]);
  if(ck1.bank!==ck1.amount) attn.push([
     "Sao kê chuyển khoản lệch "+ktSigned(ck1.bank-ck1.amount),
     ck1.bankBy+" đối chiếu sao kê "+fmtMoney(ck1.bank)
       +" · hệ thống "+fmtMoney(ck1.amount),
     "tien-mat-chuyen-khoan","Đối chiếu lại"]);
  if(ck3.debtRemain) attn.push(["Công nợ khách sỉ còn "+fmtMoney(ck3.debtRemain),
     "Đã thu "+fmtMoney(ck3.amount)+" · hạn 20/12/2026 · Kế toán theo dõi",
     "tien-mat-chuyen-khoan","Thu công nợ"]);
  attn.push(state.tnClosed&&!state.tnClosed.stale
    ?["Đối soát cuối ngày đã chốt lúc "+state.tnClosed.at,
      state.tnClosed.by+" chốt · phần còn lệch ghi rõ để ca sau theo dõi",
      "doi-soat-cuoi-ngay","Xem đối soát"]
    :["Đối soát cuối ngày chưa chốt",
      state.tnClosed?"Có thao tác tiền sau chốt, chốt lại để khép số"
        :"Tiền mặt và chuyển khoản đối chiếu xong · còn COD và phí theo số hiện tại",
      "doi-soat-cuoi-ngay","Chốt đối soát"]);
  h+=ktAttention(attn.slice(0,4));
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'
    +ic("wallet")+'</span><h3>Thao tác thu ngân</h3>'
    +pill("Mọi thao tác ghi vết người thực hiện","grey")+'</div>'
    +'<div class="row-actions">'
    +[["Xác nhận COD kèm bill","cod-ship-nop","receipt"],
      ["Kiểm đếm · sao kê · công nợ","tien-mat-chuyen-khoan","money"],
      ["Trả phí tại quầy","phi-ship-quay","truck"],
      ["Chốt đối soát cuối ngày","doi-soat-cuoi-ngay","check"],
      ["Báo cáo ca","bao-cao-ca","chart"]].map(function(b){
      return '<button type="button" class="btn tinted sm" data-go="'+b[1]+'">'
        +ic(b[2],"sm")+'<span class="btn-label">'+esc(b[0])+'</span></button>';
    }).join("")+'</div></div>';
  h+='<div class="bento">'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("money")
    +'</span><h3>Thu theo nguồn</h3><button type="button" class="link-btn" data-go="tien-mat-chuyen-khoan">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>COD ship nộp vào tài khoản công ty</span></div><div class="r-amt">'
    +esc(fmtMoney(codPaid))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Chuyển khoản khách hàng</span></div><div class="r-amt">'
    +esc(fmtMoney(chuyenKhoan))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Tiền mặt tại quầy</span></div><div class="r-amt">'
    +esc(fmtMoney(tienMat))+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Thu công nợ khách sỉ</span></div><div class="r-amt">'
    +esc(fmtMoney(ck3.amount))+'</div></div>'
    +'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("check")
    +'</span><h3>Việc cuối ca</h3><button type="button" class="link-btn" data-go="bao-cao-ca">Xem '
    +ic("chev","xs")+'</button></div><div class="rows">'
    +'<div class="row"><div class="r-main"><span>Ship đã nộp đủ COD</span></div><div class="r-amt">'
    +(state.ktCod.length-shipThieu)+"/"+state.ktCod.length+' ship</div></div>'
    +'<div class="row"><div class="r-main"><span>Đối tác đã trả đủ phí tại quầy</span></div><div class="r-amt">'
    +doiTacDu+'/3 đơn vị</div></div>'
    +'<div class="row"><div class="r-main"><span>Ca chiều 15:00–22:00</span></div><div class="r-amt">'
    +esc(caChieu.st)+'</div></div>'
    +'<div class="row"><div class="r-main"><span>Đối soát cuối ngày</span></div><div class="r-amt">'
    +(state.tnClosed?(state.tnClosed.stale?"Có thay đổi sau chốt"
      :"Đã chốt "+state.tnClosed.at):"Chưa chốt")+'</div></div>'
    +'</div></div></div>';
  h+=tnLogHTML(4);
  return h;
};

/* ----- COD ship nộp (cùng bảng đối soát COD với Kế toán) ----- */
CUSTOM.tnCod=function(){ return CUSTOM.ktCod("COD ship nộp · 15/12/2026",true); };

/* ----- Tiền mặt · CK ----- */
CUSTOM.tnTien=function(){
  var open=state.ktOpen["tien-mat-chuyen-khoan"];
  var actOf={
    tm1:["Kiểm đếm","tn-count","tm1","primary","scale"],
    tm2:["Bàn giao quỹ","tn-fund","tm2","primary","wallet"],
    ck1:["Đối chiếu sao kê","tn-bank","ck1","primary","check"],
    ck2:["Xác nhận COD","tn-go","cod-ship-nop","primary","receipt"],
    ck3:["Thu công nợ","tn-debt","ck3","primary","money"]
  };
  var rows=state.tnTien.map(function(x){
    var amt=x.id==="tm1"?x.counted:x.id==="ck1"?x.bank:x.amount;
    return '<tr data-cat="'+x.cat+'" data-kt-row="tien-mat-chuyen-khoan|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.catLbl+" "+x.src+" "+x.st)
      +'" data-amount="'+amt+'">'
      +dtNameCell("Khoản thu",x.name,x.src)
      +dtCell("Hình thức",pill(x.catLbl,x.cat==="tien-mat"?"green":"blue"),"dt-center")
      +dtCell("Số giao dịch",esc(x.count),"dt-center")
      +ktMoneyCell("Số tiền",amt)
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([actOf[x.id],
        [open===x.id?"Thu gọn":"Chi tiết","kt-detail","tien-mat-chuyen-khoan|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnTien.filter(function(x){return x.id===open;})[0];
  var curAmt=cur?(cur.id==="tm1"?cur.counted:cur.id==="ck1"?cur.bank:cur.amount):0;
  return ktTableScreen({
    icon:"money",tone:"green",title:"Tiền mặt · CK · 15/12/2026",
    headPill:pill(state.tnTien.length+" khoản · thao tác trên từng dòng","grey"),
    search:"Tìm khoản thu, nguồn thu…",
    filters:[["all","Tất cả"],["tien-mat","Tiền mặt"],["chuyen-khoan","Chuyển khoản"]],
    empty:"Chưa có khoản thu nào",
    table:dtTable("Bảng tiền mặt và chuyển khoản tại quầy",
      [["Khoản thu","dt-left"],["Hình thức","dt-center"],["Số giao dịch","dt-center"],
       ["Số tiền"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("khoản",state.tnTien.length,"Cộng các dòng đang hiện")
      +dtCell("Hình thức","—","dt-center")+dtCell("Số giao dịch","—","dt-center")
      +'<td class="dt-num" data-label="Số tiền" data-total="amount" data-total-format="money">'
      +esc(fmtMoney(state.tnTien.reduce(function(t,x){
        return t+(x.id==="tm1"?x.counted:x.id==="ck1"?x.bank:x.amount);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.catLbl,
      [["Số tiền",fmtMoney(curAmt)],["Trạng thái",cur.st]].concat(cur.detail)):""
  })+tnLogHTML(4);
};

/* ----- Đối soát cuối ngày ----- */
CUSTOM.tnDoiSoat=function(){
  var open=state.ktOpen["doi-soat-cuoi-ngay"];
  var actOf={
    ds1:["Xử lí COD","tn-go","cod-ship-nop","primary","receipt"],
    ds2:["Kiểm đếm lại","tn-count","","primary","scale"],
    ds3:["Đối chiếu sao kê","tn-bank","","primary","check"],
    ds4:["Trả phí quầy","tn-go","phi-ship-quay","primary","truck"],
    ds5:["Xác nhận khớp","tn-ds-confirm","ds5","primary","check"]
  };
  var rows=state.tnDoiSoat.map(function(x){
    var lech=x.real-x.sys;
    return '<tr data-cat="'+(lech?"con-lech":"khop")+'" data-kt-row="doi-soat-cuoi-ngay|'+x.id+'"'
      +(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.st)+'" data-sys="'+x.sys
      +'" data-real="'+x.real+'" data-lech="'+lech+'">'
      +dtNameCell("Hạng mục",x.name,
        x.confirmedBy?"Xác nhận bởi "+x.confirmedBy+" · "+x.confirmedAt+" hôm nay"
          :"Đối soát cuối ngày 15/12/2026")
      +ktMoneyCell("Số hệ thống",x.sys)
      +ktMoneyCell("Thực tế",x.real)
      +'<td class="dt-num" data-label="Chênh lệch">'
      +(lech?'<span class="kt-num-neg">'+esc(ktSigned(lech))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([actOf[x.id],
        [open===x.id?"Thu gọn":"Chi tiết","kt-detail","doi-soat-cuoi-ngay|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnDoiSoat.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"check",tone:"green",title:"Đối soát cuối ngày · 15/12/2026",
    headPill:state.tnClosed
      ?pill(state.tnClosed.stale?"Đã chốt · có thay đổi sau chốt"
        :"Đã chốt "+state.tnClosed.at+" · "+state.tnClosed.by,
        state.tnClosed.stale?"amber":"green")
      :pill("Chưa chốt","amber"),
    search:"Tìm hạng mục đối soát…",
    filters:[["all","Tất cả"],["khop","Đã khớp"],["con-lech","Còn lệch"]],
    empty:"Chưa có hạng mục đối soát nào",
    table:dtTable("Bảng đối soát cuối ngày của Thu ngân",
      [["Hạng mục","dt-left"],["Số hệ thống"],["Thực tế"],["Chênh lệch"],
       ["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("hạng mục",state.tnDoiSoat.length,"Chênh lệch = thực tế − số hệ thống")
      +'<td class="dt-num" data-label="Số hệ thống" data-total="sys" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnDoiSoat,"sys")))+'</td>'
      +'<td class="dt-num" data-label="Thực tế" data-total="real" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnDoiSoat,"real")))+'</td>'
      +'<td class="dt-num" data-label="Chênh lệch" data-total="lech" data-total-format="money">'
      +esc(fmtMoney(state.tnDoiSoat.reduce(function(t,x){return t+(x.real-x.sys);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.st,cur.detail):""
  })+tnLogHTML(4);
};

/* ----- Phí ship tại quầy ----- */
CUSTOM.tnPhiQuay=function(){
  var open=state.ktOpen["phi-ship-quay"];
  var rows=state.tnPhiQuay.map(function(x){
    var con=x.feeBook-x.paid;
    var act=x.type==="Ship nhà"
      ?["Nhắc Kế toán","tn-phi-remind-kt",x.id,"tinted","bell"]
      :con?["Trả phí","tn-phi-pay",x.id,"primary","wallet"]
      :["Đối chiếu phí","tn-phi-check",x.id,"tinted","check"];
    return '<tr data-cat="'+(x.type==="Ship nhà"?"ship-nha":"doi-tac")
      +'" data-kt-row="phi-ship-quay|'+x.id+'"'+(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.type+" "+x.st)+'" data-orders="'+x.orders
      +'" data-feebook="'+x.feeBook+'" data-paid="'+x.paid+'" data-con="'+con+'">'
      +dtNameCell("Đơn vị",x.name,x.type
        +(x.paidAt&&x.type!=="Ship nhà"?" · "+x.paidBy+" trả lúc "+x.paidAt:""))
      +dtCell("Tổng đơn",x.orders+" đơn")
      +ktMoneyCell("Phí book thực tế",x.feeBook)
      +ktMoneyCell("Đã trả tại quầy",x.paid)
      +'<td class="dt-num" data-label="Còn cần trả">'
      +(con?'<span class="kt-num-neg">'+esc(fmtMoney(con))+'</span>':"—")+'</td>'
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell([act,
        [open===x.id?"Thu gọn":"Chi tiết","kt-detail","phi-ship-quay|"+x.id,
        open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]])
      +'</tr>';
  }).join("");
  var cur=state.tnPhiQuay.filter(function(x){return x.id===open;})[0];
  return ktTableScreen({
    icon:"truck",tone:"green",title:"Phí ship tại quầy · 15/12/2026",
    headPill:tnPhiConTra()?pill("Còn cần trả "+fmtMoney(tnPhiConTra()),"amber")
      :pill("Đã trả đủ phí đối tác","green"),
    search:"Tìm đơn vị giao hàng…",
    filters:[["all","Tất cả"],["doi-tac","Đối tác"],["ship-nha","Ship nhà"]],
    empty:"Chưa có đơn vị giao nào",
    table:dtTable("Bảng phí ship book trả tại quầy",
      [["Đơn vị","dt-left"],["Tổng đơn"],["Phí book thực tế"],
       ["Đã trả tại quầy"],["Còn cần trả"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("đơn vị",state.tnPhiQuay.length,
        "Phí book đối tác trả tại quầy ngay sau giao · phí ship nhà trả ngày hôm sau")
      +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" data-total-format="don">'
      +ktSum(state.tnPhiQuay,"orders")+' đơn</td>'
      +'<td class="dt-num" data-label="Phí book thực tế" data-total="feebook" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnPhiQuay,"feeBook")))+'</td>'
      +'<td class="dt-num" data-label="Đã trả tại quầy" data-total="paid" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnPhiQuay,"paid")))+'</td>'
      +'<td class="dt-num" data-label="Còn cần trả" data-total="con" data-total-format="money">'
      +esc(fmtMoney(state.tnPhiQuay.reduce(function(t,x){return t+(x.feeBook-x.paid);},0)))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name+" — phí trả tại quầy",cur.type,cur.detail):""
  })+tnLogHTML(4);
};

/* ----- Báo cáo ca ----- */
CUSTOM.tnCa=function(){
  var open=state.ktOpen["bao-cao-ca"];
  var rows=state.tnCa.map(function(x){
    var acts=x.st==="Đang trong ca"
      ?[["Chốt ca","tn-ca-close",x.id,"primary","check"]]
      :[[x.sentKtAt?"Gửi lại Kế toán":"Gửi Kế toán","tn-ca-send",x.id,"tinted","share"],
        ["Tải CSV","tn-ca-export",x.id,"gray","download"]];
    acts.push([open===x.id?"Thu gọn":"Chi tiết","kt-detail","bao-cao-ca|"+x.id,
      open===x.id?"gray":"tinted",open===x.id?"chev-up":"eye"]);
    return '<tr data-kt-row="bao-cao-ca|'+x.id+'"'+(open===x.id?' class="kt-open"':"")
      +' data-search="'+esc(x.name+" "+x.by+" "+x.st)+'" data-thu="'+x.thu
      +'" data-cod="'+x.cod+'" data-tienmat="'+x.tienMat
      +'" data-chuyenkhoan="'+x.chuyenKhoan+'" data-phiquay="'+x.phiQuay+'">'
      +dtNameCell("Ca",x.name,x.by
        +(x.closedBy?" · chốt lúc "+x.closedAt:"")
        +(x.sentKtAt?" · đã gửi Kế toán "+x.sentKtAt:""))
      +ktMoneyCell("Tổng thu",x.thu)
      +ktMoneyCell("COD ship nộp",x.cod)
      +ktMoneyCell("Tiền mặt",x.tienMat)
      +ktMoneyCell("Chuyển khoản",x.chuyenKhoan)
      +ktMoneyCell("Phí trả tại quầy",x.phiQuay)
      +dtCell("Trạng thái",pill(x.st,x.tone),"dt-center")
      +dtActsCell(acts)
      +'</tr>';
  }).join("");
  var cur=state.tnCa.filter(function(x){return x.id===open;})[0];
  var detailRows=cur?[["Tổng thu",fmtMoney(cur.thu)],
       ["COD ship nộp",fmtMoney(cur.cod)],
       ["Tiền mặt tại quầy",fmtMoney(cur.tienMat)],
       ["Chuyển khoản khách",fmtMoney(cur.chuyenKhoan)],
       ["Phí ship tại quầy",fmtMoney(cur.phiQuay)],
       ["Người thu",cur.by]]:[];
  if(cur&&cur.closedBy) detailRows.push(
    ["Người chốt ca",cur.closedBy+" · "+cur.closedAt+" hôm nay"],
    ["Quỹ bàn giao cuối ca",fmtMoney(cur.fundHandover)+" cho "+cur.fundTo]);
  if(cur&&cur.sentKtAt) detailRows.push(
    ["Đã gửi Kế toán","Bùi Linh · "+cur.sentKtAt+" hôm nay"]);
  return ktTableScreen({
    icon:"chart",tone:"green",title:"Báo cáo ca thu ngân",
    headPill:pill(state.tnCa.length+" ca · chốt ca, gửi Kế toán, tải CSV","grey"),
    search:"Tìm theo ca, tên tài khoản thu ngân…",
    empty:"Chưa có báo cáo ca nào",
    table:dtTable("Bảng báo cáo ca thu ngân",
      [["Ca","dt-left"],["Tổng thu"],["COD ship nộp"],["Tiền mặt"],
       ["Chuyển khoản"],["Phí trả tại quầy"],["Trạng thái","dt-center"],["Thao tác"]],
      rows,
      '<tr>'+dtTotalName("ca",state.tnCa.length,"Tổng thu = COD ship nộp + tiền mặt + chuyển khoản")
      +'<td class="dt-num" data-label="Tổng thu" data-total="thu" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"thu")))+'</td>'
      +'<td class="dt-num" data-label="COD ship nộp" data-total="cod" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"cod")))+'</td>'
      +'<td class="dt-num" data-label="Tiền mặt" data-total="tienmat" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"tienMat")))+'</td>'
      +'<td class="dt-num" data-label="Chuyển khoản" data-total="chuyenkhoan" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"chuyenKhoan")))+'</td>'
      +'<td class="dt-num" data-label="Phí trả tại quầy" data-total="phiquay" data-total-format="money">'
      +esc(fmtMoney(ktSum(state.tnCa,"phiQuay")))+'</td>'
      +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>'),
    detail:cur?ktDetailPanel(cur.name,cur.st,detailRows):""
  })+tnLogHTML(0);
};


/* ================= QUẢN TRỊ & TỐI ƯU · MKT ADS · SHOPEE =================
   Ba bộ phận riêng, menu riêng, tab Mobile riêng, thông báo và
   Quy trình & Quy định riêng. Quản trị & Tối ưu ngang
   HCNS và Kế toán, báo cáo Giám đốc vận hành.
   MKT Ads và Shopee ngang Sale trong vận hành hằng ngày.
   Cùng mẫu chuẩn: 5 số chính, Cần chú ý, bảng gọn có TỔNG,
   chi tiết mở rộng ngay bên dưới bảng. Số liệu là dữ liệu demo
   để June kiểm tra giao diện, chưa dựng app thật. */
DEPTS.quantri={name:"Quản trị & Tối ưu", user:"June", role:"Quản trị & Tối ưu", initial:"J",
  home:"tong-quan-he-thong", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-he-thong","Tổng quan","settings"],["van-de-he-thong","Vấn đề","alert"],
        ["cai-tien","Cải tiến","refresh"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["Quản trị & Tối ưu",[["tong-quan-he-thong","Tổng quan hệ thống","settings"],
      ["luong-kin-diem-nghen","Luồng kín","route"],
      ["van-de-he-thong","Vấn đề hệ thống","alert"],
      ["bao-cao-giam-doc","Báo cáo Giám đốc","chart"],
      ["app-du-lieu-ket-noi","App & kết nối","globe"],
      ["cai-tien","Cải tiến đang làm","refresh"]],"settings"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
DEPTS.mkt={name:"MKT Ads", user:"MKT Ads trực ca", role:"Quảng cáo & lead", initial:"M",
  home:"tong-quan-ads", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-ads","Tổng quan","megaphone"],["chien-dich","Chiến dịch","target"],
        ["lead-ban-giao","Lead","users"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["MKT Ads",[["tong-quan-ads","Tổng quan quảng cáo","megaphone"],
      ["chien-dich","Chiến dịch","target"],
      ["lead-ban-giao","Lead bàn giao Sale","users"],
      ["chi-phi-quang-cao","Chi phí quảng cáo","money"],
      ["bao-cao-ads","Báo cáo hiệu quả","chart"]],"megaphone"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
DEPTS.shopee={name:"Shopee", user:"Shopee trực ca", role:"Kênh bán Shopee", initial:"S",
  home:"tong-quan-shopee", bell:"thong-bao", acct:"tai-khoan",
  tabs:[["tong-quan-shopee","Tổng quan","store"],["don-shopee","Đơn sàn","receipt"],
        ["doi-soat-san","Đối soát","money"],["thong-bao","Thông báo","bell"],
        ["chuc-nang","Chức năng","list"]],
  groups:[
    ["Shopee",[["tong-quan-shopee","Tổng quan Shopee","store"],
      ["don-shopee","Đơn Shopee","receipt"],
      ["ban-giao-kho-san","Bàn giao đối tác","box"],
      ["hoan-huy-san","Hoàn / hủy đơn sàn","refresh"],
      ["doi-soat-san","Đối soát tiền sàn","money"]],"store"],
    ["Chung",[["cay-van-hanh","Cây vận hành Vitot","tree"],["luong-kin-van-hanh","Luồng kín vận hành","route"],["thong-bao","Thông báo","bell"],
      ["quy-trinh-quy-dinh","Quy trình & Quy định","file"],
      ["tai-khoan","Tài khoản","user"]],"file"]
  ]};
["quantri","mkt","shopee"].forEach(function(dk){
  DEPTS[dk].groups.forEach(function(g){ g[1].forEach(function(it){
    TITLES[dk+":"+it[0]]=it[1]; }); });
  TITLES[dk+":chuc-nang"]="Tất cả chức năng";
});
state.deptNotifs.quantri=[
  {type:"he-thong",t:"Điểm nghẽn: 17 đơn Mới tồn ở Sale",s:"Đơn Mới tồn lâu nhất từ 14/12 · Sale xử lí, Quản trị & Tối ưu theo dõi khép vòng",unread:true},
  {type:"he-thong",t:"Vấn đề hệ thống mức cao còn 2 việc",s:"COD ship còn thiếu và tồn kho lệch sổ · hạn chốt trong ngày, báo cáo Giám đốc vận hành",unread:true},
  {type:"he-thong",t:"Kết nối Pancake Inbox page chính cần chú ý",s:"Một page chưa đọc được tin · kiểm tra kết nối, không kết luận Sale không làm việc",unread:false}
];
state.deptNotifs.mkt=[
  {type:"he-thong",t:"24 lead hôm nay Sale chưa liên hệ",s:"Lead bàn giao từ MKT Ads · Sale liên hệ trong ca, kết quả chốt quay về MKT Ads",unread:true},
  {type:"he-thong",t:"Chiến dịch Tôm sú tỉ lệ chốt thấp",s:"29 lead chốt 6 đơn (20,7%) · chi phí 120.000đ/đơn, cân nhắc giảm ngân sách",unread:true},
  {type:"he-thong",t:"Ngân sách Facebook Ads sắp chạm trần ngày",s:"Đã chi 4.100.000đ / 4.500.000đ · còn 400.000đ cho hôm nay",unread:false}
];
state.deptNotifs.shopee=[
  {type:"he-thong",t:"6 đơn Shopee chờ Kho đóng hàng",s:"Đơn sàn xuống Kho đóng, đối tác sàn lấy giao · Vận đơn chỉ theo dõi ngoại lệ",unread:true},
  {type:"he-thong",t:"3 đơn hoàn / hủy chờ xử lí",s:"Hàng hoàn về Kho kiểm lại, tiền hoàn đối soát với Thu ngân và Kế toán",unread:true},
  {type:"he-thong",t:"Tiền sàn đợt 14/12 còn lệch 185.000đ",s:"Phí sàn và hoàn hủy chưa khớp · Thu ngân/Kế toán đối soát trước khi chốt",unread:false}
];
RULES.quantri={
  process:[
    ["Tổng quan hệ thống đầu ngày","xem luồng kín có khép không, điểm nghẽn ở bộ phận nào, vấn đề mức cao nào còn mở; việc tắc ở đâu ghi rõ bộ phận giữ việc và hạn xử lí."],
    ["Kiểm soát luồng kín","theo dõi từng điểm bàn giao MKT Ads → Sale → Kho → Vận đơn → Ship → Thu ngân → Kế toán, nhánh Shopee → Kho → đối tác sàn → Thu ngân/Kế toán; ngoại lệ quay về đúng bộ phận."],
    ["Vấn đề hệ thống","mỗi vấn đề ghi mã, bộ phận liên quan, mức độ, người phụ trách và hạn chốt; xử lí xong ghi kết quả, không xóa vết."],
    ["App, dữ liệu và kết nối","theo dõi kết nối POS, Inbox, cơ sở dữ liệu, Sheets gương và Drive ảnh; kết nối lỗi ghi rõ ảnh hưởng, không để nhân viên tự đoán."],
    ["Cải tiến và báo cáo Giám đốc","đề xuất cải tiến kèm số liệu trước/sau, việc lớn chờ Giám đốc vận hành duyệt; báo cáo ngày gồm điểm nghẽn, vấn đề còn mở và cải tiến đang làm."]
  ],
  rules:[
    "Quản trị & Tối ưu ngang HCNS và Kế toán, cùng báo cáo Giám đốc vận hành; không làm thay việc tác nghiệp hằng ngày của bộ phận.",
    "Không thay đổi dữ liệu trên hệ thống thật khi chưa được June cho phép rõ ràng; demo chỉ để kiểm tra giao diện.",
    "Mọi thay đổi quy trình cần ghi rõ bộ phận chịu trách nhiệm, điểm bàn giao và cách kiểm soát sau khi đổi.",
    "Thông tin kỹ thuật chi tiết chỉ hiện ở màn Quản trị & Tối ưu và Admin, không hiện trên màn nhân viên."
  ]
};
RULES.mkt={
  process:[
    ["Chạy chiến dịch theo ngân sách ngày","mỗi chiến dịch ghi kênh, sản phẩm, ngân sách và chi phí đã chi; chạm trần ngân sách thì dừng hoặc xin duyệt tăng."],
    ["Bàn giao lead cho Sale","lead mới bàn giao ngay cho Sale theo phân công, ghi rõ nguồn chiến dịch để tính tỉ lệ chốt đúng nguồn."],
    ["Khép vòng kết quả với Sale","Sale báo lại lead đã liên hệ, đơn chốt và doanh thu; MKT Ads tính tỉ lệ chốt, chi phí/đơn và doanh thu trên chi phí quảng cáo."],
    ["Tối ưu ngân sách","chiến dịch tỉ lệ chốt thấp hoặc chi phí/đơn cao thì giảm ngân sách, đổi nội dung hoặc tắt; chiến dịch tốt mới tăng chi."]
  ],
  rules:[
    "MKT Ads tạo lead/đơn và chịu trách nhiệm chi phí quảng cáo; Sale chịu trách nhiệm liên hệ và chốt đơn. Hai bên khép vòng bằng số lead, tỉ lệ chốt và doanh thu.",
    "MKT Ads không nằm dưới Sale: số lead và chi phí cần độc lập để kiểm soát được hiệu quả quảng cáo.",
    "Chi phí quảng cáo ghi theo kênh và chiến dịch trong ngày, không gộp chung một khoản cuối tháng.",
    "Lead chưa được Sale liên hệ trong ca cần hiện rõ số lượng và Sale đang giữ lead."
  ]
};
RULES.shopee={
  process:[
    ["Nhận đơn sàn","đơn Shopee về ghi rõ mã đơn sàn, sản phẩm, giá trị và hạn đóng hàng; đơn sàn là kênh bán riêng ngang Sale."],
    ["Bàn giao Kho đóng hàng","đơn sàn xuống Kho đóng như đơn thường, Kho in bill và đóng gói; xong bàn giao đối tác của sàn lấy hàng."],
    ["Đối tác sàn giao hàng","đối tác sàn giao và cập nhật kết quả; Vận đơn không điều phối ship nhà cho đơn sàn, chỉ theo dõi ngoại lệ."],
    ["Hoàn / hủy","đơn hoàn về Kho kiểm hàng lại, ghi rõ lý do; tiền hoàn và phí phát sinh đối soát với Thu ngân và Kế toán."],
    ["Đối soát tiền sàn","mỗi đợt đối chiếu doanh thu sàn, phí sàn, phí vận chuyển, hoàn hủy và tiền thực về; lệch ghi rõ khoản và hạn chốt."]
  ],
  rules:[
    "Shopee là kênh bán riêng ngang Sale: đơn sàn → Kho đóng → đối tác sàn giao → Thu ngân/Kế toán đối soát tiền, phí và hoàn hủy.",
    "Vận đơn chỉ theo dõi ngoại lệ đơn sàn, không gán ship nhà cho đơn Shopee.",
    "Tiền sàn chỉ chốt khi phí sàn, phí vận chuyển và hoàn hủy đã khớp từng đợt.",
    "Hàng hoàn về cần qua Kho kiểm lại trước khi nhập lại tồn hoặc ghi hao hụt."
  ]
};

/* ----- Hàm dùng chung cho 3 bộ phận mới ----- */
function nbPct(a,b){ return b?dtDec(a*100/b)+"%":"—"; }
function nbMoney(v){ return fmtMoney(v).replace("đ","<small>đ</small>"); }
function nbRow(screen,id,cat,search,cells,acts,attrs){
  var open=state.ktOpen[screen]===id;
  return '<tr data-cat="'+esc(cat)+'" data-kt-row="'+esc(screen+"|"+id)+'"'
    +(open?' class="kt-open"':"")+' data-search="'+esc(search)+'" '+(attrs||"")+'>'
    +cells+dtActsCell(acts)+'</tr>';
}
function nbDetailAct(screen,id,extra){
  var open=state.ktOpen[screen]===id;
  var acts=[[open?"Thu gọn":"Chi tiết","kt-detail",screen+"|"+id,
    open?"gray":"tinted",open?"chev-up":"eye"]];
  if(extra) acts=acts.concat(extra);
  return acts;
}
function nbFoot(name,count,sub,cells){
  return '<tr>'+dtTotalName(name,count,sub)+cells
    +dtCell("Trạng thái","—","dt-center")+dtCell("Thao tác","","dt-actions")+'</tr>';
}
function nbTotalCell(label,key,format,text){
  return '<td class="dt-num" data-label="'+esc(label)+'" data-total="'+key
    +'" data-total-format="'+format+'">'+esc(text)+'</td>';
}
