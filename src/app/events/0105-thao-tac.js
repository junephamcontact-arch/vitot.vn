"use strict";
function openDetail(arg){
  var parts=String(arg).split("|"), title=parts[0], rows=parts.slice(1);
  var isOrder=/^\d{3,}$/.test(String(title).trim())
    &&rows.some(function(r){return /^Khách:/.test(r);});
  var body='<div class="'+(isOrder?"vt-order-detail":"")+'">'
    +rows.map(function(r){
      var i=r.indexOf(":");
      var label=i>0?r.slice(0,i):r, value=i>0?r.slice(i+1):"";
      var strong=/^(Tổng tiền đơn|COD đã thu|COD|Phí ship|Phí book|Kết quả)$/.test(label);
      return '<div class="d-row'+(strong?" is-strong":"")+'"><span>'
        +esc(label)+'</span><b>'+esc(value)+'</b></div>';
    }).join("")+'</div>';
  if(isOrder&&window.vitotModal&&window.vitotModal.detail)
    window.vitotModal.detail(title,"Chi tiết đơn hàng",body);
  else openModal(title,isOrder?"Chi tiết đơn hàng":"Chi tiết",body,"",null);
  if(isOrder){
    var modal=document.querySelector(".modal");
    if(modal)modal.classList.add("vt-order-detail-modal");
  }
}

/* ================= Thao tác ================= */
/* 2 hình thức nhận hàng:
   1) Quét QR nhận trực tiếp (viaScan): đơn vào Đơn của tôi, không cần
      chụp ảnh; POS sang Đã gửi hàng (2) mới hiện 4 nút thao tác.
   2) Giữ đơn bằng nút Giữ đơn từ Đang đóng hàng / Chờ chuyển hàng (hoặc
      Vận đơn gán): đơn sang Đơn của tôi, chụp/tải và lưu ảnh đơn hàng;
      POS sang Đã gửi hàng (2) mới hiện 4 nút thao tác.
   Cả hai đều cập nhật ngay phía Vận đơn: Điều phối thấy Đã gán ship,
   Giám sát ship tăng Đang giữ / Đã gửi hàng. */
