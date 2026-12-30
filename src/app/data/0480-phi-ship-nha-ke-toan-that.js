"use strict";
/* v5.301226.86 (June 30/12/2026): Phí ship nhà Kế toán đồng bộ
   cùng nguồn Vận đơn Theo từng ship hôm nay: /ship-stats +
   /ship-pos-note-stats, lấy max từng trường như màn Vận đơn.
   Bỏ Thêm phí ship + biểu đồ; KPI Tổng phí phải trả/COD/Tổng đơn;
   từng Ship có Thanh toán, lưu bền ktShipPay theo ngày. */
(function(){
  var SHIP_NHA=["Lê Tuấn Sơn","Đỗ Văn Chiến","Nguyễn Bá Dần",
    "Nguyễn Gia Bảo","Nguyễn Xuân Hoàng"];
  var cache=null,busy=false,lastTry=0;
  function bkk(offset){
    var p={};
    new Intl.DateTimeFormat("en-GB",{timeZone:"Asia/Bangkok",
      year:"numeric",month:"2-digit",day:"2-digit"})
      .formatToParts(new Date()).forEach(function(x){p[x.type]=x.value;});
    var d=new Date(Date.UTC(+p.year,+p.month-1,+p.day+(offset||0)));
    return d.toISOString().slice(0,10);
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
  function paidOf(old,day){
    if(!old)return {paid:0,paidAt:"",paidBy:""};
    /* Chỉ giữ thanh toán của đúng ngày đơn; bản cũ chưa có day
       nhưng đã paid>0 thì giữ cho hôm nay để không mất dấu trả. */
    if(old.day&&old.day!==day)return {paid:0,paidAt:"",paidBy:""};
    return {paid:num(old.paid),paidAt:String(old.paidAt||""),
      paidBy:String(old.paidBy||"")};
  }
  function mergeRows(day,stats,notes){
    var by={};
    function take(r){
      if(!r||SHIP_NHA.indexOf(r.name)<0)return;
      var x=by[r.name]||(by[r.name]={success:0,cancel:0,ret:0,
        partial:0,holding:0,cod:0,partnerFee:0});
      ["success","cancel","ret","partial","holding","cod","partnerFee"]
        .forEach(function(k){x[k]=Math.max(x[k],num(r[k]));});
    }
    ((stats&&stats.rows)||[]).forEach(take);
    ((notes&&notes.rows)||[]).forEach(take);
    var oldBy={};
    (state.ktShipPay||[]).forEach(function(x){
      if(x&&x.ship)oldBy[x.ship]=x;});
    return SHIP_NHA.map(function(name){
      var r=by[name]||{success:0,cancel:0,ret:0,partial:0,
        holding:0,cod:0,partnerFee:0};
      var fee=num(r.partnerFee),p=paidOf(oldBy[name],day);
      var paid=Math.min(fee,p.paid);
      var done=fee>0&&paid>=fee;
      return {id:"ship-"+day+"-"+name,day:day,ship:name,
        orders:num(r.success),
        totalOrders:num(r.success)+num(r.cancel)+num(r.ret)
          +num(r.partial)+num(r.holding),
        cod:num(r.cod),fee:fee,paid:paid,
        paidAt:done?p.paidAt:"",paidBy:done?p.paidBy:"",
        payDay:dmy(bkk(1)),
        st:done?"Đã thanh toán":"Chờ thanh toán",
        tone:done?"green":"amber"};
    });
  }
  function load(force){
    if(busy||!window.vitotApiFetch)return;
    if(!force&&cache&&cache.day===bkk(0)
      &&Date.now()-cache.at<60000)return;
    if(!force&&Date.now()-lastTry<15000)return;
    busy=true;lastTry=Date.now();
    var day=bkk(0),q="?from="+day+"&to="+day;
    Promise.all([
      window.vitotApiFetch("/api/legacy/ship-stats"+q)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/ship-pos-note-stats"+q)
        .catch(function(){return null;})
    ]).then(function(all){
      if(!all[0]&&!all[1])return;
      cache={day:day,at:Date.now(),rows:mergeRows(day,all[0],all[1])};
      state.ktShipPay=cache.rows;
    }).catch(function(){}).then(function(){
      busy=false;
      if(state.screen==="tra-phi-ship-nha"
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
  /* Thanh toán: ghi paid=fee hiện tại + người/giờ, lưu bền shared
     ktShipPay ngay; phí tăng thêm sau đó sẽ hiện còn phải trả. */
  if(typeof ktAct==="function"&&!ktAct.__vtShipPay86){
    var origKtAct=ktAct;
    ktAct=function(kind,arg,el){
      if(kind!=="kt-pay-ship")return origKtAct(kind,arg,el);
      var rows=(cache&&cache.day===bkk(0))?cache.rows:state.ktShipPay;
      var px=(rows||[]).filter(function(v){return v.id===arg;})[0];
      if(!px||!canPay()||num(px.fee)<=num(px.paid))return;
      var remain=num(px.fee)-num(px.paid),actor=me().name||"Kế toán";
      var doPay=function(){
        px.paid=num(px.fee);px.st="Đã thanh toán";px.tone="green";
        px.paidBy=actor;
        px.paidAt=new Date().toLocaleString("vi-VN",
          {timeZone:"Asia/Bangkok",hour12:false});
        state.ktShipPay=rows;
        if(cache)cache.rows=rows;
        if(typeof closeModal==="function")closeModal();
        var saved=window.vitotPersistSnapshot
          ?window.vitotPersistSnapshot("kt-pay-ship",
            "Thanh toán phí ship "+px.ship,{ship:px.ship,fee:px.fee},true)
          :Promise.resolve(false);
        Promise.resolve(saved).then(function(){
          if(typeof toast==="function")
            toast("ok","Đã thanh toán phí ship "+money(px.fee)
              +" cho "+px.ship);
        }).catch(function(){
          if(typeof toast==="function")
            toast("err","Chưa lưu được thanh toán, đã báo Admin.");
        });
        if(typeof renderPreservingScroll==="function")
          renderPreservingScroll();
      };
      if(typeof openModal==="function")
        openModal("Thanh toán phí ship",
          "Thanh toán "+money(remain)+" phí ship cho "+px.ship
          +" · "+num(px.orders)+" đơn đã giao ngày "+dmy(px.day||bkk(0))
          +" · trả riêng, không trừ vào COD · người thanh toán "+actor,
          "","Thanh toán",doPay);
      else doPay();
    };
    ktAct.__vtShipPay86=true;
  }
  CUSTOM.ktShipPay=function(){
    load(false);
    var day=bkk(0);
    var rows=(cache&&cache.day===day)?cache.rows
      :(state.ktShipPay||[]).filter(function(x){
        return x&&SHIP_NHA.indexOf(x.ship)>=0&&(!x.day||x.day===day);});
    if(!rows.length)rows=mergeRows(day,null,null);
    state.ktShipPay=rows;
    var totalFee=0,totalPaid=0,totalCod=0,totalOrders=0,totalDone=0;
    rows.forEach(function(x){
      totalFee+=num(x.fee);totalPaid+=num(x.paid);
      totalCod+=num(x.cod);totalOrders+=num(x.totalOrders||x.orders);
      totalDone+=num(x.orders);});
    var remain=Math.max(0,totalFee-totalPaid);
    var kpis=[
      ["truck","Tổng phí ship phải trả",
        money(totalFee).replace("đ","<small>đ</small>"),
        "Còn phải trả "+money(remain)+" · Đã thanh toán "+money(totalPaid),
        remain?"warn":""],
      ["receipt","COD",money(totalCod).replace("đ","<small>đ</small>"),
        totalDone+" đơn đã giao · nộp riêng, không trừ phí ship",""],
      ["list","Tổng đơn",totalOrders+" <small>đơn</small>",
        totalDone+" đơn đã giao hôm nay","",""]
    ];
    var h='<div class="kpi-grid admin-kpis">'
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
      var act=done
        ?'<button type="button" class="btn tinted sm" disabled>'
          +'<span class="btn-label">Đã thanh toán</span></button>'
        :'<button type="button" class="btn primary sm" data-act="kt-pay-ship"'
          +' data-arg="'+escH(x.id)+'"'+(canPay()&&con>0?"":" disabled")
          +'><span class="btn-label">Thanh toán</span></button>';
      return '<tr data-cat="'+(done?"da-tra":"cho-tra")+'" data-search="'
        +escH(x.ship+" ship nhà phí ship "+x.st)+'" data-orders="'
        +num(x.totalOrders||x.orders)+'" data-done="'+num(x.orders)
        +'" data-cod="'+num(x.cod)+'" data-fee="'+num(x.fee)
        +'" data-paid="'+num(x.paid)+'" data-con="'+con+'">'
        +(typeof dtNameCell==="function"
          ?dtNameCell("Ship",x.ship,"Ship nhà · phí thật POS")
          :'<td data-label="Ship"><b>'+escH(x.ship)+"</b></td>")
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
        +(num(x.paid)?escH(money(x.paid)):"—")+"</td>"
        +'<td class="dt-num" data-label="Còn phải trả">'
        +(con?'<span class="kt-num-neg">'+escH(money(con))+"</span>":"—")
        +"</td>"
        +(typeof dtCell==="function"
          ?dtCell("Ngày trả",escH(x.payDay||dmy(bkk(1))),"dt-center")
            +dtCell("Trạng thái",
              typeof pill==="function"?pill(x.st,x.tone):escH(x.st),
              "dt-center")
            +dtCell("Thao tác",'<div class="row-actions">'+act+"</div>",
              "dt-actions")
          :"<td>"+escH(x.payDay||"")+"</td><td>"+escH(x.st)
            +"</td><td>"+act+"</td>")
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
    h+=typeof dtPanel==="function"
      ?dtPanel("truck","green","Phí ship nhà · đơn "+dmy(day),
        typeof pill==="function"?pill("Trả ngày hôm sau","amber"):"",
        panelBody)
      :'<div class="panel"><h3>Phí ship nhà · đơn '+dmy(day)+"</h3>"
        +panelBody+"</div>";
    return h;
  };
})();
