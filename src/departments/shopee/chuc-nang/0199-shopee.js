"use strict";
CUSTOM.khoHome=function(){
  var alerts=invAlerts();
  var wait=sortedWeighTickets().filter(function(t){return pendingWeighLines(t).length;});
  var h='<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("alert")+'</span><h3>Cảnh báo tồn ('+alerts.length+')</h3></div><div class="rows">'
    +(alerts.length?alerts.map(function(a){
        return rowHTML({t:a.x.prod+" "+a.kind.toLowerCase(),s:a.x.checkedBy+" kiểm gần nhất · "+a.txt,
          amt:fmtQty(a.x.real)+" "+a.x.unit,badge:[a.kind,a.tone],
          acts:[a.kind==="Lệch tồn"?["Giải trình","go","kho:kiem-kho","primary","edit"]:["Đề xuất nhập","go","kho:de-xuat-nhap","tinted","in"]]});
      }).join(""):rowHTML({t:"Tồn kho ổn định",s:"Không có mặt hàng hết hoặc lệch tồn",badge:["Ổn","green"],acts:[]}))
    +'</div></div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scale")+'</span><h3>Phiếu chờ cân ('+wait.length+')</h3></div>';
  if(!wait.length) h+='<div class="empty"><b>Đã cân xong hết</b><p>Không còn phiếu cân nào chờ.</p></div>';
  else h+='<div class="rows">'+wait.map(function(t){
    var pend=pendingWeighLines(t);
    return rowHTML({t:t.id+" · "+pend.map(function(l){return l.prod;}).join(", "),
      s:"Sale "+t.sale+" tạo phiếu lúc "+t.created+(t.wait?" · "+t.wait:"")+" · chờ Kho cân",
      badge:["Chờ cân","amber"],
      acts:[["Cân + chụp ảnh","form:weigh-do",t.id,"primary","camera"]]});
  }).join("")+'</div>';
  var diff=state.khoChecks.filter(function(c){return c.status==="Chờ giải trình"||c.status==="Đã giải trình";}).length;
  h+='</div><div class="panel"><div class="panel-head"><span class="chip teal">'+ic("list")+'</span><h3>Kho hôm nay</h3></div><div class="rows">'
    +rowHTML({t:"Nhập hàng hôm nay",s:todaySlips(state.stockIn).length+" phiếu nhập đều có ảnh chụp"+(state.stockIn[0]?" · mới nhất "+state.stockIn[0].by+" nhập "+state.stockIn[0].prod.toLowerCase()+" "+state.stockIn[0].qty+" "+state.stockIn[0].unit:""),
      badge:["Đã nhập","green"],acts:[["Nhập hàng","go","kho:nhap-hang","tinted","in"]]})
    +rowHTML({t:"Xuất hàng hôm nay",s:todaySlips(state.stockOut).length+" phiếu xuất đều có ảnh chụp · xuất theo nhu cầu và sang chế biến",
      badge:["Đã xuất","green"],acts:[["Xuất hàng","go","kho:xuat-hang","tinted","out"]]})
    +rowHTML({t:"Kiểm kho",s:state.khoChecks.length+" phiếu kiểm · "+diff+" phiếu lệch chờ giải trình / duyệt",
      badge:[diff?"Chờ xử lí":"Khớp tồn",diff?"amber":"green"],acts:[["Kiểm kho","go","kho:kiem-kho","tinted","list"]]})
    +rowHTML({t:"Chế biến",s:state.khoProcess.filter(function(b){return b.status==="Đang chế biến";}).length+" mẻ đang chế biến · phần dư ghi riêng, hàng hủy kèm ảnh + lý do",
      badge:["Đang chế biến","blue"],acts:[["Chế biến","go","kho:che-bien","tinted","refresh"]]})
    +rowHTML({t:"Đối soát trừ kho",s:state.recon.closed?state.recon.closedBy+" đã chốt phiên · phiếu xuất trừ kho "+state.recon.slipId+" đã tạo"
        :state.recon.by+" quét đối soát · "+state.recon.matchedCount+" dòng khớp, "+state.recon.mismatch.length+" dòng không khớp chờ June (Admin)",
      badge:[state.recon.closed?"Đã chốt phiên":"Chưa chốt phiên",state.recon.closed?"green":"amber"],
      acts:[["Đối soát","go","kho:doi-soat","primary","scan"]]})
    +'</div></div>';
  return h;
};