function shipPosStatusMessage51(o){
  var pos=Number(o&&(o.posStatusCode||o.status))||(o&&o.stage==="dong"?8:o&&o.stage==="cho"?9:0);
  /* v88 June: Đã gửi hàng không hiện thông báo trạng thái;
     Đang đóng hàng chờ đóng, Chờ chuyển hàng liên hệ Kho. */
  if(pos===2)return "";
  if(pos===8)return "Chờ đóng hàng.";
  if(pos===9)return "Liên hệ Kho chuyển trạng thái Đã gửi hàng.";
  if(pos===6)return "Đơn đã hủy trên POS.";
  if(pos===7)return "Đơn đã xóa trên POS.";
  return "Liên hệ Kho chuyển trạng thái Đã gửi hàng.";
}
function holdShipOrder(o,viaScan){
  var wasStage=o.stage;
  o.ship=MY_SHIP; o.partner="SHIP VITOT"; o.assignedBy="";
  o.receive=viaScan?"qr":"hold"; o.photo=false; o.picked=!!viaScan;
  /* v81: quét ở 8/9 chưa tự sang sent; chỉ POS 2 mới sent. */
  delete state.dispatchSelected[o.code];
  if(state.shipSeq.indexOf(o.code)<0) state.shipSeq.push(o.code);
  state.shipTab="mine";
  state.dept="ship"; state.screen="don-cua-toi"; syncDeptSeg();
  pushNotif("vandon","he-thong",
    (viaScan?"Ship "+MY_SHIP+" quét QR nhận đơn ":"Ship "+MY_SHIP+" giữ đơn ")+o.code,
    o.cust+" · "+(wasStage==="dong"?"Đang đóng hàng":"Chờ chuyển hàng")+" · COD "+fmtMoney(o.cod));
  pushActivity(MY_SHIP,(viaScan?"Quét QR nhận đơn ":"Giữ đơn ")+o.code,
    o.cust+" · COD "+fmtMoney(o.cod));
  var statusMsg51=shipPosStatusMessage51(o); if(statusMsg51)toast("ok",statusMsg51);
  renderScreen();
}
function openShipConfirmPhoto(o){
  if(!o||o.ship!==MY_SHIP||o.stage==="done"||o.stage==="sent") return;
  if(window.vitotOpenShipProofPhoto){window.vitotOpenShipProofPhoto(o);return;}
  var proof={done:false,url:""};
  var body='<div class="d-row"><span>Khách</span><b>'+esc(o.cust)+' · '+esc(o.phone)+'</b></div>'
    +'<div class="d-row"><span>COD cần thu</span><b>'+esc(fmtMoney(o.cod))+(o.paid?" · khách đã thanh toán":"")+'</b></div>'
    +'<div class="photo-box" id="proofBox" style="margin-top:10px"><div id="proofInner">'+ic("camera")
    +'<div>Chưa có ảnh đơn hàng</div>'
    +'<div class="proof-actions"><button type="button" class="btn tinted sm" id="proofCapture">'+ic("camera")+'Chụp ảnh</button>'
    +'<button type="button" class="btn gray sm" id="proofUpload">'+ic("img")+'Tải ảnh</button></div></div></div>'
    +'<input type="file" id="proofCaptureInput" accept="image/*" capture="environment" hidden>'
    +'<input type="file" id="proofUploadInput" accept="image/*" hidden>';
  openModal("Chụp ảnh đơn hàng "+o.code,
    shipPosStatusMessage51(o),
    body,"Đóng",function(){
      if(!proof.done){ closeModal(); return; }
      o.photo=true; o.picked=true; state.shipTab="mine"; /* POS 2 mới hiện Đã nhận */
      state.shipProofBills=state.shipProofBills.filter(function(b){return b[0]!==o.code;});
      state.shipProofBills.unshift([o.code,"Vừa xong",proof.url,"bill-local-"+Date.now()+"-"+o.code,Date.now(),MY_SHIP,0]);
      pushNotif("vandon","he-thong","Ship "+MY_SHIP+" đã nhận hàng đơn "+o.code,
        o.cust+" · "+(o.state||"Chờ chuyển hàng")+" · COD "+fmtMoney(o.cod));
      pushActivity(MY_SHIP,"Chụp ảnh đơn hàng "+o.code,o.cust+" · "+(o.state||"Chờ chuyển hàng"));
      closeModal();
      var statusMsg51=shipPosStatusMessage51(o); if(statusMsg51)toast("ok",statusMsg51);
      renderScreen();
    });
  function pick(input){ input.value=""; input.click(); }
  function bindProofButtons(){
    $("proofCapture").addEventListener("click",function(){ pick($("proofCaptureInput")); });
    $("proofUpload").addEventListener("click",function(){ pick($("proofUploadInput")); });
  }
  function onFile(input){
    var file=input.files&&input.files[0]; if(!file) return;
    if(file.type&&file.type.indexOf("image/")!==0){ toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác"); return; }
    proof.done=true;
    /* v47 June: chụp xong đóng hộp, hiện 4 nút ngay; không xem
       lại/chụp lại/xác nhận lưu ảnh, ảnh nền lỗi không khóa. */
    o.photo=true; o.picked=true; o.proofPending=true;
    o.proofAttachRequired=false; o.proofConnectionLost=false;
    o.proofRequired=false; o.resultReady=true;
    o.proofAt=o.proofAt||new Date().toISOString();
    state.shipTab="mine";
    closeModal(); renderScreen();
    var statusMsg51=shipPosStatusMessage51(o); if(statusMsg51)toast("ok",statusMsg51);
  }
  bindProofButtons();
  $("proofCaptureInput").addEventListener("change",function(){ onFile(this); });
  $("proofUploadInput").addEventListener("change",function(){ onFile(this); });
}
function openScan(dept){
  var hint = dept==="kho" ? "Quét mã phiếu cân / mã hàng để đối soát trừ kho trong phiên hôm nay"
    : dept==="ship" ? "Quét mã đơn POS"
    : "Nhập mã đơn cần tra cứu";
  openModal(dept==="ship"?"Quét mã QR nhận hàng":dept==="kho"?"Quét mã phiếu / hàng":"Quét mã đơn",hint,
    '<div class="photo-box" style="margin-bottom:10px"><div>'+ic("scan")+'<div>'+(dept==="kho"?"Đưa mã phiếu / mã hàng vào khung quét":"Đưa mã đơn vào khung quét")+'</div></div></div>'
    +fieldHTML(["code",dept==="kho"?"Hoặc nhập mã phiếu / mã hàng":"Hoặc nhập mã đơn","text","",dept==="kho"?"Ví dụ: PC-1042":"Ví dụ: 251102",1]),
    "Quét / Tra cứu",function(){
      var v=readForm([["code","Mã","text","","",1]]); if(!v){ toast("err","Chưa nhập mã"); return; }
      if(dept==="kho"){
        var raw=v.code.trim().toUpperCase();
        var ticket=state.weighTickets.filter(function(x){return x.id.toUpperCase()===raw;})[0];
        closeModal();
        state.dept="kho"; syncDeptSeg();
        if(ticket){
          state.screen="phieu-can"; renderScreen();
          toast("ok",MY_KHO+" đã quét phiếu cân "+ticket.id+" · Sale "+ticket.sale+" tạo phiếu · "+ticket.status);
          return;
        }
        state.screen="doi-soat"; renderScreen();
        pushActivity(MY_KHO,"Quét mã "+raw+" vào phiên đối soát trừ kho","");
        toast("ok",MY_KHO+" đã quét mã "+raw+" vào phiên đối soát trừ kho");
        return;
      }
      var code="#"+v.code.replace(/^#/,"").trim();
      var o=findOrder(code);
      closeModal();
      if(!o){
        toast("err","Không tìm thấy đơn "+code+".");
        reportToAdmin(DEPTS[dept].user+" quét mã không tìm thấy đơn "+code);
        return;
      }
      if(dept==="ship"){
        if(o.posStatus){
          state.shipTab="mine"; state.dept="ship"; state.screen="don-cua-toi"; syncDeptSeg();
          renderScreen(); openPosBlocked(o); return;
        }
        if(o.stage==="done"){ toast("err","Đơn "+code+" đã hoàn thành."); return; }
        if(o.ship&&o.ship!==MY_SHIP){
          toast("err","Đơn "+code+" đã gán cho "+o.ship+". Chưa thực hiện được, đã báo Admin");
          reportToAdmin(MY_SHIP+" quét đơn "+code+" đã gán cho "+o.ship);
          return;
        }
        /* Quét đúng mã = nhận trực tiếp: kể cả đơn đang giữ/được gán chưa
           chụp ảnh cũng chuyển thành Quét QR và hiện nút ngay. */
        if(o.stage!=="sent"){ holdShipOrder(o,true); return; }
        state.shipTab="mine"; state.dept="ship"; state.screen="don-cua-toi"; syncDeptSeg();
        toast("ok","Đã mở đơn "+code); renderScreen(); return;
      }
      openDetail(code+"|Trạng thái:"+stageLabel(o)+"|Khách:"+o.cust+" · "+o.phone+"|COD:"+fmtMoney(o.stage==="done"?(o.codCollected||0):o.cod)
        +(o.ship?"|Ship:"+o.ship:"|Ship:Chưa gán")+(o.assignedBy?"|Người gán:"+o.assignedBy:"")
        +(o.packedBy?"|Đóng gói:"+o.packedBy:"")+(o.sale?"|Sale tạo đơn:"+o.sale:""));
    });
}
function syncDeptSeg(){
  document.querySelectorAll("[data-dept]").forEach(function(b){
    b.setAttribute("aria-pressed", b.getAttribute("data-dept")===state.dept?"true":"false"); });
}
function downloadBlob(blob,name){
  var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name;
  document.body.appendChild(a); a.click(); setTimeout(function(){URL.revokeObjectURL(a.href); a.remove();},400);
}
function promoCanvas(title){
  var c=document.createElement("canvas"); c.width=1080; c.height=720;
  var x=c.getContext("2d");
  var g=x.createLinearGradient(0,0,1080,720); g.addColorStop(0,"#1F6B2E"); g.addColorStop(1,"#57a773");
  x.fillStyle=g; x.fillRect(0,0,1080,720);
  x.fillStyle="rgba(255,255,255,.92)"; x.font="700 44px sans-serif"; x.fillText("VITOT FOOD",70,120);
  x.fillStyle="#fff"; x.font="800 72px sans-serif";
  var words=title.split(" "), line="", y=520;
  words.forEach(function(w){ if((line+" "+w).length>22){ x.fillText(line,70,y); y+=88; line=w; } else line=line?line+" "+w:w; });
  x.fillText(line,70,y);
  return c;
}
/* Xuất Excel thật (.xlsx) cho bảng giám sát ship: dựng gói Open XML
   ngay trong trình duyệt, không cần thư viện ngoài. */
function xlsxColName(n){
  var name="";
  while(n>0){ var m=(n-1)%26; name=String.fromCharCode(65+m)+name; n=Math.floor((n-1)/26); }
  return name;
}
function xlsxCell(value,row,col,style){
  var ref=xlsxColName(col)+row, sAttr=style?' s="'+style+'"':"";
  if(typeof value==="number") return '<c r="'+ref+'"'+sAttr+'><v>'+value+'</v></c>';
  return '<c r="'+ref+'"'+sAttr+' t="inlineStr"><is><t xml:space="preserve">'+esc(value)+'</t></is></c>';
}
var CRC_TABLE=null;
function crc32(bytes){
  if(!CRC_TABLE){
    CRC_TABLE=[];
    for(var n=0;n<256;n++){
      var c=n;
      for(var k=0;k<8;k++) c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);
      CRC_TABLE[n]=c>>>0;
    }
  }
  var crc=0xFFFFFFFF;
  for(var i=0;i<bytes.length;i++) crc=CRC_TABLE[(crc^bytes[i])&0xFF]^(crc>>>8);
  return (crc^0xFFFFFFFF)>>>0;
}
function zipStore(files){
  var enc=new TextEncoder(), chunks=[], central=[], offset=0;
  function u16(v){ return [v&255,(v>>>8)&255]; }
  function u32(v){ return [v&255,(v>>>8)&255,(v>>>16)&255,(v>>>24)&255]; }
  files.forEach(function(f){
    var name=enc.encode(f.name), data=enc.encode(f.data), crc=crc32(data);
    var local=new Uint8Array([].concat(u32(0x04034b50),u16(20),u16(0x0800),u16(0),u16(0),u16(0x5C0F),
      u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0)));
    chunks.push(local,name,data);
    var cen=new Uint8Array([].concat(u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(0),u16(0),u16(0x5C0F),
      u32(crc),u32(data.length),u32(data.length),u16(name.length),u16(0),u16(0),u16(0),u16(0),u32(0),u32(offset)));
    central.push(cen,name);
    offset+=local.length+name.length+data.length;
  });
  var centralSize=central.reduce(function(a,c){return a+c.length;},0);
  var end=new Uint8Array([].concat(u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),
    u32(centralSize),u32(offset),u16(0)));
  return new Blob(chunks.concat(central,[end]),
    {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function buildShipMonitorXlsx(rows,tot,title){
  var headers=["Ship","Tổng đơn","Đã nhận","Hủy","Hoàn","Hoàn 1 phần","Đã gửi hàng","Hủy giữ","Đang giữ","COD thành công (đ)","Phí book thực tế (đ)"];
  var keys=["total","received","cancel","ret","partial","sent","cancelHold","holding","cod","fee"];
  var sheetRows=[];
  sheetRows.push('<row r="1" ht="24" customHeight="1">'+xlsxCell(title,1,1,1)+'</row>');
  sheetRows.push('<row r="2" ht="30" customHeight="1">'
    +headers.map(function(h,i){return xlsxCell(h,2,i+1,2);}).join("")+'</row>');
  rows.forEach(function(r,ri){
    var rowNum=ri+3;
    sheetRows.push('<row r="'+rowNum+'">'+xlsxCell(r.name,rowNum,1,0)
      +keys.map(function(k,i){return xlsxCell(r[k],rowNum,i+2,(k==="cod"||k==="fee")?3:0);}).join("")+'</row>');
  });
  var totalRow=rows.length+3;
  sheetRows.push('<row r="'+totalRow+'">'+xlsxCell("TỔNG",totalRow,1,4)
    +keys.map(function(k,i){return xlsxCell(tot[k],totalRow,i+2,(k==="cod"||k==="fee")?5:4);}).join("")+'</row>');
  var lastRef="K"+totalRow;
  var sheet='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    +'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    +'<dimension ref="A1:'+lastRef+'"/>'
    +'<sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
    +'<sheetFormatPr defaultRowHeight="15"/>'
    +'<cols><col min="1" max="1" width="24" customWidth="1"/><col min="2" max="9" width="13" customWidth="1"/>'
    +'<col min="10" max="11" width="19" customWidth="1"/></cols>'
    +'<sheetData>'+sheetRows.join("")+'</sheetData>'
    +'<autoFilter ref="A2:K'+(totalRow-1)+'"/>'
    +'<mergeCells count="1"><mergeCell ref="A1:K1"/></mergeCells>'
    +'</worksheet>';
  var styles='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    +'<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    +'<numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0"/></numFmts>'
    +'<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font>'
    +'<font><b/><sz val="14"/><color rgb="FF175424"/><name val="Calibri"/></font>'
    +'<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>'
    +'<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
    +'<fills count="4"><fill><patternFill patternType="none"/></fill>'
    +'<fill><patternFill patternType="gray125"/></fill>'
    +'<fill><patternFill patternType="solid"><fgColor rgb="FF1F6B2E"/><bgColor rgb="FF1F6B2E"/></patternFill></fill>'
    +'<fill><patternFill patternType="solid"><fgColor rgb="FFE7F3EA"/><bgColor rgb="FFE7F3EA"/></patternFill></fill></fills>'
    +'<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'
    +'<border><left style="thin"><color rgb="FFC4D2C4"/></left><right style="thin"><color rgb="FFC4D2C4"/></right>'
    +'<top style="thin"><color rgb="FFC4D2C4"/></top><bottom style="thin"><color rgb="FFC4D2C4"/></bottom><diagonal/></border></borders>'
    +'<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    +'<cellXfs count="6">'
    +'<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1"><alignment vertical="center"/></xf>'
    +'<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"><alignment vertical="center"/></xf>'
    +'<xf numFmtId="0" fontId="2" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
    +'<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1"><alignment vertical="center"/></xf>'
    +'<xf numFmtId="0" fontId="3" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>'
    +'<xf numFmtId="164" fontId="3" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>'
    +'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  var workbook='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    +'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
    +'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    +'<sheets><sheet name="Giám sát ship" sheetId="1" r:id="rId1"/></sheets></workbook>';
  var workbookRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    +'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    +'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
    +'<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    +'</Relationships>';
  var rootRels='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    +'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    +'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    +'</Relationships>';
  var contentTypes='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    +'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    +'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    +'<Default Extension="xml" ContentType="application/xml"/>'
    +'<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    +'<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
    +'<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    +'</Types>';
  return zipStore([
    {name:"[Content_Types].xml",data:contentTypes},
    {name:"_rels/.rels",data:rootRels},
    {name:"xl/workbook.xml",data:workbook},
    {name:"xl/_rels/workbook.xml.rels",data:workbookRels},
    {name:"xl/worksheets/sheet1.xml",data:sheet},
    {name:"xl/styles.xml",data:styles}
  ]);
}
function exportShipMonitorExcel(){
  var rows=shipMonVisible();
  var tot={}; SHIP_MON_COLS.forEach(function(c){tot[c[0]]=0;});
  rows.forEach(function(r){SHIP_MON_COLS.forEach(function(c){tot[c[0]]+=r[c[0]];});});
  var per=shipMonPeriod();
  var range=state.shipMon.period==="custom"&&state.shipMon.range?state.shipMon.range:(per[3]||"15/12/2026 → 15/12/2026");
  var title="Giám sát ship — "+per[1]+" ("+range+")";
  var fileRange=range.replace(/[^0-9]+/g,"-").replace(/^-+|-+$/g,"");
  downloadBlob(buildShipMonitorXlsx(rows,tot,title),"giam-sat-ship-"+fileRange+".xlsx");
  toast("ok","Đã xuất Excel giám sát ship");
}
/* ================= SALE + KHO: dữ liệu dùng chung =================
   Sale vận hành độc lập, Kho vận hành độc lập kiểm soát hàng hóa
   số lượng dưới kho (không trạng thái POS). Mọi màn trong cùng bộ
   phận tính số từ một nguồn dữ liệu duy nhất nên không lệch nhau;
   mọi thao tác ghi tên tài khoản người thực hiện. */
function fmtTr(v){ return fmtMoney(v); } /* Tiền luôn ghi đầy đủ .000, không rút gọn */
function fmtKg(v){ return Number(v||0).toFixed(2).replace(".",","); }
function fmtQty(v){ var n=Number(v||0); return (Math.round(n*100)/100).toString().replace(".",","); }
function pct1(a,b){ return b?Math.round(a/b*1000)/10:0; }
function pctTxt(a,b){ return String(pct1(a,b)).replace(".",",")+"%"; }
function salePerson(name){ return state.salePeople.filter(function(p){return p.name===name;})[0]; }
function mySale(){ return salePerson(MY_SALE); }
function saleTeamToday(){
  var t={orders:0,lead:0,newOrders:0,rev:0,reported:0};
  state.salePeople.forEach(function(p){
    t.orders+=p.today.orders; t.lead+=p.today.lead; t.newOrders+=p.today.newOrders;
    t.rev+=p.today.rev; if(p.today.reported) t.reported++;
  });
  return t;
}
function attOf(name){ return state.attendanceToday[name]||{mode:"",in:"",out:"",flag:""}; }
function attStatus(name){
  var a=attOf(name);
  if(a.mode==="Nghỉ phép"||a.mode==="Nghỉ") return ["Nghỉ","grey","nghi"];
  if(a.in&&a.out) return ["Đã hoàn thành","blue","hoan-thanh"];
  if(a.in) return ["Đang làm","green","dang-lam"];
  return ["Chưa vào ca","amber","chua-vao"];
}
function saleWorkingCount(){
  return state.salePeople.filter(function(p){return attStatus(p.name)[2]==="dang-lam";}).length;
}
function attHours(a){
  if(!a.in||!a.out) return "";
  function mins(s){ var x=s.split(":"); return Number(x[0])*60+Number(x[1]); }
  var d=mins(a.out)-mins(a.in); if(d<0) d=0;
  return Math.floor(d/60)+" giờ "+(d%60<10?"0":"")+(d%60)+" phút";
}
function kpiScore(p){
  var w=state.kpiPlan.weights;
  function cap(r){ return Math.min(Math.max(r,0),1.2); }
  var dt=cap(p.month.rev/p.month.revTarget)*w.dt;
  var ln=cap(p.month.profit/p.month.profitTarget)*w.ln;
  var chotMoi=p.month.lead?p.month.newOrders/p.month.lead:0;
  var chot=cap(chotMoi/0.20)*w.chot;
  var gttb=p.month.orders?p.month.rev/p.month.orders:0;
  var gttbTarget=p.month.revTarget/p.month.ordersTarget;
  var gt=cap(gttb/gttbTarget)*w.gttb;
  var att=p.attitude.reduce(function(s,x){return s+x;},0);
  var thaiDo=att/20*w.thaido;
  return {dt:dt,ln:ln,chot:chot,gttb:gt,thaido:thaiDo,att:att,
    total:Math.round((dt+ln+chot+gt+thaiDo)*10)/10,
    chotMoiRate:chotMoi,gttbVal:gttb};
}
function saleRankList(){
  return state.salePeople.map(function(p){ return {p:p,score:kpiScore(p)}; })
    .sort(function(a,b){return b.score.total-a.score.total;});
}
function myRank(){
  var list=saleRankList();
  for(var i=0;i<list.length;i++) if(list[i].p.name===MY_SALE) return i+1;
  return list.length;
}
function teamKpiScore(){
  var rev=0,revT=0,orders=0,ordersT=0;
  state.salePeople.forEach(function(p){ rev+=p.month.rev; revT+=p.month.revTarget; orders+=p.month.orders; ordersT+=p.month.ordersTarget; });
  var avg=saleRankList().reduce(function(s,x){return s+x.score.total;},0)/state.salePeople.length;
  var caNhan=Math.round(avg*0.7*10)/10;
  var dongGop=Math.round(Math.min(rev/revT,1)*20*10)/10;
  var bonus=rev/revT>=0.55?8:5;
  return {rev:rev,revT:revT,orders:orders,ordersT:ordersT,caNhan:caNhan,dongGop:dongGop,bonus:bonus,
    total:Math.round((caNhan+dongGop+bonus)*10)/10};
}
/* Danh mục mã lỗi: Sale L01–L19, Kho K01–K10,
   Vận đơn VD01–VD08, Ship SH01–SH10.
   Mỗi mã: [mã, tên lỗi, nhóm việc, mức phạt]. */
var ERROR_CATALOG=[
  ["L01","Đi muộn / về sớm không báo trước","Chấm công & lịch",100000],
  ["L02","Quên chấm công vào hoặc ra ca","Chấm công & lịch",50000],
  ["L03","Đăng ký lịch sai hình thức làm việc","Chấm công & lịch",50000],
  ["L04","Tắt định vị trong ca online","Chấm công & lịch",200000],
  ["L05","Nộp báo cáo ngày muộn","Báo cáo",100000],
  ["L06","Báo cáo sai số liệu","Báo cáo",200000],
  ["L07","Không nộp báo cáo ngày","Báo cáo",200000],
  ["L08","Phản hồi khách chậm quá quy định","Tư vấn khách",100000],
  ["L09","Tư vấn sai giá / sai chương trình","Tư vấn khách",200000],
  ["L10","Thái độ chưa đúng với khách","Tư vấn khách",300000],
  ["L11","Tạo đơn sai thông tin khách hàng","Đơn hàng",100000],
  ["L12","Để đơn Mới tồn qua ca không xử lí","Đơn hàng",200000],
  ["L13","Không xác nhận đơn đúng quy trình","Đơn hàng",200000],
  ["L14","Tạo phiếu cân sai sản phẩm / ghi chú","Phối hợp Kho",50000],
  ["L15","Không xác nhận lấy hàng cân đúng hạn","Phối hợp Kho",100000],
  ["L16","Nhập / xuất hàng thiếu ảnh chụp phiếu","Kho & hàng hóa",100000],
  ["L17","Kiểm kho lệch tồn không giải trình","Kho & hàng hóa",200000],
  ["L18","Chế biến không ghi kg / phần dư / hàng hủy","Kho & hàng hóa",100000],
  ["L19","Vi phạm quy định chung của công ty","Quy định chung",300000]
];
var KHO_ERROR_CATALOG=[
  ["K01","Nhập hàng thiếu ảnh chụp phiếu","Nhập – xuất hàng",100000],
  ["K02","Xuất hàng thiếu ảnh chụp / sai số lượng","Nhập – xuất hàng",200000],
  ["K03","Cân hàng sai kg / không chụp ảnh cân","Phiếu cân",100000],
  ["K04","Phiếu cân chờ lâu không xử lí, không báo hết hàng","Phiếu cân",100000],
  ["K05","Kiểm kho lệch tồn không giải trình","Tồn kho",200000],
  ["K06","Chế biến không ghi kg thành phẩm / phần dư","Chế biến",100000],
  ["K07","Hàng hủy không có ảnh chụp + lý do","Chế biến",200000],
  ["K08","Đóng gói sai hàng / thiếu hàng trong đơn","Đóng gói",300000],
  ["K09","Hàng hết không báo, không đề xuất nhập","Tồn kho",100000],
  ["K10","Đối soát trừ kho sai / chốt phiên chưa kiểm đủ","Đối soát trừ kho",200000]
];
var VANDON_ERROR_CATALOG=[
  ["VD01","Gán sai ship / sai tuyến giao hàng","Điều phối",100000],
  ["VD02","Chậm điều phối đơn Chờ chuyển hàng","Điều phối",100000],
  ["VD03","Không xử lí đơn Hủy / Hoàn / Hoàn 1 phần trong ngày","Điều phối",200000],
  ["VD04","Đối soát COD sai / chậm, không nhắc ship nộp trước 22:00","COD & phí",200000],
  ["VD05","Ghi sai phí ship / chi phí đối tác giao","COD & phí",200000],
  ["VD06","Không báo quản lí khi đơn đã chuyển trạng thái trên POS","Phối hợp Ship",100000],
  ["VD07","Gán đơn Kho chưa đóng xong mà không báo ship","Phối hợp Kho – Ship",100000],
  ["VD08","Vi phạm quy định chung của công ty","Quy định chung",300000]
];
var SHIP_ERROR_CATALOG=[
  ["SH01","Giao chậm / không đúng hẹn mà không báo","Giao hàng",100000],
  ["SH02","Không nộp đủ COD trước 22:00 cùng ngày","COD",300000],
  ["SH03","Trừ phí ship vào tiền COD","COD",300000],
  ["SH04","Giữ đơn không chụp ảnh bằng chứng","Nhận đơn",100000],
  ["SH05","Bấm kết quả giao hàng sai trạng thái","Giao hàng",200000],
  ["SH06","Không liên hệ khách / hủy đơn không có lý do","Giao hàng",200000],
  ["SH07","Làm hỏng / mất hàng hóa của khách","Hàng hóa",500000],
  ["SH08","Không chụp, không lưu ảnh bill trong ngày","Ảnh bill",50000],
  ["SH09","Thái độ chưa đúng với khách","Khách hàng",300000],
  ["SH10","Nhận đơn rồi không đi giao / bỏ chuyến","Giao hàng",300000]
];
var ERR_DEPTS=[["sale","Sale"],["kho","Kho"],["vandon","Vận đơn"],["ship","Ship"]];
var ERROR_CATALOGS={sale:ERROR_CATALOG,kho:KHO_ERROR_CATALOG,
  vandon:VANDON_ERROR_CATALOG,ship:SHIP_ERROR_CATALOG};
/* v6.020127.77: catalog dự phòng giao diện cũng dùng mã QT/QD,
   giữ mã gốc ở chỉ số 7 để tìm/đối soát; catalog máy chủ nạp
   qua 0470 vẫn là nguồn chuẩn khi đã tải. */
(function(){
  var deptCode={sale:"S",kho:"K",vandon:"VD",ship:"SH"};
  var ruleOld={L12:1,L15:1,L18:1,L19:1,K06:1,VD08:1,SH04:1,SH08:1,SH10:1};
  Object.keys(ERROR_CATALOGS).forEach(function(key){
    var counters={};
    ERROR_CATALOGS[key].forEach(function(e){
      var old=e[0],kind=ruleOld[old]?"quy-dinh":"quy-trinh";
      var prefix=(kind==="quy-dinh"?"QD":"QT")+deptCode[key]+"-";
      counters[prefix]=(counters[prefix]||0)+1;
      e[4]=e[4]||"";e[5]=kind;e[6]=e[6]||"";e[7]=old;
      e[0]=prefix+String(counters[prefix]).padStart(2,"0");
    });
  });
})();
function errDeptLabel(key){
  var d=ERR_DEPTS.filter(function(x){return x[0]===key;})[0];
  return d?d[1]:key;
}
function errDeptKeyFromLabel(label){
  var d=ERR_DEPTS.filter(function(x){return x[1]===label;})[0];
  return d?d[0]:"sale";
}
function errCatalogOf(key){ return ERROR_CATALOGS[key]||ERROR_CATALOG; }
function errRangeLabel(key){
  var c=errCatalogOf(key);
  return c[0][0]+"–"+c[c.length-1][0];
}
function errDeptOfCode(code){
  for(var i=0;i<ERR_DEPTS.length;i++){
    if(errCatalogOf(ERR_DEPTS[i][0]).some(function(e){return e[0]===code||e[7]===code;}))
      return ERR_DEPTS[i][0];
  }
  return "";
}
function errInfo(code){
  var key=errDeptOfCode(code);
  if(key) return errCatalogOf(key).filter(function(e){return e[0]===code||e[7]===code;})[0];
  return [code,code,"",0];
}
function errPeopleOf(key){
  if(key==="kho") return KHO_STAFF;
  if(key==="vandon") return [MY_VANDON];
  if(key==="ship") return SHIP5;
  return SALE9;
}
function errCodeOptions(key){
  return errCatalogOf(key).map(function(e){
    return e[0]+" · "+e[1]+" · "+(e[3]?"phạt "+fmtMoney(e[3]):"nhắc nhở");
  });
}
function personDeptKey(name){
  if(salePerson(name)) return "sale";
  if(KHO_STAFF.indexOf(name)>=0) return "kho";
  if(name===MY_VANDON) return "vandon";
  if(SHIP5.indexOf(name)>=0) return "ship";
  return "";
}
function errStoreOf(key){
  if(key==="kho") return state.khoErrors;
  if(key==="vandon") return state.vandonErrors;
  if(key==="ship") return state.shipErrors;
  return null;
}
function personErrors(name){
  var p=salePerson(name); if(p) return p.errors;
  var store=errStoreOf(personDeptKey(name));
  return store?(store[name]||[]):[];
}
function allDeptErrors(){
  var out=[];
  ERR_DEPTS.forEach(function(d){
    errPeopleOf(d[0]).forEach(function(name){
      personErrors(name).forEach(function(e,i){
        out.push({who:name,deptKey:d[0],dept:d[1],e:e,idx:i});
      });
    });
  });
  return out;
}
function unpaidFine(name){
  return personErrors(name).reduce(function(s,e){return s+(e.paid?0:e.fine);},0);
}
var ATT_LABELS=["Tuân thủ quy trình","Báo cáo đúng giờ, đủ, trung thực","Thái độ với khách","Tinh thần đồng đội"];

/* ---------- Trang chủ Sale: số tính từ dữ liệu đội Sale ---------- */
