"use strict";
CUSTOM.approvals=function(){
  var q=approvalQueue();
  var ready=q.filter(function(x){return x.ready;}).length;
  var h='<div class="panel"><div class="panel-head">'
    +'<span class="chip green">'+ic("check")+'</span>'
    +'<h3>Phê duyệt</h3>'
    +(isDirector()?pill("Giám đốc chốt","green")
      :pill("Admin chuẩn bị trình","blue"))
    +pill(q.length+" chờ duyệt",q.length?"amber":"green")
    +'</div></div>';
  if(!q.length)
    return h+'<div class="empty"><span class="chip green">'
      +ic("check")+'</span><b>Không còn việc chờ phê duyệt'
      +'</b></div>';
  var rows=q.map(function(x){
    var acts=[];
    if(isDirector()){
      acts.push(["Duyệt","approval-ok",x.key,"primary",
        "check"]);
      acts.push(["Từ chối","approval-no",x.key,
        "danger-tinted","x"]);
    }else if(!x.ready){
      acts.push(["Trình phê duyệt","approval-prepare",x.key,
        "primary","flag"]);
    }else{
      acts.push(["Đã trình Giám đốc","approval-prepare",
        x.key,"gray","check"]);
    }
    return '<tr data-search="'+esc(x.kind+" "+x.title+" "
      +x.by)+"\">"
      +dtNameCell("Việc",x.title,"")
      +dtCell("Loại",esc(x.kind),"dt-left")
      +dtCell("Người đề xuất",esc(x.by),"dt-left")
      +dtCell("Bộ phận",esc(treeDeptName(x.dept)),"dt-left")
      +dtCell("Thời gian đề xuất",esc(x.createdAt||"—"),
        "dt-left")
      +dtCell("Số tiền",x.money?esc(fmtMoney(x.money)):"—",
        "dt-num")
      +dtCell("Trạng thái",
        pill(x.ready?"Chờ Giám đốc chốt":x.status,
          x.ready?"blue":"amber"),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  h+=dtPanel("flag","green","Chờ phê duyệt",
    pill(ready+" đã trình","grey"),
    listSearchHTML("Tìm việc, người đề xuất…")
    +dtPagedWrap(dtTable("Bảng chờ phê duyệt",
      [["Việc","dt-left"],["Loại","dt-left"],
       ["Người đề xuất","dt-left"],["Bộ phận","dt-left"],
       ["Thời gian đề xuất","dt-left"],
       ["Số tiền"],["Trạng thái","dt-center"],["Thao tác"]],
      rows),"Không còn việc chờ phê duyệt"));
  return h;
};
