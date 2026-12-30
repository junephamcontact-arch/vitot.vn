"use strict";
/* v5.301226.87 (June 30/12/2026): Phí ship nhà Kế toán đồng bộ
   cùng nguồn Vận đơn Theo từng ship: /ship-stats +
   /ship-pos-note-stats, lấy max từng trường như màn Vận đơn.
   Lọc Hôm nay/Hôm qua/7 ngày/Tháng này/Tùy chọn; KPI, bảng và
   chi tiết đơn cùng kỳ. Thanh toán nhập số tiền thực tế, lưu
   người/giờ/lịch sử theo đúng kỳ trong ktShipPay. */
(function(){
  var SHIP_NHA=["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
  var PERIODS=[["today","Hôm nay"],["yesterday","Hôm qua"],
    ["week","7 ngày"],["month","Tháng này"],["custom","Tùy chọn"]];
  var ui={period:"today",from:"",to:""};
  var cacheByKey={},busyByKey={},lastTryByKey={},detailByKey={};
  function bkk(offset){
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var d=new Date(Date.UTC(+p.year,+p.month-1,+p.day+(offset||0)));
    return d.toISOString().slice(0,10);
  }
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
    if(ui.period==="month")return{from:today.slice(0,8)+"01",to:today};
    if(ui.period==="custom"&&ui.from&&ui.to&&ui.from<=ui.to)
      return{from:ui.from,to:ui.to};
    return{from:today,to:today};
  }
  function periodKey(r){return r.from+"|"+r.to;}
  function periodLabel(r){
    var p=PERIODS.filter(function(x){return x[0]===ui.period;})[0];
    return (p?p[1]:"Hôm nay")+" · "+dmy(r.from)
      +(r.to!==r.from?" → "+dmy(r.to):"");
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
  function mergeRows(r,stats,notes){
    var by={},key=periodKey(r),ledger=ledgerOf();
    function take(row){
      if(!row||SHIP_NHA.indexOf(row.name)<0)return;
      var x=by[row.name]||(by[row.name]={success:0,cancel:0,ret:0,
        partial:0,holding:0,cod:0,partnerFee:0,statsKey:""});
      ["success","cancel","ret","partial","holding","cod","partnerFee"]
        .forEach(function(k){x[k]=Math.max(x[k],num(row[k]));});
      if(row.key)x.statsKey=String(row.key);
    }
    ((stats&&stats.rows)||[]).forEach(take);
    ((notes&&notes.rows)||[]).forEach(take);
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
        totalOrders:num(x.success)+num(x.cancel)+num(x.ret)
          +num(x.partial)+num(x.holding),
        cod:num(x.cod),fee:fee,paid:paid,
        paidAt:entry.paidAt,paidBy:entry.paidBy,
        lastPaidAmount:entry.lastPaidAmount,payments:entry.payments,
        paymentsByPeriod:book,payDay:dmy(addDays(r.to,1)),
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
    return rows.length===SHIP_NHA.length?rows:mergeRows(r,null,null);
  }
  function load(force){
    if(!window.vitotApiFetch)return;
    var r=rangeOf(),key=periodKey(r),cache=cacheByKey[key];
    if(busyByKey[key])return;
    if(!force&&cache&&Date.now()-cache.at<60000)return;
    if(!force&&Date.now()-(lastTryByKey[key]||0)<15000)return;
    busyByKey[key]=true;lastTryByKey[key]=Date.now();
    var q="?from="+r.from+"&to="+r.to;
    Promise.all([
      window.vitotApiFetch("/api/legacy/ship-stats"+q)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/ship-pos-note-stats"+q)
        .catch(function(){return null;})
    ]).then(function(all){
      if(!all[0]&&!all[1])return;
      var rows=mergeRows(r,all[0],all[1]);
      cacheByKey[key]={range:r,at:Date.now(),rows:rows,
        noteOrders:(all[1]&&Array.isArray(all[1].orders))
          ?all[1].orders:[]};
      if(periodKey(rangeOf())===key)state.ktShipPay=rows;
    }).catch(function(){}).then(function(){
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
          "Phí theo đơn đã giao của từng ship nhà · trả ngày hôm sau, không trừ vào COD";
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
    var r=rangeOf(),key=periodKey(r),cache=cacheByKey[key];
    var byCode={};
    function put(o,rich){
      if(!o)return;
      var code=String(o.orderId||o.id||"");
      if(!code)return;
      var old=byCode[code]||{};
      byCode[code]={
        code:code,
        date:String(o.noteDate||o.statDate||o.createdDate
          ||String(o.statusAt||o.resultAt||"").slice(0,10)||old.date||""),
        at:String(o.resultAt||o.statusAt||old.at||""),
        status:String(o.statusLabel||old.status||""),
        customer:String(o.customer||old.customer||""),
        cod:num(o.cod)||num(old.cod),
        fee:num(o.partnerFee)||num(old.fee),
        total:num(o.totalPrice)||num(old.total),
        items:(o.items&&o.items.length)?o.items:(old.items||[])
      };
      if(rich&&o.statusLabel)byCode[code].status=o.statusLabel;
    }
    ((cache&&cache.noteOrders)||[]).forEach(function(o){
      if(o.shipName===px.ship)put(o,true);});
    var statsJob=px.statsKey&&window.vitotApiFetch
      ?window.vitotApiFetch("/api/legacy/ship-stats/orders?from="
        +r.from+"&to="+r.to+"&bucket="
        +encodeURIComponent(px.statsKey)+"&kind=all")
        .catch(function(){return null;})
      :Promise.resolve(null);
    return statsJob.then(function(d){
      ((d&&d.orders)||[]).forEach(function(o){put(o,false);});
      return Object.keys(byCode).map(function(k){return byCode[k];})
        .sort(function(a,b){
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
        var r=rangeOf();
        if(typeof openModal!=="function")return;
        openModal("Chọn kỳ Phí ship nhà",
          "Chọn ngày bắt đầu và ngày kết thúc, tối đa 31 ngày",
          '<div class="form-grid">'
          +(typeof fieldHTML==="function"
            ?fieldHTML(["ktShipFrom","Từ ngày","date",r.from,"",1])
              +fieldHTML(["ktShipTo","Đến ngày","date",r.to,"",1])
            :'<input id="f_ktShipFrom" type="date" value="'+r.from+'">'
              +'<input id="f_ktShipTo" type="date" value="'+r.to+'">')
          +"</div>","Áp dụng",function(){
            var from=(document.getElementById("f_ktShipFrom")||{}).value;
            var to=(document.getElementById("f_ktShipTo")||{}).value;
            if(!from||!to||from>to){
              if(typeof toast==="function")
                toast("err","Chọn đủ Từ ngày ≤ Đến ngày");
              return;
            }
            var days=Math.round((Date.parse(to)-Date.parse(from))
              /86400000)+1;
            if(days>31){
              if(typeof toast==="function")
                toast("err","Kỳ tùy chọn tối đa 31 ngày");
              return;
            }
            ui.period="custom";ui.from=from;ui.to=to;
            if(typeof closeModal==="function")closeModal();
            load(true);
            if(typeof renderPreservingScroll==="function")
              renderPreservingScroll();
          });
        return;
      }
      ui.period=next;load(false);
      if(typeof renderPreservingScroll==="function")
        renderPreservingScroll();
    },true);
  }
  CUSTOM.ktShipPay=function(){
    var r=rangeOf(),key=periodKey(r);
    load(false);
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
        return '<button type="button" data-kt-ship-period="'+p[0]
          +'" aria-pressed="'+(ui.period===p[0])+'">'+p[1]
          +"</button>";}).join("")
      +'</div><p class="admin-note">'+escH(periodLabel(r))+"</p></div>";
    var kpis=[
      ["truck","Tổng phí ship phải trả",
        money(totalFee).replace("đ","<small>đ</small>"),
        "Còn phải trả "+money(remain)+" · Đã thanh toán "
          +money(totalPaid)+" · "+periodLabel(r),
        remain?"warn":""],
      ["receipt","COD",money(totalCod).replace("đ","<small>đ</small>"),
        totalDone+" đơn đã giao · nộp riêng, không trừ phí ship",""],
      ["list","Tổng đơn",totalOrders+" <small>đơn</small>",
        totalDone+" đơn đã giao · "+periodLabel(r),"",""]
    ];
    var h=periodBar+'<div class="kpi-grid admin-kpis">'
      +kpis.map(function(k){
        return typeof kpiHTML==="function"?kpiHTML(k)
          :'<div class="kpi"><span class="lbl">'+escH(k[1])
            +'</span><span class="num">'+k[2]+'</span></div>';
      }).join("")+"</div>";
    if(typeof ktFilters==="function")
      h+=ktFilters([["all","Tất cả"],["cho-tra","Chờ thanh toán"],
        ["da-tra","Đã thanh toán"]]);
    var body=rows.map(function(x){
      var con=Math.max(0,num(x.fee)-num(x.paid));
      var done=num(x.fee)>0&&con===0;
      var detailBtn='<button type="button" class="btn tinted sm" '
        +'data-act="kt-ship-detail" data-arg="'+escH(x.id)
        +'"><span class="btn-label">Chi tiết</span></button>';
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
          ?dtCell("Tổng đơn",num(x.totalOrders||x.orders)+" đơn")
            +dtCell("Đơn đã giao",num(x.orders)+" đơn")
          :"<td>"+num(x.totalOrders||x.orders)+" đơn</td><td>"
            +num(x.orders)+" đơn</td>")
        +'<td class="dt-num" data-label="COD">'
        +(num(x.cod)?escH(money(x.cod)):"—")+"</td>"
        +'<td class="dt-num" data-label="Phí cần trả">'
        +(num(x.fee)?escH(money(x.fee)):"—")+"</td>"
        +'<td class="dt-num" data-label="Đã thanh toán">'
        +(num(x.paid)?escH(money(x.paid))+paidSub:"—")+"</td>"
        +'<td class="dt-num" data-label="Còn phải trả">'
        +(con?'<span class="kt-num-neg">'+escH(money(con))+"</span>":"—")
        +"</td>"
        +(typeof dtCell==="function"
          ?dtCell("Ngày trả",escH(x.payDay||dmy(addDays(r.to,1))),"dt-center")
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
      +totalOrders+" đơn</td>"
      +'<td class="dt-num" data-label="Đơn đã giao" data-total="done" data-total-format="don">'
      +totalDone+" đơn</td>"
      +'<td class="dt-num" data-label="COD" data-total="cod" data-total-format="money">'
      +escH(money(totalCod))+"</td>"
      +'<td class="dt-num" data-label="Phí cần trả" data-total="fee" data-total-format="money">'
      +escH(money(totalFee))+"</td>"
      +'<td class="dt-num" data-label="Đã thanh toán" data-total="paid" data-total-format="money">'
      +escH(money(totalPaid))+"</td>"
      +'<td class="dt-num" data-label="Còn phải trả" data-total="con" data-total-format="money">'
      +escH(money(remain))+"</td>"
      +(typeof dtCell==="function"
        ?dtCell("Ngày trả","—","dt-center")
          +dtCell("Trạng thái","—","dt-center")
          +dtCell("Thao tác","","dt-actions")
        :"<td>—</td><td>—</td><td></td>")
      +"</tr>";
    var table=typeof dtTable==="function"
      ?dtTable("Bảng trả phí ship theo từng ship nhà",
        [["Ship","dt-left"],["Tổng đơn"],["Đơn đã giao"],["COD"],
         ["Phí cần trả"],["Đã thanh toán"],["Còn phải trả"],
         ["Ngày trả","dt-center"],["Trạng thái","dt-center"],["Thao tác"]],
        body,foot)
      :"<table><tbody>"+body+"</tbody><tfoot>"+foot+"</tfoot></table>";
    var panelBody=(typeof listSearchHTML==="function"
        ?listSearchHTML("Tìm theo tên tài khoản ship…"):"")
      +(typeof dtPagedWrap==="function"
        ?dtPagedWrap(table,"Chưa có ship nhà nào"):table);
    var title="Phí ship nhà · "+periodLabel(r);
    h+=typeof dtPanel==="function"
      ?dtPanel("truck","green",title,
        typeof pill==="function"
          ?pill("Ngày trả "+dmy(addDays(r.to,1)),"amber"):"",
        panelBody)
      :'<div class="panel"><h3>'+escH(title)+"</h3>"+panelBody+"</div>";
    return h;
  };
})();
