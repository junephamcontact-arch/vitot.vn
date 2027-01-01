"use strict";
/* ============================================================
   v2.201226.32 — BÁO CÁO SALE ĐIỀN ĐƯỢC
   June 20/12/2026: báo cáo của Sale không điền được.

   Nguyên nhân gốc:
   - Màn Báo cáo ngày neo cứng 15/12/2026: Sale điền số hôm
     nay nhưng lưu vào 15/12, hôm nay vẫn "Chưa nộp".
   - Bảng Admin cũng neo 15/12 và luôn mở Sửa kể cả chưa nộp;
     mã gửi sửa là id số Neon, backend tìm id băm nên 404.
   - Form sửa Admin đóng hộp + báo thành công trước khi máy
     chủ trả lời; lỗi lưu bị nuốt sau toast thành công giả.
   - Vẽ lại realtime/tải dữ liệu có thể thay ô đang gõ bằng
     số cũ vì nháp form chỉ khôi phục khi baseline không đổi.

   Lớp này giữ nguyên giao diện demo: ngày thật Asia/Bangkok,
   chọn ngày nào hiện đúng báo cáo ngày đó, nháp đang gõ thắng
   vẽ lại, chỉ báo thành công sau khi máy chủ lưu bền. Sale
   thường chỉ báo cáo cho chính mình; Admin chỉ sửa báo cáo
   đã nộp và giữ vết như luật hiện hành.
   ============================================================ */
