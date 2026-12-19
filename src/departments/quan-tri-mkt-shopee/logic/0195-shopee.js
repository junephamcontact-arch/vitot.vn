"use strict";
function openLogin(){
  ensureOverlays();
  $("loginPin").value=""; $("loginPin").disabled=false;
  $("loginPin").type="password";
  $("loginEye").setAttribute("aria-pressed","false");
  $("loginSubmit").disabled=true;
  $("loginForgot").disabled=false;
  $("loginErr").classList.remove("on"); $("loginOk").classList.remove("on");
  $("loginStatus").classList.remove("on"); $("loginStatus").innerHTML="";
  $("loginForgotPanel").hidden=true;
  var send=$("loginForgotSend"); send.disabled=false;
  send.querySelector(".btn-label").textContent="Gửi yêu cầu tới Admin";
  $("loginOverlay").classList.add("on");
  setTimeout(function(){var i=$("loginPin"); if(i)i.focus({preventScroll:true});},60);
}
function openLocGate(){ ensureOverlays(); $("locSim").checked=false; $("locErr").classList.remove("on"); $("locOverlay").classList.add("on"); }
if($("loginDemoBtn")) $("loginDemoBtn").addEventListener("click",openLogin);
if($("locDemoBtn")) $("locDemoBtn").addEventListener("click",openLocGate);
/* ----- 8. Giám sát ship: chi tiết bảng dưới, đúng nhóm đơn ----- */
function shipLocOf(o,seedTxt){
  var seed=seedFromText(seedTxt+o.code);
  var streets=["Hàng Bạc, Hoàn Kiếm","phố Huế, Hai Bà Trưng","Kim Mã, Ba Đình","Nguyễn Trãi, Thanh Xuân","Cầu Giấy","Minh Khai, Hai Bà Trưng","Lạc Long Quân, Cầu Giấy","Trần Hưng Đạo, Hoàn Kiếm"];
  return {
    receive:streets[seed%streets.length],
    confirm:streets[(seed+3)%streets.length],
    km:(1.2+(seed%68)/10).toFixed(1).replace(".",",")
  };
}
function shipDetailOrders(name,key){
  var detail=shipMonOrderDetails(name,key);
  var orders=detail.orders.slice();
  if(key==="received") orders=orders.filter(function(o){return o.result==="Đã nhận";});
  if(state.shipMon.period!=="today"&&detail.totalCount>orders.length){
    var row=detail.row||{};
    orders=orderDetailsFor(name,detail.totalCount,
      key==="received"||key==="cod"?detail.totalCount:row.received||0,
      row.cod||0,row.fee||0,detail.totalCount,
      key==="received"?"Đã nhận":key==="cancel"?"Hủy":key==="ret"?"Hoàn":key==="partial"?"Hoàn 1 phần":key==="sent"?"Đã gửi hàng":key==="holding"?"Đang giữ":key==="cancelHold"?"Hủy giữ":null,
      name+"|"+key);
    if(key==="received") orders=orders.filter(function(o){return o.result==="Đã nhận";});
  }
  return {orders:orders,totalCount:orders.length,row:detail.row};
}
function shipDetailPanelHTML(){
  var d=state.shipMonDetail;
  if(!d) return "";
  var col=SHIP_MON_COLS.filter(function(c){return c[0]===d.key;})[0];
  var label=col?col[1]:d.key;
  var names=d.name==="Tất cả ship"?SHIP5.concat(["Ahamove"]):[d.name];
  var orders=[];
  names.forEach(function(n){
    shipDetailOrders(n,d.key).orders.forEach(function(o){ o.owner=o.owner||n; orders.push(o); });
  });
  var admin=isAdminLike();
  var rows=orders.map(function(o){
    var loc=shipLocOf(o,d.name);
    return '<tr data-search="'+esc(o.code+" "+o.cust+" "+o.phone+" "+o.addr+" "+o.owner)+'">'
      +dtCell("Đơn",'<b>'+esc(o.code)+'</b><span class="dt-sub">'+esc(o.owner)+'</span>',"dt-left")
      +dtCell("Khách",esc(o.cust)+'<span class="dt-sub"><a class="map-link" href="tel:'+esc(o.phone.replace(/[^0-9+]/g,""))+'">'+esc(o.phone)+'</a></span>',"dt-left dt-wrap")
      +dtCell("Địa chỉ",esc(o.addr),"dt-left dt-wrap")
      +dtCell("Kết quả",pill(o.result,resultTone(o.result)),"dt-center")
      +dtCell("COD",esc(fmtMoney(o.cod||0)),"dt-num")
      +dtCell("Phí book",esc(o.feeText||fmtMoney(o.fee||0)),"dt-num")
      +(admin?dtCell("Vị trí nhận",esc(loc.receive),"dt-left dt-wrap")
        +dtCell("Vị trí xác nhận",esc(loc.confirm),"dt-left dt-wrap")
        +dtCell("Cách cửa hàng",loc.km+" km","dt-num")
        +dtCell("Bản đồ",'<a class="map-link" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query='
          +encodeURIComponent(o.addr)+'">Mở bản đồ</a>',"dt-center"):"")
      +'</tr>';
  }).join("");
  var cols=[["Đơn","dt-left"],["Khách","dt-left"],["Địa chỉ","dt-left"],["Kết quả","dt-center"],["COD"],["Phí book"]];
  if(admin) cols=cols.concat([["Vị trí nhận","dt-left"],["Vị trí xác nhận","dt-left"],["Cách cửa hàng"],["Bản đồ","dt-center"]]);
  return '<div class="panel detail-below" id="shipDetailPanel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("route")+'</span><h3>'+esc(d.name)+" — "+esc(label)+'</h3>'
    +pill(orders.length+" đơn","green")
    +'<button type="button" class="btn gray sm" data-act="ship-mon-close"><span class="btn-label">Thu gọn</span></button></div>'
    +(orders.length
      ?dtPagedWrap(dtTable("Chi tiết đơn "+d.name+" "+label,cols,rows),"Chưa có đơn nào")
      :'<div class="empty short"><b>Chưa có đơn nào</b><p>Nhóm này đang bằng 0.</p></div>')
    +'</div>';
}
var v187OrigShipMonitor=CUSTOM.shipMonitor;
CUSTOM.shipMonitor=function(sc){
  var h=v187OrigShipMonitor(sc);
  /* Dòng TỔNG bấm được như từng ship */
  h=h.replace(/<tr class="total">([\s\S]*?)<\/tr>/,function(m,inner){
    var i=0;
    var cells=inner.replace(/<td data-label="([^"]*)">([^<]*)<\/td>/g,function(mm,lbl,val){
      var c=SHIP_MON_COLS[i++];
      if(!c) return mm;
      var num=val.replace(/[^0-9]/g,"")||"0";
      return '<td data-label="'+lbl+'"><button type="button" class="sm-num" data-act="ship-mon-detail" data-arg="Tất cả ship|'
        +c[0]+'|'+num+'" aria-label="'+lbl+' của tất cả ship: '+val+'">'+val+'</button></td>';
    });
    return '<tr class="total">'+cells+'</tr>';
  });
  return h+shipDetailPanelHTML();
};
/* ----- 9. Đối soát đối tác: bảng 8 cột, chi tiết dưới bảng ----- */
function partnerCustFee(p){
  var ratio=p.name==="SHIP VITOT"?1.12:p.name==="Ahamove"?1.05:1.18;
  return Math.round((p.fee||0)*ratio/1000)*1000;
}
CUSTOM.partnerRecon=function(){
  var rows=currentPartnerRows(),r=currentPartnerRange(),kind=partnerPeriodKind(r);
  var snapH=kind==="today"?snapSummaryHTML()
    +(isAdminLike()?'<p class="admin-note"><b>Snapshot 15/12 20:34</b> là số chốt ở hàng trên. Chi tiết từng ĐVVC chưa có trong snapshot nên bảng dưới chỉ để xem bố cục đối soát.</p>':""):"";
  var tot={total:0,success:0,cod:0,custFee:0,fee:0};
  rows.forEach(function(p){tot.total+=p.total;tot.success+=p.success;tot.cod+=p.cod;tot.fee+=p.fee;tot.custFee+=partnerCustFee(p);});
  var h=snapH+'<div class="partner-summary">'
    +'<div class="ps"><b>'+tot.total+' đơn</b><span>Tổng đơn</span></div>'
    +'<div class="ps"><b>'+tot.success+' đơn</b><span>Đã giao</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(tot.cod))+'</b><span>COD thành công</span></div>'
    +'<div class="ps"><b>'+esc(fmtMoney(tot.fee))+'</b><span>Phí book thực tế</span></div></div>';
  if(!rows.length) return h+'<div class="empty"><b>Chưa có ĐVVC nào giao đơn</b><p>Kỳ này chưa có đơn giao.</p></div>';
  var body=rows.map(function(p){
    var custFee=partnerCustFee(p),diff=custFee-p.fee;
    var share=tot.total?(p.total/tot.total*100).toFixed(1).replace(".",",")+"%":"0%";
    var open=state.partnerOpen===p.name;
    return '<tr data-cat="partner" class="'+(open?"row-open":"")+'" data-search="'+esc(p.name+" "+p.type)+'">'
      +dtNameCell("Đơn vị",p.name,p.type)
      +dtCell("Tổng đơn",p.total+" đơn","dt-num")
      +dtCell("Đã giao",p.success+" đơn","dt-num")
      +dtCell("COD thành công",esc(fmtMoney(p.cod)),"dt-num")
      +dtCell("Phí khách trả",esc(fmtMoney(custFee)),"dt-num")
      +dtCell("Phí book thực tế",esc(fmtMoney(p.fee)),"dt-num")
      +dtCell("Chênh lệch",esc((diff>=0?"+":"−")+fmtMoney(Math.abs(diff))),"dt-num")
      +dtCell("Tỉ trọng",share+'<span class="dt-sub"><button type="button" class="btn '+(open?"gray":"tinted")
        +' sm" data-act="partner-detail" data-arg="'+esc(p.name)+'"><span class="btn-label">'
        +(open?"Thu gọn":"Chi tiết")+'</span></button></span>',"dt-num")
      +'</tr>';
  }).join("");
  var totDiff=tot.custFee-tot.fee;
  var foot='<tr>'+dtTotalName("đơn vị",rows.length,"Cộng các đơn vị đang hiện")
    +dtCell("Tổng đơn",tot.total+" đơn","dt-num")
    +dtCell("Đã giao",tot.success+" đơn","dt-num")
    +dtCell("COD thành công",esc(fmtMoney(tot.cod)),"dt-num")
    +dtCell("Phí khách trả",esc(fmtMoney(tot.custFee)),"dt-num")
    +dtCell("Phí book thực tế",esc(fmtMoney(tot.fee)),"dt-num")
    +dtCell("Chênh lệch",esc((totDiff>=0?"+":"−")+fmtMoney(Math.abs(totDiff))),"dt-num")
    +dtCell("Tỉ trọng","100%","dt-num")+'</tr>';
  h+=dtPanel("truck","green",
    kind==="today"?"Đối soát đối tác · hôm nay "+fmtPartnerDate(r.from)
      :kind==="day"?"Đối soát đối tác · "+fmtPartnerDate(r.from)
      :"Đối soát đối tác · "+partnerRangeLabel(r),
    pill(rows.length+" đơn vị","grey"),
    dtPagedWrap(dtTable("Bảng đối soát đối tác giao",
      [["Đơn vị","dt-left"],["Tổng đơn"],["Đã giao"],["COD thành công"],
       ["Phí khách trả"],["Phí book thực tế"],["Chênh lệch"],["Tỉ trọng"]],
      body,foot),"Chưa có đơn vị nào"));
  var openP=rows.filter(function(p){return p.name===state.partnerOpen;})[0];
  if(openP){
    var orders=kind==="today"
      ?todayOrders().filter(function(o){return o.partner===openP.name&&(o.stage==="sent"||o.stage==="done");})
          .map(function(o){return orderDetailOf(o,o.ship||openP.name);})
      :orderDetailsFor(openP.name,openP.total,openP.success,openP.cod,openP.fee,openP.total,null,openP.name+" "+r.from+"_"+r.to);
    var orows=orders.map(function(o){
      return '<tr data-search="'+esc(o.code+" "+o.cust+" "+o.phone+" "+o.addr)+'">'
        +dtCell("Đơn",'<b>'+esc(o.code)+'</b>',"dt-left")
        +dtCell("Khách",esc(o.cust)+'<span class="dt-sub"><a class="map-link" href="tel:'
          +esc(o.phone.replace(/[^0-9+]/g,""))+'">'+esc(o.phone)+'</a></span>',"dt-left dt-wrap")
        +dtCell("Địa chỉ",esc(o.addr),"dt-left dt-wrap")
        +dtCell("Kết quả",pill(o.result,resultTone(o.result)),"dt-center")
        +dtCell("COD",esc(fmtMoney(o.cod||0)),"dt-num")
        +dtCell("Phí book",esc(o.feeText||fmtMoney(o.fee||0)),"dt-num")+'</tr>';
    }).join("");
    h+='<div class="panel detail-below"><div class="panel-head"><span class="chip blue">'+ic("eye")
      +'</span><h3>Chi tiết đơn '+esc(openP.name)+'</h3>'+pill(orders.length+" đơn","green")
      +'<button type="button" class="btn gray sm" data-act="partner-detail" data-arg="'+esc(openP.name)
      +'"><span class="btn-label">Thu gọn</span></button></div>'
      +(orders.length?dtPagedWrap(dtTable("Chi tiết đơn "+openP.name,
          [["Đơn","dt-left"],["Khách","dt-left"],["Địa chỉ","dt-left"],["Kết quả","dt-center"],["COD"],["Phí book"]],
          orows),"Chưa có đơn nào")
        :'<div class="empty short"><b>Chưa có đơn nào</b></div>')
      +'</div>';
  }
  return h;
};


