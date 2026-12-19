"use strict";
DYNAMIC["kho:trang-chu"]=function(){
  var wait=weighWaitCount();
  return {
    hero:["Cảnh báo tồn","2 <small>mặt hàng</small>","Tôm sú hết hàng · cua thịt Y8 lệch −0,5 kg chờ giải trình"],
    kpis:[["scale","Phiếu chờ cân",wait+" <small>phiếu</small>","Chờ Kho cân, lâu nhất ở đầu","","",""],
          ["alert","Hết / sắp hết","2 <small>mặt hàng</small>","Tôm sú hết hàng","warn","",""],
          ["list","Lệch tồn","1 <small>mặt hàng</small>","Cua thịt Y8 lệch −0,5 kg","warn","",""],
          ["in","Phiếu nhập hôm nay",state.stockIn.length+" <small>phiếu</small>","Đều kèm ảnh chụp","","",""]],
    attention:[["Tôm sú hết hàng","Bùi Thúy Hằng báo tồn thực tế 0 kg · cần đề xuất nhập","de-xuat-nhap","Đề xuất nhập"],
               ["Cua thịt Y8 lệch tồn −0,5 kg","Bùi Thúy Hằng kiểm: tồn sổ 42 kg, thực tế 41,5 kg · chờ giải trình","kiem-kho","Giải trình"],
               [wait+" phiếu cân đang chờ Kho cân","Phiếu chờ lâu nhất ở đầu · cân xong Sale nghe báo và xác nhận lấy theo dòng","phieu-can","Cân ngay"]],
    panels:[["box","Tồn kho hôm nay","tra-cuu-ton",[["Cua thịt Y8 không dây","41,5 kg · lệch −0,5 kg"],["Bào ngư sống","140 con · khớp tồn"],["Tôm sú","0 kg · hết hàng"]]],
            ["list","Phiếu Kho","lich-su",[["Nhập hàng",state.stockIn.length+" phiếu · đều có ảnh chụp"],["Xuất hàng",state.stockOut.length+" phiếu · đều có ảnh chụp"],["Kiểm kho",state.khoChecks.length+" phiếu · lệch 1 mặt hàng"],["Chế biến",state.khoProcess.length+" phiếu · Đoàn Thị Lành"]]]]
  };
};
/* Kho vận hành độc lập: kiểm soát hàng hóa và số lượng dưới kho.
   Trang chủ Kho chỉ có cảnh báo tồn, phiếu cân, nhập / xuất / kiểm /
   chế biến và đối soát trừ kho — không có trạng thái đơn POS. */
