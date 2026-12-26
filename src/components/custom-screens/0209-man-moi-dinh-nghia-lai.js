"use strict";
CUSTOM.adminKho=function(){
  var wait=state.weighTickets.filter(function(t){return String(t.createdAt||"").slice(0,10)===new Date().toLocaleDateString("en-CA",{timeZone:"Asia/Bangkok"})&&pendingWeighLines(t).length;}).length;
  var suggWait=state.khoSuggests.filter(function(g){return g.status==="Chờ duyệt";});
  var alerts=invAlerts();
  var h='<div class="kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr))">'
    +[["scale","Phiếu cân chờ",wait+" <small>phiếu</small>","Chờ Kho cân","","",""],
      ["in","Đề xuất nhập chờ duyệt",suggWait.length+" <small>đề xuất</small>",
        suggWait.length?suggWait.map(function(g){return g.prodLabel;}).join(", "):"Không còn đề xuất chờ duyệt","","",""],
      ["alert","Cảnh báo tồn",alerts.length+" <small>mặt hàng</small>",alerts.map(function(a){return a.x.prod;}).join(", ")||"Tồn ổn định","warn","",""],
      ["scan","Dòng không khớp",state.recon.mismatch.length+" <small>dòng</small>","Chờ June (Admin) xử lí","warn","",""]].map(kpiHTML).join("")+'</div>';
  var inToday=todaySlips(state.stockIn), outToday=todaySlips(state.stockOut);
  var diffChecks=state.khoChecks.filter(function(c){return c.diff!==0;});
  var haoTotal=state.khoProcess.reduce(function(s,b){return s+b.wasteKg;},0);
  h+='<div class="bento">'
    +'<div class="panel"><div class="panel-head"><span class="chip green">'+ic("in")+'</span><h3>Số liệu nhập hàng</h3></div><div class="rows">'
    +rowHTML({t:"Phiếu nhập hôm nay",s:inToday.map(function(x){return x.prod+" "+x.qty+" "+x.unit+" ("+x.by+")";}).join(" · ")||"Chưa có phiếu nhập hôm nay",amt:inToday.length+" phiếu",badge:["Có ảnh chụp","green"],acts:[]})
    +rowHTML({t:"Chờ hàng về",s:state.stockIn.filter(function(x){return x.status==="Chờ hàng về"&&!x.cancelled;}).map(function(x){return x.prod+" "+x.qty+" "+x.unit+" · "+x.by;}).join(" · ")||"Không có phiếu chờ hàng về",amt:state.stockIn.filter(function(x){return x.status==="Chờ hàng về"&&!x.cancelled;}).length+" phiếu",badge:["Đặt trước","blue"],acts:[]})
    +'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip blue">'+ic("out")+'</span><h3>Số liệu xuất hàng</h3></div><div class="rows">'
    +rowHTML({t:"Phiếu xuất hôm nay",s:outToday.map(function(x){return x.prod+" "+x.qty+" "+x.unit+" · "+(x.why||"")+" ("+x.by+")";}).join(" · ")||"Chưa có phiếu xuất hôm nay",amt:outToday.length+" phiếu",badge:["Có ảnh chụp","green"],acts:[]})
    +rowHTML({t:"Xuất sang chế biến còn tồn",s:state.stockOut.filter(function(x){return x.why==="Sang chế biến"&&x.status==="Còn tồn";}).map(function(x){return x.id+" · "+x.prod+" "+x.qty+" "+x.unit;}).join(" · ")||"Không còn phiếu sang chế biến chờ",amt:state.stockOut.filter(function(x){return x.why==="Sang chế biến"&&x.status==="Còn tồn";}).length+" phiếu",badge:["Còn tồn","blue"],acts:[]})
    +'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("list")+'</span><h3>Kết quả kiểm kho</h3></div><div class="rows">'
    +state.khoChecks.map(function(c){
      return rowHTML({t:c.prod,s:c.by+" kiểm · sổ "+fmtQty(c.book)+" "+c.unit+" · thực tế "+fmtQty(c.real)+" "+c.unit,
        amt:c.diff?("Lệch "+fmtQty(c.diff)+" "+c.unit):"Khớp",
        badge:[c.status,c.status==="Khớp"||c.status==="Đã duyệt"?"green":"amber"],acts:[]});
    }).join("")
    +'</div></div>'
    +'<div class="panel"><div class="panel-head"><span class="chip teal">'+ic("refresh")+'</span><h3>Hiệu suất chế biến</h3></div><div class="rows">'
    +state.khoProcess.map(function(b){
      return rowHTML({t:b.title,s:b.by+" chế biến · đầu vào "+fmtKg(b.inKg)+" kg · thành phẩm "+fmtKg(b.outKg)+" kg · dư "+fmtKg(b.leftKg)+" kg · hủy "+fmtKg(b.wasteKg)+" kg",
        amt:fmtKg(b.outKg)+" kg",badge:[b.status,b.status==="Đang chế biến"?"blue":"green"],acts:[]});
    }).join("")
    +rowHTML({t:"Tổng hàng hủy chế biến",s:"Hủy kèm ảnh + lý do · phần dư ghi riêng, không gộp hao hụt",amt:fmtKg(haoTotal)+" kg",badge:["Hao hụt","amber"],acts:[]})
    +'</div></div></div>';
  var items=[];
  sortedWeighTickets().forEach(function(t){
    updateWeighStatus(t);
    items.push({t:t.id+" · "+t.prod,
      s:"Phiếu cân · Sale "+t.sale+" tạo phiếu lúc "+t.created+(t.wait?" · "+t.wait:"")
        +" · "+t.lines.map(function(l){return l.prod+" "+weighLineStatus(l)[0]+(l.kg?" "+l.kg+" kg":"");}).join(" · "),
      badge:[t.status,t.status==="Đã cân xong"?"green":t.status==="Hết hàng"?"red":"amber"],cat:"can",
      acts:[[t.lines.some(function(l){return l.kg;})?"Xem ảnh cân":"Chi tiết",
             t.lines.some(function(l){return l.kg;})?"weigh-photo":"detail",
             t.lines.some(function(l){return l.kg;})?t.id:("Phiếu cân "+t.id+"|Sale tạo phiếu:"+t.sale+"|Tạo lúc:"+t.created+"|Trạng thái:"+t.status),"tinted","img"],
            ["Xóa phiếu cân "+t.id+" · "+t.prod,"kho-del","can|"+t.id,"danger-tinted","trash"]]});
  });
  state.stockIn.forEach(function(x){
    items.push({t:x.id+" · Phiếu nhập "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+" · có ảnh chụp"+(x.cancelled?" · "+x.cancelled:""),
      badge:[x.cancelled?"Đã hủy":x.status,x.cancelled?"red":x.tone],cat:"nhap",
      acts:[["Chi tiết","stock-detail","in|"+x.id,"gray","eye"],
            ["Xóa phiếu nhập "+x.id+" · "+x.prod,"kho-del","nhap|"+x.id,"danger-tinted","trash"]]});
  });
  state.stockOut.forEach(function(x){
    items.push({t:x.id+" · Phiếu xuất "+x.prod.charAt(0).toLowerCase()+x.prod.slice(1),
      s:x.by+" tạo · "+x.time+" · "+x.qty+" "+x.unit+(x.why?" · "+x.why:"")+" · có ảnh chụp"+(x.cancelled?" · "+x.cancelled:""),
      badge:[x.cancelled?"Đã hủy":x.status,x.cancelled?"red":x.tone],cat:"xuat",
      acts:[["Chi tiết","stock-detail","out|"+x.id,"gray","eye"],
            ["Xóa phiếu xuất "+x.id+" · "+x.prod,"kho-del","xuat|"+x.id,"danger-tinted","trash"]]});
  });
  state.khoChecks.forEach(function(c){
    items.push({t:c.id+" · Kiểm "+c.prod.charAt(0).toLowerCase()+c.prod.slice(1),
      s:c.by+" kiểm · sổ "+fmtQty(c.book)+" "+c.unit+" · thực tế "+fmtQty(c.real)+" "+c.unit,
      amt:c.diff?("Lệch "+fmtQty(c.diff)+" "+c.unit):"",badge:[c.status,c.status==="Khớp"||c.status==="Đã duyệt"?"green":"amber"],cat:"kiem",
      acts:[["Chi tiết","detail","Phiếu kiểm "+c.id+" · "+c.prod+"|Người kiểm:"+c.by+"|Kết quả:"+c.status,"gray","eye"],
            ["Xóa phiếu kiểm "+c.id+" · "+c.prod,"kho-del","kiem|"+c.id,"danger-tinted","trash"]]});
  });
  state.khoProcess.forEach(function(b){
    items.push({t:b.id+" · "+b.title,s:b.by+" chế biến · đầu vào "+fmtKg(b.inKg)+" kg · thành phẩm "+fmtKg(b.outKg)+" kg · dư "+fmtKg(b.leftKg)+" kg · hủy "+fmtKg(b.wasteKg)+" kg",
      badge:[b.status,b.status==="Đang chế biến"?"blue":"green"],cat:"che-bien",
      acts:[["Chi tiết","detail","Mẻ chế biến "+b.id+"|Nội dung:"+b.title+"|Người chế biến:"+b.by+"|Trạng thái:"+b.status,"gray","eye"],
            ["Xóa phiếu chế biến "+b.id+" · "+b.title,"kho-del","che-bien|"+b.id,"danger-tinted","trash"]]});
  });
  state.khoSuggests.forEach(function(g){
    items.push({t:g.id+" · Đề xuất nhập "+g.prod,
      s:g.by+" (Kho) đề xuất · "+g.qty+(g.note?" · "+g.note:""),
      badge:[g.status,g.status==="Đã duyệt"?"green":g.status==="Từ chối"?"red":"amber"],cat:"de-xuat",
      acts:[["Duyệt","go","admin:de-xuat-nhap","tinted","check"],
            ["Xóa đề xuất nhập "+g.id+" · "+g.prodLabel,"kho-del","de-xuat|"+g.id,"danger-tinted","trash"]]});
  });
  state.recon.mismatch.forEach(function(m,i){
    items.push({t:"Dòng không khớp · "+m.prod,s:state.recon.by+" quét đối soát · đơn "+m.order+" · "+m.why+" · chưa trừ kho",
      amt:fmtQty(m.qty)+" "+m.unit,badge:["Chờ Admin","red"],cat:"doi-soat",
      acts:[["Xử lí","form:mismatch",String(i),"primary","check"],
            ["Chi tiết","detail","Dòng không khớp|Người quét đối soát:"+state.recon.by+"|Sản phẩm:"+m.prod+" "+fmtQty(m.qty)+" "+m.unit+"|Đơn:"+m.order+"|Lý do:"+m.why+"|Trạng thái:Chưa trừ kho, chờ June (Admin)","gray","eye"]]});
  });
  h+=itemsPanel({search:"Tìm phiếu, sản phẩm, tên tài khoản người tạo…",
    filters:[["all","Tất cả"],["can","Phiếu cân"],["nhap","Nhập"],["xuat","Xuất"],["kiem","Kiểm"],["che-bien","Chế biến"],["de-xuat","Đề xuất"],["doi-soat","Đối soát"]],
    items:items});
  return h;
};

/* ================= Màn mới / định nghĩa lại ================= */
