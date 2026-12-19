"use strict";
CUSTOM.khoHome=function(){
  var wait=sortedWeighTickets().filter(function(x){return x.status!=="Đã cân xong";});
  var h='<div class="panel"><div class="panel-head"><span class="chip orange">'+ic("alert")+'</span><h3>Tồn kho</h3></div><div class="rows">'
    +rowHTML({t:"Tôm sú hết hàng",s:"Bùi Thúy Hằng báo · tồn thực tế 0 kg",amt:"0 kg",badge:["Hết hàng","red"],
      acts:[["Đề xuất nhập","go","kho:de-xuat-nhap","tinted","in"]]})
    +rowHTML({t:"Cua thịt Y8 lệch tồn −0,5 kg",s:"Bùi Thúy Hằng kiểm · tồn sổ 42 kg · thực tế 41,5 kg",amt:"41,5 kg",badge:["Chờ giải trình","amber"],
      acts:[["Giải trình","go","kho:kiem-kho","primary","edit"]]})
    +rowHTML({t:"Bào ngư sống còn 140 con",s:"Đoàn Thị Lành kiểm · khớp tồn",amt:"140 con",badge:["Còn hàng","green"],
      acts:[["Tra cứu tồn","go","kho:tra-cuu-ton","gray","search"]]})
    +'</div></div>';
  h+='<div class="panel"><div class="panel-head"><span class="chip green">'+ic("scale")+'</span><h3>Phiếu chờ cân ('+wait.length+')</h3></div>';
  if(!wait.length) h+='<div class="empty"><b>Đã cân xong hết</b><p>Không còn phiếu cân nào chờ.</p></div>';
  else h+='<div class="rows">'+wait.map(function(t){
    return rowHTML({t:t.id+" · "+t.prod,
      s:"Sale "+t.sale+" tạo phiếu lúc "+(t.created||"")+(t.wait?" · "+t.wait:"")+(t.note?" · "+t.note:"")+(t.khoBy?" · "+t.khoBy+" đang cân":" · chờ Kho cân"),
      badge:[t.status,t.status==="Đang cân"?"blue":"amber"],
      acts:[["Cân + chụp ảnh","form:weigh-do",t.id,"primary","camera"]]});
  }).join("")+'</div>';
  h+='</div><div class="panel"><div class="panel-head"><span class="chip teal">'+ic("list")+'</span><h3>Kho hôm nay</h3></div><div class="rows">'
    +rowHTML({t:"Nhập hàng hôm nay",s:state.stockIn.length+" phiếu nhập đều có ảnh chụp · mới nhất "+state.stockIn[0].by+" nhập "+state.stockIn[0].prod.toLowerCase()+" "+state.stockIn[0].qty+" "+state.stockIn[0].unit,badge:["Đã nhập","green"],
      acts:[["Nhập hàng","go","kho:nhap-hang","tinted","in"]]})
    +rowHTML({t:"Xuất hàng hôm nay",s:state.stockOut.length+" phiếu xuất đều có ảnh chụp · Bùi Thúy Hằng xuất theo nhu cầu, Đoàn Thị Lành xuất sang chế biến",badge:["Đã xuất","green"],
      acts:[["Xuất hàng","go","kho:xuat-hang","tinted","out"]]})
    +rowHTML({t:"Kiểm kho hôm nay",s:"Bùi Thúy Hằng và Đoàn Thị Lành kiểm "+state.khoChecks.length+" mặt hàng · lệch 1",badge:["Chờ giải trình","amber"],
      acts:[["Kiểm kho","go","kho:kiem-kho","tinted","list"]]})
    +rowHTML({t:"Chế biến hôm nay",s:"Đoàn Thị Lành chế biến cua thịt · phần dư ghi riêng",badge:["Đang chế biến","blue"],
      acts:[["Chế biến","go","kho:che-bien","tinted","refresh"]]})
    +rowHTML({t:"Đối soát trừ kho hôm nay",s:"Đoàn Thị Phương Mai quét đối soát · 32 dòng khớp, 2 dòng không khớp chờ June (Admin)",badge:["Chưa chốt phiên","amber"],
      acts:[["Đối soát","go","kho:doi-soat","primary","scan"]]})
    +'</div></div>';
  return h;
};