/* ----- 10. Kho nhập/xuất nhiều sản phẩm, ảnh tùy chọn ----- */
var KHO_CATALOG=[
  ["Cua thịt Y8","CUA-Y8","kg",690000],["Bào ngư sống","BAO-NGU","con",52000],
  ["Tôm sú","TOM-SU","kg",350000],["Mực ống","MUC-ONG","kg",280000],
  ["Ghẹ xanh","GHE-XANH","kg",420000],["Cua gạch","CUA-GACH","con",180000],
  ["Cá hồi phi lê","CA-HOI","kg",520000],["Ốc hương","OC-HUONG","kg",310000]
];
/* ĐVT gõ mới trong phiếu: lưu vào danh sách đơn vị tính
   để lần sau chọn luôn, không trùng hoa/thường */
function khoRememberUnit(u){
  u=String(u||"").trim(); if(!u) return u;
  var list=state.khoSettings.units||(state.khoSettings.units=[]);
  var found=list.filter(function(x){return normText(x)===normText(u);})[0];
  return found||u;
}
function khoLineHTML(line){
  line=line||{};
  return '<tr class="kho-line">'
    +'<td data-label="Sản phẩm"><input class="kl-prod" list="khoCatalog" value="'+esc(line.prod||"")
    +'" placeholder="Gõ tên hoặc mã mẫu, ví dụ CUA-Y8" aria-label="Sản phẩm"></td>'
    +'<td data-label="Số lượng"><input class="kl-qty" type="number" min="0" step="any" value="'+esc(line.qty!=null?line.qty:"")+'" aria-label="Số lượng"></td>'
    +'<td data-label="ĐVT"><select class="kl-unit" aria-label="ĐVT tính">'
    +(function(){var us=(state.khoSettings.units||["kg","con"]).slice();var cur=line.unit||"kg";
      if(!us.some(function(u){return normText(u)===normText(cur);})) us.unshift(cur);
      return us.map(function(u){return '<option value="'+esc(u)+'"'+(normText(u)===normText(cur)?" selected":"")+'>'+esc(u)+'</option>';}).join("");})()
    +'</select></td>'
    +'<td data-label="Kg"><input class="kl-kg" type="number" min="0" step="any" value="'+esc(line.kg!=null?line.kg:"")+'" aria-label="Kg cân thực tế"></td>'
    +'<td data-label="Bì"><input class="kl-bi" type="number" min="0" step="any" value="'+esc(line.bi!=null?line.bi:0)+'" aria-label="Bì kg"></td>'
    +'<td class="kl-act"><button type="button" class="btn danger-tinted sm icon-only kl-del" aria-label="Xóa dòng này" title="Xóa dòng">'
    +ic("trash","sm")+'</button></td></tr>';
}
function khoReadLines(){
  return Array.prototype.map.call(document.querySelectorAll(".kho-line"),function(tr){
    function v(cls){ var el=tr.querySelector(cls); return el?el.value.trim():""; }
    var prodRaw=v(".kl-prod");
    var cat=KHO_CATALOG.filter(function(c){
      return normText(c[0])===normText(prodRaw)||normText(c[0]+" · "+c[1])===normText(prodRaw)
        ||normText(c[1])===normText(prodRaw);
    })[0];
    var qty=Number(v(".kl-qty"))||0,kg=Number(v(".kl-kg"))||0,bi=Number(v(".kl-bi"))||0;
    return {prod:cat?cat[0]:prodRaw,code:cat?cat[1]:"",qty:qty,unit:v(".kl-unit")||"kg",
      kg:kg,bi:bi};
  });
}
function khoRefreshTotals(){
  var lines=khoReadLines(),netKg=0;
  lines.forEach(function(l){
    if(l.kg>0) netKg+=Math.max(0,l.kg-l.bi);
  });
  var k=$("khoNetKg"); if(k) k.textContent=String(Math.round(netKg*100)/100).replace(".",",")+" kg";
  var n=$("khoLineCount"); if(n) n.textContent=lines.length+" dòng";
}
function openKhoMulti(kind,arg){
  var isIn=kind==="in";
  var seedLines=isIn
    ?[{prod:"Cua thịt Y8",qty:2,unit:"kg",kg:52.5,bi:2.5},
      {prod:"Bào ngư sống",qty:200,unit:"con",kg:"",bi:0}]
    :[{prod:"Cua thịt Y8",qty:1,unit:"kg",kg:10.5,bi:0.5},
      {prod:"Bào ngư sống",qty:20,unit:"con",kg:"",bi:0}];
  if(arg&&String(arg).indexOf("suggest|")===0){
    var g=state.khoSuggests.filter(function(x){return x.id===String(arg).slice(8);})[0];
    if(g) seedLines=[{prod:g.prodLabel,qty:g.qtyNum,unit:g.unit,kg:g.unit==="kg"?g.qtyNum:"",bi:0}];
  }
  var units=(state.khoSettings.units||["Khối lượng","Hộp","Con","Gói","Khay","Set 10 con","Chai","Bao","kg","thùng"]).slice();
  var khoPhoto={url:"",via:""};
  var body='<datalist id="khoCatalog">'
    +KHO_CATALOG.map(function(c){return '<option value="'+esc(c[0]+" · "+c[1])+'"></option>';}).join("")+'</datalist>'
    +'<datalist id="khoUnits">'+units.map(function(u){return '<option value="'+esc(u)+'"></option>';}).join("")+'</datalist>'
    +'<div class="field"><label for="khoWarehouse">'+(isIn?"Kho nhập":"Kho xuất")+'</label>'
    +'<select id="khoWarehouse" aria-label="'+(isIn?"Kho nhập":"Kho xuất")+'">'
    +'<option value="Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân" selected>Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân</option>'
    +'</select><div class="field-hint">Mặc định như POS · đổi được, lưu theo phiếu</div></div>'
    +'<table class="kho-lines" aria-label="Dòng hàng '+(isIn?"nhập":"xuất")+'"><thead><tr>'
    +'<th>Sản phẩm</th><th>Số lượng</th><th>ĐVT</th><th>Kg</th><th>Bì</th><th></th>'
    +'</tr></thead><tbody id="khoLinesBody">'+seedLines.map(khoLineHTML).join("")+'</tbody></table>'
    +'<div class="row-actions" style="margin-top:10px">'
    +'<button type="button" class="btn gray sm" id="khoAddLine">'+ic("plus","sm")+'<span class="btn-label">Thêm dòng</span></button></div>'
    +(!isIn?fieldHTML(["why","Lý do xuất","select",["Theo nhu cầu hôm nay","Sang chế biến","Khác"]]):"")
    +'<div class="field"><label>Ảnh '+(isIn?"nhập":"xuất")+' hàng (tùy chọn)</label>'
    +'<div class="photo-box" id="khoPhotoBox"><div id="khoPhotoInner">'+ic("camera")
    +'<div>Chưa có ảnh · chụp trực tiếp hoặc tải ảnh lên, không có ảnh vẫn lưu được phiếu</div>'
    +'<div class="proof-actions">'
    +'<button type="button" class="btn tinted sm" id="khoPhotoCapture">'+ic("camera")+'Chụp ảnh</button>'
    +'<button type="button" class="btn gray sm" id="khoPhotoUpload">'+ic("img")+'Tải ảnh lên</button>'
    +'</div></div></div>'
    +'<input type="file" id="khoPhotoCaptureInput" accept="image/*" capture="environment" hidden>'
    +'<input type="file" id="khoPhotoUploadInput" accept="image/*" hidden></div>'
    +'<p class="report-note">ĐVT tính chọn từ danh sách Cấu hình vận hành · thêm, sửa, xóa ĐVT ở Cài đặt.</p>'
    +'<div class="kho-total"><span id="khoLineCount"></span><span>Tổng kg sau bì <b id="khoNetKg"></b></span></div>';
  openModal(isIn?"Tạo phiếu nhập nhiều sản phẩm":"Tạo phiếu xuất nhiều sản phẩm",
    "Tìm gõ tên/mã mẫu · ĐVT chọn hoặc gõ mới · thêm/xóa dòng nhanh",
    body,isIn?"Lưu phiếu nhập":"Lưu phiếu xuất",function(){
      var lines=khoReadLines().filter(function(l){return l.prod;});
      if(!lines.length){ toast("err","Chưa có dòng hàng nào"); return; }
      var bad=lines.filter(function(l){
        return (l.qty<=0&&l.kg<=0)||(l.kg>0&&l.bi>l.kg);
      })[0];
      if(bad){ toast("err","Dòng "+bad.prod+" chưa đúng số lượng/kg/bì, kiểm tra lại"); return; }
      if(!isIn){
        var over=lines.filter(function(l){
          var x=typeof invFind==="function"?invFind(l.prod):null;
          if(!x) return false;
          var delta=l.kg>0?Math.max(0,l.kg-l.bi):l.qty;
          if(l.kg<=0&&l.unit!==x.unit) return false;
          return delta>x.real+0.001;
        })[0];
        if(over){
          var ox=invFind(over.prod);
          toast("err","Xuất vượt tồn: "+over.prod+" còn "
            +fmtQty(ox.real)+" "+ox.unit+", giảm số lượng xuất lại");
          return;
        }
      }
      var hasPhoto=!!khoPhoto.url;
      var list=isIn?state.stockIn:state.stockOut;
      var id=nextSlipId(isIn?"PN":"PX",list);
      var whyEl=$("f_why");
      var slip={id:id,prod:lines[0].prod+(lines.length>1?" +"+(lines.length-1)+" sản phẩm":""),
        qty:String(lines[0].kg>0?lines[0].kg:lines[0].qty),unit:lines[0].unit,
        why:isIn?"":(whyEl?whyEl.value:"Theo nhu cầu hôm nay"),
        warehouse:(($("khoWarehouse")||{}).value||"Hà Nội - 263 Hoàng Văn Thái, Thanh Xuân"),
        by:MY_KHO,time:nowTime()+" hôm nay",status:isIn?"Đã nhập":"Đã xuất",tone:"green",
        photo:khoPhoto.url,photoLabel:hasPhoto?("Ảnh "+(isIn?"nhập":"xuất")+" hàng "+lines[0].prod):"",
        hasPhoto:hasPhoto,note:"",expect:"",cancelled:"",lines:lines};
      list.unshift(slip);
      lines.forEach(function(l){
        l.unit=khoRememberUnit(l.unit);
        var x=typeof invFind==="function"?invFind(l.prod):null;
        if(x){
          var delta=l.kg>0?Math.max(0,l.kg-l.bi):l.qty;
          x.book=Math.round((x.book+(isIn?delta:-delta))*100)/100;
          x.real=Math.round((x.real+(isIn?delta:-delta))*100)/100;
          if(x.history) x.history.unshift({time:slip.time,by:MY_KHO,
            txt:"Phiếu "+(isIn?"nhập":"xuất")+" "+id+(hasPhoto?" kèm ảnh":" không ảnh"),delta:isIn?delta:-delta});
        }
      });
      if(arg&&String(arg).indexOf("suggest|")===0){
        var sg=state.khoSuggests.filter(function(x){return x.id===String(arg).slice(8);})[0];
        if(sg) sg.status="Đã nhập";
      }
      pushActivity(MY_KHO,(isIn?"Tạo phiếu nhập ":"Tạo phiếu xuất ")+id,
        lines.length+" dòng"+(hasPhoto?" · có ảnh":" · không ảnh"));
      pushNotif("kho","he-thong",MY_KHO+(isIn?" đã tạo phiếu nhập ":" đã tạo phiếu xuất ")+id,
        lines.map(function(l){return l.prod;}).join(", ")+" · "+lines.length
        +" dòng · tồn đã cập nhật");
      pushNotif("admin","he-thong",MY_KHO+(isIn?" đã tạo phiếu nhập ":" đã tạo phiếu xuất ")+id,
        lines.length+" dòng"+(hasPhoto?" · có ảnh kèm phiếu":" · không ảnh"));
      closeModal();
      toast("ok","Đã tạo phiếu "+id+" · "+lines.length+" dòng");
      renderPreservingScroll();
    });
  var modal=document.querySelector(".modal"); if(modal) modal.classList.add("wide");
  function bindLines(){
    document.querySelectorAll(".kho-line input,.kho-line select").forEach(function(inp){
      inp.addEventListener("input",khoRefreshTotals);
      if(inp.classList.contains("kl-unit")&&!inp._khoUnitBound){
        inp._khoUnitBound=true;
        inp.addEventListener("change",function(){
          var u=khoRememberUnit(inp.value);
          if(u&&inp.value!==u) inp.value=u;
        });
      }
      inp.addEventListener("change",function(){
        if(inp.classList.contains("kl-prod")){
          var cat=KHO_CATALOG.filter(function(c){
            return normText(c[0]+" · "+c[1])===normText(inp.value)||normText(c[1])===normText(inp.value);
          })[0];
          if(cat){
            inp.value=cat[0];
            var tr=inp.closest(".kho-line");
            var u=tr.querySelector(".kl-unit");
            if(u&&!u.value) u.value=khoRememberUnit(cat[2]);
          }
        }
        khoRefreshTotals();
      });
    });
    document.querySelectorAll(".kl-del").forEach(function(btn){
      btn.addEventListener("click",function(){
        if(document.querySelectorAll(".kho-line").length<=1){
          toast("err","Phiếu cần ít nhất 1 dòng hàng"); return;
        }
        btn.closest(".kho-line").remove(); khoRefreshTotals();
      });
    });
  }
  $("khoAddLine").addEventListener("click",function(){
    $("khoLinesBody").insertAdjacentHTML("beforeend",khoLineHTML({unit:"kg",bi:0}));
    bindLines(); khoRefreshTotals();
    var last=document.querySelector(".kho-line:last-child .kl-prod");
    if(last) last.focus({preventScroll:true});
  });
  function khoPhotoPick(input){ input.value=""; input.click(); }
  function bindKhoPhotoButtons(){
    var cap=$("khoPhotoCapture"),up=$("khoPhotoUpload"),del=$("khoPhotoDelete");
    if(cap) cap.addEventListener("click",function(){ khoPhotoPick($("khoPhotoCaptureInput")); });
    if(up) up.addEventListener("click",function(){ khoPhotoPick($("khoPhotoUploadInput")); });
    if(del) del.addEventListener("click",function(){
      if(khoPhoto.url) URL.revokeObjectURL(khoPhoto.url);
      khoPhoto.url=""; khoPhoto.via="";
      $("khoPhotoBox").className="photo-box";
      $("khoPhotoInner").innerHTML=ic("camera")
        +'<div>Chưa có ảnh · chụp trực tiếp hoặc tải ảnh lên, không có ảnh vẫn lưu được phiếu</div>'
        +'<div class="proof-actions">'
        +'<button type="button" class="btn tinted sm" id="khoPhotoCapture">'+ic("camera")+'Chụp ảnh</button>'
        +'<button type="button" class="btn gray sm" id="khoPhotoUpload">'+ic("img")+'Tải ảnh lên</button></div>';
      bindKhoPhotoButtons();
    });
  }
  function onKhoPhotoFile(input,via){
    var file=input.files&&input.files[0]; if(!file) return;
    if(file.type&&file.type.indexOf("image/")!==0){
      toast("err","Ảnh chưa đúng định dạng, chụp hoặc tải ảnh khác"); return;
    }
    if(khoPhoto.url) URL.revokeObjectURL(khoPhoto.url);
    khoPhoto.url=URL.createObjectURL(file); khoPhoto.via=via;
    $("khoPhotoBox").className="photo-box done";
    $("khoPhotoInner").innerHTML='<img class="proof-preview" src="'+khoPhoto.url
      +'" alt="Ảnh '+(isIn?"nhập":"xuất")+' hàng vừa '+(via==="Ảnh chụp"?"chụp":"tải lên")+'">'
      +'<div>Đã có ảnh · '+esc(via)+' · xem trước ở trên, chưa đúng thì chụp/tải lại hoặc xóa ảnh</div>'
      +'<div class="proof-actions">'
      +'<button type="button" class="btn tinted sm" id="khoPhotoCapture">'+ic("camera")+'Chụp lại</button>'
      +'<button type="button" class="btn gray sm" id="khoPhotoUpload">'+ic("img")+'Tải ảnh khác</button>'
      +'<button type="button" class="btn danger-tinted sm" id="khoPhotoDelete">'+ic("trash","sm")+'Xóa ảnh</button></div>';
    bindKhoPhotoButtons();
  }
  bindKhoPhotoButtons();
  $("khoPhotoCaptureInput").addEventListener("change",function(){ onKhoPhotoFile(this,"Ảnh chụp"); });
  $("khoPhotoUploadInput").addEventListener("change",function(){ onKhoPhotoFile(this,"Ảnh tải lên"); });
  bindLines(); khoRefreshTotals();
}
/* Thẻ phiếu: ảnh tùy chọn, không ghi cứng "đã có ảnh" */
stockCardHTML=function(kind,s){
  var title=(kind==="in"?"Phiếu nhập ":"Phiếu xuất ")+s.prod;
  var sub=s.qty+" "+s.unit+(s.warehouse?" · Kho nhập: "+s.warehouse:"")+(s.why?" · "+s.why:"")+" · "+s.time
    +(s.lines?" · "+s.lines.length+" dòng":"");
  var acts=[["Chi tiết","stock-detail",kind+"|"+s.id,"gray","eye"]];
  if(kind==="out"&&s.why==="Sang chế biến"&&s.status==="Còn tồn")
    acts.unshift(["Mở chế biến","go","kho:che-bien","tinted","refresh"]);
  var hasPhoto=s.hasPhoto!=null?s.hasPhoto:!!s.photoLabel;
  return '<div class="card item-card stock-card" data-search="'+esc(s.id+" "+title+" "+s.prod+" "+s.by+" "+(s.why||"")+" "+s.status+" "+s.time)+'">'
    +'<div class="stock-main">'+(hasPhoto?stockPhotoHTML(kind,s):"")
    +'<div class="stock-info"><h4>'+esc(s.id)+' · '+esc(s.prod)+' '+pill(s.cancelled?"Đã hủy":s.status,s.cancelled?"red":s.tone)+'</h4>'
    +'<div class="c-sub">'+esc(sub)+'</div>'
    +actorLineHTML([(kind==="in"?"Người nhập: ":"Người xuất: ")+"<b>"+esc(s.by)+"</b>",
      hasPhoto?"Có ảnh kèm phiếu":"Không ảnh (tùy chọn)"])
    +'</div></div><div class="row-actions">'+acts.map(function(a){return actBtn(a,true);}).join("")+'</div></div>';
};
openStockDetail=function(kind,id){
  var s=findStockSlip(kind,id);
  if(!s){ toast("err","Chưa mở được phiếu này, đã báo Admin"); return; }
  var hasPhoto=s.hasPhoto!=null?s.hasPhoto:!!s.photoLabel;
  var rows="";
  if(s.photo) rows+='<div class="stock-detail-photo"><img src="'+esc(s.photo)
    +'" alt="'+esc(s.photoLabel||("Ảnh phiếu "+s.id))+'"></div>';
  if(s.lines&&s.lines.length){
    rows+='<table class="kho-lines" aria-label="Dòng hàng phiếu '+esc(s.id)+'"><thead><tr>'
      +'<th>Sản phẩm</th><th>Số lượng</th><th>ĐVT</th><th>Kg</th><th>Bì</th><th></th></tr></thead><tbody>'
      +s.lines.map(function(l){
        return '<tr><td data-label="Sản phẩm"><b>'+esc(l.prod)+'</b>'+(l.code?' <span class="dt-sub">'+esc(l.code)+'</span>':"")+'</td>'
          +'<td data-label="Số lượng">'+esc(l.qty||"—")+'</td><td data-label="ĐVT">'+esc(l.unit)+'</td>'
          +'<td data-label="Kg">'+esc(l.kg||"—")+'</td><td data-label="Bì">'+esc(l.bi||0)+'</td>'
          +'<td class="kl-act"></td></tr>';
      }).join("")+'</tbody></table>'
      +'<div class="kho-total"><span>'+s.lines.length+' dòng</span><span>Tổng kg sau bì <b>'
      +esc(String(Math.round(s.lines.reduce(function(a,l){return a+(l.kg>0?Math.max(0,l.kg-(l.bi||0)):0);},0)*100)/100).replace(".",","))+' kg</b></span></div>';
  }
  rows+='<div class="d-row"><span>Người tạo phiếu</span><b>'+esc(s.by)+'</b></div>'
    +'<div class="d-row"><span>Thời gian tạo</span><b>'+esc(s.time)+'</b></div>'
    +'<div class="d-row"><span>Trạng thái</span><b>'+esc(s.cancelled?"Đã hủy":s.status)+'</b></div>'
    +(s.cancelled?'<div class="d-row"><span>Hủy phiếu</span><b>'+esc(s.cancelled)+'</b></div>':"")
    +'<div class="d-row"><span>Ảnh chụp</span><b>'+(hasPhoto?"Đã có ảnh kèm phiếu":"Không ảnh (tùy chọn)")+'</b></div>'
    +'<div class="d-row"><span>Xóa phiếu</span><b>Chỉ Admin xóa kèm lý do</b></div>';
  openModal((kind==="in"?"Phiếu nhập ":"Phiếu xuất ")+s.prod+" · "+s.id,
    (kind==="in"?"Nhập hàng":"Xuất hàng")+" · "+s.by+" tạo phiếu · "+s.time,rows,"",null);
  var modal=document.querySelector(".modal"); if(modal&&s.lines) modal.classList.add("wide");
};
/* ----- 12. Admin Dữ liệu hệ thống ----- */
/* Số Neon thật Neon Console 08:14 18/12/2026, kỳ từ 03/12, đặt lại 01/01 */
