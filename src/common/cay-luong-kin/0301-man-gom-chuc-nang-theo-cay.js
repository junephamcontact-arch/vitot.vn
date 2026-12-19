"use strict";
CUSTOM.exceptions=function(){
  var list=exceptionList();
  var open=exceptionOpen().length;
  var h='<div class="kpi-grid admin-kpis">'
    +[["alert","Ngoại lệ đang mở",open+" <small>việc</small>",
        "","",""],
      ["receipt","Đơn Mới tồn",SNAP.moi+" <small>đơn</small>",
        "","warn",""],
      ["wallet","COD chưa thu",
        esc(fmtMoney(SNAP.codDeliveredUnpaid)),"","warn",""],
      ["check","Chờ phê duyệt",
        approvalQueue().length+" <small>việc</small>","","",""]
     ].map(kpiHTML).join("")+'</div>';
  var rows=list.map(function(x){
    var st=state.exceptionState[x.id]||{};
    var status=st.st||"Đang mở";
    var tone=status==="Đã xử lí xong"?"green"
      :status==="Đang mở"?x.tone:"blue";
    var acts=[["Mở","go","admin:"+x.screen,"tinted","chev"]];
    if(status!=="Đã xử lí xong"){
      if(isDirector())
        acts.push(["Phân xử","exception-assign",x.id,
          "primary","flag"]);
      else
        acts.push(["Xử lí","exception-fix",
          x.id+"|"+x.screen,"primary","edit"]);
    }
    return '<tr data-search="'+esc(x.title+" "
      +treeDeptName(x.dept))+'">'
      +dtNameCell("Ngoại lệ",x.title,"")
      +dtCell("Bộ phận",esc(treeDeptName(x.dept)),"dt-left")
      +dtCell("Số",esc(x.value),"dt-num")
      +dtCell("Trạng thái",pill(status,tone),"dt-center")
      +dtActsCell(acts)+'</tr>';
  }).join("");
  h+=dtPanel("alert","orange","Kiểm soát ngoại lệ",
    pill(open+" đang mở",open?"amber":"green"),
    listSearchHTML("Tìm ngoại lệ, bộ phận…")
    +dtPagedWrap(dtTable("Bảng kiểm soát ngoại lệ",
      [["Ngoại lệ","dt-left"],["Bộ phận","dt-left"],["Số"],
       ["Trạng thái","dt-center"],["Thao tác"]],rows),
      "Không còn ngoại lệ nào"));
  h+='<div class="row-actions tree-actions">'
    +'<button type="button" class="btn tinted sm" '
    +'data-go="nhac-viec"><span class="btn-label">'
    +'Nhắc việc</span></button>'
    +'<button type="button" class="btn tinted sm" '
    +'data-go="phe-duyet"><span class="btn-label">'
    +'Phê duyệt</span></button></div>';
  return h;
};
