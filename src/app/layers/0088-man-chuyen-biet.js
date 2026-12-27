"use strict";
var SHIP_MON_BASE=[ /* mốc đầu ngày, số thật tính từ đơn trong shipMonTodayRows */
  {name:"Lê Tuấn Sơn",total:11,received:8,cancel:1,ret:1,partial:0,sent:1,cancelHold:2,holding:3,cod:2450000,fee:180000},
  {name:"Đỗ Văn Chiến",total:9,received:6,cancel:0,ret:1,partial:1,sent:1,cancelHold:1,holding:2,cod:1860000,fee:150000},
  {name:"Nguyễn Bá Dần",total:13,received:10,cancel:1,ret:0,partial:0,sent:2,cancelHold:4,holding:3,cod:3120000,fee:210000},
  {name:"Nguyễn Gia Bảo",total:7,received:5,cancel:0,ret:1,partial:0,sent:1,cancelHold:0,holding:2,cod:1540000,fee:120000},
  {name:"Nguyễn Xuân Hoàng",total:9,received:7,cancel:1,ret:0,partial:1,sent:0,cancelHold:1,holding:1,cod:2010000,fee:165000},
  {name:"Ahamove",total:7,received:4,cancel:0,ret:0,partial:0,sent:3,cancelHold:2,holding:4,cod:980000,fee:260000}
];
var SHIP_MON_PERIODS=[["today","Hôm nay",1,"15/12/2026 → 15/12/2026"],
  ["yesterday","Hôm qua",0.9,"14/12/2026 → 14/12/2026"],
  ["week","7 ngày",6.2,"09/12/2026 → 15/12/2026"],
  ["month","Tháng này",24,"01/12/2026 → 15/12/2026"],
  ["custom","Tùy chọn",1,""]];
