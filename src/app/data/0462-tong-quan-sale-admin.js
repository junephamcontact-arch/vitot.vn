"use strict";
/* Admin Sale tổng quan như Sheet BÁO CÁO SALE - VITOT (June 25/12/2026).
   Một nguồn: báo cáo Sale thật trên app/Neon Sale (state.saleReportsRaw),
   kỳ tháng hiện tại Asia/Bangkok. Không dùng số Sheet cũ. */
(function(){ var period="month",customFrom="",customTo="",weekOpen={};
 function n(v){return Number(v)||0}
 function pct(a,b){return b>0?(a/b*100).toLocaleString("vi-VN",{maximumFractionDigits:1})+"%":"—"}
 function money(v){return fmtMoney(Math.round(n(v)))}
 CUSTOM.adminSaleOverview=function(){if(!(state.saleReportsRaw&&state.saleReportsRaw.length)&&window.vitotReloadData&&!window.__saleOverviewLoading){window.__saleOverviewLoading=true;window.vitotReloadData("sale").then(function(){window.__saleOverviewLoading=false;renderScreen({preserve:true})}).catch(function(){window.__saleOverviewLoading=false})}
  var now=new Date(), mk=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
  var days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(), elapsed=now.getDate();
  var today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  function iso(d){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
  var from=mk+"-01",to=iso(today),label="Tháng này";
  if(period==="today"){from=to=iso(today);label="Hôm nay"}
  else if(period==="yesterday"){var y=new Date(today);y.setDate(y.getDate()-1);from=to=iso(y);label="Hôm qua"}
  else if(period==="7d"){var y7=new Date(today);y7.setDate(y7.getDate()-6);from=iso(y7);label="7 ngày"}
  else if(period==="custom"&&customFrom&&customTo){from=customFrom;to=customTo;label="Tùy chọn"}
  var reps=(state.saleReportsRaw||[]).filter(function(r){var d=String(r.report_date||"").slice(0,10);return d>=from&&d<=to});
  var by={}, tot={rev:0,orders:0,lead:0,newOrders:0}, weeks=[0,0,0,0,0], weekOrders=[0,0,0,0,0];
  reps.forEach(function(r){
   var name=r.staff_name||r.name||""; if(!name)return;
   var p=by[name]=by[name]||{name:name,rev:0,orders:0,lead:0,newOrders:0,days:{},weeks:[0,0,0,0,0],wm:[0,1,2,3,4].map(function(){return{rev:0,orders:0,lead:0,newOrders:0}})};
   var rev=n(r.revenue), ord=n(r.orders_closed), d=Number(String(r.report_date).slice(8,10))||1, w=Math.min(4,Math.floor((d-1)/7));
   p.rev+=rev;p.orders+=ord;p.lead+=n(r.leads_received);p.newOrders+=n(r.new_lead_orders);p.days[r.report_date]=1;p.weeks[w]+=rev;if(p.wm){p.wm[w].rev+=rev;p.wm[w].orders+=ord;p.wm[w].lead+=n(r.leads_received);p.wm[w].newOrders+=n(r.new_lead_orders)}
   tot.rev+=rev;tot.orders+=ord;tot.lead+=n(r.leads_received);tot.newOrders+=n(r.new_lead_orders);weeks[w]+=rev;weekOrders[w]+=ord;
  });
  (state.salePeople||[]).forEach(function(p){if(p.name&&!by[p.name])by[p.name]={name:p.name,rev:0,orders:0,lead:0,newOrders:0,days:{},weeks:[0,0,0,0,0],wm:[0,1,2,3,4].map(function(){return{rev:0,orders:0,lead:0,newOrders:0}})}});
  var list=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return b.rev-a.rev});
  var latest=reps.map(function(r){return String(r.report_date).slice(0,10)}).sort().pop()||"chưa có báo cáo";
  var boxes=[["Doanh thu bán hàng",money(tot.rev)],["Đơn chốt",tot.orders+" đơn"],["Tỷ lệ chốt",pct(tot.newOrders,tot.lead)],["GTTB",tot.orders?money(tot.rev/tot.orders):"—"],["Tiến độ thời gian",pct(elapsed,days)]];
  var h='<div class="filter-row" role="group" aria-label="Lọc thời gian Sale">'+[["today","Hôm nay"],["yesterday","Hôm qua"],["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]].map(function(f){return '<button type="button" class="fchip" data-sale-period="'+f[0]+'" aria-pressed="'+(period===f[0])+'">'+f[1]+"</button>"}).join("")+(period==="custom"?'<input type="date" id="saleFrom" value="'+customFrom+'"><input type="date" id="saleTo" value="'+customTo+'">':"")+"</div>"+'<style>.as-boxes{margin:16px 0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.as-box{background:var(--surface,#fff);border:1px solid var(--border,#e5eae6);border-radius:10px;padding:14px}.as-box span{font-size:12px;color:var(--muted,#718096)}.as-box b{display:block;font-size:22px;margin:6px 0;white-space:nowrap}.as-box small{color:var(--muted,#718096)}.as-wrap{overflow-x:auto}.sale-week-detail[hidden]{display:none!important}.sale-week-detail td{background:#eef7ee}.sale-week-detail td:first-child{border-left:4px solid #1F6B2E}.as-top{width:100%;border-collapse:collapse}.as-top th,.as-top td{padding:9px 5px;border-bottom:1px solid var(--border,#e5eae6);text-align:right;white-space:nowrap;font-size:13px}.as-top th:first-child,.as-top td:first-child{text-align:left}.as-top thead th{background:#1F6B2E;color:#fff;font-size:11px}@media(max-width:760px){.as-top th,.as-top td{padding:8px 3px;font-size:11px}.as-top thead th{white-space:normal}}.as-table{width:100%;min-width:980px;border-collapse:collapse}.as-table th,.as-table td{padding:10px;border-bottom:1px solid var(--border,#e5eae6);text-align:right;white-space:nowrap}.as-table th:first-child,.as-table td:first-child,.as-table th:nth-child(2),.as-table td:nth-child(2){text-align:left}.as-table thead th{background:#1F6B2E;color:#fff;position:sticky;top:0}@media(max-width:760px){.as-boxes{grid-template-columns:repeat(2,minmax(0,1fr))}.as-box:last-child{grid-column:span 2}}</style>';
  h+='<div class="as-boxes">'+boxes.map(function(b){return '<div class="as-box"><span>'+b[0]+'</span><b>'+esc(b[1])+'</b><small>'+esc(b[2])+'</small></div>'}).join("")+'</div>';
  h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin:16px 0">'
   +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>TOP 3 KPI cá nhân</h3></div>'
   +'<div class="as-wrap"><table class="as-top"><thead><tr><th>Hạng / Nhân viên</th><th>Doanh thu</th><th>Điểm KPI</th></tr></thead><tbody>'+list.slice(0,3).map(function(p,i){var sp=(state.salePeople||[]).filter(function(x){return x.name===p.name})[0],sc=sp&&sp.month&&sp.month.revTarget&&sp.month.profitTarget&&sp.attitude&&sp.attitude.some(function(x){return x>0})&&typeof kpiScore==='function'?kpiScore(sp).total:null;return '<tr><td><b>'+(i+1)+'. '+esc(p.name)+'</b></td><td>'+money(p.rev)+'</td><td>'+(sc==null?'—':sc)+'</td></tr>'}).join("")+'</tbody></table></div>'
   +'</div><div class="panel"><div class="panel-head"><span class="chip green">'+ic("star")+'</span><h3>TOP 3 KPI team</h3></div>'
   +'<div class="as-wrap"><table class="as-top"><thead><tr><th>Hạng / Nhân viên</th><th>Điểm cá nhân</th><th>Đóng góp team</th><th>Bonus trụ cột</th><th>Tổng điểm</th></tr></thead><tbody>'+list.slice(0,3).map(function(p,i){var sp=(state.salePeople||[]).filter(function(x){return x.name===p.name})[0],sc=sp&&sp.month&&sp.month.revTarget&&sp.month.profitTarget&&sp.attitude&&sp.attitude.some(function(x){return x>0})&&typeof kpiScore==='function'?kpiScore(sp).total:null,personal=sc==null?null:Math.round(sc*0.7*10)/10,contrib=list[0]&&list[0].rev?Math.round(p.rev/list[0].rev*20*10)/10:null,bonus=sp&&sp.month&&sp.month.profit?((sp.month.profit>=100000000?5:0)+((p.orders&&tot.orders&&p.rev/p.orders>=tot.rev/tot.orders)?5:0)):null,total=personal==null||contrib==null||bonus==null?null:Math.round((personal+contrib+bonus)*10)/10;return '<tr><td><b>'+(i+1)+'. '+esc(p.name)+'</b></td><td>'+(personal==null?'—':personal)+'</td><td>'+(contrib==null?'—':contrib)+'</td><td>'+(bonus==null?'—':bonus)+'</td><td>'+(total==null?'—':total)+'</td></tr>'}).join("")+'</tbody></table></div>'
   +'<p class="report-note">Nguồn: Kế hoạch KPI June điền, lợi nhuận June điền cuối tháng, Thái độ chấm hàng tuần; thiếu dữ liệu hiện —.</p></div></div>';
  h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>KPI cá nhân</h3></div><div class="as-wrap"><table class="as-table"><thead><tr><th>Hạng</th><th>Sale</th><th>Doanh thu</th><th>% doanh thu đội</th><th>Đơn chốt</th><th>Lead</th><th>Đơn lead mới</th><th>Tỷ lệ chốt</th><th>GTTB</th><th>Ngày đã báo cáo</th></tr></thead><tbody>';
  h+=list.map(function(p,i){return '<tr><td>'+(i+1)+'</td><td><b>'+esc(p.name)+'</b></td><td>'+money(p.rev)+'</td><td>'+pct(p.rev,tot.rev)+'</td><td>'+p.orders+'</td><td>'+p.lead+'</td><td>'+p.newOrders+'</td><td>'+pct(p.newOrders,p.lead)+'</td><td>'+(p.orders?money(p.rev/p.orders):"—")+'</td><td>'+Object.keys(p.days).length+'</td></tr>'}).join("");
  h+='</tbody><tfoot><tr><td></td><td><b>TOÀN BỘ PHẬN</b></td><td><b>'+money(tot.rev)+'</b></td><td>100%</td><td><b>'+tot.orders+'</b></td><td><b>'+tot.lead+'</b></td><td><b>'+tot.newOrders+'</b></td><td><b>'+pct(tot.newOrders,tot.lead)+'</b></td><td><b>'+(tot.orders?money(tot.rev/tot.orders):"—")+'</b></td><td></td></tr></tfoot></table></div></div>';
  var byDay={};reps.forEach(function(r){var d=String(r.report_date).slice(0,10);byDay[d]=(byDay[d]||0)+n(r.revenue)});
  var dayKeys=Object.keys(byDay).sort(),maxDay=Math.max.apply(null,dayKeys.map(function(d){return byDay[d]}).concat([1]));
  h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>Doanh thu bán hàng theo từng ngày</h3></div><div style="display:flex;align-items:flex-end;gap:8px;overflow-x:auto;padding:12px 4px;height:190px">'
   +(dayKeys.length?dayKeys.map(function(d){var v=byDay[d],hh=Math.max(4,Math.round(v/maxDay*140));return '<div style="flex:1 0 54px;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;height:170px"><div style="font-size:11px;white-space:nowrap">'+money(v)+'</div><div title="'+d+' '+money(v)+'" style="height:'+hh+'px;flex:0 0 auto;background:#1F6B2E;border-radius:6px 6px 0 0;margin:6px auto 4px;width:44px;max-width:100%"></div><div style="font-size:11px">'+d.slice(8,10)+'/'+d.slice(5,7)+'</div></div>'}).join(""):'<p>Chưa có dữ liệu trong kỳ</p>')
   +'</div></div>';
  h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>So sánh theo tuần</h3></div><div class="as-wrap"><table class="as-table" data-no-paged><thead><tr><th>Hạng</th><th>Sale</th><th>Tuần 1 (01-07)</th><th>Tuần 2 (08-14)</th><th>Tuần 3 (15-21)</th><th>Tuần 4 (22-28)</th><th>Tuần 5 (29-hết)</th><th>Tổng doanh thu</th></tr></thead><tbody>';
  h+=list.map(function(p,i){var rows=[['Tỉ lệ chốt',function(x){return pct(x.newOrders,x.lead)}],['GTTB',function(x){return x.orders?money(x.rev/x.orders):'—'}],['Tổng đơn chốt',function(x){return x.orders}],['Lead mới',function(x){return x.lead}],['Đơn mới',function(x){return x.newOrders}]];
   var open=!!weekOpen[p.name];
   var main='<tr><td>'+(i+1)+'</td><td><button type="button" data-sale-week-toggle="'+esc(p.name)+'" aria-expanded="'+open+'" title="Bấm để '+(open?'ẩn':'xem')+' chi tiết theo tuần" style="background:none;border:0;font:inherit;cursor:pointer;padding:0;text-align:left"><span aria-hidden="true" style="display:inline-block;width:14px;color:#1F6B2E">'+(open?'▾':'▸')+'</span><b>'+esc(p.name)+'</b></button></td>'+p.weeks.map(function(w){return '<td>'+money(w)+'</td>'}).join('')+'<td><b>'+money(p.rev)+'</b></td></tr>';
   var det=rows.map(function(row){return '<tr class="sale-week-detail"'+(open?'':' hidden')+'><td></td><td>'+row[0]+'</td>'+(p.wm||[]).map(function(x){return '<td>'+row[1](x)+'</td>'}).join('')+'<td>'+(row[0]==='Doanh thu'?money(p.rev):'')+'</td></tr>'}).join('');
   return main+det}).join('');
  h+='</tbody><tfoot><tr><td></td><td><b>TOÀN BỘ PHẬN</b></td>'+weeks.map(function(w){return '<td><b>'+money(w)+'</b></td>'}).join("")+'<td><b>'+money(tot.rev)+'</b></td></tr></tfoot></table></div><p class="report-note">Nguồn: Sale tự điền trên app/Neon Sale, từng Sale độc lập, không lấy dữ liệu POS.</p></div>';
    h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>Chức năng Sale</h3></div><div class="row-actions">'
   +actBtn(["Kế hoạch KPI","go","ke-hoach-kpi","tinted","target"])
   +actBtn(["Chương trình Sale","go","chuong-trinh-sale","tinted","img"])
   +actBtn(["Đánh giá năng lực","go","danh-gia","tinted","star"])
   +'</div></div>';
  return h;
 };
 document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-sale-week-toggle]");if(t){var name=t.getAttribute("data-sale-week-toggle"),open=!weekOpen[name];weekOpen[name]=open;t.setAttribute("aria-expanded",String(open));var ar=t.querySelector("span");if(ar)ar.textContent=open?"▾":"▸";var r=t.closest("tr").nextElementSibling;while(r&&r.classList.contains("sale-week-detail")){r.hidden=!open;r=r.nextElementSibling}return}var b=e.target.closest&&e.target.closest("[data-sale-period]");if(!b)return;period=b.getAttribute("data-sale-period");renderScreen({preserve:true})},true);
 document.addEventListener("change",function(e){if(e.target.id==="saleFrom")customFrom=e.target.value;else if(e.target.id==="saleTo")customTo=e.target.value;else return;if(customFrom&&customTo)renderScreen({preserve:true})},true);
 if(window.S){
  ["admin","giamdoc"].forEach(function(dept){
   ["tong-quan-sale","kd-sale","bo-phan-sale"].forEach(function(sc){S[dept+":"+sc]=Object.assign({},S[dept+":"+sc]||{},{sub:"KPI team/cá nhân, doanh thu, đơn chốt, tỷ lệ chốt, GTTB, tiến độ và so sánh theo tuần",src:"real",custom:"adminSaleOverview",hideHead:true});});
  });
 }
})();
