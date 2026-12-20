"use strict";
/* v97 (June 20/12/2026): Giám sát Ship hôm nay toàn 0 + trùng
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
  var SHIP_NHA=["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
  var NAMES=SHIP_NHA.concat(["Ahamove"]);
  var cache={},busy={},lastTry={};
  function bkkKey(offsetDays){
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var d=new Date(Date.UTC(Number(p.year),Number(p.month)-1,
      Number(p.day)+(offsetDays||0)));
    return d.toISOString().slice(0,10);
  }
  function rangeOf(period){
    var today=bkkKey(0);
    if(period==="yesterday"){var y=bkkKey(-1);return{from:y,to:y};}
    if(period==="week")return{from:bkkKey(-6),to:today};
    if(period==="month")return{from:today.slice(0,8)+"01",to:today};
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
    ((overview&&overview.ships)||[]).forEach(function(s){
      var name=canon(s.shipName);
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
      if(!name)return;
      mergeMax(rows[name],{received:s.success,cancel:s.cancel,
        ret:s.ret,partial:s.partial,cod:s.cod,fee:s.partnerFee});
    });
    ((stats&&stats.partners)||[]).forEach(function(s){
      var name=canon(s.name);
      if(!name)return;
      mergeMax(rows[name],{received:s.success,cancel:s.cancel,
        ret:s.ret,partial:s.partial,cod:s.cod,fee:s.partnerFee});
    });
    /* 3) Đang giữ hiện tại từ hồ POS đã nạp (0415) nếu sổ
       chưa kịp ghi — chỉ kỳ hôm nay. */
    if(period==="today"&&typeof state!=="undefined"){
      var held={};
      (state.orders||[]).forEach(function(o){
        if(!o||!o.ship)return;
        if(["dong","cho","sent"].indexOf(o.stage)<0)return;
        var name=canon(o.ship);
        if(name)held[name]=(held[name]||0)+1;
      });
      NAMES.forEach(function(n){
        rows[n].holding=Math.max(rows[n].holding,held[n]||0);
        rows[n]._claimed=Math.max(rows[n]._claimed,held[n]||0);
      });
    }
    return{rows:finish(rows),
      history:(history&&history.rows)||[],
      at:Date.now(),period:period};
  }
  function load(period,force){
    period=period||"today";
    if(!window.vitotApiFetch)return Promise.resolve(null);
    if(busy[period])return busy[period];
    if(!force&&cache[period]
        &&Date.now()-cache[period].at<20000)
      return Promise.resolve(cache[period]);
    if(!force&&lastTry[period]
        &&Date.now()-lastTry[period]<5000)
      return Promise.resolve(cache[period]||null);
    lastTry[period]=Date.now();
    var r=rangeOf(period);
    var q="?from="+r.from+"&to="+r.to;
    busy[period]=Promise.all([
      window.vitotApiFetch("/api/legacy/vandon/overview"+q)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/ship-stats"+q)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/ship-history"+q
        +"&pageSize=100&page=1")
        .catch(function(){return null;}),
      /* v2.201226.8: chi tiết Đang giữ lấy riêng status=holding,
         không bị 100 dòng lịch sử trang 1 đẩy mất. */
      window.vitotApiFetch("/api/legacy/ship-history"+q
        +"&status=holding&pageSize=100&page=1")
        .catch(function(){return null;})
    ]).then(function(all){
      var histRows=((all[2]&&all[2].rows)||[]).slice();
      var seenHist={};
      histRows.forEach(function(o){
        seenHist[String(o.id||o.orderId+"|"+o.shipName)]=1;});
      ((all[3]&&all[3].rows)||[]).forEach(function(o){
        var k=String(o.id||o.orderId+"|"+o.shipName);
        if(!seenHist[k]){seenHist[k]=1;histRows.push(o);}
      });
      var data=build(all[0],all[1],{rows:histRows},period);
      var prev=cache[period];
      cache[period]=data;
      window.__vtShipMonDiag={period:period,from:r.from,to:r.to,
        overview:!!all[0],stats:!!all[1],history:!!all[2],
        rows:data.rows.map(function(x){
          return[x.name,x.total,x.received,x.holding,x.cod];}),
        at:data.at};
      if(!prev||JSON.stringify(prev.rows)!==JSON.stringify(data.rows)){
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
      return rowsFor(period).filter(function(r){
        if(state.shipMon.ship!=="all"
            &&canon(state.shipMon.ship)!==r.name
            &&state.shipMon.ship!==r.name)return false;
        if(!q)return true;
        if(r.name.toLowerCase().indexOf(q)>=0)return true;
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
    return{code:String(o.orderId),cust:o.customer||"",
      phone:o.phone||"",addr:o.address||"",items:[],
      note:"",result:labels[oc]||o.statusLabel||"",
      cod:oc==="received"?num(o.cod):num(o.cod),
      fee:num(o.partnerFee),
      feeText:o.partnerFee==null?"Chưa phát sinh"
        :(typeof fmtMoney==="function"
          ?fmtMoney(num(o.partnerFee)):String(o.partnerFee)),
      owner:name,assignedBy:"",packedBy:"",
      sale:o.saleCreatorName||o.saleName||""};
  }
  if(typeof shipMonOrderDetails==="function"){
    shipMonOrderDetails=function(name,key){
      var period=currentPeriod();
      var row=rowsFor(period).filter(function(r){
        return r.name===(canon(name)||name);})[0]||null;
      var hist=((cache[period]&&cache[period].history)||[])
        .filter(function(o){return canon(o.shipName)===row.name;});
      var list;
      if(key==="total"||key==="fee")list=hist;
      else if(key==="cod")list=hist.filter(function(o){
        return outcomeOf(o)==="received";});
      else list=hist.filter(function(o){
        return outcomeOf(o)===key;});
      var orders=list.map(function(o){return detailOf(o,row.name);});
      if(key==="holding"||key==="total"){
        /* Số Đang giữ còn cộng từ hồ POS đang nạp (build bước 3)
           nên chi tiết phải gồm cả đơn hồ chưa kịp vào sổ. */
        var seenCode={};
        orders.forEach(function(o){seenCode[String(o.code)]=1;});
        (typeof state!=="undefined"?(state.orders||[]):[])
          .forEach(function(o){
            if(!o||canon(o.ship)!==row.name)return;
            if(["dong","cho","sent"].indexOf(o.stage)<0)return;
            if(seenCode[String(o.code)])return;
            seenCode[String(o.code)]=1;
            orders.push({code:String(o.code),cust:o.cust||"",
              phone:o.phone||"",addr:o.addr||"",items:o.items||[],
              note:o.note||"",result:o.posStatus||"Đang giữ",
              cod:num(o.cod),fee:num(o.fee),
              feeText:o.fee==null?"Chưa phát sinh"
                :(typeof fmtMoney==="function"
                  ?fmtMoney(num(o.fee)):String(o.fee)),
              owner:row.name,assignedBy:"",packedBy:"",
              sale:o.sale||""});
          });
      }
      return{orders:orders,
        totalCount:key==="cod"||key==="fee"
          ?list.length:(row&&row[key]!=null?row[key]:list.length),
        row:row};
    };
    window.shipMonOrderDetails=shipMonOrderDetails;
  }
  /* Mở màn giám sát là nạp số thật; đang mở thì làm tươi
     20 giây/lần, đổi kỳ nạp đúng kỳ đó. */
  setInterval(function(){
    if(typeof state==="undefined")return;
    if(!document.body.classList.contains("authed"))return;
    if(["giam-sat-ship","van-don-giam-sat"]
        .indexOf(state.screen)<0)return;
    load(currentPeriod());
  },5000); /* đệm số liệu 20 giây, tick 1 giây chỉ tốn pin */
  window.vitotLoadShipMonitor97=load;
  window.vitotShipMonitorRows97=rowsFor;
})();
