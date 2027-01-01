"use strict";
/* Admin Sale tổng quan như Sheet BÁO CÁO SALE - VITOT (June 25/12/2026).
   Một nguồn: báo cáo Sale thật trên app/Neon Sale (state.saleReportsRaw),
   kỳ tháng hiện tại Asia/Bangkok. Không dùng số Sheet cũ. */
(function(){ var period="month",customFrom="",customTo="",weekOpen={},editName="",editOldDate="",editSaving=false,editReason="",delName="",delDate="",delSaving=false,delReason="",lastReps=[];
 function n(v){return Number(v)||0}
 function pct(a,b){return b>0?(a/b*100).toLocaleString("vi-VN",{maximumFractionDigits:1})+"%":"—"}
 function money(v){return fmtMoney(Math.round(n(v)))}
 function isAdminUser(){var u=window.VITOT_AUTH_USER||{};return u.admin===true||u.dept==="admin"||(u.dept==="quantri"&&/\badmin\b/i.test(u.role||"")&&!u.director)}
 function repsFor(name){return lastReps.filter(function(r){return (r.staff_name||r.name)===name}).sort(function(a,b){return String(b.report_date).localeCompare(String(a.report_date))})}
 function dmy(d){d=String(d||"").slice(0,10);return d?d.slice(8,10)+"/"+d.slice(5,7)+"/"+d.slice(0,4):""}
 function editModalHTML(){if(!editName||!isAdminUser())return "";var reps=repsFor(editName);if(!reps.length)return "";
  var cur=reps.filter(function(r){return String(r.report_date).slice(0,10)===editOldDate})[0]||reps[0];editOldDate=String(cur.report_date).slice(0,10);
  var inp='style="width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--border,#d8e2d8);border-radius:10px;font:inherit"';
  return '<div data-sale-edit-back style="position:fixed;inset:0;background:rgba(10,30,16,.45);z-index:1300;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box">'
  +'<section role="dialog" aria-modal="true" aria-label="Sửa báo cáo Sale" style="background:var(--surface,#fff);border-radius:20px;width:min(640px,100%);max-height:92dvh;overflow:auto;padding:18px;box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.25)">'
  +'<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><h3 style="margin:0">Sửa báo cáo · '+esc(editName)+'</h3><div style="color:var(--muted,#718096);font-size:13px;margin-top:4px">Lưu sẽ giữ vết sửa và thông báo cho Sale</div></div>'
  +'<button type="button" data-sale-edit-close aria-label="Đóng" style="border:0;background:#fdecec;color:#c00000;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer;flex:0 0 auto">×</button></div>'
  +'<form data-sale-edit-form style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin-top:16px">'
  +'<label>Báo cáo ngày<select name="oldDate" '+inp+'>'+reps.map(function(r){var d=String(r.report_date).slice(0,10);return '<option value="'+d+'"'+(d===editOldDate?' selected':'')+'>'+dmy(d)+' · '+money(r.revenue)+'</option>'}).join("")+'</select></label>'
  +'<label>Ngày báo cáo<input type="date" name="date" value="'+editOldDate+'" required '+inp+'></label>'
  +'<label>Tổng đơn<input type="number" name="orders" min="0" step="1" value="'+n(cur.orders_closed)+'" required '+inp+'></label>'
  +'<label>Lead<input type="number" name="leads" min="0" step="1" value="'+n(cur.leads_received)+'" required '+inp+'></label>'
  +'<label>Đơn lead mới<input type="number" name="newOrders" min="0" step="1" value="'+n(cur.new_lead_orders)+'" required '+inp+'></label>'
  +'<label>Doanh thu (đ)<input type="number" name="revenue" min="0" step="1" inputmode="numeric" value="'+n(cur.revenue)+'" required '+inp+'></label>'
  +'<label style="grid-column:1/-1">Lý do sửa (bắt buộc, ghi nhật ký)<textarea name="reason" rows="3" required minlength="3" placeholder="Ví dụ: Sale điền nhầm số…" '+inp+'>'+esc(editReason)+'</textarea></label>'
  +'<div style="grid-column:1/-1;display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn gray" data-sale-edit-close>Hủy</button>'
  +'<button type="submit" class="btn primary"'+(editSaving?' disabled aria-busy="true"':'')+'>'+(editSaving?'Đang lưu…':'Lưu sửa báo cáo')+'</button></div></form></section></div>'}

 function deleteModalHTML(){if(!delName||!isAdminUser())return "";var reps=repsFor(delName);if(!reps.length)return "";
  var cur=reps.filter(function(r){return String(r.report_date).slice(0,10)===delDate})[0]||reps[0];delDate=String(cur.report_date).slice(0,10);
  var inp='style="width:100%;box-sizing:border-box;padding:10px;border:1px solid var(--border,#d8e2d8);border-radius:10px;font:inherit"';
  var row=function(k,v){return '<div style="display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--border,#e5eae6)"><span style="color:var(--muted,#718096)">'+k+'</span><b>'+v+'</b></div>'};
  return '<div data-sale-del-back style="position:fixed;inset:0;background:rgba(10,30,16,.45);z-index:1300;display:flex;align-items:center;justify-content:center;padding:12px;box-sizing:border-box">'
  +'<section role="dialog" aria-modal="true" aria-label="Xóa báo cáo Sale" style="background:var(--surface,#fff);border-radius:20px;width:min(560px,100%);max-height:92dvh;overflow:auto;padding:18px;box-sizing:border-box;box-shadow:0 18px 50px rgba(0,0,0,.25)">'
  +'<div style="display:flex;justify-content:space-between;align-items:center;gap:12px"><div><h3 style="margin:0">Xóa báo cáo · '+esc(delName)+'</h3><div style="color:var(--muted,#718096);font-size:13px;margin-top:4px">Kiểm tra kỹ trước khi xóa · vết xóa và lý do được ghi nhật ký, Sale nhận thông báo</div></div>'
  +'<button type="button" data-sale-del-close aria-label="Đóng" style="border:0;background:#fdecec;color:#c00000;width:32px;height:32px;border-radius:10px;font-size:18px;cursor:pointer;flex:0 0 auto">×</button></div>'
  +'<form data-sale-del-form style="margin-top:16px;display:grid;gap:12px">'
  +'<label>Báo cáo ngày<select name="delOldDate" '+inp+'>'+reps.map(function(r){var d=String(r.report_date).slice(0,10);return '<option value="'+d+'"'+(d===delDate?' selected':'')+'>'+dmy(d)+' · '+money(r.revenue)+'</option>'}).join("")+'</select></label>'
  +'<div>'+row("Sale",esc(delName))+row("Ngày báo cáo",dmy(delDate))+row("Tổng đơn",n(cur.orders_closed))+row("Lead",n(cur.leads_received))+row("Đơn lead mới",n(cur.new_lead_orders))+row("Doanh thu",money(cur.revenue))+'</div>'
  +'<label>Lý do xóa (bắt buộc, ghi nhật ký)<textarea name="delReason" rows="3" required minlength="3" placeholder="Ví dụ: điền thử, điền nhầm số…" '+inp+'>'+esc(delReason)+'</textarea></label>'
  +'<div style="display:flex;gap:8px;justify-content:flex-end"><button type="button" class="btn gray" data-sale-del-close>Hủy</button>'
  +'<button type="submit" class="btn danger"'+(delSaving?' disabled aria-busy="true"':'')+'>'+(delSaving?'Đang xóa…':'Xác nhận xóa')+'</button></div></form></section></div>'}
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
  var reps=lastReps=(state.saleReportsRaw||[]).filter(function(r){var d=String(r.report_date||"").slice(0,10);return d>=from&&d<=to});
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
  var h='<div class="filter-row" role="group" aria-label="Lọc thời gian Sale">'+[["today","Hôm nay"],["yesterday","Hôm qua"],["7d","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]].map(function(f){return '<button type="button" class="fchip" data-sale-period="'+f[0]+'" aria-pressed="'+(period===f[0])+'">'+f[1]+"</button>"}).join("")+(period==="custom"?'<input type="date" id="saleFrom" value="'+customFrom+'"><input type="date" id="saleTo" value="'+customTo+'">':"")+"</div>"+'<style>.as-boxes{margin:16px 0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.as-box{background:var(--surface,#fff);border:1px solid var(--border,#e5eae6);border-radius:10px;padding:14px}.as-box span{font-size:12px;color:var(--muted,#718096)}.as-box b{display:block;font-size:22px;margin:6px 0;white-space:nowrap}.as-box small{color:var(--muted,#718096)}.as-wrap{overflow-x:auto}.sale-week-detail[hidden]{display:none!important}.sale-week-detail td{background:#eef7ee}.sale-week-detail td:first-child{border-left:4px solid #1F6B2E}.as-top{width:100%;border-collapse:collapse}.as-top th,.as-top td{padding:9px 5px;border-bottom:1px solid var(--border,#e5eae6);text-align:right;white-space:nowrap;font-size:13px}.as-top th:first-child,.as-top td:first-child{text-align:left}.as-top thead th{background:#1F6B2E;color:#fff;font-size:11px}@media(max-width:760px){.as-top th,.as-top td{padding:8px 3px;font-size:11px}.as-top thead th{white-space:normal}}.as-table{width:100%;min-width:980px;border-collapse:collapse}.as-table th,.as-table td{padding:10px;border-bottom:1px solid var(--border,#e5eae6);text-align:right;white-space:nowrap}.as-table th:first-child,.as-table td:first-child,.as-table th:nth-child(2),.as-table td:nth-child(2){text-align:left}.as-table thead th{background:#1F6B2E;color:#fff;position:sticky;top:0}@media(max-width:760px){.as-boxes{grid-template-columns:repeat(2,minmax(0,1fr))}.as-box:last-child{grid-column:span 2}}.as-top,.as-table{font-variant-numeric:tabular-nums}.as-top{min-width:520px}.as-top th,.as-top td{padding:11px 12px}.as-top th:first-child,.as-top td:first-child{text-align:center;width:58px}.as-top th:nth-child(2),.as-top td:nth-child(2){text-align:left;min-width:170px}.as-table th:first-child,.as-table td:first-child{text-align:center;width:58px}.as-table th:nth-child(2),.as-table td:nth-child(2){min-width:190px}.as-rank{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:999px;background:#e7f3e9;color:#1F6B2E;font-weight:800}tr:first-child .as-rank{background:#1F6B2E;color:#fff}.as-top thead th,.as-table thead th{white-space:nowrap;letter-spacing:.02em}@media(max-width:760px){.as-top{min-width:520px}.as-top th,.as-top td{font-size:12px;padding:9px 10px;white-space:nowrap}.as-table{min-width:980px}}</style>';
  h+='<div class="as-boxes">'+boxes.map(function(b){return '<div class="as-box"><span>'+b[0]+'</span><b>'+esc(b[1])+'</b><small>'+esc(b[2])+'</small></div>'}).join("")+'</div>';
  h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;margin:16px 0">'
   +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>TOP 3 KPI cá nhân</h3></div>'
   +'<div class="as-wrap"><table class="as-top" data-no-stt><thead><tr><th>Hạng</th><th>Nhân viên</th><th>Doanh thu</th><th>Điểm KPI</th></tr></thead><tbody>'+list.slice(0,3).map(function(p,i){var sp=(state.salePeople||[]).filter(function(x){return x.name===p.name})[0],sc=sp&&sp.month&&sp.month.revTarget&&sp.month.profitTarget&&sp.attitude&&sp.attitude.some(function(x){return x>0})&&typeof kpiScore==='function'?kpiScore(sp).total:null;return '<tr><td><span class="as-rank">'+(i+1)+'</span></td><td><b>'+esc(p.name)+'</b></td><td>'+money(p.rev)+'</td><td>'+(sc==null?'—':sc)+'</td></tr>'}).join("")+'</tbody></table></div>'
   +'</div><div class="panel"><div class="panel-head"><span class="chip green">'+ic("star")+'</span><h3>TOP 3 KPI team</h3></div>'
   +'<div class="as-wrap"><table class="as-top" data-no-stt><thead><tr><th>Hạng</th><th>Nhân viên</th><th>Điểm cá nhân</th><th>Đóng góp team</th><th>Bonus trụ cột</th><th>Tổng điểm</th></tr></thead><tbody>'+list.slice(0,3).map(function(p,i){var sp=(state.salePeople||[]).filter(function(x){return x.name===p.name})[0],sc=sp&&sp.month&&sp.month.revTarget&&sp.month.profitTarget&&sp.attitude&&sp.attitude.some(function(x){return x>0})&&typeof kpiScore==='function'?kpiScore(sp).total:null,personal=sc==null?null:Math.round(sc*0.7*10)/10,contrib=list[0]&&list[0].rev?Math.round(p.rev/list[0].rev*20*10)/10:null,bonus=sp&&sp.month&&sp.month.profit?((sp.month.profit>=100000000?5:0)+((p.orders&&tot.orders&&p.rev/p.orders>=tot.rev/tot.orders)?5:0)):null,total=personal==null||contrib==null||bonus==null?null:Math.round((personal+contrib+bonus)*10)/10;return '<tr><td><span class="as-rank">'+(i+1)+'</span></td><td><b>'+esc(p.name)+'</b></td><td>'+(personal==null?'—':personal)+'</td><td>'+(contrib==null?'—':contrib)+'</td><td>'+(bonus==null?'—':bonus)+'</td><td>'+(total==null?'—':total)+'</td></tr>'}).join("")+'</tbody></table></div>'
   +'<p class="report-note">Nguồn: Kế hoạch KPI June điền, lợi nhuận June điền cuối tháng, Thái độ chấm hàng tuần; thiếu dữ liệu hiện —.</p></div></div>';
  h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>KPI cá nhân</h3></div><div class="as-wrap"><table class="as-table" data-no-stt><thead><tr><th>Hạng</th><th>Sale</th><th>Doanh thu</th><th>% doanh thu đội</th><th>Đơn chốt</th><th>Lead</th><th>Đơn lead mới</th><th>Tỷ lệ chốt</th><th>GTTB</th><th>Ngày đã báo cáo</th>'+(isAdminUser()?'<th>Thao tác</th>':'')+'</tr></thead><tbody>';
  h+=list.map(function(p,i){var has=repsFor(p.name).length>0;return '<tr><td><span class="as-rank">'+(i+1)+'</span></td><td><b>'+esc(p.name)+'</b></td><td>'+money(p.rev)+'</td><td>'+pct(p.rev,tot.rev)+'</td><td>'+p.orders+'</td><td>'+p.lead+'</td><td>'+p.newOrders+'</td><td>'+pct(p.newOrders,p.lead)+'</td><td>'+(p.orders?money(p.rev/p.orders):"—")+'</td><td>'+Object.keys(p.days).length+'</td>'+(isAdminUser()?'<td><button type="button" class="btn tinted sm" data-sale-report-edit="'+esc(p.name)+'"'+(has?'':' disabled title="Chưa có báo cáo trong kỳ này"')+'>Sửa</button> <button type="button" class="btn danger sm" data-sale-report-delete="'+esc(p.name)+'"'+(has?'':' disabled title="Chưa có báo cáo trong kỳ này"')+'>Xóa</button></td>':'')+'</tr>'}).join("");
  h+='</tbody><tfoot><tr><td></td><td><b>TOÀN BỘ PHẬN</b></td><td><b>'+money(tot.rev)+'</b></td><td>100%</td><td><b>'+tot.orders+'</b></td><td><b>'+tot.lead+'</b></td><td><b>'+tot.newOrders+'</b></td><td><b>'+pct(tot.newOrders,tot.lead)+'</b></td><td><b>'+(tot.orders?money(tot.rev/tot.orders):"—")+'</b></td><td></td>'+(isAdminUser()?'<td></td>':'')+'</tr></tfoot></table></div></div>';
  var byDay={};reps.forEach(function(r){var d=String(r.report_date).slice(0,10);byDay[d]=(byDay[d]||0)+n(r.revenue)});
  var dayKeys=Object.keys(byDay).sort(),maxDay=Math.max.apply(null,dayKeys.map(function(d){return byDay[d]}).concat([1]));
  h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>Doanh thu bán hàng theo từng ngày</h3></div><div style="display:flex;align-items:flex-end;gap:8px;overflow-x:auto;padding:12px 4px;height:190px">'
   +(dayKeys.length?dayKeys.map(function(d){var v=byDay[d],hh=Math.max(4,Math.round(v/maxDay*140));return '<div style="flex:1 0 54px;text-align:center;display:flex;flex-direction:column;justify-content:flex-end;height:170px"><div style="font-size:11px;white-space:nowrap">'+money(v)+'</div><div title="'+d+' '+money(v)+'" style="height:'+hh+'px;flex:0 0 auto;background:#1F6B2E;border-radius:6px 6px 0 0;margin:6px auto 4px;width:44px;max-width:100%"></div><div style="font-size:11px">'+d.slice(8,10)+'/'+d.slice(5,7)+'</div></div>'}).join(""):'<p>Chưa có dữ liệu trong kỳ</p>')
   +'</div></div>';
  h+='<div class="panel" style="margin:16px 0"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>So sánh theo tuần</h3></div><div class="as-wrap"><table class="as-table" data-no-paged data-no-stt><thead><tr><th>Hạng</th><th>Sale</th><th>Tuần 1 (01-07)</th><th>Tuần 2 (08-14)</th><th>Tuần 3 (15-21)</th><th>Tuần 4 (22-28)</th><th>Tuần 5 (29-hết)</th><th>Tổng doanh thu</th></tr></thead><tbody>';
  h+=list.map(function(p,i){var rows=[['Tỉ lệ chốt',function(x){return pct(x.newOrders,x.lead)}],['GTTB',function(x){return x.orders?money(x.rev/x.orders):'—'}],['Tổng đơn chốt',function(x){return x.orders}],['Lead mới',function(x){return x.lead}],['Đơn mới',function(x){return x.newOrders}]];
   var open=!!weekOpen[p.name];
   var main='<tr><td><span class="as-rank">'+(i+1)+'</span></td><td><button type="button" data-sale-week-toggle="'+esc(p.name)+'" aria-expanded="'+open+'" title="Bấm để '+(open?'ẩn':'xem')+' chi tiết theo tuần" style="background:none;border:0;font:inherit;cursor:pointer;padding:0;text-align:left"><span aria-hidden="true" style="display:inline-block;width:14px;color:#1F6B2E">'+(open?'▾':'▸')+'</span><b>'+esc(p.name)+'</b></button></td>'+p.weeks.map(function(w){return '<td>'+money(w)+'</td>'}).join('')+'<td><b>'+money(p.rev)+'</b></td></tr>';
   var det=rows.map(function(row){return '<tr class="sale-week-detail"'+(open?'':' hidden')+'><td></td><td>'+row[0]+'</td>'+(p.wm||[]).map(function(x){return '<td>'+row[1](x)+'</td>'}).join('')+'<td>'+(row[0]==='Doanh thu'?money(p.rev):'')+'</td></tr>'}).join('');
   return main+det}).join('');
  h+='</tbody><tfoot><tr><td></td><td><b>TOÀN BỘ PHẬN</b></td>'+weeks.map(function(w){return '<td><b>'+money(w)+'</b></td>'}).join("")+'<td><b>'+money(tot.rev)+'</b></td></tr></tfoot></table></div><p class="report-note">Nguồn: Sale tự điền trên app/Neon Sale, từng Sale độc lập, không lấy dữ liệu POS.</p></div>';
  return h+editModalHTML()+deleteModalHTML();
 };
 document.addEventListener("click",function(e){
  var eb=e.target.closest&&e.target.closest("[data-sale-report-edit]");
  if(eb&&!eb.disabled){editName=eb.getAttribute("data-sale-report-edit");var rr=repsFor(editName);editOldDate=rr.length?String(rr[0].report_date).slice(0,10):"";renderScreen({preserve:true});return}
  var db=e.target.closest&&e.target.closest("[data-sale-report-delete]");
  if(db&&!db.disabled){delName=db.getAttribute("data-sale-report-delete");var dr=repsFor(delName);delDate=dr.length?String(dr[0].report_date).slice(0,10):"";delReason="";renderScreen({preserve:true});return}
  if(e.target.closest&&e.target.closest("[data-sale-del-close]")){if(!delSaving){delName="";renderScreen({preserve:true})}return}
  if(e.target.hasAttribute&&e.target.hasAttribute("data-sale-del-back")){if(!delSaving){delName="";renderScreen({preserve:true})}return}
  if(e.target.closest&&e.target.closest("[data-sale-edit-close]")){editName="";renderScreen({preserve:true});return}
  if(e.target.hasAttribute&&e.target.hasAttribute("data-sale-edit-back")){editName="";renderScreen({preserve:true});return}
  var t=e.target.closest&&e.target.closest("[data-sale-week-toggle]");if(t){var name=t.getAttribute("data-sale-week-toggle"),open=!weekOpen[name];weekOpen[name]=open;t.setAttribute("aria-expanded",String(open));var ar=t.querySelector("span");if(ar)ar.textContent=open?"▾":"▸";var r=t.closest("tr").nextElementSibling;while(r&&r.classList.contains("sale-week-detail")){r.hidden=!open;r=r.nextElementSibling}return}var b=e.target.closest&&e.target.closest("[data-sale-period]");if(!b)return;period=b.getAttribute("data-sale-period");renderScreen({preserve:true})},true);
 document.addEventListener("change",function(e){
  if(e.target.name==="oldDate"&&e.target.closest&&e.target.closest("[data-sale-edit-form]")){var _ef=e.target.closest("[data-sale-edit-form]").querySelector('[name="reason"]');editReason=_ef?String(_ef.value||""):"";editOldDate=e.target.value;renderScreen({preserve:true});return}
  if(e.target.name==="delOldDate"&&e.target.closest&&e.target.closest("[data-sale-del-form]")){var _rf=e.target.closest("[data-sale-del-form]").querySelector('[name="delReason"]');delReason=_rf?String(_rf.value||""):"";delDate=e.target.value;renderScreen({preserve:true});return}
  if(e.target.id==="saleFrom")customFrom=e.target.value;else if(e.target.id==="saleTo")customTo=e.target.value;else return;if(customFrom&&customTo)renderScreen({preserve:true})},true);
 document.addEventListener("keydown",function(e){if(e.key==="Escape"&&delName&&!delSaving){delName="";renderScreen({preserve:true});return}if(e.key==="Escape"&&editName&&!editSaving){editName="";renderScreen({preserve:true})}},true);
 document.addEventListener("submit",function(e){
  var df=e.target.closest&&e.target.closest("[data-sale-del-form]");
  if(df){e.preventDefault();if(delSaving||!isAdminUser())return;
   var dEl=df.querySelector('[name="delOldDate"]'),rEl=df.querySelector('[name="delReason"]');
   var dDate=dEl?String(dEl.value||""):"",reason=rEl?String(rEl.value||"").trim():"";
   var dCur=repsFor(delName).filter(function(r){return String(r.report_date).slice(0,10)===dDate})[0];
   if(!dCur){toast("err","Không tìm thấy báo cáo này trong kỳ đang lọc");return}
   if(reason.length<3){toast("err","Chưa nhập lý do xóa báo cáo");if(rEl)rEl.focus();return}
   var dName=delName;delReason=reason;
   delSaving=true;renderScreen({preserve:true});
   window.vitotApiFetch("/api/legacy/sale/report-delete",{id:dCur.id||dCur.report_id||"",name:dName,oldDate:dDate,reason:reason,confirm:true}).then(function(){
     state.saleReportsRaw=(state.saleReportsRaw||[]).filter(function(r){return !((r.staff_name||r.name)===dName&&String(r.report_date).slice(0,10)===dDate)});
     delSaving=false;delName="";delReason="";
     toast("ok","Đã xóa báo cáo của "+dName+" ngày "+dmy(dDate)+" · đã ghi nhật ký");
     renderScreen({preserve:true});
     if(window.vitotReloadData)window.vitotReloadData("sale").then(function(){renderScreen({preserve:true})}).catch(function(){});
   }).catch(function(err){
     delSaving=false;renderScreen({preserve:true});
     toast("err","Chưa xóa được báo cáo: "+((err&&err.message)||"kiểm tra lại rồi thử lại"));
   });
   return}
  var f=e.target.closest&&e.target.closest("[data-sale-edit-form]");if(!f)return;e.preventDefault();
  if(editSaving||!isAdminUser())return;
  function v(nm){var el=f.querySelector('[name="'+nm+'"]');return el?String(el.value||"").trim():""}
  var oldDate=v("oldDate"),cur=repsFor(editName).filter(function(r){return String(r.report_date).slice(0,10)===oldDate})[0];
  if(!cur){toast("err","Không tìm thấy báo cáo này trong kỳ đang lọc");return}
  var body={id:cur.id||cur.report_id||"",name:editName,oldDate:oldDate,date:v("date"),orders:Number(v("orders")),leads:Number(v("leads")),newOrders:Number(v("newOrders")),revenue:Number(v("revenue")),reason:v("reason")};
  if(body.reason.length<3){toast("err","Chưa nhập lý do sửa báo cáo");return}
  editReason=body.reason;
  if(!body.date||[body.orders,body.leads,body.newOrders,body.revenue].some(function(x){return !Number.isFinite(x)||x<0})){toast("err","Số liệu phải là số không âm");return}
  if(!Number.isInteger(body.orders)||!Number.isInteger(body.leads)||!Number.isInteger(body.newOrders)||!Number.isInteger(body.revenue)){toast("err","Tổng đơn, lead, đơn lead mới và doanh thu phải là số nguyên");return}
  if(body.newOrders>body.orders){toast("err","Đơn lead mới không được vượt tổng đơn");return}
  if(body.newOrders>body.leads){toast("err","Đơn lead mới không được vượt số lead");return}
  editSaving=true;renderScreen({preserve:true});
  window.vitotApiFetch("/api/legacy/sale/report-edit",body).then(function(j){
    (state.saleReportsRaw||[]).forEach(function(r){if((r.staff_name||r.name)===body.name&&String(r.report_date).slice(0,10)===body.oldDate){r.report_date=body.date;r.orders_closed=body.orders;r.leads_received=body.leads;r.new_lead_orders=body.newOrders;r.revenue=body.revenue;if(j&&j.report){r.note=j.report.note||r.note;r.updated_at=j.report.updatedAt||r.updated_at}}});
    editSaving=false;editName="";editReason="";
    toast("ok","Đã sửa báo cáo của "+body.name+" ngày "+dmy(body.date)+" (giữ vết)");
    renderScreen({preserve:true});
    if(window.vitotReloadData)window.vitotReloadData("sale").then(function(){renderScreen({preserve:true})}).catch(function(){});
  }).catch(function(err){
    editSaving=false;renderScreen({preserve:true});
    toast("err","Chưa sửa được báo cáo: "+((err&&err.message)||"kiểm tra lại rồi thử lại"));
  });
 },true);
 if(window.S){
  ["admin","giamdoc"].forEach(function(dept){
   ["tong-quan-sale","kd-sale","bo-phan-sale"].forEach(function(sc){S[dept+":"+sc]=Object.assign({},S[dept+":"+sc]||{},{sub:"KPI team/cá nhân, doanh thu, đơn chốt, tỷ lệ chốt, GTTB, tiến độ và so sánh theo tuần",src:"real",custom:"adminSaleOverview",hideHead:true});});
  });
 }
})();
