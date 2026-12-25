"use strict";
/* Admin Sale tổng quan như Sheet BÁO CÁO SALE - VITOT (June 25/12/2026).
   Một nguồn: báo cáo Sale thật trên app/Neon Sale (state.saleReportsRaw),
   kỳ tháng hiện tại Asia/Bangkok. Không dùng số Sheet cũ. */
(function(){
 function n(v){return Number(v)||0}
 function pct(a,b){return b>0?(a/b*100).toLocaleString("vi-VN",{maximumFractionDigits:1})+"%":"—"}
 function money(v){return fmtMoney(Math.round(n(v)))}
 CUSTOM.adminSaleOverview=function(){
  var now=new Date(), mk=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0");
  var days=new Date(now.getFullYear(),now.getMonth()+1,0).getDate(), elapsed=now.getDate();
  var reps=(state.saleReportsRaw||[]).filter(function(r){return String(r.report_date||"").slice(0,7)===mk});
  var by={}, tot={rev:0,orders:0,lead:0,newOrders:0}, weeks=[0,0,0,0,0], weekOrders=[0,0,0,0,0];
  reps.forEach(function(r){
   var name=r.staff_name||r.name||""; if(!name)return;
   var p=by[name]=by[name]||{name:name,rev:0,orders:0,lead:0,newOrders:0,days:{},weeks:[0,0,0,0,0]};
   var rev=n(r.revenue), ord=n(r.orders_closed), d=Number(String(r.report_date).slice(8,10))||1, w=Math.min(4,Math.floor((d-1)/7));
   p.rev+=rev;p.orders+=ord;p.lead+=n(r.leads_received);p.newOrders+=n(r.new_lead_orders);p.days[r.report_date]=1;p.weeks[w]+=rev;
   tot.rev+=rev;tot.orders+=ord;tot.lead+=n(r.leads_received);tot.newOrders+=n(r.new_lead_orders);weeks[w]+=rev;weekOrders[w]+=ord;
  });
  (state.salePeople||[]).forEach(function(p){if(p.name&&!by[p.name])by[p.name]={name:p.name,rev:0,orders:0,lead:0,newOrders:0,days:{},weeks:[0,0,0,0,0]}});
  var list=Object.keys(by).map(function(k){return by[k]}).sort(function(a,b){return b.rev-a.rev});
  var latest=reps.map(function(r){return String(r.report_date).slice(0,10)}).sort().pop()||"chưa có báo cáo";
  var boxes=[["Doanh thu bán hàng",money(tot.rev),"Kỳ "+mk+" · dữ liệu tới "+latest],["Đơn chốt",tot.orders+" đơn","Tổng đơn báo cáo Sale"],["Tỷ lệ chốt",pct(tot.newOrders,tot.lead),"Đơn lead mới ÷ Lead"],["GTTB",tot.orders?money(tot.rev/tot.orders):"—","Doanh thu ÷ Tổng đơn"],["Tiến độ thời gian",pct(elapsed,days),elapsed+"/"+days+" ngày trong tháng"]];
  var h='<style>.as-boxes{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px}.as-box{background:var(--surface,#fff);border:1px solid var(--border,#e5eae6);border-radius:10px;padding:14px}.as-box span{font-size:12px;color:var(--muted,#718096)}.as-box b{display:block;font-size:22px;margin:6px 0;white-space:nowrap}.as-box small{color:var(--muted,#718096)}.as-wrap{overflow-x:auto}.as-table{width:100%;min-width:980px;border-collapse:collapse}.as-table th,.as-table td{padding:10px;border-bottom:1px solid var(--border,#e5eae6);text-align:right;white-space:nowrap}.as-table th:first-child,.as-table td:first-child,.as-table th:nth-child(2),.as-table td:nth-child(2){text-align:left}.as-table thead th{background:#1F6B2E;color:#fff;position:sticky;top:0}@media(max-width:760px){.as-boxes{grid-template-columns:repeat(2,minmax(0,1fr))}.as-box:last-child{grid-column:span 2}}</style>';
  h+='<div class="as-boxes">'+boxes.map(function(b){return '<div class="as-box"><span>'+b[0]+'</span><b>'+esc(b[1])+'</b><small>'+esc(b[2])+'</small></div>'}).join("")+'</div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>KPI cá nhân · tháng '+mk+'</h3></div><div class="as-wrap"><table class="as-table"><thead><tr><th>Hạng</th><th>Sale</th><th>Doanh thu</th><th>% doanh thu đội</th><th>Đơn chốt</th><th>Lead</th><th>Đơn lead mới</th><th>Tỷ lệ chốt</th><th>GTTB</th><th>Ngày đã báo cáo</th></tr></thead><tbody>';
  h+=list.map(function(p,i){return '<tr><td>'+(i+1)+'</td><td><b>'+esc(p.name)+'</b></td><td>'+money(p.rev)+'</td><td>'+pct(p.rev,tot.rev)+'</td><td>'+p.orders+'</td><td>'+p.lead+'</td><td>'+p.newOrders+'</td><td>'+pct(p.newOrders,p.lead)+'</td><td>'+(p.orders?money(p.rev/p.orders):"—")+'</td><td>'+Object.keys(p.days).length+'</td></tr>'}).join("");
  h+='</tbody><tfoot><tr><td></td><td><b>TOÀN BỘ PHẬN</b></td><td><b>'+money(tot.rev)+'</b></td><td>100%</td><td><b>'+tot.orders+'</b></td><td><b>'+tot.lead+'</b></td><td><b>'+tot.newOrders+'</b></td><td><b>'+pct(tot.newOrders,tot.lead)+'</b></td><td><b>'+(tot.orders?money(tot.rev/tot.orders):"—")+'</b></td><td></td></tr></tfoot></table></div></div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("chart")+'</span><h3>So sánh doanh thu theo tuần</h3></div><div class="as-wrap"><table class="as-table"><thead><tr><th>Hạng</th><th>Sale</th><th>Tuần 1 (01-07)</th><th>Tuần 2 (08-14)</th><th>Tuần 3 (15-21)</th><th>Tuần 4 (22-28)</th><th>Tuần 5 (29-hết)</th><th>Tổng doanh thu</th></tr></thead><tbody>';
  h+=list.map(function(p,i){return '<tr><td>'+(i+1)+'</td><td><b>'+esc(p.name)+'</b></td>'+p.weeks.map(function(w){return '<td>'+money(w)+'</td>'}).join("")+'<td><b>'+money(p.rev)+'</b></td></tr>'}).join("");
  h+='</tbody><tfoot><tr><td></td><td><b>TOÀN BỘ PHẬN</b></td>'+weeks.map(function(w){return '<td><b>'+money(w)+'</b></td>'}).join("")+'<td><b>'+money(tot.rev)+'</b></td></tr></tfoot></table></div><p class="report-note">Nguồn: Sale tự điền trên app/Neon Sale, từng Sale độc lập, không lấy dữ liệu POS, kỳ tháng '+mk+', dữ liệu mới nhất '+esc(latest)+'. Tỷ lệ chốt = Đơn lead mới ÷ Lead; GTTB = Doanh thu ÷ Tổng đơn.</p></div>';
  return h;
 };
 if(window.S){
  ["admin","giamdoc"].forEach(function(dept){
   ["tong-quan-sale","kd-sale","bo-phan-sale"].forEach(function(sc){S[dept+":"+sc]=Object.assign({},S[dept+":"+sc]||{},{sub:"KPI team/cá nhân, doanh thu, đơn chốt, tỷ lệ chốt, GTTB, tiến độ và so sánh theo tuần",src:"real",custom:"adminSaleOverview",hideHead:true});});
  });
 }
})();
