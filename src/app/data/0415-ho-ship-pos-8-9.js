/* v74: hồ Ship chỉ kéo POS Đang đóng hàng (8) + Chờ chuyển hàng (9).
   Màn Ship trước đây chỉ đọc Neon/workflow cũ, không gọi hồ POS thật
   nên đơn mới như 252068 ở status 8 không hiện. */
(function(){
  "use strict";
  var busy=false,sig="",timer=null;
  function authed(){return document.body.classList.contains("authed")&&window.vitotApiFetch;}
  function stageOf(o,fallback){
    var st=Number(o&&o.status);
    return st===8?"dong":st===9?"cho":st===2?"sent":fallback;
  }
  function mapCard(o,stage,ship){
    var items=(Array.isArray(o.items)?o.items:[]).map(function(it){
      if(Array.isArray(it))return it;
      return [String(it.name||it.product_name||"Sản phẩm"),
        "x"+(Number(it.qty||it.quantity)||1)];
    });
    return {code:String(o.code||o.id),cust:o.customer||"",phone:o.phone||"",
      phoneStatus:o.phoneStatus||"",addr:o.address||"",note:o.printNote||"",
      items:items,total:Number(o.cod)||0,cod:Number(o.cod)||0,
      fee:Number(o.partnerFee)||0,stage:stageOf(o,stage),
      state:o.statusName||(stage==="dong"?"Đang đóng hàng":"Chờ chuyển hàng"),
      ship:ship||"",sale:o.saleCreatorName||o.saleName||"",
      createdAt:o.createdAt||"",day:"today",history:[],
      receive:ship?"hold":"",photo:!!o.proofPhotoId,
      proofPhotoId:o.proofPhotoId||"",holdStage:o.holdStage||""};
  }
  function apply(j){
    if(!j||j.connected===false)return;
    var mine=(j.mine||[]).concat(j.exceptions||[]).map(function(o){
      return mapCard(o,"cho",typeof MY_SHIP!=="undefined"?MY_SHIP:"");
    });
    var pool=(j.packing||[]).map(function(o){return mapCard(o,"dong","");})
      .concat((j.waiting||[]).map(function(o){return mapCard(o,"cho","");}));
    var seen={},fresh=[];
    mine.concat(pool).forEach(function(o){
      if(!o.code||seen[o.code])return;seen[o.code]=1;fresh.push(o);
    });
    var nextSig=JSON.stringify(fresh.map(function(o){
      return [o.code,o.stage,o.ship,o.cod,o.phone,o.cust];}));
    var keep=(state.orders||[]).filter(function(o){
      return o.stage==="done"&&!seen[o.code];});
    state.orders=fresh.concat(keep);
    try{
      SNAP.dangDong=fresh.filter(function(o){return o.stage==="dong"&&!o.ship;}).length;
      SNAP.choChuyen=fresh.filter(function(o){return o.stage==="cho"&&!o.ship;}).length;
    }catch(e){}
    if(nextSig!==sig){
      sig=nextSig;
      if(typeof renderPreservingScroll==="function")renderPreservingScroll();
      else if(typeof render==="function")render();
    }
  }
  function load(fresh){
    if(busy||!authed()||state.dept!=="ship")return Promise.resolve();
    busy=true;
    return window.vitotApiFetch("/api/legacy/ship-pos/orders"+(fresh?"?fresh=1":""))
      .then(apply).catch(function(){}).then(function(){busy=false;});
  }
  window.vitotLoadShipPool89=load;
  function tick(){load(false);}
  timer=setInterval(tick,15000);
  document.addEventListener("visibilitychange",function(){
    if(!document.hidden)load(false);});
  setTimeout(function(){load(true);},800);
})();
