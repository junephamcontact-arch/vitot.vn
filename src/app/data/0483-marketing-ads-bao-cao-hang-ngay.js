"use strict";
/* Marketing Ads (June 31/12/2026): giữ Tổng quan, bỏ Chiến dịch/
   Lead bàn giao/Chi phí/Báo cáo cũ; thêm Báo cáo hằng ngày và
   So sánh tuần/quý. Số do Marketing điền, app tự tính CP/tổng. */
(function(){
  if(window.__vtMktAds483)return; window.__vtMktAds483=true;
  var GROUPS=[
    ["cua-ca-mau-content-pheu","CONTENT PHỄU"],
    ["cua-ca-mau-content-live","CONTENT LIVE"],
    ["cua-ca-mau-content-ban-hang","CONTENT BÁN HÀNG"],
    ["cua-long","CUA LÔNG"]];
  var FIELDS=["ib","dat","mua","spend","revenue","profit"];
  var ui={date:"",from:"",to:"",weekDate:"",quarter:"",year:0,
    editDate:"",deleteId:0,deleteLabel:"",saving:false};
  var cache={},loading={};
  function today(){var p={};new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});return p.year+"-"+p.month+"-"+p.day;}
  function addDays(iso,n){var a=iso.split("-");return new Date(Date.UTC(+a[0],+a[1]-1,+a[2]+n)).toISOString().slice(0,10);}
  function dmy(iso){var a=String(iso||"").split("-");return a.length===3?a[2]+"/"+a[1]+"/"+a[0]:iso;}
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function fmt(v){return Math.round(num(v)).toLocaleString("vi-VN");}
  function money(v){return fmt(v)+"đ";}
  function cp(spend,n){return n?fmt(spend/n):"—";}
  function escH(v){return typeof esc==="function"?esc(v):String(v==null?"":v).replace(/[&<>\"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function rerender(){if(typeof renderScreen==="function")renderScreen({preserve:true});}
  function note(kind,msg){if(typeof toast==="function")toast(kind,msg);}
  function initUi(){var t=today();if(!ui.date)ui.date=t;if(!ui.from)ui.from=t;if(!ui.to)ui.to=t;if(!ui.weekDate)ui.weekDate=t;if(!ui.year){ui.year=+t.slice(0,4);ui.quarter="Q"+(Math.floor((+t.slice(5,7)-1)/3)+1);}}
  function load(from,to){
    var key=from+"|"+to;
    if(cache[key]||loading[key]||!window.vitotApiFetch)return cache[key];
    loading[key]=true;
    window.vitotApiFetch("/api/legacy/mkt/ads-reports",{action:"list",from:from,to:to})
      .then(function(j){cache[key]={rows:j.rows||[],canManage:!!j.canManage};})
      .catch(function(e){cache[key]={rows:[],canManage:false,error:(e&&e.message)||"Chưa tải được báo cáo"};})
      .then(function(){delete loading[key];rerender();});
    return null;
  }
  function rowsIn(from,to){var c=load(from,to);return c?c.rows:null;}
  function canManage(from,to){var c=cache[from+"|"+to];return !!(c&&c.canManage);}
  function sumRows(rows){var o={ib:0,dat:0,mua:0,spend:0,revenue:0,profit:0};(rows||[]).forEach(function(r){FIELDS.forEach(function(f){o[f]+=num(r[f]);});});return o;}
  function groupRows(rows,key){return (rows||[]).filter(function(r){return r.group_key===key;});}
  function parentRows(rows){return (rows||[]).filter(function(r){return r.group_key!=="cua-long";});}
  function metricCells(x){
    return "<td>"+fmt(x.ib)+"</td><td>"+fmt(x.dat)+"</td><td>"+fmt(x.mua)+"</td>"
      +"<td>"+cp(x.spend,x.ib)+"</td><td>"+cp(x.spend,x.dat)+"</td><td>"+cp(x.spend,x.mua)+"</td>"
      +"<td>"+fmt(x.spend)+"</td><td>"+fmt(x.revenue)+"</td><td>"+fmt(x.profit)+"</td>";
  }
  function tableHead(first){
    return "<thead><tr><th class='mkt483-left'>"+escH(first)+"</th><th>IB</th><th>ĐẶT</th><th>MUA</th>"
      +"<th>CP/IB</th><th>CP/ĐẶT</th><th>CP/MUA</th><th>CHI TIÊU</th><th>DOANH THU</th><th>LỢI NHUẬN</th></tr></thead>";
  }
  function dayTable(rows,actions){
    var body="<tr class='mkt483-parent'><td class='mkt483-left'>CUA CÀ MAU VITOT</td>"+metricCells(sumRows(parentRows(rows)))+"</tr>";
    GROUPS.forEach(function(g){
      var r=groupRows(rows,g[0])[0];
      var x=r||sumRows([]);
      body+="<tr class='"+(g[0]==="cua-long"?"mkt483-parent":"")+"'><td class='mkt483-left'>"+escH(g[1])
        +(actions&&r?" <button type='button' class='btn danger sm mkt483-del' data-mkt483-delete='"+r.id+"' data-label='"+escH(g[1])+"'>Xóa</button>":"")
        +"</td>"+metricCells(x)+"</tr>";
    });
    body+="<tr class='mkt483-total'><td class='mkt483-left'>TỔNG</td>"+metricCells(sumRows(rows))+"</tr>";
    return "<div class='mkt483-wrap'><table class='mkt483-table'>"+tableHead("Nhóm quảng cáo")+"<tbody>"+body+"</tbody></table></div>";
  }
  function kpis(x){
    var cards=[["Chi tiêu",money(x.spend)],["IB",fmt(x.ib)],["Đặt / Mua",fmt(x.dat)+" / "+fmt(x.mua)],
      ["Doanh thu",money(x.revenue)],["Lợi nhuận",money(x.profit)]];
    return "<div class='mkt483-kpis'>"+cards.map(function(c){return "<div class='panel mkt483-kpi'><span>"+c[0]+"</span><b>"+c[1]+"</b></div>";}).join("")+"</div>";
  }
  function loadingHtml(){return "<div class='panel mkt483-empty'>Đang tải báo cáo Marketing Ads…</div>";}
  function errorHtml(from,to){var c=cache[from+"|"+to];return c&&c.error?"<div class='panel mkt483-empty mkt483-error'>"+escH(c.error)+"</div>":"";}

  CUSTOM.mktHome=function(){
    initUi();
    var rows=rowsIn(ui.date,ui.date);
    var h="<div class='panel mkt483-bar'><label>Ngày báo cáo <input type='date' id='mkt483Date' value='"+ui.date+"'></label>"
      +"<button type='button' class='btn primary sm' data-go='bao-cao-hang-ngay'>Điền báo cáo hằng ngày</button></div>";
    if(!rows)return h+loadingHtml();
    h+=errorHtml(ui.date,ui.date)+kpis(sumRows(rows))
      +"<div class='panel mkt483-panel'><h3>Báo cáo ngày "+dmy(ui.date)+"</h3>"
      +(rows.length?dayTable(rows,false):"<div class='mkt483-empty'>Chưa có báo cáo ngày này. Marketing Ads vào Báo cáo hằng ngày để điền.</div>")+"</div>";
    return h;
  };

  function formHtml(rows,manage){
    if(!manage)return "";
    var date=ui.editDate||ui.date;
    var day=(rows||[]).filter(function(r){return r.report_date===date;});
    var h="<div class='panel mkt483-panel'><h3>"+(ui.editDate?"Sửa":"Điền")+" báo cáo ngày "+dmy(date)+"</h3>"
      +"<div class='mkt483-wrap'><table class='mkt483-table mkt483-form'>"+tableHead("Nhóm quảng cáo")+"<tbody>";
    GROUPS.forEach(function(g){
      var r=groupRows(day,g[0])[0]||{};
      h+="<tr><td class='mkt483-left'><b>"+escH(g[1])+"</b></td>";
      ["ib","dat","mua"].forEach(function(f){h+="<td><input inputmode='numeric' data-mkt483-group='"+g[0]+"' data-field='"+f+"' value='"+(r[f]==null?"":r[f])+"' placeholder='0'></td>";});
      var x=sumRows(r.id?[r]:[]);
      h+="<td>"+cp(x.spend,x.ib)+"</td><td>"+cp(x.spend,x.dat)+"</td><td>"+cp(x.spend,x.mua)+"</td>";
      ["spend","revenue","profit"].forEach(function(f){h+="<td><input inputmode='numeric' data-mkt483-group='"+g[0]+"' data-field='"+f+"' value='"+(r[f]==null?"":r[f])+"' placeholder='0'></td>";});
      h+="</tr>";
    });
    h+="</tbody></table></div><div class='mkt483-actions'>"
      +"<button type='button' class='btn primary' id='mkt483Save'"+(ui.saving?" disabled":"")+">"+(ui.saving?"Đang lưu…":"Lưu báo cáo")+"</button>"
      +(ui.editDate?"<button type='button' class='btn' id='mkt483CancelEdit'>Hủy sửa</button>":"")
      +"<span>CP/IB, CP/ĐẶT, CP/MUA và TỔNG tự tính sau khi lưu.</span></div></div>";
    return h;
  }
  CUSTOM.mktDailyReport=function(){
    initUi();
    if(ui.from>ui.to)ui.from=ui.to;
    var rows=rowsIn(ui.from,ui.to);
    var h="<div class='panel mkt483-bar'><label>Từ ngày <input type='date' id='mkt483From' value='"+ui.from+"'></label>"
      +"<label>Đến ngày <input type='date' id='mkt483To' value='"+ui.to+"'></label>"
      +"<label>Ngày điền <input type='date' id='mkt483Date' value='"+(ui.editDate||ui.date)+"'></label></div>";
    if(!rows)return h+loadingHtml();
    h+=errorHtml(ui.from,ui.to)+formHtml(rows,canManage(ui.from,ui.to));
    var dates=[];rows.forEach(function(r){if(dates.indexOf(r.report_date)<0)dates.push(r.report_date);});
    if(!dates.length)h+="<div class='panel mkt483-empty'>Chưa có báo cáo trong kỳ đã chọn.</div>";
    dates.forEach(function(date){
      var day=rows.filter(function(r){return r.report_date===date;});
      h+="<div class='panel mkt483-panel'><div class='mkt483-head'><h3>"+dmy(date)+"</h3>"
        +(canManage(ui.from,ui.to)?"<button type='button' class='btn tinted sm' data-mkt483-edit='"+date+"'>Sửa ngày này</button>":"")
        +"</div>"+dayTable(day,canManage(ui.from,ui.to))+"</div>";
    });
    if(ui.deleteId){
      h+="<div class='panel mkt483-delete'><b>Xóa dòng "+escH(ui.deleteLabel)+"</b>"
        +"<input id='mkt483DeleteReason' placeholder='Nhập lý do xóa'>"
        +"<button type='button' class='btn danger' id='mkt483DeleteConfirm'>Xác nhận xóa</button>"
        +"<button type='button' class='btn' id='mkt483DeleteCancel'>Hủy</button></div>";
    }
    return h;
  };

  function monday(iso){var a=iso.split("-"),d=new Date(Date.UTC(+a[0],+a[1]-1,+a[2]));var dow=(d.getUTCDay()+6)%7;return addDays(iso,-dow);}
  function quarterRange(year,q){var m=(Number(q.slice(1))-1)*3+1;var from=year+"-"+String(m).padStart(2,"0")+"-01";var end=new Date(Date.UTC(year,m+2,0));return{from:from,to:end.toISOString().slice(0,10)};}
  function prevQuarter(year,q){var n=Number(q.slice(1));return n===1?{year:year-1,q:"Q4"}:{year:year,q:"Q"+(n-1)};}
  function pct(cur,prev){
    if(!prev)return cur?"Mới":"—";
    var v=(cur-prev)/Math.abs(prev)*100;
    return (v>0?"+":"")+v.toLocaleString("vi-VN",{maximumFractionDigits:1})+"%";
  }
  function compareTable(curRows,prevRows){
    var lines=[["CUA CÀ MAU VITOT",parentRows(curRows),parentRows(prevRows),"mkt483-parent"]];
    GROUPS.forEach(function(g){lines.push([g[1],groupRows(curRows,g[0]),groupRows(prevRows,g[0]),g[0]==="cua-long"?"mkt483-parent":""]);});
    lines.push(["TỔNG",curRows,prevRows,"mkt483-total"]);
    var body=lines.map(function(line){
      var c=sumRows(line[1]),p=sumRows(line[2]);
      function cell(f,moneyField){return "<td>"+(moneyField?fmt(c[f]):fmt(c[f]))+"<small>"+pct(c[f],p[f])+"</small></td>";}
      return "<tr class='"+line[3]+"'><td class='mkt483-left'>"+escH(line[0])+"</td>"
        +cell("ib")+cell("dat")+cell("mua")
        +"<td>"+cp(c.spend,c.ib)+"<small>"+pct(c.ib?c.spend/c.ib:0,p.ib?p.spend/p.ib:0)+"</small></td>"
        +"<td>"+cp(c.spend,c.dat)+"<small>"+pct(c.dat?c.spend/c.dat:0,p.dat?p.spend/p.dat:0)+"</small></td>"
        +"<td>"+cp(c.spend,c.mua)+"<small>"+pct(c.mua?c.spend/c.mua:0,p.mua?p.spend/p.mua:0)+"</small></td>"
        +cell("spend",1)+cell("revenue",1)+cell("profit",1)+"</tr>";
    }).join("");
    return "<div class='mkt483-wrap'><table class='mkt483-table'>"+tableHead("Nhóm quảng cáo")+"<tbody>"+body+"</tbody></table></div>"
      +"<p class='mkt483-note'>Số nhỏ dưới mỗi chỉ số là % thay đổi so với kỳ trước.</p>";
  }
  function compare(kind){
    initUi();var cur,prev,label,prevLabel,bar;
    if(kind==="week"){
      var start=monday(ui.weekDate);cur={from:start,to:addDays(start,6)};prev={from:addDays(start,-7),to:addDays(start,-1)};
      label="Tuần "+dmy(cur.from)+" – "+dmy(cur.to);prevLabel="tuần trước "+dmy(prev.from)+" – "+dmy(prev.to);
      bar="<label>Chọn ngày trong tuần <input type='date' id='mkt483WeekDate' value='"+ui.weekDate+"'></label>";
    }else{
      cur=quarterRange(ui.year,ui.quarter);var pq=prevQuarter(ui.year,ui.quarter);prev=quarterRange(pq.year,pq.q);
      label=ui.quarter+"/"+ui.year+" ("+dmy(cur.from)+" – "+dmy(cur.to)+")";prevLabel=pq.q+"/"+pq.year;
      bar="<label>Quý <select id='mkt483Quarter'>"+["Q1","Q2","Q3","Q4"].map(function(q){return "<option"+(q===ui.quarter?" selected":"")+">"+q+"</option>";}).join("")+"</select></label>"
        +"<label>Năm <input type='number' id='mkt483Year' value='"+ui.year+"' min='2020' max='2100'></label>";
    }
    var rows=rowsIn(prev.from,cur.to);
    var h="<div class='panel mkt483-bar'>"+bar+"</div>";
    if(!rows)return h+loadingHtml();
    var curRows=rows.filter(function(r){return r.report_date>=cur.from&&r.report_date<=cur.to;});
    var prevRows=rows.filter(function(r){return r.report_date>=prev.from&&r.report_date<=prev.to;});
    return h+errorHtml(prev.from,cur.to)+kpis(sumRows(curRows))
      +"<div class='panel mkt483-panel'><h3>"+escH(label)+" so với "+escH(prevLabel)+"</h3>"
      +compareTable(curRows,prevRows)+"</div>";
  }
  CUSTOM.mktCompareWeek=function(){return compare("week");};
  CUSTOM.mktCompareQuarter=function(){return compare("quarter");};
  CUSTOM.mktCampaigns=CUSTOM.mktHome;
  CUSTOM.mktLeads=CUSTOM.mktHome;
  CUSTOM.mktChannels=CUSTOM.mktHome;
  CUSTOM.mktDaily=CUSTOM.mktHome;

  var ITEMS=[["tong-quan-ads","Tổng quan quảng cáo","megaphone"],
    ["bao-cao-hang-ngay","Báo cáo hằng ngày","file"],
    ["so-sanh-tuan","So sánh theo tuần","chart"],
    ["so-sanh-quy","So sánh theo quý","chart"]];
  if(typeof TREE_HUBS!=="undefined"&&TREE_HUBS.marketing)TREE_HUBS.marketing.items=ITEMS;
  if(typeof DEPTS!=="undefined"&&DEPTS.mkt){
    DEPTS.mkt.tabs=[["tong-quan-ads","Tổng quan","megaphone"],["bao-cao-hang-ngay","Hằng ngày","file"],
      ["so-sanh-tuan","Tuần","chart"],["thong-bao","Thông báo","bell"],["chuc-nang","Chức năng","list"]];
    DEPTS.mkt.groups[0]=["Marketing Ads",ITEMS,"megaphone"];
  }
  [["bao-cao-hang-ngay","Báo cáo hằng ngày","mktDailyReport"],
   ["so-sanh-tuan","So sánh theo tuần","mktCompareWeek"],
   ["so-sanh-quy","So sánh theo quý","mktCompareQuarter"]].forEach(function(x){
    ["mkt","admin","giamdoc"].forEach(function(dept){
      if(typeof def==="function")def(dept+":"+x[0],{sub:"",src:"real",custom:x[2]});
      if(typeof TITLES!=="undefined")TITLES[dept+":"+x[0]]=x[1];
    });
  });
  if(typeof S!=="undefined"){
    ["mkt","admin","giamdoc"].forEach(function(dept){
      if(S[dept+":tong-quan-ads"])S[dept+":tong-quan-ads"].custom="mktHome";
    });
  }

  document.addEventListener("change",function(e){
    var id=e.target&&e.target.id;if(!id||id.indexOf("mkt483")!==0)return;
    if(id==="mkt483Date"){ui.date=e.target.value;if(ui.editDate)ui.editDate=e.target.value;}
    if(id==="mkt483From")ui.from=e.target.value;
    if(id==="mkt483To")ui.to=e.target.value;
    if(id==="mkt483WeekDate")ui.weekDate=e.target.value;
    if(id==="mkt483Quarter")ui.quarter=e.target.value;
    if(id==="mkt483Year")ui.year=Math.max(2020,Math.min(2100,Number(e.target.value)||ui.year));
    rerender();
  });
  document.addEventListener("click",function(e){
    var edit=e.target.closest&&e.target.closest("[data-mkt483-edit]");
    if(edit){ui.editDate=edit.getAttribute("data-mkt483-edit");ui.date=ui.editDate;rerender();window.scrollTo({top:0,behavior:"smooth"});return;}
    var del=e.target.closest&&e.target.closest("[data-mkt483-delete]");
    if(del){ui.deleteId=Number(del.getAttribute("data-mkt483-delete"));ui.deleteLabel=del.getAttribute("data-label")||"";rerender();return;}
    if(e.target.id==="mkt483CancelEdit"){ui.editDate="";rerender();return;}
    if(e.target.id==="mkt483DeleteCancel"){ui.deleteId=0;rerender();return;}
    if(e.target.id==="mkt483DeleteConfirm"){
      var reason=(document.getElementById("mkt483DeleteReason")||{}).value||"";
      if(!reason.trim()){note("err","Xóa báo cáo phải nhập lý do");return;}
      window.vitotApiFetch("/api/legacy/mkt/ads-reports",{action:"delete",id:ui.deleteId,reason:reason,confirm:true})
        .then(function(){cache={};ui.deleteId=0;note("ok","Đã xóa dòng báo cáo");rerender();})
        .catch(function(err){note("err",(err&&err.message)||"Chưa xóa được báo cáo");});
      return;
    }
    if(e.target.id!=="mkt483Save"||ui.saving)return;
    var date=ui.editDate||ui.date,payloads=[];
    GROUPS.forEach(function(g){
      var p={action:"save",reportDate:date,groupKey:g[0]},has=false;
      FIELDS.forEach(function(f){
        var input=document.querySelector("[data-mkt483-group='"+g[0]+"'][data-field='"+f+"']");
        var v=input?String(input.value||"").trim():"";
        if(v!=="")has=true;
        p[f]=v===""?0:v.replace(/[.\s]/g,"");
      });
      if(has)payloads.push(p);
    });
    if(!payloads.length){note("err","Chưa nhập số liệu báo cáo");return;}
    ui.saving=true;rerender();
    payloads.reduce(function(chain,p){return chain.then(function(){return window.vitotApiFetch("/api/legacy/mkt/ads-reports",p);});},Promise.resolve())
      .then(function(){cache={};ui.saving=false;ui.editDate="";ui.from=date;ui.to=date;note("ok","Đã lưu báo cáo Marketing Ads ngày "+dmy(date));rerender();})
      .catch(function(err){ui.saving=false;note("err",(err&&err.message)||"Chưa lưu được báo cáo");rerender();});
  });
})();