/* Phiếu cân phía Kho: thẻ 2 thẻ/1 dòng, Cân + chụp ảnh thẳng hàng
   Báo hết hàng, phiếu chờ lâu nhất ở đầu, Kho không có nút xóa */
CUSTOM.khoWeigh=function(){
  var h='<div class="weigh-grid" data-paged data-filter="all">';
  sortedWeighTickets().forEach(function(t){
    updateWeighStatus(t);
    var pend=pendingWeighLines(t);
    var het=t.lines.filter(function(l){return l.st==="het"||l.st==="da-dat";});
    var doneLines=t.lines.filter(function(l){return l.st==="da-can"||l.st==="da-lay";});
    h+='<div class="weigh-card" data-search="'+esc(t.id+" "+t.sale+" "+t.lines.map(function(l){return l.prod;}).join(" ")+" "+t.status)+'">'
      +'<h4>'+esc(t.id)+' · '+esc(t.prod)+'</h4><div class="c-sub">Sale '+esc(t.sale)+' tạo phiếu</div>'
      +weighTimeHTML(t)
      +'<div class="sub-lines">'+t.lines.map(function(l){
          var st=weighLineStatus(l);
          return '<div class="sub-line"><span><b>'+esc(l.prod)+'</b>'+(l.note?' · '+esc(l.note):"")
            +(l.kg?' · '+esc(l.kg)+' kg':"")
            +(l.order?' · đơn '+esc(l.order):"")+'</span>'+pill(st[0],st[1])+'</div>';
        }).join("")+'</div>'
      +actorLineHTML([pend.length?"Chờ Kho cân":doneLines.length&&!het.length?"Kho cân: <b>"+esc(t.khoBy||MY_KHO)+"</b>":"Chờ Sale xử lí"])
      +'<div class="kg">'+(t.kg?esc(t.kg):"—")+' <small>kg</small></div>'
      +pill(t.status,t.status==="Đã cân xong"?"green":t.status==="Hết hàng"?"red":t.status==="Đã đặt hàng"?"blue":"amber");
    if(pend.length)
      h+='<div class="weigh-actions">'
        +actBtn(["Cân + chụp ảnh","form:weigh-do",t.id,"primary","camera"],true)
        +actBtn(["Báo hết hàng","weigh-out",t.id,"danger-tinted","alert"],true)
        +'</div>';
    else if(het.length)
      h+='<div class="weigh-actions">'
        +actBtn(["Đã có hàng","weigh-restock",t.id,"primary","check"],true)
        +(doneLines.length?actBtn(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"],true):"")
        +'</div>';
    else
      h+='<div class="weigh-actions single">'
        +actBtn(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"],true)
        +'</div>';
    h+='</div>';
  });
  return h+'<div class="empty" data-empty hidden><b>Chưa có phiếu cân nào</b><p>Phiếu cân Sale tạo sẽ hiện tại đây, chờ lâu nhất ở đầu.</p></div></div>'
    ;
};

/* Phiếu cân phía Sale: tạo nhiều sản phẩm kèm tồn, xác nhận lấy theo
   dòng gắn mã đơn, gọi lại cân tối đa 2 lần, xem phiếu của đội */
function weighLineHTML(prod,note){
  return '<div class="form-grid weigh-line"><div class="field">'
    +'<div class="field-label-row"><label>Sản phẩm</label>'
    +'<button type="button" class="btn danger-tinted sm icon-only"'
    +' data-act="remove-weigh-line" data-arg="" data-label="Xóa dòng sản phẩm"'
    +' aria-label="Xóa dòng sản phẩm" title="Xóa dòng">'
    +ic("trash","sm")+'</button></div>'
    +productComboHTML({value:prod||"",className:"weigh-prod",
      ariaLabel:"Sản phẩm phiếu cân",
      placeholder:"Gõ tên không dấu hoặc mã mẫu, ví dụ CUA-Y8"})
    +'<span class="err-msg">Gõ tìm rồi chọn sản phẩm từ gợi ý</span></div>'
    +'<div class="field"><label>Ghi chú cho Kho</label>'
    +'<input class="weigh-note" type="text" value="'+esc(note||"")+'"'
    +' placeholder="Ví dụ: cân đúng con lớn"></div></div>';
}
CUSTOM.saleWeigh=function(){if(window.vitotLoadWeighNeon)window.vitotLoadWeighNeon(true);
  var h='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scale")+'</span><h3>Tạo phiếu cân mới</h3></div>'
    +'<div id="weighLines">'
    +weighLineHTML("Cua thịt Y8","Cân đúng con lớn")
    +weighLineHTML("Bào ngư sống","Đếm đủ con")
    +'</div><div class="row-actions weigh-form-actions">'
    +actBtn(["Thêm dòng","add-weigh-line","","gray","plus"],true)
    +actBtn(["Gửi phiếu cân","submit-weigh","","primary","check"],true)
    +'</div></div>';
  function ticketRows(t,mine){
    updateWeighStatus(t);
    var out=rowHTML({t:t.id+" · "+t.prod,s:"Sale "+t.sale+" tạo phiếu lúc "+t.created+(t.wait?" · "+t.wait:"")+" · "+t.status,
      badge:[t.status,t.status==="Đã cân xong"?"green":t.status==="Hết hàng"?"red":"amber"],acts:[]});
    t.lines.forEach(function(l,i){
      var st=weighLineStatus(l), acts=[];
      if(mine){
        if(l.st==="da-can"){
          acts.push(["Xác nhận lấy","form:weigh-take",t.id+"|"+i,"primary","check"]);
          acts.push(["Xem ảnh cân","weigh-photo",t.id,"tinted","img"]);
          if(l.recall<2) acts.push(["Gọi lại cân","weigh-recall",t.id+"|"+i,"gray","refresh"]);
        }else if(l.st==="het"){
          acts.push(["Đã đặt hàng","weigh-ordered",t.id+"|"+i,"primary","in"]);
          if(l.recall<2) acts.push(["Gọi lại cân","weigh-recall",t.id+"|"+i,"gray","refresh"]);
        }else if(l.st==="da-dat"){
          if(l.recall<2) acts.push(["Gọi lại cân","weigh-recall",t.id+"|"+i,"gray","refresh"]);
        }
      }
      out+=rowHTML({t:"Dòng: "+l.prod,s:(l.note?l.note+" · ":"")+(l.kg?l.kg+" kg · ":"")
        +(l.khoBy?"Kho: "+l.khoBy+" · ":"")+(l.order?"đơn "+l.order+" · ":"")
        +(l.recall?"đã gọi lại "+l.recall+"/2 lần · ":"")+st[0],
        badge:st,acts:acts});
    });
    return out;
  }
  var mine=sortedWeighTickets().filter(function(t){return t.sale===MY_SALE;});
  var team=sortedWeighTickets().filter(function(t){return t.sale!==MY_SALE;});
  h+='<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("list")+'</span><h3>Phiếu cân của tôi ('+mine.length+')</h3></div><div class="rows">'
    +(mine.length?mine.map(function(t){return ticketRows(t,true);}).join("")
      :rowHTML({t:"Chưa có phiếu cân nào",s:"Tạo phiếu cân phía trên để Kho cân hàng",badge:["Trống","grey"],acts:[]}))
    +'</div></div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("users")+'</span><h3>Phiếu cân Sale</h3></div><div class="rows">'
    +team.map(function(t){return ticketRows(t,false);}).join("")
    +'</div></div>';
  return h;
};

/* Nhập / xuất hàng: ảnh kèm theo, ngày về dự kiến, hủy phiếu giữ vết,
   tạo phiếu nhập từ đề xuất đã duyệt, tồn cập nhật ngay */
function stockCardHTML(kind,s){
  var title=(kind==="in"?"Phiếu nhập ":"Phiếu xuất ")+s.prod;
  var sub=s.qty+" "+s.unit+(s.warehouse?" · Kho nhập: "+s.warehouse:"")+(s.why?" · "+s.why:"")+" · "+s.time+(s.expect?" · hàng về dự kiến "+s.expect.split("-").reverse().join("/"):"")
    +(s.note?" · "+s.note:"")+(s.cancelled?" · "+s.cancelled:"");
  var acts=[["Chi tiết","stock-detail",kind+"|"+s.id,"gray","eye"]];
  if(kind==="out"&&s.why==="Sang chế biến"&&s.status==="Còn tồn"&&!s.cancelled)
    acts.unshift(["Mở chế biến","go","kho:che-bien","tinted","refresh"]);
  if(kind==="in"&&s.status==="Chờ hàng về"&&!s.cancelled)
    acts.unshift(["Xác nhận hàng về","stock-receive",s.id,"primary","check"]);
  if(!s.cancelled&&s.time.indexOf("hôm nay")>=0)
    acts.push(["Hủy phiếu","slip-cancel",kind+"|"+s.id,"danger-tinted","x"]);
  return '<div class="card item-card stock-card" data-search="'+esc(s.id+" "+title+" "+s.prod+" "+s.by+" "+(s.why||"")+" "+s.status+" "+s.time)+'">'
    +'<div class="stock-main">'+stockPhotoHTML(kind,s)
    +'<div class="stock-info"><h4>'+esc(s.id)+' · '+esc(s.prod)+' '+pill(s.cancelled?"Đã hủy":s.status,s.cancelled?"red":s.tone)+'</h4>'
    +'<div class="c-sub">'+esc(sub)+'</div>'
    +actorLineHTML([(kind==="in"?"Người nhập: ":"Người xuất: ")+"<b>"+esc(s.by)+"</b>","Đã có ảnh chụp"])
    +'</div></div>'
    +'<div class="row-actions">'+acts.map(function(a){return actBtn(a,true);}).join("")+'</div></div>';
}
function khoStockScreen(kind){
  var list=kind==="in"?state.stockIn:state.stockOut;
  var h=listSearchHTML("Tìm phiếu, sản phẩm, tên tài khoản người tạo…")
    +'<div class="cards" data-paged data-filter="all">'
    +list.map(function(s){return stockCardHTML(kind,s);}).join("");
  if(kind==="in"){
    var approved=state.khoSuggests.filter(function(g){return g.status==="Đã duyệt";});
    approved.forEach(function(g){
      h+='<div class="card item-card stock-card" data-search="'+esc("Đề xuất đã duyệt "+g.prodLabel+" "+g.by+" "+g.approvedBy)+'">'
        +'<div class="stock-main"><div class="stock-info"><h4>Đề xuất nhập '+esc(g.prod)+' · '+esc(g.qty)+' '+pill("Đã duyệt","green")+'</h4>'
        +'<div class="c-sub">'+esc(g.by)+' đề xuất · '+esc(g.approvedBy)+' đã duyệt · tạo phiếu nhập khi hàng về</div>'
        +actorLineHTML(["Người đề xuất: <b>"+esc(g.by)+"</b>","Người duyệt: <b>"+esc(g.approvedBy)+"</b>"])
        +'</div></div><div class="row-actions">'
        +actBtn(["Tạo phiếu nhập","form:stock-in","suggest|"+g.id,"primary","in"],true)
        +'</div></div>';
    });
    h+='<div class="card item-card stock-card" data-search="Sản phẩm chưa có trong danh mục Bùi Thúy Hằng Đoàn Thị Phương Mai">'
      +'<div class="stock-main"><div class="stock-info"><h4>Sản phẩm chưa có trong danh mục '+pill("Báo quản lí","amber")+'</h4>'
      +'<div class="c-sub">Bùi Thúy Hằng báo Đoàn Thị Phương Mai · nhân viên không tự tạo sản phẩm, quản lí thêm vào danh mục trước</div>'
      +actorLineHTML(["Người báo: <b>Bùi Thúy Hằng</b>","Quản lí Kho: <b>Đoàn Thị Phương Mai</b>"])
      +'</div></div><div class="row-actions">'
      +actBtn(["Báo quản lí","kho-report-manager","Bùi Thúy Hằng","tinted","bell"],true)
      +'</div></div>';
  }
  return h+'<div class="empty" data-empty hidden><span class="chip grey">'+ic("list")+'</span><b>Chưa có phiếu nào</b><p>Không có phiếu nào khớp tìm kiếm.</p></div></div>';
}
CUSTOM.khoStockIn=function(){ return khoStockScreen("in"); };
CUSTOM.khoStockOut=function(){ return khoStockScreen("out"); };
function openStockDetail(kind,id){
  var s=findStockSlip(kind,id);
  if(!s){ toast("err","Chưa mở được phiếu này, đã báo Admin"); reportToAdmin(MY_KHO+" mở phiếu không thấy: "+id); return; }
  var title=(kind==="in"?"Phiếu nhập ":"Phiếu xuất ")+s.prod+" · "+s.id;
  var photo=s.photo
    ?'<img src="'+esc(s.photo)+'" alt="'+esc(s.photoLabel||title)+'">'
    :'<div class="photo-box done"><div>'+ic("img")+'<div>'+esc(s.photoLabel||title)+'</div></div></div>';
  var x=invFind(s.prod);
  var rows='<div class="d-row"><span>Sản phẩm</span><b>'+esc(s.prod)+'</b></div>'
    +'<div class="d-row"><span>Số lượng</span><b>'+esc(s.qty+" "+s.unit)+'</b></div>'
    +(s.why?'<div class="d-row"><span>Lý do xuất</span><b>'+esc(s.why)+'</b></div>':"")
    +(s.expect?'<div class="d-row"><span>Ngày về dự kiến</span><b>'+esc(s.expect.split("-").reverse().join("/"))+'</b></div>':"")
    +(s.note?'<div class="d-row"><span>Ghi chú</span><b>'+esc(s.note)+'</b></div>':"")
    +'<div class="d-row"><span>Người tạo phiếu</span><b>'+esc(s.by)+'</b></div>'
    +'<div class="d-row"><span>Thời gian tạo</span><b>'+esc(s.time)+'</b></div>'
    +'<div class="d-row"><span>Trạng thái</span><b>'+esc(s.cancelled?"Đã hủy":s.status)+'</b></div>'
    +(s.cancelled?'<div class="d-row"><span>Hủy phiếu</span><b>'+esc(s.cancelled)+'</b></div>':"")
    +(x?'<div class="d-row"><span>Tồn hiện tại</span><b>'+fmtQty(x.real)+" "+esc(x.unit)+'</b></div>':"")
    +'<div class="d-row"><span>Ảnh chụp</span><b>Đã có ảnh kèm phiếu</b></div>';
  openModal(title,(kind==="in"?"Nhập hàng":"Xuất hàng")+" · "+s.by+" tạo phiếu · "+s.time,
    '<div class="stock-detail-photo">'+photo+'</div>'+rows,"",null);
  var modal=document.querySelector(".modal");
  if(modal&&s.photo) modal.classList.add("wide");
}

/* Kiểm kho: lệch tính từ tồn sổ, giải trình, quản lí duyệt */
