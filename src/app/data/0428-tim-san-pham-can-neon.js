"use strict";
/* v2.201226.3 (June 20/12/2026): Sale không tìm được sản phẩm cân.
   Gốc: ô tìm chỉ đọc state.inventory (Sale không nạp) + 8 sản phẩm
   demo. Luồng cũ: sản phẩm POS kéo một lần về Neon
   (pos_stock_snapshot + sổ Kho), sau đó tìm trên Neon, không gọi
   POS nữa. v2.201226.8 (Sale Tâm tìm Tôm hùm bông không ra):
   src=warehouse chỉ có hàng ĐÃ nhập sổ Kho, sản phẩm có trong
   danh mục Neon snapshot nhưng chưa nhập sổ thì mất. Nay tìm
   song song cả hai nguồn Neon: sổ Kho (kèm tồn cân) + danh mục
   snapshot (src=pos, blind che tồn), gộp trùng theo tên+mã. */
(function(){
  var timer=null,seq=0,preloaded=false,cache={};
  function authed(){return document.body.classList.contains("authed")
    &&window.vitotApiFetch;}
  function merge(items){
    state.inventory=state.inventory||[];
    var by={};
    state.inventory.forEach(function(x){
      by[String(x.prod||"").toLowerCase()+"|"
        +String(x.code||"").toLowerCase()]=x;});
    (items||[]).forEach(function(i){
      var name=i.label||i.name||"";if(!name)return;
      var code=String(i.sampleCode||"").trim();
      var key=name.toLowerCase()+"|"+String(code).toLowerCase();
      var row=by[key]||state.inventory.filter(function(x){
          return String(x.prod||"").toLowerCase()===name.toLowerCase();})[0]
        ||{prod:name,min:0,checkedBy:"",checkTime:"",history:[]};
      row.prod=name;
      if(!row.unit)row.unit=i.unit||"Kg";
      if(!row.code)row.code=code;
      if(i.sku)row.sku=i.sku;
      if(i.barcode)row.barcode=i.barcode;
      row.sampleCode=String(i.sampleCode||"").trim();row.code=row.sampleCode;
      row.posActive=i.posActive;row.posStatus=i.posStatus||"";
      if(i.variant||i.attribute)row.attribute=i.variant||i.attribute;
      if(i.price)row.price=i.price;
      if(i.imageUrl||i.image)row.imageUrl=i.imageUrl||i.image;
      if(i.incoming!=null)row.incoming=i.incoming;
      if(i.sellable!=null)row.sellable=i.sellable;
      if(i.weight)row.weight=i.weight;
      if(!row.warehouse)row.warehouse=i.warehouse||"";
      var stock=i.stock!=null?i.stock:(i.remain!=null?i.remain:
        (i.storeStock!=null?i.storeStock:(i.actualStock!=null?i.actualStock:
        (i.balance!=null?i.balance:i.posStock))));
      if(stock!=null){row.real=stock;row.qty=stock;row.stock=stock;}
      if(i.balance!=null)row.book=i.balance;
      /* Thiếu tồn thật giữ null để thẻ hiện Tồn: —, không bịa 0. */
      if(!by[key]){by[key]=row;
        if(state.inventory.indexOf(row)<0)state.inventory.push(row);}
    });
  }
  function search(q,input){
    if(!authed())return;
    var ck=String(q||"").trim().toLowerCase();
    if(cache[ck]&&Date.now()-cache[ck]<60000){ /* v106 cache tìm sản phẩm 60 giây */
      if(input&&document.contains(input)
          &&typeof comboRenderMenu==="function"){
        var c0=input.closest("[data-prod-combo]");
        if(c0)comboRenderMenu(c0,false);}
      return;}
    var my=++seq;
    var enc=encodeURIComponent(q||"");
    Promise.all([
      window.vitotApiFetch("/api/legacy/kho/products?src=warehouse"
        +"&blind=1&stock=1&limit=20&q="+enc)
        .catch(function(){return null;}),
      window.vitotApiFetch("/api/legacy/kho/products?src=pos"
        +"&blind=1&limit=20&q="+enc)
        .catch(function(){return null;})
    ]).then(function(all){
      if(all[0]||all[1])cache[ck]=Date.now();
      if(my!==seq)return;
      window.__vtWeighProdDiag={q:q||"",
        warehouse:all[0]&&all[0].items?all[0].items.length:null,
        catalog:all[1]&&all[1].items?all[1].items.length:null,
        at:Date.now()};
      merge(all[0]&&all[0].items);
      merge(all[1]&&all[1].items);
      if(input&&document.contains(input)
          &&typeof comboRenderMenu==="function"){
        var combo=input.closest("[data-prod-combo]");
        if(combo)comboRenderMenu(combo,false);
      }
    }).catch(function(){});
  }
  function preload(){
    if(preloaded||!authed())return;
    var u=window.VITOT_AUTH_USER||{};
    if(u.dept!=="sale"&&state.dept!=="sale")return;
    preloaded=true;search("",null);
  }
  /* v106: không preload sản phẩm cân lúc Sale đăng nhập; chạm ô
     tìm sản phẩm (focusin) mới nạp hai nguồn như cũ. */
  document.addEventListener("input",function(e){
    var input=e.target;
    if(!input||!input.classList
        ||!input.classList.contains("weigh-prod"))return;
    clearTimeout(timer);
    var q=input.value||"";
    timer=setTimeout(function(){search(q,input);},250);
  },true);
  document.addEventListener("focusin",function(e){
    var input=e.target;
    if(input&&input.classList
        &&input.classList.contains("weigh-prod"))
      search(input.value||"",input);
  },true);
  window.vitotSearchWeighProductsNeon=search;
})();
