"use strict";
CUSTOM.proposals=function(){
  var me=DEPTS[state.dept].user;
  var mine=isAdminLike()?state.proposals
    :state.proposals.filter(function(p){
        return p.by===me||p.dept===state.dept;
      });
  var h='<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("flag")+'</span>'
    +'<h3>Đề xuất</h3>'
    +pill(proposalWait().length+" chờ phê duyệt","amber")
    +'<span class="tree-head-act">'
    +actBtn(["Tạo đề xuất","proposal-new","","primary",
      "plus"],true)+'</span></div></div>';
  var rows=mine.map(function(p){
    var tone=p.status==="Đã duyệt"?"green"
      :p.status==="Từ chối"?"red"
      :p.status==="Chờ Giám đốc chốt"?"blue":"amber";
    var acts=[];
    if(isAdminLike())
      acts.push(["Phê duyệt","go","admin:phe-duyet",
        "tinted","check"]);
    return '<tr data-search="'+esc(p.title+" "+p.by)+"\">"
      +dtNameCell("Đề xuất",p.title,"")
      +dtCell("Người đề xuất",esc(p.by),"dt-left")
      +dtCell("Bộ phận",esc(treeDeptName(p.dept)),"dt-left")
      +dtCell("Thời gian đề xuất",esc(p.createdAt||"—"),
        "dt-left")
      +dtCell("Số tiền",p.money?esc(fmtMoney(p.money)):"—",
        "dt-num")
      +dtCell("Trạng thái",pill(p.status,tone),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  h+=dtPanel("flag","green","Đề xuất",
    pill(mine.length+" đề xuất","grey"),
    listSearchHTML("Tìm đề xuất, người đề xuất…")
    +dtPagedWrap(dtTable("Bảng đề xuất",
      [["Đề xuất","dt-left"],["Người đề xuất","dt-left"],
       ["Bộ phận","dt-left"],["Thời gian đề xuất","dt-left"],
       ["Số tiền"],
       ["Trạng thái","dt-center"],["Thao tác"]],rows),
      "Chưa có đề xuất nào"));
  return h;
};
CUSTOM.cayLuongKin=function(){
  return '<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("tree")+'</span>'
    +'<h3>Cây vận hành · Luồng kín</h3></div><div>'
    +'<button type="button" class="func-row" '
    +'data-go="cay-van-hanh"><span class="chip green">'
    +ic("tree")+'</span><span class="fr-main"><b>'
    +'Cây vận hành</b></span><span class="fr-chev">'
    +ic("chev","sm")+'</span></button>'
    +'<button type="button" class="func-row" '
    +'data-go="luong-kin-van-hanh"><span class="chip blue">'
    +ic("route")+'</span><span class="fr-main"><b>'
    +'Luồng kín</b></span><span class="fr-chev">'
    +ic("chev","sm")+'</span></button>'
    +'</div></div>';
};

/* APP & KẾT NỐI + PHÂN QUYỀN: Admin toàn quyền sửa,
   Giám đốc chỉ xem trạng thái */
CUSTOM.appConn=function(){
  var h='<div class="panel"><div class="panel-head">'
    +'<span class="chip blue">'+ic("globe")+'</span>'
    +'<h3>App &amp; kết nối</h3>'+treeRolePill()
    +'</div></div>';
  var rows=(state.connections||[]).map(function(c){
    return '<tr data-search="'+esc(c.name)+"\">"
      +dtNameCell("Kết nối",c.name,"")
      +dtCell("Phục vụ",esc(c.dept||""),"dt-left")
      +dtCell("Trạng thái",connStatusPill(c),"dt-center")
      +'</tr>';
  }).join("");
  h+=dtPanel("globe","blue","Trạng thái kết nối",
    pill((state.connections||[]).length+" cổng","grey"),
    dtTable("Bảng trạng thái kết nối",
      [["Kết nối","dt-left"],["Phục vụ","dt-left"],
       ["Trạng thái","dt-center"]],rows));
  if(!isDirector()){
    h+=treeHubHTML("app-ket-noi-links");
  }
  return h;
};
TREE_HUBS["app-ket-noi-links"]={title:"Quản trị app",
  icon:"settings",tone:"blue",
  items:[["cai-dat","Cài đặt kết nối","globe"],
    ["du-lieu-ket-noi","Dữ liệu hệ thống","globe"],
    ["tong-quan-he-thong","Tổng quan hệ thống","settings"],
    ["luong-kin-diem-nghen","Luồng kín · Điểm nghẽn","route"],
    ["van-de-he-thong","Vấn đề hệ thống","alert"],
    ["cai-tien","Cải tiến","refresh"]]};
