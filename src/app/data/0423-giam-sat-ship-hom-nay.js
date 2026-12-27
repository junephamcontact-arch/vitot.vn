"use strict";
/* v2.201226.18 (June 20/12/2026): chi tiết bấm số lấy đúng
   /vandon/detail cùng nguồn vandonAggregate với bảng đếm, gộp
   /ship-stats/orders cho kết quả POS/Ahamove và hồ POS đang giữ;
   dữ liệu Ship lưu 7 ngày. Trước đây chi tiết chỉ lọc 100 dòng
   ship-history trang 1 + state.orders nên số 15 mà panel 0 đơn.
   v97 (June 20/12/2026): Giám sát Ship hôm nay toàn 0 + trùng
   Ahamove. Nguyên nhân: bảng cũ tính từ state.orders demo đã bị
   làm trống (0385) và hồ POS 8/9 (0415) chỉ có đơn đang giữ,
   không có claim/kết quả/COD trong ngày; SHIP5 nạp từ nhân sự
   đã gồm tài khoản Ahamove rồi bảng cộng thêm "Ahamove" nữa.
   Nay số thật từ sổ ship_order_history qua /vandon/overview
   (claim/kết quả/COD/phí theo ngày Asia/Bangkok) gộp với
   /ship-stats (kết quả POS theo stat_date, gồm đối tác Ahamove
   không qua app) bằng max từng chỉ số để không đếm trùng;
   đúng 5 ship nhà + 1 dòng Ahamove gộp. */
