"use strict";
/* v2.201226.3 (June 20/12/2026): Sale không tìm được sản phẩm cân.
   Gốc: ô tìm chỉ đọc state.inventory (Sale không nạp) + 8 sản phẩm
   demo. Luồng cũ: sản phẩm POS kéo một lần về Neon
   (pos_stock_snapshot + sổ Kho), sau đó tìm trên Neon, không gọi
   POS nữa. Lớp này tìm qua /api/legacy/kho/products?src=warehouse
   (backend đọc snapshot Neon + sổ Kho, blind không lộ tồn cho Sale
   ngoài số cân cần), gộp vào state.inventory rồi vẽ lại gợi ý. */
(function(){
  var timer=null,seq=0,preloaded=false;
  function authed(){return document.body.classList.contains("authed")
    &&window.vitotApiFetch;}
  function merge(items){
    state.inventory=state.inventory||[];
    var by={};
    state.inventory.forEach(function(x){by[x.prod]=x;});
    (items||[]).forEach(function(i){
      var name=i.label||i.name||"";if(!name)return;
      var row=by[name]||{prod:name,min:0,checkedBy:"",
        checkTime:"",history:[]};
      row.unit=i.unit||row.unit||"Kg";
      row.code=i.sampleCode||i.sku||i.code||row.code||"";
      row.warehouse=i.warehouse||row.warehouse||"";
      if(i.actualStock!=null){row.real=i.actualStock;row.qty=i.actualStock;}
      if(i.balance!=null)row.book=i.balance;
      if(row.real==null){row.real=0;row.qty=0;}
      if(!by[name]){by[name]=row;state.inventory.push(row);}
    });
  }
  function search(q,input){
    if(!authed())return;
    var my=++seq;
    window.vitotApiFetch("/api/legacy/kho/products?src=warehouse"
      +"&blind=1&stock=1&limit=20&q="+encodeURIComponent(q||""))
    .then(function(j){
      if(my!==seq)return;
      merge(j&&j.items);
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
  if(window.vitotWhenAuthed)window.vitotWhenAuthed(preload);
  setTimeout(preload,1500);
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
