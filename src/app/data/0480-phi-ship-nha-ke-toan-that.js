"use strict";
/* v6.020127.80 (June 10:48 02/01/2027): Admin là chuẩn — Kế toán
   dùng adminRows/adminOrdersByShip từ nguồn chung Admin/POS (sổ app
   + ghi chú Ship POS + kết quả POS), cùng kỳ/công thức/chi tiết
   Admin, tối đa 31 ngày. Thanh toán số tiền thực tế, lưu người/giờ/
   lịch sử theo kỳ ktShipPay nguyên trạng. */
(function(){
  var SHIP_NHA=["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
  var PERIODS=[["today","Hôm nay"],["yesterday","Hôm qua"],
    ["week","7 ngày qua"],["month","Tháng này"],["custom","Tùy chọn"]];
  var ui={period:"today",from:"",to:"",label:"Hôm nay",pendingCustom:false};
  var cacheByKey={},busyByKey={},lastTryByKey={},statusByKey={},errorByKey={},unmatchedByKey={},ordersByKey={};
  function bkk(offset){
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var d=new Date(Date.UTC(+p.year,+p.month-1,+p.day+(offset||0)));
    return d.toISOString().slice(0,10);
  }
  ui.from=ui.to=bkk(0);
  function addDays(iso,n){
    var a=String(iso||"").split("-");
    if(a.length!==3)return iso;
    return new Date(Date.UTC(+a[0],+a[1]-1,+a[2]+n))
      .toISOString().slice(0,10);
  }
  function dmy(iso){var a=String(iso||"").split("-");
    return a.length===3?a[2]+"/"+a[1]+"/"+a[0]:String(iso||"—");}
  function num(v){var n=Number(v);return isFinite(n)?n:0;}
  function escH(v){return typeof esc==="function"?esc(v)
    :String(v==null?"":v).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function money(v){return typeof fmtMoney==="function"?fmtMoney(num(v))
    :num(v).toLocaleString("vi-VN")+"đ";}
  function me(){return window.VITOT_AUTH_USER||{};}
  function canPay(){
    var u=me(),d=String(state.dept||"");
    return u.admin===true||d==="admin"
      ||["ketoan","ketoan-th","ketoan-nb","ketoanth","ketoannb"]
        .indexOf(String(u.dept||""))>=0
      ||["ketoan","ketoan-th","ketoan-nb"].indexOf(d)>=0;
  }
  function rangeOf(){
    var today=bkk(0);
    if(ui.period==="yesterday"){var y=bkk(-1);return{from:y,to:y};}
    if(ui.period==="week")return{from:bkk(-6),to:today};
    if(ui.period==="month"){var ms=today.slice(0,8)+"01",w=bkk(-6);return{from:ms>w?ms:w,to:today};}
    if(ui.period==="custom"&&ui.from&&ui.to&&ui.from<=ui.to)
      return{from:ui.from,to:ui.to};
    return{from:today,to:today};
  }
  function periodKey(r){return r.from+"|"+r.to;}
  function periodLabel(r){
    return (ui.label||"Hôm nay")+" · "+dmy(r.from)
      +(r.to!==r.from?" → "+dmy(r.to):"");
  }
  function daysOf(r){
    return Math.round((Date.parse(r.to)-Date.parse(r.from))/86400000)+1;
  }
  function setPeriod(period,label,r){
    ui.period=period;ui.label=label;ui.from=r.from;ui.to=r.to;
    ui.pendingCustom=false;
  }
  function cloneEntry(e){
    e=e||{};
    return{paid:num(e.paid),paidAt:String(e.paidAt||""),
      paidBy:String(e.paidBy||""),
      lastPaidAmount:num(e.lastPaidAmount),
      payments:Array.isArray(e.payments)?e.payments.map(function(x){
        return{amount:num(x.amount),by:String(x.by||""),
          at:String(x.at||"")};}):[]};
  }
  /* Sổ thanh toán theo từng kỳ nằm trong chính dòng ktShipPay:
     đổi kỳ không mất dấu đã trả của kỳ cũ, bản v86 theo ngày
     được nhận vào đúng kỳ một ngày tương ứng. */
  function ledgerOf(){
    var byShip={};
    SHIP_NHA.forEach(function(name){byShip[name]={};});
    (state.ktShipPay||[]).forEach(function(x){
      if(!x||SHIP_NHA.indexOf(x.ship)<0)return;
      var book=byShip[x.ship];
      if(x.paymentsByPeriod&&typeof x.paymentsByPeriod==="object"){
        Object.keys(x.paymentsByPeriod).forEach(function(k){
          var next=cloneEntry(x.paymentsByPeriod[k]);
          var old=book[k];
          if(!old||next.paid>old.paid
              ||next.payments.length>old.payments.length)
            book[k]=next;
        });
      }
      if(num(x.paid)>0){
        var k=x.periodKey||(x.day?x.day+"|"+x.day:"");
        if(k&&(!book[k]||num(x.paid)>book[k].paid))
          book[k]=cloneEntry({paid:x.paid,paidAt:x.paidAt,
            paidBy:x.paidBy,lastPaidAmount:x.lastPaidAmount||x.paid,
            payments:x.payments});
      }
    });
    return byShip;
  }
  function mergeRows(r,stats){
    var by={},key=periodKey(r),ledger=ledgerOf();
    function take(row){
      if(!row||SHIP_NHA.indexOf(row.name)<0)return;
      var x=by[row.name]||(by[row.name]={success:0,cancel:0,ret:0,
        partial:0,holding:0,cod:0,partnerFee:0,statsKey:""});
      ["success","cancel","ret","partial","holding","cod","partnerFee"]
        .forEach(function(k){x[k]=num(row[k]);});
      if(row.key)x.statsKey=String(row.key);
    }
    ((stats&&stats.rows)||[]).forEach(take);
    /* Hàng Admin thắng tuyệt đối khi nguồn chung có mặt. */
    ((stats&&stats.adminRows)||[]).forEach(function(row){
      if(!row||SHIP_NHA.indexOf(row.name)<0)return;
      var x=by[row.name]||(by[row.name]={statsKey:""});
      x.success=num(row.received);x.cancel=num(row.cancel);
      x.ret=num(row.ret);x.partial=num(row.partial);
      x.sent=num(row.sent);x.cancelHold=num(row.cancelHold);
      x.holding=num(row.holding);x.total=num(row.total);
      x.cod=num(row.cod);x.partnerFee=num(row.fee);
    });
    unmatchedByKey[key]=((stats&&stats.rows)||[]).filter(function(row){
      return row&&SHIP_NHA.indexOf(row.name)<0
        &&(num(row.success)||num(row.partnerFee));});
    var aha=((stats&&stats.adminRows)||[]).filter(function(row){
      return row&&row.name==="Ahamove";})[0];
    if(aha&&(num(aha.received)||num(aha.fee)))
      unmatchedByKey[key].push({name:"Ahamove",success:num(aha.received),
        partnerFee:num(aha.fee)});
    return SHIP_NHA.map(function(name){
      var x=by[name]||{success:0,cancel:0,ret:0,partial:0,
        holding:0,cod:0,partnerFee:0,statsKey:""};
      var book=ledger[name]||{};
      var entry=cloneEntry(book[key]);
      book[key]=entry;
      var fee=num(x.partnerFee),paid=num(entry.paid);
      var done=fee>0&&paid>=fee;
      return{id:"ship-"+key+"-"+name,periodKey:key,from:r.from,to:r.to,
        day:r.from,ship:name,statsKey:x.statsKey||"",
        orders:num(x.success),
        totalOrders:x.total!=null?num(x.total)
          :num(x.success)+num(x.cancel)+num(x.ret)
            +num(x.partial)+num(x.holding),
        cancel:num(x.cancel),ret:num(x.ret),partial:num(x.partial),
        sent:num(x.sent),cancelHold:num(x.cancelHold),
        holding:num(x.holding),
        cod:num(x.cod),fee:fee,paid:paid,
        paidAt:entry.paidAt,paidBy:entry.paidBy,
        lastPaidAmount:entry.lastPaidAmount,payments:entry.payments,
        paymentsByPeriod:book,payDay:entry.paidAt||"",
        st:done?"Đã thanh toán":paid>0?"Đã thanh toán một phần"
          :"Chờ thanh toán",
        tone:done?"green":"amber"};
    });
  }
  function currentRows(r){
    var key=periodKey(r),cache=cacheByKey[key];
    if(cache)return cache.rows;
    var rows=(state.ktShipPay||[]).filter(function(x){
      return x&&SHIP_NHA.indexOf(x.ship)>=0&&x.periodKey===key;});
    return rows.length===SHIP_NHA.length?rows:mergeRows(r,null);
  }
  function load(force){
    if(!window.vitotApiFetch)return;
    var r=rangeOf(),key=periodKey(r),cache=cacheByKey[key];
    if(busyByKey[key])return;
    if(!force&&cache&&Date.now()-cache.at<60000)return;
    if(!force&&statusByKey[key]==="error"
        &&Date.now()-(lastTryByKey[key]||0)<15000)return;
    busyByKey[key]=true;lastTryByKey[key]=Date.now();
    statusByKey[key]="loading";delete errorByKey[key];
    var q="?from="+r.from+"&to="+r.to;
    window.vitotApiFetch("/api/legacy/ship-stats"+q,null,{timeout:90000})
    .then(function(stats){
      if(!stats||stats.from!==r.from||stats.to!==r.to)
        throw new Error("Dữ liệu trả về không đúng kỳ đã chọn");
      var rows=mergeRows(r,stats);
      cacheByKey[key]={range:r,at:Date.now(),rows:rows};
      ordersByKey[key]=stats.adminOrdersByShip||{};
      statusByKey[key]="ready";
      if(periodKey(rangeOf())===key)state.ktShipPay=rows;
    }).catch(function(e){
      statusByKey[key]="error";
      errorByKey[key]=String(e&&e.message||e||"Chưa tải được dữ liệu");
    }).then(function(){
      busyByKey[key]=false;
      if(state.screen==="tra-phi-ship-nha"
          &&periodKey(rangeOf())===key
          &&typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    });
  }
  ["ketoan","ketoan-th","ketoan-nb"].forEach(function(d){
    try{
      if(typeof DEPTS!=="undefined"&&DEPTS[d]){
        if(DEPTS[d].tabs&&!DEPTS[d].tabs.some(function(t){
          return t[0]==="tra-phi-ship-nha";}))
          DEPTS[d].tabs.push(["tra-phi-ship-nha","Phí ship","truck"]);
        (DEPTS[d].groups||[]).forEach(function(g){
          if(g[1]&&!g[1].some(function(t){
            return t[0]==="tra-phi-ship-nha";})&&/Kế toán/.test(g[0]))
            g[1].push(["tra-phi-ship-nha","Phí ship nhà","truck"]);
        });
      }
      if(typeof S!=="undefined"){
        if(!S[d+":tra-phi-ship-nha"])
          S[d+":tra-phi-ship-nha"]={src:"that",custom:"ktShipPay"};
        S[d+":tra-phi-ship-nha"].sub=
          "Phí theo đơn đã giao của từng ship nhà · ghi ngày giờ khi Kế toán thanh toán, không trừ vào COD";
        S[d+":tra-phi-ship-nha"].src="that";
        S[d+":tra-phi-ship-nha"].custom="ktShipPay";
        S[d+":tra-phi-ship-nha"].headActs=[];
      }
      if(typeof TITLES!=="undefined")
        TITLES[d+":tra-phi-ship-nha"]="Phí ship nhà";
    }catch(e){}
  });
  function findRow(arg){
    return currentRows(rangeOf()).filter(function(v){
      return v.id===arg;})[0]||null;
  }
  function payShip(px){
    if(!px||!canPay())return;
    var r=rangeOf(),remain=Math.max(0,num(px.fee)-num(px.paid));
    if(remain<=0)return;
    var actor=me().name||"Kế toán";
    var doPay=function(){
      var input=document.getElementById("f_actualPay");
      var amount=Number(String(input?input.value:"")
        .replace(/[^\d]/g,""));
      if(!amount||amount<=0){
        if(typeof toast==="function")
          toast("err","Nhập số tiền thực tế lớn hơn 0");
        return;
      }
      var at=new Date().toLocaleString("vi-VN",
        {timeZone:"Asia/Bangkok",hour12:false});
      var key=periodKey(r);
      px.paymentsByPeriod=px.paymentsByPeriod||{};
      var entry=cloneEntry(px.paymentsByPeriod[key]);
      entry.paid=num(entry.paid)+amount;
      entry.lastPaidAmount=amount;entry.paidBy=actor;entry.paidAt=at;
      entry.payments.push({amount:amount,by:actor,at:at});
      px.paymentsByPeriod[key]=entry;
      px.paid=entry.paid;px.paidBy=actor;px.paidAt=at;
      px.lastPaidAmount=amount;px.payments=entry.payments;
      var done=num(px.fee)>0&&px.paid>=num(px.fee);
      px.st=done?"Đã thanh toán":"Đã thanh toán một phần";
      px.tone=done?"green":"amber";
      var rows=currentRows(r);state.ktShipPay=rows;
      if(cacheByKey[key])cacheByKey[key].rows=rows;
      if(typeof closeModal==="function")closeModal();
      var saved=window.vitotPersistSnapshot
        ?window.vitotPersistSnapshot("kt-pay-ship",
          "Thanh toán phí ship "+px.ship,
          {ship:px.ship,fee:px.fee,amount:amount,paid:px.paid,
            from:r.from,to:r.to},true)
        :Promise.resolve(false);
      Promise.resolve(saved).then(function(){
        if(typeof toast==="function")
          toast("ok","Đã thanh toán "+money(amount)+" phí ship cho "
            +px.ship+(done?"":" · còn phải trả "
              +money(Math.max(0,num(px.fee)-px.paid))));
      }).catch(function(){
        if(typeof toast==="function")
          toast("err","Chưa lưu được thanh toán, đã báo Admin.");
      });
      if(typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    };
    if(typeof openModal!=="function")return;
    var body='<div class="d-row"><span>Ship</span><b>'+escH(px.ship)
      +'</b></div><div class="d-row"><span>Kỳ</span><b>'
      +escH(periodLabel(r))+'</b></div>'
      +'<div class="d-row"><span>Phí cần trả</span><b>'
      +escH(money(px.fee))+'</b></div>'
      +'<div class="d-row"><span>Đã thanh toán</span><b>'
      +escH(money(px.paid))+'</b></div>'
      +'<div class="d-row"><span>Còn phải trả</span><b>'
      +escH(money(remain))+'</b></div>'
      +(typeof fieldHTML==="function"
        ?fieldHTML(["actualPay","Số tiền thực tế (đ)","number",
          String(remain),"Ví dụ: "+remain.toLocaleString("vi-VN"),1])
        :'<div class="field"><label for="f_actualPay">Số tiền thực tế (đ)</label>'
          +'<input id="f_actualPay" type="text" inputmode="numeric" value="'
          +remain+'"></div>')
      +'<p class="dt-sub">Trả ít hơn còn phải trả sẽ ghi Đã thanh toán một phần; '
      +'người thanh toán '+escH(actor)+' · trả riêng, không trừ vào COD.</p>';
    openModal("Thanh toán phí ship",
      px.ship+" · "+num(px.orders)+" đơn đã giao · "+periodLabel(r),
      body,"Thanh toán",doPay);
  }
  function detailOrders(px){
    var r=rangeOf();
    var cached=(ordersByKey[periodKey(r)]||{})[px.ship];
    if(Array.isArray(cached))return Promise.resolve(cached.map(function(o){
      return{code:String(o.code||""),date:String(o.date||""),
        at:String(o.at||""),status:String(o.result||o.status||""),
        customer:String(o.customer||""),phone:String(o.phone||""),
        address:String(o.address||""),cod:num(o.cod),fee:num(o.fee),
        total:num(o.totalPrice),items:o.items||[]};
    }));
    if(!px.statsKey||!window.vitotApiFetch)
      return Promise.resolve([]);
    return window.vitotApiFetch("/api/legacy/ship-stats/orders?from="
      +r.from+"&to="+r.to+"&bucket="
      +encodeURIComponent(px.statsKey)+"&kind=all",null,{timeout:90000})
    .then(function(d){
      return ((d&&d.orders)||[]).map(function(o){
        return{code:String(o.id||""),
          date:String(o.statDate||String(o.statusAt||"").slice(0,10)||""),
          at:String(o.statusAt||""),status:String(o.result||o.statusLabel||""),
          customer:String(o.customer||""),phone:String(o.phone||""),
          address:String(o.address||""),cod:num(o.cod),
          fee:num(o.partnerFee),total:num(o.totalPrice),items:o.items||[]};
      }).sort(function(a,b){
        return String(b.at||b.date).localeCompare(String(a.at||a.date))
          ||String(b.code).localeCompare(String(a.code));});
    });
  }
  function showDetail(px){
    if(!px||typeof openModal!=="function")return;
    var r=rangeOf();
    openModal("Chi tiết đơn · "+px.ship,periodLabel(r),
      '<div class="empty short"><b>Đang nạp đơn thật…</b></div>',"",null);
    detailOrders(px).then(function(orders){
      var cod=0,fee=0;
      orders.forEach(function(o){cod+=num(o.cod);fee+=num(o.fee);});
      var rows=orders.map(function(o){
        var items=(o.items||[]).map(function(it){
          return String(it.name||"Sản phẩm")
            +(it.qty?" x"+it.qty:"");}).join(", ");
        return '<tr><td data-label="Đơn"><b>'+escH(o.code)+"</b>"
          +(o.customer?'<span class="dt-sub">'+escH(o.customer)
            +(o.phone?" · "+escH(o.phone):"")+"</span>":"")
          +(o.address?'<span class="dt-sub">'+escH(o.address)
            +"</span>":"")+"</td>"
          +'<td data-label="Ngày">'+escH(dmy(o.date))+"</td>"
          +'<td data-label="Trạng thái">'+escH(o.status||"—")
          +(items?'<span class="dt-sub">'+escH(items)+"</span>":"")
          +"</td>"
          +'<td class="dt-num" data-label="COD">'
          +escH(money(o.cod))+"</td>"
          +'<td class="dt-num" data-label="Phí ship">'
          +escH(money(o.fee))+"</td></tr>";
      }).join("");
      var body='<div class="d-row"><span>Tổng đơn chi tiết</span><b>'
        +orders.length+" đơn</b></div>"
        +'<div class="d-row"><span>Tổng đơn trên bảng</span><b>'
        +num(px.totalOrders||px.orders)+" đơn · "
        +num(px.orders)+" đã giao</b></div>"
        +'<div class="d-row"><span>COD chi tiết</span><b>'
        +escH(money(cod))+'</b></div>'
        +'<div class="d-row"><span>Phí ship chi tiết</span><b>'
        +escH(money(fee))+"</b></div>"
        +(orders.length
          ?'<div style="overflow:auto;max-height:55vh;margin-top:10px">'
            +'<table class="dt-table"><thead><tr><th>Đơn</th><th>Ngày</th>'
            +'<th>Trạng thái</th><th>COD</th><th>Phí ship</th></tr></thead>'
            +"<tbody>"+rows+"</tbody></table></div>"
          :'<div class="empty short"><b>Chưa có đơn chi tiết trong kỳ</b></div>');
      openModal("Chi tiết đơn · "+px.ship,periodLabel(r),body,"",null);
    }).catch(function(){
      openModal("Chi tiết đơn · "+px.ship,periodLabel(r),
        '<div class="empty short"><b>Chưa nạp được chi tiết đơn, thử lại</b></div>',
        "",null);
    });
  }
  if(typeof ktAct==="function"&&!ktAct.__vtShipPay87){
    var origKtAct=ktAct;
    ktAct=function(kind,arg,el){
      if(kind==="kt-pay-ship"){payShip(findRow(arg));return;}
      if(kind==="kt-ship-detail"){showDetail(findRow(arg));return;}
      return origKtAct(kind,arg,el);
    };
    ktAct.__vtShipPay87=true;
  }
  if(!window.__vtKtShipPeriod87){
    window.__vtKtShipPeriod87=true;
    document.addEventListener("click",function(e){
      var btn=e.target&&e.target.closest
        ?e.target.closest("[data-kt-ship-period]"):null;
      if(!btn||state.screen!=="tra-phi-ship-nha")return;
      e.preventDefault();e.stopPropagation();
      var next=btn.getAttribute("data-kt-ship-period");
      if(next==="custom"){
        /* Lịch chuẩn 0484 bấm chip Tùy chọn rồi điền hai ô ngày ẩn
           trong chính panel; change handler dưới nhận kỳ mới.
           Không mở modal chọn kỳ cũ nữa. */
        ui.pendingCustom=true;
        return;
      }
      var labels={today:"Hôm nay",yesterday:"Hôm qua",
        week:"7 ngày qua",month:"Tháng này"};
      ui.period=next;ui.label=labels[next]||next;ui.pendingCustom=false;
      var rr=rangeOf();ui.from=rr.from;ui.to=rr.to;
      load(false);
      if(typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    },true);
  }
  if(!window.__vtKtShipRange78){
    window.__vtKtShipRange78=true;
    document.addEventListener("change",function(e){
      var id=e.target&&e.target.id;
      if(id!=="f_ktShipFrom"&&id!=="f_ktShipTo")return;
      if(state.screen!=="tra-phi-ship-nha"||!ui.pendingCustom)return;
      var from=(document.getElementById("f_ktShipFrom")||{}).value;
      var to=(document.getElementById("f_ktShipTo")||{}).value;
      if(!from||!to)return;
      var r={from:from,to:to};
      if(from>to||to>bkk(0)||daysOf(r)>31){
        ui.pendingCustom=false;
        if(typeof toast==="function")
          toast("err","Kỳ lọc tối đa 31 ngày và không quá hôm nay");
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
        return;
      }
      var known=[["today","Hôm nay"],["yesterday","Hôm qua"],
        ["week","7 ngày qua"],["month","Tháng này"]];
      var hit=null;
      known.forEach(function(k){
        var old=ui.period;ui.period=k[0];
        var kr=rangeOf();
        if(kr.from===from&&kr.to===to)hit=k;
        ui.period=old;
      });
      if(hit)setPeriod(hit[0],hit[1],r);
      else setPeriod("custom",
        from===to?dmy(from):dmy(from)+" → "+dmy(to),r);
      load(true);
      if(typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    },true);
    document.addEventListener("click",function(e){
      var btn=e.target&&e.target.closest
        ?e.target.closest("[data-kt-ship-retry]"):null;
      if(!btn||state.screen!=="tra-phi-ship-nha")return;
      e.preventDefault();
      delete cacheByKey[periodKey(rangeOf())];
      load(true);
      if(typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    },true);
  }
  CUSTOM.ktShipPay=function(){
    var r=rangeOf(),key=periodKey(r);
    load(false);
    var ready=!!cacheByKey[key];
    var loadState=ready?"ready":(statusByKey[key]||"loading");
    var ph=loadState==="error"?"—":"…";
    var rows=currentRows(r);
    state.ktShipPay=rows;
    var totalFee=0,totalPaid=0,totalCod=0,totalOrders=0,totalDone=0;
    rows.forEach(function(x){
      totalFee+=num(x.fee);totalPaid+=num(x.paid);
      totalCod+=num(x.cod);totalOrders+=num(x.totalOrders||x.orders);
      totalDone+=num(x.orders);});
    var remain=Math.max(0,totalFee-totalPaid);
    var periodBar='<div class="sm-card"><div class="sm-periods" role="group" '
      +'aria-label="Lọc thời gian Phí ship nhà">'
      +PERIODS.map(function(p){
        var text=p[0]==="custom"&&ui.period==="custom"
          ?ui.label:p[1];
        return '<button type="button" data-kt-ship-period="'+p[0]
          +'" aria-pressed="'+(ui.period===p[0])+'">'+escH(text)
          +"</button>";}).join("")
      +'<input id="f_ktShipFrom" type="date" value="'+r.from
      +'" hidden aria-hidden="true" tabindex="-1">'
      +'<input id="f_ktShipTo" type="date" value="'+r.to
      +'" hidden aria-hidden="true" tabindex="-1">'
      +'</div><p class="admin-note">'+escH(periodLabel(r))
      +" · cùng nguồn Admin/POS · tối đa 31 ngày</p></div>";
    var kpis=[
      ["truck","Tổng phí ship phải trả",
        ready?money(totalFee).replace("đ","<small>đ</small>"):ph,
        ready?"Còn phải trả "+money(remain)+" · Đã thanh toán "
          +money(totalPaid)+" · "+periodLabel(r)
          :(loadState==="error"?"Chưa tải được dữ liệu kỳ này"
            :"Đang tải dữ liệu kỳ này…"),
        remain?"warn":""],
      ["receipt","COD",ready?money(totalCod).replace("đ","<small>đ</small>"):ph,
        ready?totalDone+" đơn đã giao · nộp riêng, không trừ phí ship":periodLabel(r),""],
      ["list","Tổng đơn",ready?totalOrders+" <small>đơn</small>":ph,
        ready?totalDone+" đơn đã giao · "+periodLabel(r):periodLabel(r),"",""]
    ];
    var unmatched=unmatchedByKey[key]||[];
    var unmatchedOrders=0,unmatchedFee=0;
    unmatched.forEach(function(x){
      unmatchedOrders+=num(x.success);unmatchedFee+=num(x.partnerFee);});
    var banner="";
    if(loadState==="loading")
      banner='<div class="sm-card" role="status"><b>Đang tải Phí ship nhà · '
        +escH(periodLabel(r))+'…</b></div>';
    else if(loadState==="error")
      banner='<div class="sm-card" role="alert"><b>Chưa tải được Phí ship nhà · '
        +escH(periodLabel(r))+'</b><p class="admin-note">'
        +escH(errorByKey[key]||"Thử lại sau")
        +'</p><button type="button" class="btn primary sm" '
        +'data-kt-ship-retry><span class="btn-label">Tải lại</span></button></div>';
    else if(unmatchedOrders||unmatchedFee)
      banner='<div class="sm-card" role="status"><b>Chưa khớp Ship: '
        +unmatchedOrders+' đơn · phí '+escH(money(unmatchedFee))
        +'</b><p class="admin-note">'
        +escH(unmatched.map(function(x){return x.name;}).join(", "))
        +' — Kế toán đối soát tên Ship trên POS.</p></div>';
    var h=periodBar+banner+'<div class="kpi-grid admin-kpis">'
      +kpis.map(function(k){
        return typeof kpiHTML==="function"?kpiHTML(k)
          :'<div class="kpi"><span class="lbl">'+escH(k[1])
            +'</span><span class="num">'+k[2]+'</span></div>';
      }).join("")+"</div>";
    var body=rows.map(function(x){
      var con=Math.max(0,num(x.fee)-num(x.paid));
      var done=num(x.fee)>0&&con===0;
      var detailBtn='<button type="button" class="btn tinted sm" '
        +'data-act="kt-ship-detail" data-arg="'+escH(x.id)+'"'
        +(ready?"":" disabled")
        +'><span class="btn-label">Chi tiết</span></button>';
      var payBtn=done
        ?'<button type="button" class="btn tinted sm" disabled>'
          +'<span class="btn-label">Đã thanh toán</span></button>'
        :'<button type="button" class="btn primary sm" data-act="kt-pay-ship"'
          +' data-arg="'+escH(x.id)+'"'+(canPay()&&con>0?"":" disabled")
          +'><span class="btn-label">Thanh toán</span></button>';
      var paidSub=num(x.paid)>0
        ?'<span class="dt-sub">'
          +escH([x.paidBy,x.paidAt].filter(Boolean).join(" · "))
          +"</span>":"";
      return '<tr data-cat="'+(done?"da-tra":"cho-tra")+'" data-search="'
        +escH(x.ship+" ship nhà phí ship "+x.st)+'" data-orders="'
        +num(x.totalOrders||x.orders)+'" data-done="'+num(x.orders)
        +'" data-cod="'+num(x.cod)+'" data-fee="'+num(x.fee)
        +'" data-paid="'+num(x.paid)+'" data-con="'+con+'">'
        +'<td data-label="Ship"><button type="button" class="sm-num" '
        +'style="text-align:left" data-act="kt-ship-detail" data-arg="'
        +escH(x.id)+'" aria-label="Xem chi tiết đơn của '
        +escH(x.ship)+'"><b>'+escH(x.ship)+"</b></button>"
        +'<span class="dt-sub">Ship nhà · phí thật POS</span></td>'
        +(typeof dtCell==="function"
          ?dtCell("Tổng đơn",ready?num(x.totalOrders||x.orders)+" đơn":ph)
            +dtCell("Đơn đã giao",ready?num(x.orders)+" đơn":ph)
          :"<td>"+num(x.totalOrders||x.orders)+" đơn</td><td>"
            +num(x.orders)+" đơn</td>")
        +'<td class="dt-num" data-label="COD">'
        +(ready?(num(x.cod)?escH(money(x.cod)):"—"):ph)+"</td>"
        +'<td class="dt-num" data-label="Phí cần trả">'
        +(ready?(num(x.fee)?escH(money(x.fee)):"—"):ph)+"</td>"
        +'<td class="dt-num" data-label="Đã thanh toán">'
        +(num(x.paid)?escH(money(x.paid))+paidSub:"—")+"</td>"
        +'<td class="dt-num" data-label="Còn phải trả">'
        +(ready?(con?'<span class="kt-num-neg">'+escH(money(con))+"</span>":"—"):ph)
        +"</td>"
        +(typeof dtCell==="function"
          ?dtCell("Ngày giờ trả",escH(num(x.paid)>0?(x.paidAt||x.payDay||"—"):"—"),"dt-center")
            +dtCell("Trạng thái",
              typeof pill==="function"?pill(x.st,x.tone):escH(x.st),
              "dt-center")
            +dtCell("Thao tác",'<div class="row-actions">'+detailBtn
              +payBtn+"</div>","dt-actions")
          :"<td>"+escH(x.payDay||"")+"</td><td>"+escH(x.st)
            +"</td><td>"+detailBtn+payBtn+"</td>")
        +"</tr>";
    }).join("");
    var foot='<tr>'
      +(typeof dtTotalName==="function"
        ?dtTotalName("ship",rows.length,"Phí ship trả riêng, không trừ vào COD")
        :'<td><b>TỔNG · '+rows.length+" ship</b></td>")
      +'<td class="dt-num" data-label="Tổng đơn" data-total="orders" data-total-format="don">'
      +(ready?totalOrders+" đơn":ph)+"</td>"
      +'<td class="dt-num" data-label="Đơn đã giao" data-total="done" data-total-format="don">'
      +(ready?totalDone+" đơn":ph)+"</td>"
      +'<td class="dt-num" data-label="COD" data-total="cod" data-total-format="money">'
      +(ready?escH(money(totalCod)):ph)+"</td>"
      +'<td class="dt-num" data-label="Phí cần trả" data-total="fee" data-total-format="money">'
      +(ready?escH(money(totalFee)):ph)+"</td>"
      +'<td class="dt-num" data-label="Đã thanh toán" data-total="paid" data-total-format="money">'
      +escH(money(totalPaid))+"</td>"
      +'<td class="dt-num" data-label="Còn phải trả" data-total="con" data-total-format="money">'
      +(ready?escH(money(remain)):ph)+"</td>"
      +(typeof dtCell==="function"
        ?dtCell("Ngày giờ trả","—","dt-center")
          +dtCell("Trạng thái","—","dt-center")
          +dtCell("Thao tác","","dt-actions")
        :"<td>—</td><td>—</td><td></td>")
      +"</tr>";
    var table=typeof dtTable==="function"
      ?dtTable("Bảng trả phí ship theo từng ship nhà",
        [["Ship","dt-left"],["Tổng đơn"],["Đơn đã giao"],["COD"],
         ["Phí cần trả"],["Đã thanh toán"],["Còn phải trả"],
         ["Ngày giờ trả","dt-center"],["Trạng thái","dt-center"],["Thao tác"]],
        body,foot)
      :"<table><tbody>"+body+"</tbody><tfoot>"+foot+"</tfoot></table>";
    var panelBody=(typeof listSearchHTML==="function"
        ?listSearchHTML("Tìm theo tên tài khoản ship…"):"")
      +(typeof dtPagedWrap==="function"
        ?dtPagedWrap(table,"Chưa có ship nhà nào"):table);
    var title="Phí ship nhà · "+periodLabel(r);
    h+=typeof dtPanel==="function"
      ?dtPanel("truck","green",title,
        '<span class="admin-note">Cùng nguồn Admin/POS</span>',
        panelBody)
      :'<div class="panel"><h3>'+escH(title)+"</h3>"+panelBody+"</div>";
    return h;
  };
})();