function shipMonPeriod(){
  return SHIP_MON_PERIODS.filter(function(x){return x[0]===state.shipMon.period;})[0]||SHIP_MON_PERIODS[0];
}
function shipMonScaled(row){
  var f=shipMonPeriod()[2], out={name:row.name};
  SHIP_MON_COLS.forEach(function(c){
    var v=row[c[0]]*f;
    out[c[0]]=f===1?row[c[0]]:(c[0]==="cod"||c[0]==="fee")?Math.round(v/1000)*1000:Math.round(v);
  });
  return out;
}
function fmtMoney(v){ if(v==null||v===""||(typeof v==="number"&&!isFinite(v))) return "—"; var n=Number(v); return isFinite(n)?n.toLocaleString("vi-VN")+"đ":"—"; }
function shipMonRow(name){
  /* Hôm nay là số thật từ đơn; kỳ khác quy đổi từ hôm nay như trước */
  var row=shipMonTodayRows().filter(function(r){return r.name===name;})[0];
  return row?shipMonScaled(row):null;
}
function shipMonOrderDetails(name,key){
  var row=shipMonRow(name);
  if(!row) return {orders:[],totalCount:0,row:null};
  if(state.shipMon.period==="today"){
    var mine=todayOrders().filter(function(o){return o.ship===name;});
    var list;
    if(key==="total"||key==="fee") list=mine.filter(function(o){return o.stage==="sent"||o.stage==="done";});
    else if(key==="received"||key==="cod") list=mine.filter(function(o){return o.stage==="done"&&(o.result==="Đã nhận"||o.result==="Hoàn 1 phần");});
    else if(key==="sent") list=mine.filter(function(o){return o.stage==="sent";});
    else if(key==="holding") list=mine.filter(function(o){return o.stage==="dong"||o.stage==="cho"||o.stage==="sent";});
    else if(key==="cancelHold"){
      var evs=state.cancelHoldEvents.filter(function(e){return e.ship===name;});
      return {orders:evs.map(function(e){return orderDetailOf(
        {code:e.code,cust:e.cust,phone:e.phone,addr:e.addr,items:e.items,note:e.note,
         stage:"done",result:"Hủy giữ",cod:e.cod,codCollected:e.cod,feeCollected:0,ship:name},name);}),
        totalCount:row.cancelHold,row:row};
    }
    else {
      var labels={cancel:"Hủy",ret:"Hoàn",partial:"Hoàn 1 phần"};
      list=mine.filter(function(o){return o.stage==="done"&&o.result===labels[key];});
    }
    return {orders:list.map(function(o){return orderDetailOf(o,name);}),
      totalCount:key==="cod"||key==="fee"?list.length:(row[key]!=null?row[key]:list.length),row:row};
  }
  var labels2={received:"Đã nhận",cancel:"Hủy",ret:"Hoàn",partial:"Hoàn 1 phần",
    sent:"Đã gửi hàng",cancelHold:"Hủy giữ",holding:"Đang giữ"};
  if(key==="total"||key==="fee"){
    return {orders:orderDetailsFor(name,row.total,row.received,row.cod,row.fee,20),
      totalCount:row.total,row:row};
  }
  if(key==="cod"||key==="received"){
    var feeForReceived=row.total?row.fee*row.received/row.total:0;
    return {orders:orderDetailsFor(name,row.received,row.received,row.cod,feeForReceived,20,"Đã nhận"),
      totalCount:row.received,row:row};
  }
  var count=row[key]||0;
  var codTotal=key==="partial"?150000*count:0;
  var feeTotal=key==="partial"?10000*count
    :(key==="sent"||key==="holding")&&row.total?row.fee*count/row.total:0;
  return {orders:orderDetailsFor(name,count,key==="received"?count:0,codTotal,feeTotal,20,labels2[key]||key),
    totalCount:count,row:row};
}
function shipMonVisible(){
  var q=state.shipMon.query.trim().toLowerCase();
  var qDigits=q.replace(/[^0-9]/g,"");
  return shipMonTodayRows().map(shipMonScaled).filter(function(r){
    if(state.shipMon.ship!=="all"&&r.name!==state.shipMon.ship) return false;
    if(!q) return true;
    if(r.name.toLowerCase().indexOf(q)>=0) return true;
    return todayOrders().some(function(o){
      if(o.ship!==r.name) return false;
      return o.code.toLowerCase().replace(/^#/,"").indexOf(q.replace(/^#/,""))>=0
        ||o.cust.toLowerCase().indexOf(q)>=0
        ||o.addr.toLowerCase().indexOf(q)>=0
        ||(qDigits&&o.phone.replace(/[^0-9]/g,"").indexOf(qDigits)>=0);
    });
  });
}
/* v81 tìm Giám sát cùng nguồn state.orders với Vận đơn: đơn chưa
   gán/hồ chung/dispatch-only/blocked (vd 252622) chưa có dòng
   lịch sử theo Ship vẫn tìm thấy, không trả 0. */
function shipMonPoolSearchHTML(){
  var q=String(state.shipMon.query||"").trim();
  if(!q||typeof dispatchSearchOrders!=="function")return "";
  var hits=dispatchSearchOrders(q);
  if(!hits.length)return "";
  var rows=hits.map(function(o){
    var where=o.ship?("Đã gán "+o.ship)
      :o.hiddenReason==="partner-present"?"Chưa gán · đã có đối tác ngoài"+(o.partnerName?" ("+o.partnerName+")":"")
      :o.hiddenReason==="outcome"?"Chưa gán · đã có kết quả cũ"
      :o.assignable===false?"Chưa gán · không gán Ship nhà"+(o.hiddenReason?" ("+o.hiddenReason+")":"")
      :o.dispatchOnly?"Chưa gán · ẩn hồ chung (có ghi chú)"
      :"Chưa gán · hồ chung Ship";
    return '<tr data-search="'+esc(o.code+" "+o.cust+" "+o.phone+" "+o.addr+" "+where)+'">'
      +'<td data-label="Đơn"><b>'+esc(o.code)+'</b><span class="dt-sub">'+esc(stageLabel(o))+'</span></td>'
      +'<td data-label="Khách">'+esc(o.cust||"—")
      +(o.phone?'<span class="dt-sub">'+esc(o.phone)+'</span>':"")+'</td>'
      +'<td data-label="Địa chỉ">'+esc(o.addr||"—")+'</td>'
      +'<td data-label="Điều phối">'+esc(where)+'</td>'
      +'<td data-label="COD">'+esc(fmtMoney(o.cod||0))+'</td></tr>';
  }).join("");
  return '<div class="sm-card sm-table-wrap"><div class="panel-head" style="margin-bottom:6px">'
    +'<h3>Đơn đang điều phối khớp tìm kiếm</h3>'+pill(hits.length+" đơn","green")+'</div>'
    +'<table class="sm-table"><thead><tr><th>Đơn</th><th>Khách</th><th>Địa chỉ</th>'
    +'<th>Điều phối</th><th>COD</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
}
CUSTOM.shipMonitor=function(sc){
  var rows=shipMonVisible();
  var tot={}; SHIP_MON_COLS.forEach(function(c){tot[c[0]]=0;});
  rows.forEach(function(r){SHIP_MON_COLS.forEach(function(c){tot[c[0]]+=r[c[0]];});});
  var notDone=tot.cancel+tot.ret+tot.partial;
  var h='<div class="sm-card"><div class="sm-top"><div><h2>Vận đơn</h2></div>'
    +'<span class="sm-export">'+actBtn(["Xuất Excel","export-ship","","gray","download"],true)+'</span></div>'
    +'<div class="sm-periods" role="group" aria-label="Kỳ giám sát">'
    +SHIP_MON_PERIODS.map(function(x){
      return '<button type="button" data-ship-period="'+x[0]+'" aria-pressed="'+(state.shipMon.period===x[0])+'">'+x[1]+'</button>';
    }).join("")+'</div>'
    +'<div class="sm-search"><label class="grow">'+ic("search","sm")
    +'<input type="search" id="smQuery" placeholder="Tìm mã đơn, khách, SĐT, tên tài khoản ship…" value="'+esc(state.shipMon.query)+'" aria-label="Tìm mã đơn, khách, tên tài khoản ship"></label>'
    +'<select id="smShip" aria-label="Chọn ship"><option value="all"'+(state.shipMon.ship==="all"?" selected":"")+'>Tất cả ship</option>'
    +SHIP5.concat(SHIP5.indexOf("Ahamove")>=0?[]:["Ahamove"]).map(function(n){return '<option'+(state.shipMon.ship===n?" selected":"")+'>'+esc(n)+'</option>';}).join("")
    +'</select>'
    +'<button type="button" class="btn gray" data-act="ship-mon-search">'+ic("search")+'Tìm</button></div></div>';
  h+=shipMonPoolSearchHTML();
  /* 24/12/2026 (June): tất cả trong 1 trang Vận đơn Admin,
     không màn/tab phụ. 5 ô lần lượt Tổng đơn / Thành công /
     Hủy/Hoàn/Hoàn 1 phần / COD / Phí Ship, chỉ tính đơn POS
     (nguồn /ship-stats qua vitotShipMonPos97). */
  var pos=(typeof window!=="undefined"
    &&typeof window.vitotShipMonPos97==="function")
    ?window.vitotShipMonPos97(state.shipMon.period):null;
  var dash="—";
  h+='<style>.sm-stats.vd-five{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:10px}.sm-stats.vd-five>.sm-stat{grid-column:auto!important;min-width:0}@media(max-width:760px){.sm-stats.vd-five{grid-template-columns:repeat(2,minmax(0,1fr))!important}.sm-stats.vd-five>.sm-stat:last-child{grid-column:span 2!important}}</style><div class="sm-stats vd-five">'
    +[[pos?pos.total:dash,"Tổng đơn","Đơn POS có kết quả trong kỳ"],
      [pos?pos.success:dash,"Thành công","POS Đã nhận / Đã thu tiền"],
      [pos?pos.failed:dash,"Hủy/Hoàn/Hoàn 1 phần",
        pos?("Hủy "+pos.cancel+" · Hoàn "+pos.ret
          +" · Hoàn 1 phần "+pos.partial):"Đơn POS"],
      [pos?fmtMoney(pos.cod):dash,"COD","Đơn POS thành công"],
      [pos?fmtMoney(pos.fee):dash,"Phí Ship","partner_fee đơn POS thành công"]]
      .map(function(x){return '<div class="sm-stat" style="grid-column:auto;min-width:0"><b>'+x[0]+'</b><span>'+x[1]
        +'</span><div class="dt-sub">'+esc(x[2])+'</div></div>';}).join("")
    +'</div>'
    +'<p class="admin-note">Chỉ tính đơn POS'
    +(pos&&pos.from?' · kỳ POS '+esc(pos.from.split("-").reverse().join("/"))
      +(pos.to&&pos.to!==pos.from?" → "+esc(pos.to.split("-").reverse().join("/")):""):"")
    +' · dữ liệu POS giữ Hôm nay/Hôm qua.</p>';
  function numCell(r,c){
    var v=r[c[0]], txt=(c[0]==="cod"||c[0]==="fee")?fmtMoney(v):String(v);
    return '<td data-label="'+esc(c[1])+'"><button type="button" class="sm-num'+(v===0?" zero":"")+'" data-act="ship-mon-detail" data-arg="'
      +esc(r.name+"|"+c[0]+"|"+v)+'" aria-label="'+esc(c[1])+' của '+esc(r.name)+': '+esc(txt)+'. Bấm xem chi tiết đơn">'+esc(txt)+'</button></td>';
  }
  h+='<div class="sm-card sm-table-wrap"><div class="panel-head" style="margin-bottom:6px"><h3>Theo từng ship</h3></div>'
    +'<table class="sm-table"><thead><tr><th>Ship</th>'
    +SHIP_MON_COLS.map(function(c){return '<th>'+esc(c[1])+'</th>';}).join("")
    +'</tr></thead><tbody>';
  if(!rows.length){
    h+='<tr><td class="ship-name" data-label="">Chưa có dòng theo Ship khớp — xem đơn đang điều phối ở trên</td></tr>';
  }else{
    rows.forEach(function(r){
      h+='<tr><td class="ship-name" data-label="">'+esc(r.name)+'</td>'
        +SHIP_MON_COLS.map(function(c){return numCell(r,c);}).join("")+'</tr>';
    });
    h+='<tr class="total"><td class="ship-name" data-label="">TỔNG</td>'
      +SHIP_MON_COLS.map(function(c){
        var v=tot[c[0]];
        return '<td data-label="'+esc(c[1])+'">'+esc((c[0]==="cod"||c[0]==="fee")?fmtMoney(v):String(v))+'</td>';
      }).join("")+'</tr>';
  }
  h+='</tbody></table></div>';
  /* Bảng ĐVVC tỉ trọng cùng trang, chỉ đơn POS: tỉ trọng =
     Tổng đơn của ĐVVC / Tổng đơn POS trong kỳ. */
  h+='<div class="sm-card sm-table-wrap"><div class="panel-head" style="margin-bottom:6px"><h3>ĐVVC · tỉ trọng đơn POS</h3></div>';
  if(!pos){
    h+='<div class="empty short"><b>Đang nạp số POS…</b></div></div>';
  }else if(!pos.carriers||!pos.carriers.length){
    h+='<div class="empty short"><b>Chưa có đơn POS nào trong kỳ</b></div></div>';
  }else{
    h+='<table class="sm-table"><thead><tr><th>ĐVVC</th><th>Tổng đơn</th>'
      +'<th>Thành công</th><th>Hủy/Hoàn/Hoàn 1 phần</th><th>COD</th>'
      +'<th>Phí Ship</th><th>Tỉ trọng</th></tr></thead><tbody>'
      +pos.carriers.map(function(c){
        var pct=(Math.round(c.pct*10)/10).toString().replace(".",",")+"%";
        return '<tr><td class="ship-name" data-label="">'+esc(c.name||"—")+'</td>'
          +'<td data-label="Tổng đơn">'+c.total+'</td>'
          +'<td data-label="Thành công">'+c.success+'</td>'
          +'<td data-label="Hủy/Hoàn/Hoàn 1 phần">'+c.failed
          +'<span class="dt-sub">Hủy '+c.cancel+' · Hoàn '+c.ret
          +' · Hoàn 1 phần '+c.partial+'</span></td>'
          +'<td data-label="COD">'+esc(fmtMoney(c.cod))+'</td>'
          +'<td data-label="Phí Ship">'+esc(c.fee==null?"—":fmtMoney(c.fee))+'</td>'
          +'<td data-label="Tỉ trọng"><b>'+pct+'</b>'
          +'<span style="display:block;height:6px;border-radius:10px;background:var(--border);margin-top:4px;overflow:hidden">'
          +'<span style="display:block;height:100%;width:'+Math.min(100,c.pct)
          +'%;background:#1F6B2E"></span></span></td></tr>';
      }).join("")
      +'<tr class="total"><td class="ship-name" data-label="">TỔNG</td>'
      +'<td data-label="Tổng đơn">'+pos.total+'</td>'
      +'<td data-label="Thành công">'+pos.success+'</td>'
      +'<td data-label="Hủy/Hoàn/Hoàn 1 phần">'+pos.failed+'</td>'
      +'<td data-label="COD">'+esc(fmtMoney(pos.cod))+'</td>'
      +'<td data-label="Phí Ship">'+esc(fmtMoney(pos.fee))+'</td>'
      +'<td data-label="Tỉ trọng">100%</td></tr>'
      +'</tbody></table></div>';
  }
  return h;
};
function openShipMonDetail(name,key,count){
  var col=SHIP_MON_COLS.filter(function(c){return c[0]===key;})[0];
  var label=col?col[1]:key;
  var detail=shipMonOrderDetails(name,key);
  var row=detail.row;
  var isMoney=key==="cod"||key==="fee";
  var summary='<div class="partner-summary">'
    +'<div class="ps"><b>'+detail.totalCount+' đơn</b><span>'+esc(label)+'</span></div>'
    +'<div class="ps"><b>'+(row?row.received:0)+' đơn</b><span>Đã nhận</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(row?row.cod:0))+'</b><span>COD thành công</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(row?row.fee:0))+'</b><span>Phí book thực tế</span></div></div>';
  if(isMoney) summary='<p style="margin:0 0 8px;color:var(--muted);font-size:13px">'
    +esc(label)+': <b>'+esc(fmtMoney(count))+'</b></p>'+summary;
  openOrderDetails(name+" — "+label,"Thông tin khách hàng mua hàng",
    detail.orders,detail.totalCount,summary,"Ship");
}
/* Nhân sự: lọc lấy từ danh sách bộ phận hiện có nên
   bộ phận Admin vừa thêm hiện ngay thành chip lọc mới. */
function deptByKey(key){
  return state.departments.filter(function(d){return d.key===key;})[0]
    || {key:key,label:key,tone:"grey"};
}