(function(){
  var selectedDate="";
  var drafts={};
  var saving=false;
  var editing=false;

  function todayIso(){
    try{
      return new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Bangkok",
        year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
    }catch(e){
      var d=new Date();
      return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")
        +"-"+String(d.getDate()).padStart(2,"0");
    }
  }
  function validDate(v){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(String(v||"")))return false;
    var d=new Date(String(v)+"T00:00:00Z");
    return !isNaN(d.getTime())&&d.toISOString().slice(0,10)===v;
  }
  function dmy(v){
    return validDate(v)?v.split("-").reverse().join("/"):"";
  }
  function num(v){
    var n=Number(String(v==null?"":v).replace(/[.\\s]/g,"").replace(",","."));
    return isNaN(n)?NaN:n;
  }
  function pct1(n,d){ return Number(d)>0?((Number(n)||0)/Number(d)*100).toLocaleString("vi-VN",{minimumFractionDigits:1,maximumFractionDigits:1})+"%":"—"; }
  function moneyAvg(rev,orders){ return Number(orders)>0?fmtMoney(Math.round((Number(rev)||0)/Number(orders))):"—"; }
  function meName(){
    return (window.VITOT_AUTH_USER||{}).name
      ||(typeof MY_SALE!=="undefined"?MY_SALE:"")||"";
  }
  function me(){
    var name=meName();
    var p=(typeof salePerson==="function")?salePerson(name):null;
    if(p)return p;
    return {name:name,workHours:"",mode:"",
      today:{orders:0,lead:0,newOrders:0,rev:0,reported:false,
        reportTime:"",note:"",edited:""},
      month:{orders:0,lead:0,newOrders:0,rev:0,revTarget:0,
        ordersTarget:0,profit:0,profitTarget:0},
      attitude:[0,0,0,0],attitudeBy:"",errors:[],review:null};
  }
  function ensureMeInList(){
    var p=me();
    if(p.name&&!(state.salePeople||[]).some(function(x){
      return x.name===p.name;
    }))state.salePeople=(state.salePeople||[]).concat([p]);
    return p;
  }
  function reportFor(date){
    var p=me();
    if(date===todayIso()&&p.today&&p.today.reported){
      return {orders:p.today.orders,lead:p.today.lead,
        newOrders:p.today.newOrders,rev:p.today.rev,reported:true,
        reportTime:p.today.reportTime||"",note:p.today.note||"",
        edited:p.today.edited||"",reportId:p.today.reportId||"",
        reportDate:date};
    }
    var r=(state.myReports||{})[date];
    return r?Object.assign({},r,{reported:true,reportDate:date}):null;
  }
  function monthStart(){return todayIso().slice(0,7)+"-01";}
  function inCurrentMonth(d){
    return validDate(d)&&d>=monthStart()&&d<=todayIso();
  }
  function currentDate(){
    if(!inCurrentMonth(selectedDate))selectedDate=todayIso();
    return selectedDate;
  }
  function captureDraft(){
    var d=document.getElementById("repDate");
    if(!d||!validDate(d.value))return;
    var o=document.getElementById("repOrders"),
        l=document.getElementById("repLead"),
        n=document.getElementById("repNew"),
        r=document.getElementById("repRevenue");
    if(!o||!l||!n||!r)return;
    drafts[d.value]={orders:o.value,lead:l.value,newOrders:n.value,
      rev:r.value};
  }

  if(typeof CUSTOM!=="undefined"){
    CUSTOM.saleReport=function(){
      var date=currentDate();
      var p=ensureMeInList();
      var today=p.today||{orders:0,lead:0,newOrders:0,rev:0,
        reported:false,reportTime:""};
      var saved=reportFor(date);
      var draft=drafts[date]||null;
      var r=draft||saved||{orders:"",lead:"",newOrders:"",rev:"",
        reported:false,reportTime:""};
      var revValue=r.rev===""||r.rev==null?""
        :(draft?String(r.rev):Number(r.rev||0).toLocaleString("vi-VN"));
      var h='<div class="snap-line"><span>Báo cáo: <b>'
        +today.orders+' đơn</b></span><span>Lead <b>'+today.lead
        +'</b></span><span>Đơn lead mới <b>'+today.newOrders
        +'</b></span><span>Doanh thu bán hàng <b>'
        +esc(fmtTr(today.rev))+'</b></span><span>Tỉ lệ chốt <b>'+pct1(today.newOrders,today.lead)+'</b></span><span>GTTB <b>'+moneyAvg(today.rev,today.orders)+'</b></span><span>'
        +(today.reported
          ?"Đã nộp lúc <b>"+esc(today.reportTime||"")+"</b>"
          :"<b>Chưa nộp</b> báo cáo hôm nay")
        +'</span></div>'
        +'<div class="panel"><div class="panel-head">'
        +'<span class="chip green">'+ic("file")+'</span>'
        +'<h3>Báo cáo của '+esc(p.name)+'</h3></div>'
        +'<div class="form-grid report-grid">'
        +'<div class="field"><label for="repDate">Ngày báo cáo</label>'
        +'<input type="date" id="repDate" value="'+date
        +'" min="'+monthStart()+'" max="'+todayIso()+'"></div>'
        +'<div class="field"><label for="repOrders">Tổng đơn</label>'
        +'<input type="number" id="repOrders" min="0" step="1" value="'
        +esc(r.orders)+'"'+(saved?" disabled":"")+'></div>'
        +'<div class="field"><label for="repLead">Lead</label>'
        +'<input type="number" id="repLead" min="0" step="1" value="'
        +esc(r.lead)+'"'+(saved?" disabled":"")+'></div>'
        +'<div class="field"><label for="repNew">Đơn lead mới</label>'
        +'<input type="number" id="repNew" min="0" step="1" value="'
        +esc(r.newOrders)+'"'+(saved?" disabled":"")+'></div>'
        +'<div class="field"><label for="repRevenue">Doanh thu (đ)</label>'
        +'<input type="text" inputmode="numeric" data-money="1" '
        +'id="repRevenue" value="'+esc(revValue)
        +'" placeholder="Ví dụ: 1.000.000"'
        +(saved?" disabled":"")+'></div>'
        +'<div class="field"><label for="repCloseRate">Tỉ lệ chốt (tự tính)</label>'
        +'<input type="text" id="repCloseRate" readonly value="'
        +esc(pct1(r.newOrders,r.lead))+'" aria-describedby="repCalcFormula"></div>'
        +'<div class="field"><label for="repAvgValue">GTTB (tự tính)</label>'
        +'<input type="text" id="repAvgValue" readonly value="'
        +esc(moneyAvg(num(r.rev),r.orders))+'" aria-describedby="repCalcFormula"></div>'
        +'</div>'
        +'<p class="report-note" id="repCalcFormula">Tỉ lệ chốt = Đơn lead mới ÷ Lead × 100 · GTTB = Doanh thu ÷ Tổng đơn · mẫu số 0 hiện —</p>'
        +(saved&&saved.reportTime
          ?'<p class="report-note">Giờ báo cáo lần đầu: '
            +dmy(date)+' '+esc(saved.reportTime)+'</p>':"")
        +(saved
          ?'<p class="report-note">Báo cáo ngày này đã nộp và đã khóa, '
            +'không sửa lại được. Cần sửa số, liên hệ Admin.</p></div>'
          :'<div class="row-actions">'
            +actBtn(["Lưu báo cáo","save-report","","primary","check"])
            +'</div></div>');

      var dates=Object.keys(state.myReports||{}).filter(inCurrentMonth);
      if(today.reported&&dates.indexOf(todayIso())<0)
        dates.push(todayIso());
      dates.sort().reverse();
      h+='<div class="panel"><div class="panel-head">'
        +'<span class="chip green">'+ic("history")+'</span>'
        +'<h3>Báo cáo tháng này '+esc(p.name)+'</h3></div>'
        +'<div class="rows">';
      if(!dates.length){
        h+=rowHTML({t:dmy(todayIso())+" · hôm nay",
          s:p.name+" chưa nộp báo cáo",
          badge:["Chưa nộp","amber"],
          acts:[["Điền báo cáo "+dmy(todayIso()),"report-load",
            todayIso(),"tinted","edit","icon"]]});
      }else{
        dates.forEach(function(d){
          var x=reportFor(d)||{};
          h+=rowHTML({
            t:dmy(d)+(d===todayIso()?" · hôm nay":""),
            s:p.name+" đã nộp"
              +(x.reportTime?" lúc "+x.reportTime:"")
              +" · "+(x.orders||0)+" đơn · lead "+(x.lead||0)
              +" · đơn lead mới "+(x.newOrders||0)
              +" · "+fmtTr(x.rev||0)+" · chốt "+pct1(x.newOrders,x.lead)+" · GTTB "+moneyAvg(x.rev,x.orders)
              +(x.edited?" · đã sửa":""),
            badge:["Đã nộp","green"],acts:[]});
        });
      }
      return h+'</div></div>';
    };

    CUSTOM.saleReportTable=function(){
      var date=todayIso();
      var counts={all:0,"hom-nay":0,"chua-nop":0,"da-sua":0};
      var tot={orders:0,lead:0,newOrders:0,rev:0};
      var rows=(state.salePeople||[]).map(function(p){
        var t=p.today||{};
        var reported=!!t.reported
          &&(!t.reportDate||t.reportDate===date);
        var cat=t.edited&&reported?"da-sua"
          :(reported?"hom-nay":"chua-nop");
        counts.all++; counts[cat]++;
        if(reported){
          tot.orders+=Number(t.orders)||0;
          tot.lead+=Number(t.lead)||0;
          tot.newOrders+=Number(t.newOrders)||0;
          tot.rev+=Number(t.rev)||0;
        }
        var status=cat==="da-sua"?["Đã sửa","amber"]
          :reported?["Đã nộp","blue"]:["Chưa nộp","red"];
        var detail="Báo cáo "+p.name+" "+dmy(date).slice(0,5)
          +"|Ngày báo cáo:"+dmy(date)
          +"|Tổng đơn:"+(reported?t.orders:"—")
          +"|Lead:"+(reported?t.lead:"—")
          +"|Đơn lead mới:"+(reported?t.newOrders:"—")
          +"|Doanh thu bán hàng:"
          +(reported?fmtMoney(t.rev):"—")
          +("|Tỉ lệ chốt:"+(reported?pct1(t.newOrders,t.lead)+" (Đơn lead mới ÷ Lead)":"—")+"|GTTB:"+(reported?moneyAvg(t.rev,t.orders)+" (Doanh thu ÷ Tổng đơn)":"—"))
          +(reported&&t.reportTime
            ?"|Thời gian báo cáo lần đầu:"+dmy(date)+" "+t.reportTime
            :"|Thời gian báo cáo:Chưa nộp")
          +(t.edited?"|Vết sửa:"+t.edited:"");
        function cell(v){return reported?String(v):"—";}
        var acts=[actBtn(["Xem","detail",detail,"gray","eye"],true)];
        if(reported){
          acts.push(actBtn(
            ["Sửa báo cáo của "+p.name,"form:report-edit",p.name,
              "tinted","edit","icon"],true));
          /* v2.201226.33: xóa dữ liệu báo cáo (Admin) — lý do +
             xác nhận lần cuối + giữ vết phía máy chủ. */
          acts.push(actBtn(
            ["Xóa báo cáo của "+p.name,"report-delete",p.name,
              "danger-tinted","trash","icon"],true));
        }
        return '<tr data-cat="'+cat+'" data-search="'
          +esc(p.name+" "+status[0]+" "+dmy(date))+'"'
          +' data-orders="'+(reported?Number(t.orders)||0:0)+'"'
          +' data-lead="'+(reported?Number(t.lead)||0:0)+'"'
          +' data-newOrders="'+(reported?Number(t.newOrders)||0:0)+'"'
          +' data-rev="'+(reported?Number(t.rev)||0:0)+'">'
          +'<td class="dt-name" data-label="Sale"><b>'+esc(p.name)
          +'</b><span>'+esc(p.mode||"")+'</span></td>'
          +'<td class="dt-num" data-label="Tổng đơn">'
          +cell(t.orders)+'</td>'
          +'<td class="dt-num" data-label="Lead">'+cell(t.lead)+'</td>'
          +'<td class="dt-num" data-label="Đơn lead mới">'
          +cell(t.newOrders)+'</td>'
          +'<td class="dt-rev" data-label="Doanh thu bán hàng">'
          +(reported?esc(fmtMoney(t.rev)):"—")+'</td>'
          +'<td class="dt-num" data-label="Tỉ lệ chốt">'
          +(reported?pct1(t.newOrders,t.lead):"—")+'</td>'
          +'<td class="dt-rev" data-label="GTTB">'
          +(reported?esc(moneyAvg(t.rev,t.orders)):"—")+'</td>'
          +'<td class="dt-center" data-label="Trạng thái">'
          +pill(status[0],status[1])
          +(t.edited?'<span class="dt-sub">'+esc(t.edited)+'</span>':"")
          +'</td>'
          +'<td class="dt-actions" data-label="Thao tác">'
          +'<div class="row-actions">'+acts.join("")+'</div></td>'
          +'<td class="dt-time'+(reported?"":" muted")
          +'" data-label="Thời gian báo cáo">'
          +(reported&&t.reportTime
            ?esc(dmy(date)+" "+t.reportTime):"Chưa nộp")
          +'</td></tr>';
      }).join("");
      var reported=(state.salePeople||[]).filter(function(p){
        return p.today&&p.today.reported
          &&(!p.today.reportDate||p.today.reportDate===date);
      }).length;
      var total=(state.salePeople||[]).length;
      return '<div class="partner-summary">'
        +'<div class="ps"><span class="ps-lbl">Doanh thu bán hàng</span>'
        +'<b>'+esc(fmtMoney(tot.rev))+'</b></div>'
        +'<div class="ps"><span class="ps-lbl">Tổng đơn</span>'
        +'<b>'+tot.orders+' <small>đơn</small></b></div>'
        +'<div class="ps"><span class="ps-lbl">Lead</span>'
        +'<b>'+tot.lead+' <small>lead</small></b>'
        +'<span class="ps-sub">Đơn lead mới <strong>'
        +tot.newOrders+' đơn</strong></span>'
        +'<span class="ps-sub">Tỉ lệ chốt <strong>'+pct1(tot.newOrders,tot.lead)+'</strong> = Đơn lead mới ÷ Lead</span>'
        +'<span class="ps-sub">GTTB <strong>'+esc(moneyAvg(tot.rev,tot.orders))+'</strong> = Doanh thu ÷ Tổng đơn</span></div>'
        +'<div class="ps"><span class="ps-lbl">Đã nộp báo cáo</span>'
        +'<b>'+reported+'<small>/'+total+' Sale</small></b>'
        +'<span class="ps-sub">Ngày '+dmy(date)+'</span></div></div>'
        +'<div class="filter-row" role="group" '
        +'aria-label="Lọc báo cáo Sale">'
        +[["all","Tất cả"],["hom-nay","Đã nộp"],
          ["chua-nop","Chưa nộp"],["da-sua","Đã sửa"]]
          .map(function(f,i){
            return '<button type="button" class="fchip" data-filter="'
              +f[0]+'" aria-pressed="'+(i===0)+'">'+f[1]
              +" ("+counts[f[0]]+")</button>";
          }).join("")+'</div>'
        +listSearchHTML("Tìm Sale…")
        +'<div class="panel"><div class="panel-head">'
        +'<span class="chip green">'+ic("file")+'</span>'
        +'<h3>Báo cáo ngày '+dmy(date)+'</h3>'
        +pill("Đã nộp "+reported+"/"+total+" Sale",
          total&&reported===total?"green":"amber")
        +'</div><div data-rows data-report-table data-filter="all">'
        +'<table class="dt-table" aria-label="Bảng báo cáo Sale ngày '
        +dmy(date)+'"><thead><tr>'
        +'<th scope="col">Sale</th><th scope="col">Tổng đơn</th>'
        +'<th scope="col">Lead</th><th scope="col">Đơn lead mới</th>'
        +'<th scope="col">Doanh thu bán hàng</th><th scope="col">Tỉ lệ chốt</th><th scope="col">GTTB</th>'
        +'<th scope="col" class="dt-center">Trạng thái</th>'
        +'<th scope="col">Thao tác</th>'
        +'<th scope="col">Thời gian báo cáo</th>'
        +'</tr></thead><tbody>'+rows+'</tbody>'
        +'<tfoot><tr class="total">'
        +'<td class="dt-name" data-label=""><b data-total-count>TỔNG · '
        +counts.all+' Sale</b><span>Cộng các dòng đang hiện</span></td>'
        +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" '
        +'data-total-format="don">'+tot.orders+'</td>'
        +'<td class="dt-num" data-label="Lead" data-total="lead">'
        +tot.lead+'</td>'
        +'<td class="dt-num" data-label="Đơn lead mới" '
        +'data-total="newOrders">'+tot.newOrders+'</td>'
        +'<td class="dt-rev" data-label="Doanh thu bán hàng" '
        +'data-total="rev">'+esc(fmtMoney(tot.rev))+'</td>'
        +'<td class="dt-num" data-label="Tỉ lệ chốt" data-total-pct="newOrders/lead">'+pct1(tot.newOrders,tot.lead)+'</td>'
        +'<td class="dt-rev" data-label="GTTB" data-total-ratio="rev/orders" data-total-format="money">'+esc(moneyAvg(tot.rev,tot.orders))+'</td>'
        +'<td class="dt-center" data-label="Trạng thái">—</td>'
        +'<td class="dt-actions" data-label="Thao tác"></td>'
        +'<td class="dt-time muted" data-label="Thời gian báo cáo">—</td>'
        +'</tr></tfoot></table>'
        +'<div class="empty" data-empty hidden>'
        +'<span class="chip grey">'+ic("file")+'</span>'
        +'<b>Chưa có Sale nào</b>'
        +'<p>Không có Sale nào ở bộ lọc này.</p></div>'
        +'</div></div>';
    };
  }

  document.addEventListener("input",function(e){
    if(["repOrders","repLead","repNew","repRevenue"]
        .indexOf(e.target.id)>=0){
      captureDraft();
      var o=document.getElementById("repOrders"),l=document.getElementById("repLead"),
          n=document.getElementById("repNew"),r=document.getElementById("repRevenue"),
          c=document.getElementById("repCloseRate"),a=document.getElementById("repAvgValue");
      if(c)c.value=pct1(num(n&&n.value),num(l&&l.value));
      if(a)a.value=moneyAvg(num(r&&r.value),num(o&&o.value));
    }
  },true);
  document.addEventListener("change",function(e){
    if(e.target.id!=="repDate")return;
    captureDraft();
    if(!inCurrentMonth(e.target.value)){
      toast("err","Chỉ điền báo cáo các ngày trong tháng hiện tại, không quá hôm nay");
      e.target.value=currentDate();
      return;
    }
    selectedDate=e.target.value;
    try{reportEditDate=selectedDate;}catch(_){}
    renderScreen({preserve:true});
  },true);

  function validate(body){
    if(!validDate(body.date))return "Ngày báo cáo không hợp lệ";
    if(!inCurrentMonth(body.date))
      return "Chỉ điền báo cáo các ngày trong tháng hiện tại, không quá hôm nay";
    var vals=[body.orders,body.leads,body.newOrders,body.revenue];
    if(vals.some(function(v){return isNaN(v)||v<0;}))
      return "Số liệu phải là số không âm";
    if(!Number.isInteger(body.orders)||!Number.isInteger(body.leads)
        ||!Number.isInteger(body.newOrders))
      return "Tổng đơn, lead và đơn lead mới phải là số nguyên";
    if(body.newOrders>body.orders)
      return "Đơn lead mới không được vượt tổng đơn";
    if(body.newOrders>body.leads)
      return "Đơn lead mới không được vượt số lead";
    return "";
  }
  function applySaved(name,body,rec){
    var prev=(state.myReports||{})[body.date]||null;
    var p=(typeof salePerson==="function")?salePerson(name):null;
    if(!prev&&body.date===todayIso()&&p&&p.today&&p.today.reported)
      prev={orders:p.today.orders,lead:p.today.lead,
        newOrders:p.today.newOrders,rev:p.today.rev,
        reportTime:p.today.reportTime||""};
    var at=rec&&rec.at?String(rec.at):"";
    var hm=at.match(/(\d{1,2}:\d{2})/);
    var reportTime=(prev&&prev.reportTime)||(hm?hm[1]:"");
    if(name===meName()){
      state.myReports=state.myReports||{};
      state.myReports[body.date]={orders:body.orders,lead:body.leads,
        newOrders:body.newOrders,rev:body.revenue,reported:true,
        reportTime:reportTime,note:(rec&&rec.note)||"",
        edited:(rec&&rec.updatedAt)||"",
        reportId:(rec&&rec.id)||""};
      delete drafts[body.date];
    }
    if(p){
      if(body.date===todayIso()){
        p.today={orders:body.orders,lead:body.leads,
          newOrders:body.newOrders,rev:body.revenue,reported:true,
          reportTime:reportTime,note:(rec&&rec.note)||"",
          edited:(rec&&rec.updatedAt)||"",
          reportId:(rec&&rec.id)||((p.today||{}).reportId||""),
          reportDate:body.date};
      }
      if(p.month&&body.date.slice(0,7)===todayIso().slice(0,7)){
        p.month.orders+=body.orders-((prev&&prev.orders)||0);
        p.month.lead+=body.leads-((prev&&prev.lead)||0);
        p.month.newOrders+=body.newOrders-((prev&&prev.newOrders)||0);
        p.month.rev+=body.revenue-((prev&&prev.rev)||0);
      }
    }
  }

  /* ===== Xóa báo cáo Sale (Admin): lý do -> xác nhận -> máy chủ
     ghi vết rồi mới xóa; chỉ báo thành công sau khi máy chủ xong. */
  var deleting=false;
  function applyDeleted(name,date){
    var p=(typeof salePerson==="function")?salePerson(name):null;
    var prev=null;
    if(name===meName()&&state.myReports&&state.myReports[date]){
      prev=state.myReports[date];
      delete state.myReports[date];
      delete drafts[date];
    }
    if(p&&p.today&&p.today.reported
        &&(!p.today.reportDate||p.today.reportDate===date)){
      prev=prev||{orders:p.today.orders,lead:p.today.lead,
        newOrders:p.today.newOrders,rev:p.today.rev};
      p.today={orders:0,lead:0,newOrders:0,rev:0,reported:false,
        reportTime:"",note:"",edited:"",reportId:"",
        reportDate:date};
    }
    if(p&&p.month&&prev
        &&date.slice(0,7)===todayIso().slice(0,7)){
      p.month.orders-=Number(prev.orders)||0;
      p.month.lead-=Number(prev.lead)||0;
      p.month.newOrders-=Number(prev.newOrders)||0;
      p.month.rev-=Number(prev.rev)||0;
    }
  }
  function openDeleteReport(name){
    var p=(typeof salePerson==="function")?salePerson(name):null;
    if(!p||!p.today||!p.today.reported){
      toast("err",name+" chưa nộp báo cáo — không có gì để xóa");
      return;
    }
    var date=p.today.reportDate||todayIso();
    var fields=[["reason","Lý do xóa (cần nhập, ghi nhật ký)",
      "textarea","","Ví dụ: điền thử, điền nhầm số…",1]];
    openModal("Xóa báo cáo · "+name,
      "Báo cáo ngày "+dmy(date)+" · "+(p.today.orders||0)
        +" đơn · lead "+(p.today.lead||0)+" · đơn lead mới "
        +(p.today.newOrders||0)+" · "+fmtMoney(p.today.rev||0),
      fields.map(fieldHTML).join(""),
      "Tiếp tục xác nhận",function(){
        var v=readForm(fields);
        var reason=v?String(v.reason||"").trim():"";
        if(reason.length<3){
          toast("err","Chưa nhập lý do xóa báo cáo");return;
        }
        var body='<div class="d-row"><span>Sale</span><b>'
          +esc(name)+'</b></div>'
          +'<div class="d-row"><span>Ngày báo cáo</span><b>'
          +esc(dmy(date))+'</b></div>'
          +'<div class="d-row"><span>Số sẽ xóa</span><b>'
          +(p.today.orders||0)+" đơn · lead "+(p.today.lead||0)
          +" · mới "+(p.today.newOrders||0)+" · "
          +esc(fmtMoney(p.today.rev||0))+'</b></div>'
          +'<div class="d-row"><span>Lý do</span><b>'
          +esc(reason)+'</b></div>'
          +'<p class="report-note">Xóa xong Sale về Chưa nộp, '
          +'tổng bảng/KPI trừ đúng số này. Vết xóa, lý do và '
          +'người xóa được ghi nhật ký, Sale nhận thông báo.</p>';
        openModal("Xác nhận xóa báo cáo · "+name,
          "Kiểm tra kỹ trước khi xóa",body,"Xác nhận xóa",
          function(){
            if(deleting)return;
            var ok=document.getElementById("modalOk");
            if(ok){ok.disabled=true;ok.textContent="Đang xóa…";}
            deleting=true;
            window.vitotApiFetch("/api/legacy/sale/report-delete",{
              id:p.today.reportId||"",name:name,oldDate:date,
              reason:reason,confirm:true})
              .then(function(){
                applyDeleted(name,date);
                closeModal();
                toast("ok","Đã xóa báo cáo của "+name
                  +" ngày "+dmy(date)+" · đã ghi nhật ký");
                renderScreen({preserve:true});
              })
              .catch(function(e){
                if(ok&&document.contains(ok)){
                  ok.disabled=false;
                  ok.textContent="Xác nhận xóa";
                }
                toast("err","Chưa xóa được báo cáo: "
                  +((e&&e.message)||"kiểm tra lại rồi thử lại"));
              })
              .finally(function(){deleting=false;});
          });
      });
  }

  if(typeof window.handleAct==="function"
      &&!window.__vtSaleReportWrapped){
    window.__vtSaleReportWrapped=true;
    var origAct=window.handleAct;
    window.handleAct=function(kind,arg,label,el){
      if(kind==="report-load"){
        captureDraft();
        selectedDate=inCurrentMonth(arg)?arg:todayIso();
        try{reportEditDate=selectedDate;}catch(_){}
        renderScreen({preserve:true});
        return;
      }
      if(kind==="report-delete"){
        openDeleteReport(arg);
        return;
      }
      if(kind!=="save-report")
        return origAct(kind,arg,label,el);
      if(saving)return;
      var d=document.getElementById("repDate"),
          o=document.getElementById("repOrders"),
          l=document.getElementById("repLead"),
          n=document.getElementById("repNew"),
          r=document.getElementById("repRevenue");
      if(!d||!o||!l||!n||!r
          ||!String(d.value||"").trim()
          ||!String(o.value||"").trim()
          ||!String(l.value||"").trim()
          ||!String(n.value||"").trim()
          ||!String(r.value||"").trim()){
        toast("err","Chưa đủ ngày, số đơn, lead và doanh thu");
        return;
      }
      var body={date:d.value,name:meName(),orders:num(o.value),
        leads:num(l.value),newOrders:num(n.value),
        revenue:num(r.value)};
      var bad=validate(body);
      if(bad){toast("err",bad);return;}
      if(reportFor(body.date)){
        toast("err","Báo cáo ngày này đã nộp và đã khóa. Cần sửa số, liên hệ Admin.");
        renderScreen({preserve:true});return;
      }
      captureDraft();
      var submitReport=function(){
      saving=true;
      if(el){el.disabled=true;el.setAttribute("aria-busy","true");}
      window.vitotApiFetch("/api/legacy/sale/report",body)
        .then(function(j){
          selectedDate=body.date;
          try{reportEditDate=body.date;}catch(_){}
          applySaved(body.name,body,j&&j.report);
          if(typeof closeModal==="function")closeModal();
          toast("ok","Đã lưu báo cáo ngày "+dmy(body.date));
          renderScreen({preserve:true});
        })
        .catch(function(e){
          if(typeof closeModal==="function")closeModal();
          toast("err","Chưa lưu được báo cáo: "
            +((e&&e.message)||"kiểm tra lại rồi thử lại"));
        })
        .finally(function(){
          saving=false;
          if(el&&document.contains(el)){
            el.disabled=false;el.removeAttribute("aria-busy");
          }
        });
      };
      if(typeof openModal==="function"){
        openModal("Xác nhận nộp báo cáo",
          "Nộp xong báo cáo ngày "+dmy(body.date)
            +" sẽ khóa, không sửa lại được",
          '<div class="d-row"><span>Ngày báo cáo</span><b>'
            +esc(dmy(body.date))+'</b></div>'
            +'<div class="d-row"><span>Tổng đơn</span><b>'+body.orders+'</b></div>'
            +'<div class="d-row"><span>Lead</span><b>'+body.leads+'</b></div>'
            +'<div class="d-row"><span>Đơn lead mới</span><b>'+body.newOrders+'</b></div>'
            +'<div class="d-row"><span>Doanh thu</span><b>'
            +esc(fmtMoney(body.revenue))+'</b></div>'
            +'<p class="report-note">Kiểm tra kỹ số liệu. '
            +'Cần sửa sau khi nộp phải liên hệ Admin.</p>',
          "Xác nhận nộp",submitReport);
      }else submitReport();
    };
    try{handleAct=window.handleAct;}catch(_){}
  }

  if(typeof formDefaults==="function"
      &&!window.__vtSaleReportDefaultsWrapped){
    window.__vtSaleReportDefaultsWrapped=true;
    var origDefaults=formDefaults;
    formDefaults=function(name,arg,f){
      var out=origDefaults(name,arg,f);
      if(name!=="report-edit"||!arg)return out;
      var p=(typeof salePerson==="function")?salePerson(arg):null;
      if(!p||!p.today)return out;
      var date=p.today.reportDate||todayIso();
      var baseFields=(out.fields||f.fields).slice();
      if(!baseFields.some(function(fd){return fd[0]==="reason";}))
        baseFields.push(["reason","Lý do sửa (bắt buộc, ghi nhật ký)",
          "textarea","","Ví dụ: Sale điền nhầm số…",1]);
      out=Object.assign({},out,{fields:baseFields.map(
        function(fd){
          var c=fd.slice();
          if(c[0]==="date")c[3]=date;
          if(c[0]==="orders")c[3]=p.today.orders;
          if(c[0]==="lead")c[3]=p.today.lead;
          if(c[0]==="newOrders")c[3]=p.today.newOrders;
          if(c[0]==="rev")c[3]=p.today.rev;
          return c;
        })});
      return out;
    };
  }

  if(typeof formSaveHook==="function"
      &&!window.__vtSaleReportEditWrapped){
    window.__vtSaleReportEditWrapped=true;
    var origHook=formSaveHook;
    formSaveHook=function(name,arg,v,photoState){
      if(name!=="report-edit"||!arg)
        return origHook(name,arg,v,photoState);
      if(editing)return "stop";
      var p=(typeof salePerson==="function")?salePerson(arg):null;
      if(!p||!p.today||!p.today.reported){
        toast("err",arg+" chưa nộp báo cáo — Sale nộp trước, Admin mới sửa được");
        return "stop";
      }
      var reason=String(v.reason||"").trim();
      if(reason.length<3){
        toast("err","Chưa nhập lý do sửa báo cáo");return "stop";
      }
      var body={id:p.today.reportId||"",name:arg,
        oldDate:p.today.reportDate||todayIso(),date:v.date,
        orders:num(v.orders),leads:num(v.lead),
        newOrders:num(v.newOrders),revenue:num(v.rev),
        reason:reason};
      var bad=validate(body);
      if(bad){toast("err",bad);return "stop";}
      editing=true;
      window.vitotApiFetch("/api/legacy/sale/report-edit",body)
        .then(function(j){
          applySaved(arg,body,j&&j.report);
          if(typeof closeModal==="function")closeModal();
          toast("ok","Đã sửa báo cáo của "+arg+" (giữ vết)");
          renderScreen({preserve:true});
        })
        .catch(function(e){
          toast("err","Chưa sửa được báo cáo: "
            +((e&&e.message)||"kiểm tra lại rồi thử lại"));
        })
        .finally(function(){editing=false;});
      return "stop";
    };
  }
})();