(function(){
  ["thungan","ketoan","ketoan-th"].forEach(function(d){try{if(typeof DEPTS!=="undefined"&&DEPTS[d]&&DEPTS[d].tabs&&!DEPTS[d].tabs.some(function(t){return t[0]==="van-don-giam-sat";}))DEPTS[d].tabs.push(["van-don-giam-sat","Giám sát ship","route"]);}catch(e){}});
  var SHIP_NHA=["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
  var NAMES=SHIP_NHA.concat(["Ahamove"]);
  var cache={},busy={},lastTry={},detailCache={},detailBusy={},shipIds={},statsKeys={};
  var histAt={};
  function bkkKey(offsetDays){
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var d=new Date(Date.UTC(Number(p.year),Number(p.month)-1,
      Number(p.day)+(offsetDays||0)));
    return d.toISOString().slice(0,10);
  }
  function bkkDateOf(v){
    if(!v)return"";
    var d=new Date(v); if(isNaN(d))return String(v).slice(0,10);
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(d).forEach(function(x){p[x.type]=x.value;});
    return p.year+"-"+p.month+"-"+p.day;
  }
  function rangeOf(period){
    var today=bkkKey(0);
    if(period==="yesterday"){var y=bkkKey(-1);return{from:y,to:y};}
    if(period==="week")return{from:bkkKey(-6),to:today};
    if(period==="month"){var mf=today.slice(0,8)+"01",w7=bkkKey(-6);return{from:mf>w7?mf:w7,to:today};}
    return{from:today,to:today};
  }
  function normName(s){
    return String(s||"").trim().replace(/\s+/g," ").toLowerCase();
  }
  function canon(name){
    var n=normName(name);
    for(var i=0;i<NAMES.length;i++)
      if(normName(NAMES[i])===n)return NAMES[i];
    if(/ahamove/.test(n))return "Ahamove";
    return "";
  }
  function zero(name){
    return{name:name,total:0,received:0,cancel:0,ret:0,partial:0,
      sent:0,cancelHold:0,holding:0,cod:0,fee:0,_claimed:0};
  }
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function mergeMax(row,src){
    ["received","cancel","ret","partial","sent","cancelHold",
     "holding","cod","fee"].forEach(function(k){
      row[k]=Math.max(row[k]||0,num(src[k]));
    });
  }
  function finish(rows){
    return NAMES.map(function(name){
      var r=rows[name]||zero(name);
      var outcomes=r.received+r.cancel+r.ret+r.partial+r.sent;
      r.total=Math.max(r._claimed||0,outcomes+r.cancelHold,
        r.holding);
      delete r._claimed;
      return r;
    });
  }
  function build(overview,stats,history,period){
    var rows={};
    NAMES.forEach(function(n){rows[n]=zero(n);});
    /* 1) Sổ app: claim hôm nay, kết quả, hủy giữ, đang giữ,
       COD thành công, phí book thực tế. */
    ((overview&&overview.shipsList)||[]).forEach(function(s){
      var n0=canon(s.name); if(n0&&s.id)shipIds[n0]=String(s.id);
    });
    ((overview&&overview.ships)||[]).forEach(function(s){
      var name=canon(s.shipName);
      if(name&&s.shipId)shipIds[name]=String(s.shipId);
      if(!name)return;
      var r=rows[name];
      r._claimed=Math.max(r._claimed,num(s.received));
      mergeMax(r,{received:s.success,cancel:s.cancelled,
        ret:s.returned,partial:s.partial,sent:s["pos-shipped"],
        cancelHold:s.unclaimed,holding:s.holding,
        cod:s.cod,fee:s.partnerFee});
    });
    /* 2) POS ship_stats: kết quả đã đồng bộ (kể cả xác nhận
       thẳng trên POS và đối tác Ahamove không qua app). */
    ((stats&&stats.rows)||[]).forEach(function(s){
      var name=canon(s.name);
      if(name&&s.key)statsKeys[name]=String(s.key);
      if(!name)return;
      mergeMax(rows[name],{received:s.success,cancel:s.cancel,
        ret:s.ret,partial:s.partial,cod:s.cod,fee:s.partnerFee});
    });
    ((stats&&stats.partners)||[]).forEach(function(s){
      var name=canon(s.name);
      if(name&&s.key)statsKeys[name]=String(s.key);
      if(!name)return;
      mergeMax(rows[name],{received:s.success,cancel:s.cancel,
        ret:s.ret,partial:s.partial,cod:s.cod,fee:s.partnerFee});
    });
    /* 3) Đang giữ từ hồ POS nếu sổ chưa kịp ghi — chỉ đơn nhận
       trong đúng kỳ đối soát, không lẫn đơn giữ ngày khác. */
    if(typeof state!=="undefined"){
      var held={},pr=rangeOf(period);
      (state.orders||[]).forEach(function(o){
        if(!o||!o.ship)return;
        if(["dong","cho","sent"].indexOf(o.stage)<0)return;
        var cd=bkkDateOf(o.claimedAt);
        if(!cd||cd<pr.from||cd>pr.to)return;
        var name=canon(o.ship);
        if(name)held[name]=(held[name]||0)+1;
      });
      NAMES.forEach(function(n){
        if(period==="today"){rows[n].holding=(held[n]||rows[n].holding||0);rows[n]._claimed=rows[n].received+rows[n].cancel+rows[n].ret+rows[n].partial+rows[n].sent+rows[n].holding;}
        else{rows[n].holding=Math.max(rows[n].holding,held[n]||0);rows[n]._claimed=Math.max(rows[n]._claimed,held[n]||0);}
      });
    }
    /* 24/12/2026 (June): 5 ô + bảng ĐVVC trang Vận đơn Admin
       chỉ tính đơn POS từ /ship-stats (đơn POS trạng thái cuối
       theo stat_date: thành công 3/16, hủy 6, hoàn 5, hoàn 1
       phần 15; COD/phí partner_fee chỉ cộng đơn thành công).
       Không cộng sổ app/overview vào 5 ô này. ĐVVC = đúng partner_name POS nguyên văn, tỉ trọng
       theo Tổng đơn POS. Một đường POS dùng chung đã có đệm
       phân loại phía máy chủ, không thêm lượt kéo. */
    var pos=null;
    if(stats&&Array.isArray(stats.posPartners)){
      /* 27/12/2026 (June chốt): ĐVVC + 5 ô dùng đúng
         partner_name POS nguyên văn từ stats.posPartners,
         cùng một tập đơn POS trạng thái cuối. Không bucket
         tự đặt, không cộng đang giữ, không merge ghi chú. */
      var carriers=stats.posPartners.map(function(x){
        var a={name:x.name||"",success:num(x.success),
          cancel:num(x.cancel),ret:num(x.ret),
          partial:num(x.partial),cod:num(x.cod),
          fee:x.partnerFee==null?0:num(x.partnerFee)};
        a.failed=a.cancel+a.ret+a.partial;
        a.total=a.success+a.failed;
        return a;
      }).filter(function(c){return c.total>0;});
      pos={total:0,success:0,cancel:0,ret:0,partial:0,
        failed:0,cod:0,fee:0,holding:0,carriers:carriers};
      carriers.forEach(function(c){
        pos.total+=c.total;pos.success+=c.success;
        pos.cancel+=c.cancel;pos.ret+=c.ret;
        pos.partial+=c.partial;pos.failed+=c.failed;
        pos.cod+=c.cod;pos.fee+=c.fee;
      });
      carriers.sort(function(a,b){return b.total-a.total;});
      carriers.forEach(function(c){
        c.pct=pos.total?c.total/pos.total*100:0;});
      pos.from=stats.from||"";pos.to=stats.to||"";
    }
    return{rows:finish(rows),pos:pos,
      history:(history&&history.rows)||[],
      at:Date.now(),period:period};
  }
  function load(period,force){
    period=period||"today";
    if(!window.vitotApiFetch)return Promise.resolve(null);
    if(busy[period])return busy[period];
    /* Realtime scope ship-monitor hoặc SSE hồ Ship đang nối:
       delta gọi load(period,true) đích danh nên poll nền giãn
       đệm 20s -> 60s (4 API/lượt). Đứt cả hai thì về 20s. */
    var monTtl=(typeof window.vitotRealtimeConnected==="function"
      &&window.vitotRealtimeConnected("ship"))?60000:20000;
    if(!force&&cache[period]
        &&Date.now()-cache[period].at<monTtl)
      return Promise.resolve(cache[period]);
    if(!force&&lastTry[period]
        &&Date.now()-lastTry[period]<5000)
      return Promise.resolve(cache[period]||null);
    lastTry[period]=Date.now();
    var r=rangeOf(period);
    var q="?from="+r.from+"&to="+r.to;
    /* v40: history+holding (2 API nặng) chỉ khi vào màn lần đầu
       của kỳ / đổi kỳ (cache kỳ chưa có) / force tay / đã cũ
       >5 phút. Lượt delta/TTL thường chỉ overview+stats, giữ
       history cũ trong cache để bảng không nhảy. */
    var needHist=!!force||!cache[period]
      ||Date.now()-(histAt[period]||0)>5*60*1000;
    if(window.vitotLoadShipPool89)window.vitotLoadShipPool89(false);
    busy[period]=Promise.all([
      window.vitotApiFetch("/api/legacy/vandon/overview"+q)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/ship-stats"+q)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/ship-pos-note-stats"+q)
        .catch(function(){return null;}),
      needHist?window.vitotApiFetch("/api/legacy/ship-history"+q
        +"&pageSize=100&page=1")
        .catch(function(){return null;}):Promise.resolve(null),
      /* v2.201226.8: chi tiết Đang giữ lấy riêng status=holding,
         không bị 100 dòng lịch sử trang 1 đẩy mất. */
      needHist?window.vitotApiFetch("/api/legacy/ship-history"+q
        +"&status=holding&pageSize=100&page=1")
        .catch(function(){return null;}):Promise.resolve(null)
    ]).then(function(all){
      var prev=cache[period];
      /* v2.201226.27: một nguồn lỗi không dựng lại bảng toàn 0.
         Giữ đúng nguồn cũ của kỳ này, chỉ thay nguồn vừa về. */
      if(prev&&!all[0]&&!all[1]&&!all[2]&&!all[3]&&!all[4])return prev;
      var prevSrc=(prev&&prev._src)||[];
      var overview=all[0]||prevSrc[0]||null;
      var stats=all[1]||prevSrc[1]||null;
      var noteStats=all[2];var histRows=((all[3]&&all[3].rows)||[]).slice();
      var seenHist={};
      histRows.forEach(function(o){
        seenHist[String(o.id||o.orderId+"|"+o.shipName)]=1;});
      ((all[4]&&all[4].rows)||[]).forEach(function(o){
        var k=String(o.id||o.orderId+"|"+o.shipName);
        if(!seenHist[k]){seenHist[k]=1;histRows.push(o);}
      });
      if((!all[3]||!all[4])&&prev&&Array.isArray(prev.history)){
        prev.history.forEach(function(o){
          var k=String(o.id||o.orderId+"|"+o.shipName);
          if(!seenHist[k]){seenHist[k]=1;histRows.push(o);}
        });
      }
      if(noteStats&&(noteStats.rows||noteStats.partners)){stats=stats||{rows:[],partners:[]};
        var seenS={};(stats.rows||[]).forEach(function(x){seenS[x.name]=x;});
        (noteStats.rows||[]).forEach(function(x){var y=seenS[x.name];if(!y){stats.rows.push(x);}else{["success","cancel","ret","partial","cod","partnerFee"].forEach(function(k){y[k]=Math.max(Number(y[k])||0,Number(x[k])||0);});}});
        /* ĐVVC không merge partners từ ghi chú: tránh trùng
           SHIP VITOT/SHIP NỘI THÀNH, chỉ posPartners POS. */}
      var data=build(overview,stats,{rows:histRows},period);
      if(noteStats&&noteStats.rows){var hm={};noteStats.rows.forEach(function(x){hm[x.name]=Number(x.holding)||0;});
        data.rows.forEach(function(r){if(hm[r.name]){r.holding=Math.max(r.holding,hm[r.name]);r.total=r.received+r.cancel+r.ret+r.partial+r.sent+r.holding;}});}
      data.noteOrders=(noteStats&&Array.isArray(noteStats.orders))?noteStats.orders:((prev&&prev.noteOrders)||[]);
      data._src=[overview,stats];
      if(force)Object.keys(detailCache).forEach(function(k){
        if(k.indexOf(period+"|")===0)delete detailCache[k];});
      if(all[3])histAt[period]=Date.now();
      cache[period]=data;
      window.__vtShipMonDiag={period:period,from:r.from,to:r.to,
        overview:!!all[0],stats:!!all[1],history:!!all[3],
        rows:data.rows.map(function(x){
          return[x.name,x.total,x.received,x.holding,x.cod];}),
        at:data.at};
      if(!prev||JSON.stringify(prev.rows)!==JSON.stringify(data.rows)
          ||JSON.stringify(prev.pos||null)!==JSON.stringify(data.pos||null)){
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
        else if(typeof render==="function")render();
      }
      return data;
    }).then(function(data){
      busy[period]=null;return data;
    },function(){busy[period]=null;return null;});
    return busy[period];
  }
  function currentPeriod(){
    return (typeof state!=="undefined"&&state.shipMon
      &&state.shipMon.period)||"today";
  }
  function rowsFor(period){
    var data=cache[period];
    if(data)return data.rows;
    load(period);
    /* Chưa nạp xong: giữ khung 5 ship + Ahamove, không trùng,
       số 0 tạm thời thay vì số demo đã làm trống. */
    return finish({});
  }
  if(typeof shipMonTodayRows==="function"){
    shipMonTodayRows=function(){return rowsFor("today");};
    window.shipMonTodayRows=shipMonTodayRows;
  }
  if(typeof shipMonRow==="function"){
    shipMonRow=function(name){
      var c=canon(name)||name;
      return rowsFor(currentPeriod()).filter(function(r){
        return r.name===c;})[0]||null;
    };
    window.shipMonRow=shipMonRow;
  }
  if(typeof shipMonVisible==="function"){
    shipMonVisible=function(){
      var period=currentPeriod();
      load(period);
      var q=String(state.shipMon.query||"").trim().toLowerCase();
      var qDigits=q.replace(/[^0-9]/g,"");
      var hist=(cache[period]&&cache[period].history)||[];
      /* v2.201226.75 (June 21/12/2026): bảng Theo từng ship chỉ
         hiện ship có đơn trong kỳ. Dòng tổng 0 (vd Hoàng,
         Ahamove hôm nay) ẩn đi cho gọn. Chỉ ẩn sau khi dữ liệu
         kỳ đó đã nạp xong: khung 0 tạm lúc chờ nạp nền vẫn giữ
         để màn không nháy trống rồi hiện lại. Dòng tổng 0 nhưng
         còn COD/phí (lệch dữ liệu) vẫn hiện để không giấu tiền
         khỏi tổng bảng/xuất Excel. */
      var loaded=!!cache[period];
      return rowsFor(period).filter(function(r){
        if(loaded&&!num(r.total)&&!num(r.cod)&&!num(r.fee))
          return false;
        if(state.shipMon.ship!=="all"
            &&canon(state.shipMon.ship)!==r.name
            &&state.shipMon.ship!==r.name)return false;
        if(!q)return true;
        if(r.name.toLowerCase().indexOf(q)>=0)return true;
        /* v81 cùng nguồn state.orders: đơn đang giữ/chưa gán khớp
           mã không bị lịch sử claimed làm mất khỏi Giám sát. */
        if(typeof dispatchSearchOrders==="function"
            &&dispatchSearchOrders(q).some(function(o){
              return canon(o.ship)===r.name;}))return true;
        return hist.some(function(o){
          return canon(o.shipName)===r.name&&(
            String(o.orderId).indexOf(q.replace(/^#/,""))>=0
            ||String(o.customer||"").toLowerCase().indexOf(q)>=0
            ||String(o.address||"").toLowerCase().indexOf(q)>=0
            ||(qDigits&&String(o.phone||"")
              .replace(/[^0-9]/g,"").indexOf(qDigits)>=0));
        });
      });
    };
    window.shipMonVisible=shipMonVisible;
  }
  function outcomeOf(o){
    /* v2.201226.8: tin trạng thái máy chủ suy ra (status) trước
       snapshot posStatus cũ — dòng đang giữ mà pos_status chụp
       cũ là 2/3 từng bị xếp sang cột khác, chi tiết Đang giữ trống. */
    if(o.status==="holding")return"holding";
    if(o.status==="unclaimed")return"cancelHold";
    if(o.status==="pos-shipped")return"sent";
    if(o.status==="pending-vandon"||o.status==="vandon-confirmed"
        ||o.status==="pos-received")return"received";
    if(o.unclaimedAt)return"cancelHold";
    var ps=o.posStatus==null?null:Number(o.posStatus);
    if(ps===5)return"ret";
    if(ps===6||ps===7)return"cancel";
    if(ps===15)return"partial";
    if(ps===3||ps===16)return"received";
    if(ps===2&&o.endedAt)return"sent";
    return"holding";
  }
  function detailOf(o,name){
    var oc=outcomeOf(o);
    var labels={received:"Đã nhận",cancel:"Hủy",ret:"Hoàn",
      partial:"Hoàn 1 phần",sent:"Đã gửi hàng",
      cancelHold:"Hủy giữ",holding:"Đang giữ"};
    return{code:String(o.orderId),shopId:Number(o.shopId)||0,
      holding:oc==="holding",cust:o.customer||"",
      phone:o.phone||"",addr:o.address||"",items:[],
      note:"",result:labels[oc]||o.statusLabel||"",
      cod:oc==="received"?num(o.cod):num(o.cod),
      fee:num(o.partnerFee),
      feeText:o.partnerFee==null?"Chưa phát sinh"
        :(typeof fmtMoney==="function"
          ?fmtMoney(num(o.partnerFee)):String(o.partnerFee)),
      owner:name,assignedBy:o.assignedByName||o.assigned_by_name||o.assignedBy||"",packedBy:"",
      claimMethod:o.claimMethod||"",claimedAt:o.claimedAt||"",pickedAt:o.pickedAt||"",
      confirmedAt:o.shipConfirmedAt||"",unclaimedAt:o.unclaimedAt||"",endedAt:o.endedAt||"",
      posStatusName:o.posStatusName||"",statusLabel:o.statusLabel||"",
      claimGeo:o.claimGeo||null,confirmGeo:o.confirmGeo||null,endGeo:o.endGeo||null,
      geoDistM:o.geoDistM==null?null:num(o.geoDistM),
      sale:o.saleCreatorName||o.saleName||""};
  }
  var DETAIL_METRIC={total:"today",received:"success",
    cancel:"cancelled",ret:"returned",partial:"partial",
    sent:"pos-shipped",cancelHold:"unclaimed",holding:"holding",
    cod:"cod",fee:"fee"};
  var STATS_KIND={total:"all",received:"success",cod:"success",
    fee:"all",cancel:"cancel",ret:"return",partial:"partial"};
  function poolDetails(name,key,period){
    if(key!=="holding"&&key!=="total"&&key!=="sent")return[];
    return (typeof state!=="undefined"?(state.orders||[]):[])
      .filter(function(o){
        if(!o||canon(o.ship)!==name
          ||["dong","cho","sent"].indexOf(o.stage)<0)return false;
        if(key==="sent"&&o.stage!=="sent")return false;
        var r=rangeOf(period||currentPeriod()),cd=bkkDateOf(o.claimedAt);
        return !!cd&&cd>=r.from&&cd<=r.to;
      })
      .map(function(o){return{code:String(o.code),
        shopId:Number(o.shopId)||0,holding:true,cust:o.cust||"",
        phone:o.phone||"",addr:o.addr||"",items:o.items||[],
        note:o.note||"",result:key==="sent"?"Đã gửi hàng":"Đang giữ",claimedAt:o.claimedAt||"",
        posStatusName:o.posStatusName||o.status||"",cod:num(o.cod),
        fee:num(o.fee),feeText:o.fee==null?"Chưa phát sinh"
          :(typeof fmtMoney==="function"?fmtMoney(num(o.fee))
            :String(o.fee)),owner:name,assignedBy:o.assigned_by_name||o.assignedBy||"",packedBy:"",
        sale:o.sale||""};});
  }
  /* 27/12/2026 (June): tổng từng Ship lấy từ ghi chú POS
     (noteStats.rows) nhưng chi tiết trước đây bỏ noteStats.orders
     nên Sơn tổng 16 mà panel 0 đơn. Nay chi tiết mọi ô dùng
     đúng các đơn ghi chú POS đó: mã/khách/SĐT/địa chỉ/COD/phí/giờ. */
  function noteDetails(name,key,period){
    var list=((cache[period]&&cache[period].noteOrders)||[])
      .filter(function(o){return canon(o.shipName)===name;});
    var st=function(o){return Number(o.status);};
    if(key==="total")list=list.filter(function(o){
      return o.resultKey!=="cancelHold";});
    if(key==="received"||key==="cod"||key==="fee")
      list=list.filter(function(o){return st(o)===3||st(o)===16;});
    else if(key==="cancel")list=list.filter(function(o){return st(o)===6;});
    else if(key==="ret")list=list.filter(function(o){return st(o)===5;});
    else if(key==="partial")list=list.filter(function(o){return st(o)===15;});
    else if(key==="sent")list=list.filter(function(o){return st(o)===2;});
    else if(key==="holding")list=list.filter(function(o){
      return [8,9,2].indexOf(st(o))>=0&&o.resultKey!=="cancelHold";});
    else if(key==="cancelHold")list=list.filter(function(o){
      return o.resultKey==="cancelHold";});
    var labels={received:"Đã nhận",cancel:"Hủy",ret:"Hoàn",
      partial:"Hoàn 1 phần",sent:"Đã gửi hàng",
      cancelHold:"Hủy giữ",holding:"Đang giữ",cod:"Đã nhận",
      fee:"Đã nhận"};
    return list.map(function(o){
      var result=labels[key]||o.statusLabel||"";
      if(key==="total"){
        result=st(o)===3||st(o)===16?"Đã nhận":st(o)===6?"Hủy"
          :st(o)===5?"Hoàn":st(o)===15?"Hoàn 1 phần"
          :o.resultKey==="cancelHold"?"Hủy giữ"
          :st(o)===2?"Đã gửi hàng":"Đang giữ";
      }
      return{code:String(o.orderId),shopId:0,
        holding:[8,9,2].indexOf(st(o))>=0&&o.resultKey!=="cancelHold",
        cust:o.customer||"",phone:o.phone||"",addr:o.address||"",
        items:o.items||[],note:"",result:result,
        cod:num(o.cod),fee:num(o.partnerFee),
        feeText:typeof fmtMoney==="function"
          ?fmtMoney(num(o.partnerFee)):String(o.partnerFee||0),
        owner:name,assignedBy:o.assignedBy||"",packedBy:"",
        total:num(o.totalPrice),partnerName:o.partnerName||"",
        sourceName:o.sourceName||"",
        claimMethod:o.receiveMethod||"",claimedAt:o.resultAt||"",
        confirmedAt:(st(o)===3||st(o)===16)?(o.resultAt||""):"",
        unclaimedAt:o.resultKey==="cancelHold"?(o.resultAt||""):"",
        endedAt:"",posStatusName:o.statusLabel||"",
        statusLabel:o.statusLabel||"",sale:""};
    });
  }
  function fallbackDetails(name,key,period){
    var hist=((cache[period]&&cache[period].history)||[])
      .filter(function(o){return canon(o.shipName)===name;});
    var r=rangeOf(period),inR=function(d){
      return !!d&&d>=r.from&&d<=r.to;};
    var list;
    if(key==="holding")list=hist.filter(function(o){
      return outcomeOf(o)==="holding"&&inR(o.claimedDate);});
    else if(key==="total")list=hist.filter(function(o){
      return inR(o.claimedDate)||inR(o.shipConfirmedDate)
        ||inR(o.endedDate)||inR(o.unclaimedDate);});
    else if(key==="fee")list=hist;
    else if(key==="cod")list=hist.filter(function(o){
      return outcomeOf(o)==="received";});
    else list=hist.filter(function(o){return outcomeOf(o)===key;});
    return mergeDetails(noteDetails(name,key,period),
      list.map(function(o){return detailOf(o,name);}),
      poolDetails(name,key,period));
  }
  function mergeDetails(){
    var seen={},out=[];
    Array.prototype.forEach.call(arguments,function(list){
      (list||[]).forEach(function(o){
        var k=String(o.owner||"")+"|"+String(o.code);
        if(seen[k]){
          var old=out[seen[k]-1];
          ["cust","phone","addr","sale","note","assignedBy","claimMethod","claimedAt","pickedAt","confirmedAt","unclaimedAt","endedAt","posStatusName","statusLabel","partnerName","sourceName","claimGeo","confirmGeo","endGeo"].forEach(function(f){
            if(!old[f]&&o[f])old[f]=o[f];});
          if((!old.total)&&o.total)old.total=o.total;
          if((!old.cod)&&o.cod)old.cod=o.cod;
          if((!old.fee)&&o.fee){old.fee=o.fee;old.feeText=o.feeText;}
          if(old.geoDistM==null&&o.geoDistM!=null)old.geoDistM=o.geoDistM;
          return;
        }
        seen[k]=out.length+1;out.push(o);
      });
    });
    return out;
  }
  function fetchDetailPages(period,name,key){
    var r=rangeOf(period),metric=DETAIL_METRIC[key]||"today";
    var base="/api/legacy/vandon/detail?from="+r.from+"&to="+r.to
      +"&metric="+metric+"&pageSize=100"
      +(shipIds[name]?"&shipId="+encodeURIComponent(shipIds[name]):"");
    function page(n,acc){
      return window.vitotApiFetch(base+"&page="+n)
        .catch(function(){return null;})
        .then(function(d){
          if(!d||!d.rows)return acc;
          acc=acc.concat(d.rows);
          if(n<(d.totalPages||1)&&n<20)return page(n+1,acc);
          return acc;
        });
    }
    return page(1,[]).then(function(rows){
      return rows.filter(function(o){
        return canon(o.shipName)===name;})
        .map(function(o){
          var d=detailOf(o,name);
          if(o.outcomeLabel)d.result=o.outcomeLabel;
          if(key==="holding")d.result="Đang giữ";
          return d;
        });
    });
  }
  function fetchStatsDetails(period,name,key){
    var kind=STATS_KIND[key];
    if(!kind||!statsKeys[name])return Promise.resolve([]);
    var r=rangeOf(period);
    return window.vitotApiFetch("/api/legacy/ship-stats/orders?from="
      +r.from+"&to="+r.to+"&bucket="
      +encodeURIComponent(statsKeys[name])+"&kind="+kind)
      .catch(function(){return null;})
      .then(function(d){
        return ((d&&d.orders)||[]).map(function(o){
          var labels={3:"Đã nhận",16:"Đã nhận",6:"Hủy",5:"Hoàn",
            15:"Hoàn 1 phần"};
          return{code:String(o.id),cust:"",phone:"",addr:"",
            items:[],note:"",result:labels[Number(o.status)]
              ||o.statusLabel||"",cod:num(o.cod),
            fee:num(o.partnerFee),
            feeText:typeof fmtMoney==="function"
              ?fmtMoney(num(o.partnerFee)):String(o.partnerFee||0),
            owner:name,assignedBy:o.assigned_by_name||o.assignedBy||"",packedBy:"",sale:""};
        });
      });
  }
  function loadDetail(period,name,key){
    var ck=period+"|"+name+"|"+key;
    if(detailBusy[ck])return detailBusy[ck];
    if(detailCache[ck]&&Date.now()-detailCache[ck].at<20000)
      return Promise.resolve(detailCache[ck]);
    if(!window.vitotApiFetch)return Promise.resolve(null);
    /* Số đếm đã nạp trước mới có shipId/bucket; chưa có thì nạp
       bảng trước rồi mới hỏi chi tiết, tránh lọc sai người. */
    var ready=cache[period]?Promise.resolve(cache[period])
      :load(period);
    detailBusy[ck]=ready.then(function(){
      return Promise.all([
        name==="Ahamove"?Promise.resolve([])
          :fetchDetailPages(period,name,key),
        fetchStatsDetails(period,name,key)
      ]);
    }).then(function(all){
      var orders=mergeDetails(noteDetails(name,key,period),
        all[0],all[1],poolDetails(name,key,period),
        fallbackDetails(name,key,period));
      /* fee: chỉ đơn cấu thành phí; stats all gồm cả hủy phí 0,
         loại hủy/hủy giữ khỏi chi tiết phí như backend. */
      if(key==="fee")orders=orders.filter(function(o){
        return o.result!=="Hủy"&&o.result!=="Hủy giữ";});
      detailCache[ck]={orders:orders,at:Date.now()};
      detailBusy[ck]=null;
      if(typeof state!=="undefined"&&state.shipMonDetail
          &&canon(state.shipMonDetail.name)===name
          &&state.shipMonDetail.key===key
          &&typeof renderPreservingScroll==="function")
        renderPreservingScroll();
      return detailCache[ck];
    },function(){detailBusy[ck]=null;return null;});
    return detailBusy[ck];
  }
  if(typeof shipMonOrderDetails==="function"){
    shipMonOrderDetails=function(name,key){
      var period=currentPeriod();
      var cname=canon(name)||name;
      var row=rowsFor(period).filter(function(r){
        return r.name===cname;})[0]||null;
      loadDetail(period,cname,key);
      var ck=period+"|"+cname+"|"+key;
      var orders=detailCache[ck]?detailCache[ck].orders
        :fallbackDetails(cname,key,period);
      return{orders:orders,
        totalCount:orders.length,row:row};
    };
    window.shipMonOrderDetails=shipMonOrderDetails;
  }
  /* Panel chi tiết: số đơn = đúng danh sách hiện, không chú thích,
     không vị trí giả. */
  if(typeof shipDetailOrders==="function"){
    shipDetailOrders=function(name,key){
      return shipMonOrderDetails(name,key);
    };
    window.shipDetailOrders=shipDetailOrders;
  }
  if(typeof shipDetailPanelHTML==="function"){
    shipDetailPanelHTML=function(){
      var d=state.shipMonDetail;
      if(!d)return"";
      var col=SHIP_MON_COLS.filter(function(c){
        return c[0]===d.key;})[0];
      var label=col?col[1]:d.key;
      var names=d.name==="Tất cả ship"?NAMES.slice():[d.name];
      var orders=[];
      names.forEach(function(n){
        shipMonOrderDetails(n,d.key).orders.forEach(function(o){
          o.owner=o.owner||n;orders.push(o);});
      });
      function hm(v){if(!v)return"";var d=new Date(v);if(isNaN(d))return"";return d.toLocaleString("vi-VN",{timeZone:"Asia/Bangkok",hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit"});}
      function geoLink(label,g){if(!g||g.lat==null||g.lng==null)return label+': —';return '<a class="map-link" target="_blank" rel="noopener" href="https://www.google.com/maps?q='+encodeURIComponent(g.lat+","+g.lng)+'">'+label+'</a>'+(g.at?' <span class="dt-sub">'+esc(hm(g.at))+'</span>':"");}
      window.__vtShipDetailOrders=orders;
      var rows=orders.map(function(o,idx){
        return '<tr tabindex="0" role="button" data-vt-ship-order="'+idx
          +'" aria-label="Xem chi tiết đơn '+esc(o.code)+'" data-search="'+esc(o.code+" "+o.cust+" "
          +o.phone+" "+o.addr+" "+o.owner)+'">'
          +dtCell("Đơn",'<b>'+esc(o.code)+'</b>'
            +'<span class="dt-sub">'+esc(o.owner)+'</span>',"dt-left")
          +dtCell("Khách",esc(o.cust||"—")
            +(o.phone?'<span class="dt-sub"><a class="map-link" href="tel:'
              +esc(String(o.phone).replace(/[^0-9+]/g,""))+'">'
              +esc(o.phone)+'</a></span>':""),"dt-left dt-wrap")
          +dtCell("Địa chỉ",esc(o.addr||"—"),"dt-left dt-wrap")
          +dtCell("Người gán",o.assignedBy?esc(o.assignedBy)+'<span class="dt-sub">Vận đơn gán</span>':'Ship tự giữ/quét',"dt-left dt-wrap")
          +dtCell("Trạng thái",esc(o.posStatusName||o.statusLabel||o.result||"—")
            +'<span class="dt-sub">'+esc([o.claimedAt?"Nhận "+hm(o.claimedAt):"",o.confirmedAt?"Xác nhận "+hm(o.confirmedAt):"",o.unclaimedAt?"Hủy giữ "+hm(o.unclaimedAt):"",o.endedAt?"Kết thúc "+hm(o.endedAt):""].filter(Boolean).join(" · "))+'</span>',"dt-left dt-wrap")
          +dtCell("Vị trí",geoLink("Nhận",o.claimGeo)+' → '+geoLink(o.result==="Đã nhận"?"Giao":"Kết quả",o.confirmGeo||o.endGeo)
            +(o.geoDistM!=null?'<span class="dt-sub">'+esc(o.geoDistM>=1000?(o.geoDistM/1000).toFixed(1)+" km":o.geoDistM+" m")+' đường thẳng</span>':""),"dt-left dt-wrap")
          +dtCell("Kết quả",pill(o.result,resultTone(o.result))
            +((o.holding||o.result==="Đang giữ")
              &&SHIP_NHA.indexOf(o.owner)>=0
              ?'<div style="margin-top:6px"><button type="button" '
                +'class="btn tinted sm" style="border-radius:10px" '
                +'data-vt-admin-unclaim="1" data-code="'+esc(o.code)
                +'" data-shop="'+esc(o.shopId||0)+'" data-ship="'
                +esc(o.owner)+'"><span class="btn-label">Hủy giữ'
                +'</span></button></div>':""),
            "dt-center")
          +dtCell("COD",esc(fmtMoney(o.cod||0)),"dt-num")
          +dtCell("Phí book",esc(o.feeText||fmtMoney(o.fee||0)),
            "dt-num")+'</tr>';
      }).join("");
      var cols=[["Đơn","dt-left"],["Khách","dt-left"],
        ["Địa chỉ","dt-left"],["Người gán","dt-left"],
        ["Trạng thái","dt-left"],["Vị trí","dt-left"],
        ["Kết quả","dt-center"],["COD"],["Phí book"]];
      return '<div class="panel detail-below" id="shipDetailPanel">'
        +'<div class="panel-head"><span class="chip blue">'
        +ic("route")+'</span><h3>'+esc(d.name)+" — "+esc(label)
        +'</h3>'+pill(orders.length+" đơn","green")
        +'<button type="button" class="btn gray sm" '
        +'data-act="ship-mon-close"><span class="btn-label">'
        +'Thu gọn</span></button></div>'
        +(orders.length
          ?dtPagedWrap(dtTable("Chi tiết đơn "+d.name+" "+label,
              cols,rows),"")
          :'<div class="empty short"><b>Chưa có đơn nào</b></div>')
        +'</div>';
    };
    window.shipDetailPanelHTML=shipDetailPanelHTML;
  }
  function openShipOrderModal(o){
    if(!o||typeof openDetail!=="function")return;
    function hm(v){if(!v)return"";var d=new Date(v);if(isNaN(d))return String(v);return d.toLocaleString("vi-VN",{timeZone:"Asia/Bangkok",hour:"2-digit",minute:"2-digit",day:"2-digit",month:"2-digit",year:"numeric"});}
    var items=(o.items||[]).map(function(it){
      return (it.name||"Sản phẩm")+" x"+(it.qty==null?"":it.qty);}).join(", ");
    var when=o.confirmedAt||o.endedAt||o.unclaimedAt||o.claimedAt||"";
    var receive=o.assignedBy?("Vận đơn gán · "+o.assignedBy)
      :(o.claimMethod||"Tự giữ / quét QR");
    openDetail(o.code
      +"|Khách:"+(o.cust||"—")+(o.phone?" · "+o.phone:"")
      +"|Địa chỉ:"+(o.addr||"—")
      +(items?"|Sản phẩm:"+items:"")
      +(o.total?"|Tổng tiền đơn:"+fmtMoney(o.total):"")
      +"|Trạng thái POS:"+(o.posStatusName||o.statusLabel||o.result||"—")
      +"|Đơn vị giao:"+(o.partnerName||"SHIP VITOT")
      +(o.sourceName?"|Nguồn đơn:"+o.sourceName:"")
      +"|Ship:"+(o.owner||"—")
      +"|Hình thức nhận:"+receive
      +(when?"|Giờ giao:"+hm(when):"")
      +"|Kết quả:"+(o.result||"—")
      +"|COD đã thu:"+fmtMoney(o.cod||0)
      +"|Phí ship:"+(o.feeText||fmtMoney(o.fee||0)));
  }
  if(!window.__vtShipOrderModalBound){
    window.__vtShipOrderModalBound=true;
    document.addEventListener("click",function(e){
      var row=e.target.closest?e.target.closest("[data-vt-ship-order]"):null;
      if(!row||e.target.closest("button,a"))return;
      var orders=window.__vtShipDetailOrders||[];
      openShipOrderModal(orders[Number(row.getAttribute("data-vt-ship-order"))]);
    });
    document.addEventListener("keydown",function(e){
      if(e.key!=="Enter"&&e.key!==" ")return;
      var row=e.target.closest?e.target.closest("[data-vt-ship-order]"):null;
      if(!row)return;
      e.preventDefault();
      var orders=window.__vtShipDetailOrders||[];
      openShipOrderModal(orders[Number(row.getAttribute("data-vt-ship-order"))]);
    });
  }
  /* Mở màn giám sát là nạp số thật; đang mở thì làm tươi
     20 giây/lần, đổi kỳ nạp đúng kỳ đó. */
  setInterval(function(){
    if(typeof state==="undefined")return;
    if(document.hidden)return; /* tab ẩn không kéo 4 API giám sát */
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
    if(!document.body.classList.contains("authed"))return;
    if(["giam-sat-ship","van-don-giam-sat",
        "vh-van-don","vh-ship"]
        .indexOf(state.screen)<0)return;
    load(currentPeriod());
  },5000); /* đệm số liệu 20 giây, tick 1 giây chỉ tốn pin */
  /* v23 panel đo lag Ship trong màn Giám sát sẵn có. */
  var lagLastAt=0;
  function mountLag(){
    var u=window.VITOT_AUTH_USER||{};if(u.dept==="vandon")return;
    if(["giam-sat-ship","van-don-giam-sat"].indexOf(state.screen)<0)return;
    if(Date.now()-lagLastAt<5*60*1000)return; /* v40 lag giãn 5 phút */
    var host=document.getElementById("content")||document.querySelector("main");
    if(!host||!window.vitotApiFetch)return;
    lagLastAt=Date.now();
    window.vitotApiFetch("/api/legacy/vandon/ship-lag").then(function(j){
      var lag=(j&&j.lag)||{};
      var labels={pool:"Mở hồ",claim:"Giữ",unclaim:"Hủy giữ",
        confirm:"Đã nhận",outcome:"Hủy/Hoàn",scan:"Quét"};
      var rows=Object.keys(labels).filter(function(k){return lag[k];})
        .map(function(k){
          var x=lag[k];
          return '<div class="row"><div class="r-main"><b>'+labels[k]
            +'</b><div class="c-sub">Trung vị '+(x.medianMs==null?"—":x.medianMs+"ms")
            +' · gần nhất '+(x.lastMs==null?"—":x.lastMs+"ms")
            +' · '+x.count+' mẫu'+(x.failCount?' · lỗi '+x.failCount:"")
            +'</div></div></div>';
        }).join("");
      var box=document.getElementById("vtShipLag23");
      if(!box){
        box=document.createElement("section");
        box.id="vtShipLag23";box.className="card";
        box.setAttribute("data-vt-preserve","1");
        box.style.cssText="margin:12px 0;padding:12px";
        host.appendChild(box);
      }
      box.innerHTML='<h3 style="margin:0 0 8px">Độ trễ Ship</h3>'
        +(rows||'<div class="c-sub">Chưa có mẫu độ trễ.</div>')
        +'<div class="row-actions" style="margin-top:8px">'
        +'<button type="button" class="btn tinted sm" id="vtCheck5Ships24">'
        +'<span class="btn-label">Kiểm tra 5 Ship</span></button></div>';
      var cb=document.getElementById("vtCheck5Ships24");
      if(cb)cb.addEventListener("click",function(){
        if(window.vitotCheckShipPosKeys)window.vitotCheckShipPosKeys();
        else if(typeof toast==="function")toast("err","Chưa tải được kiểm tra Key Ship, thử lại.");});
    }).catch(function(){});
  }
  setInterval(function(){
    if(document.hidden)return;
    if(window.vitotInOperatingWindow&&!window.vitotInOperatingWindow())return;
    mountLag();
  },5000);
  /* v28 (June 22/12/2026): Admin hủy giữ hộ ngay trong Giám sát
     Ship, ở nguyên giao diện Admin. Hộp xác nhận nêu mã đơn + tên
     Ship; một thao tác một lệnh khóa bấm đúp; máy chủ ghi đè Đã
     hủy giữ + giờ bằng key riêng của Ship đang giữ, đọc lại kiểm
     chứng mới nhả claim. Lỗi hiện rõ nguyên nhân, claim giữ nguyên. */
  var adminUnclaimLocks={};
  function adminUnclaim(code,shopId,shipName,btn){
    var id=Number(String(code||"").replace(/\D/g,""));
    if(!id||adminUnclaimLocks[id])return;
    if(typeof openModal!=="function"){
      if(typeof toast==="function")
        toast("err","Chưa mở được hộp xác nhận, thử lại.");
      return;
    }
    openModal("Hủy giữ đơn "+id+" cho Ship "+shipName+"?",
      "Đơn 8/9 quay hồ chung, đơn Đã gửi hàng rời Đơn của tôi của "
      +"Ship. Ghi chú POS ghi đè Đã hủy giữ kèm giờ bằng key riêng "
      +"của Ship "+shipName+".",
      '<div class="d-row"><span>Mã đơn</span><b>'+id+'</b></div>'
      +'<div class="d-row"><span>Ship đang giữ</span><b>'
      +esc(shipName)+'</b></div>',
      "Hủy giữ",function(){
        if(adminUnclaimLocks[id])return;
        var okBtn=document.getElementById("modalOk");
        if(okBtn){okBtn.disabled=true;
          var lb=okBtn.querySelector(".btn-label");
          if(lb)lb.textContent="Đang hủy giữ…";}
        if(btn)btn.disabled=true;
        var job=window.vitotApiFetch(
          "/api/legacy/ship-pos/unclaim",
          {orderId:id,shopId:Number(shopId)||0})
        .then(function(j){
          if(typeof closeModal==="function")closeModal();
          if(typeof toast==="function")toast("ok",
            "Đã hủy giữ đơn "+id+" cho Ship "+shipName
            +(j&&Number(j.posStatus)===2
              ?" — đơn đã rời Đơn của tôi."
              :" — đơn đã quay hồ chung."));
          Object.keys(detailCache).forEach(function(k){
            delete detailCache[k];});
          return load(currentPeriod(),true);
        })
        .catch(function(e){
          if(typeof closeModal==="function")closeModal();
          if(typeof toast==="function")toast("err",
            (e&&e.message)||("Chưa hủy giữ được đơn "+id
              +" cho Ship "+shipName+", thử lại."));
          return null;
        })
        .then(function(r){
          delete adminUnclaimLocks[id];
          if(btn)btn.disabled=false;
          if(okBtn)okBtn.disabled=false;
          if(typeof renderPreservingScroll==="function")
            renderPreservingScroll();
          return r;
        });
        adminUnclaimLocks[id]=job;
        return job;
      });
  }
  window.vitotAdminUnclaimShip28=adminUnclaim;
  document.addEventListener("click",function(e){
    var b=e.target&&e.target.closest
      ?e.target.closest("[data-vt-admin-unclaim]"):null;
    if(!b)return;
    e.preventDefault();e.stopPropagation();
    adminUnclaim(b.getAttribute("data-code"),
      b.getAttribute("data-shop"),b.getAttribute("data-ship"),b);
  },true);
  window.vitotLoadShipMonitor97=load;
  window.vitotShipMonitorRows97=rowsFor;
  window.vitotShipMonPos97=function(period){
    period=period||currentPeriod();load(period);
    return (cache[period]&&cache[period].pos)||null;
  };
})();
