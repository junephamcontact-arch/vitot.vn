"use strict";
/* v51: Đóng góp cải tiến trong Tiện ích chung mọi bộ phận +
   icon động thiếu symbol tự có dự phòng + số biểu đồ gọn. */
(function(){
  /* Icon: tên lạ/thiếu symbol -> bulb, không ô trống. */
  var KNOWN={};document.querySelectorAll("symbol[id^='i-']")
    .forEach(function(s){KNOWN[s.id.slice(2)]=1;});
  if(typeof ic==="function"){
    var origIc=ic;
    ic=function(name,cls){
      return origIc(KNOWN[name]?name:"bulb",cls);
    };
  }
  /* Admin toàn quyền: June Quản trị + vai trò Admin (cờ admin
     có thể false) mở/sửa mọi màn bộ phận như Admin. */
  isAdminLike=function(dept){
    dept=dept||state.dept;
    var u=window.VITOT_AUTH_USER||{};
    return dept==="admin"||dept==="giamdoc"||!!u.admin||!!u.director
      ||(dept==="quantri"&&/\badmin\b/i.test(String(u.role||"")));
  };
  /* Màn Đóng góp cải tiến */
  var items=null,loading=false;
  function canDecide(){
    return (typeof isAdminLike==="function"&&isAdminLike())
      ||["hcns","quantri","giamdoc"].indexOf(state.dept)>=0;
  }
  function loadItems(){
    if(loading||!window.vitotApiFetch)return;
    loading=true;
    window.vitotApiFetch("/api/workflow?part=improvements").then(function(j){
      if(j&&Array.isArray(j.improvements))items=j.improvements;
      else if(items===null)items=[];
      loading=false;
      if(state.screen==="dong-gop-cai-tien")renderScreen({preserve:true});
    }).catch(function(){if(items===null)items=[];loading=false;});
  }
  CUSTOM.improvements=function(){
    if(items===null)loadItems();
    var list=items||[];
    var wait=list.filter(function(x){return x.state==="CHỜ DUYỆT";}).length;
    var h='<div class="panel"><div class="panel-head">'
      +'<span class="chip green">'+ic("bulb")+'</span>'
      +'<h3>Đóng góp cải tiến</h3>'
      +pill(wait+" chờ duyệt","amber")+'</div>'
      +'<p class="vt-imp-note">Ghi bất cập trong công việc và đề xuất cách làm tốt hơn. Gửi xong lưu hệ thống, Admin/HCNS/Quản trị xem và duyệt.</p>'
      +'<div class="vt-imp-form">'
      +'<label>Tiêu đề<input id="impTitle" maxlength="200" placeholder="Bất cập ngắn gọn"></label>'
      +'<label>Nhóm<select id="impCat">'
      +["Quy trình","App / hệ thống","Kho","Sale","Ship / Vận đơn","Thu ngân / Kế toán","Nhân sự","Khác"]
        .map(function(c){return '<option>'+c+'</option>';}).join("")
      +'</select></label>'
      +'<label class="vt-imp-wide">Bất cập đang gặp<textarea id="impDetail" rows="3" maxlength="1000" placeholder="Việc gì đang vướng, xảy ra khi nào"></textarea></label>'
      +'<label class="vt-imp-wide">Ảnh hưởng<textarea id="impImpact" rows="2" maxlength="500" placeholder="Chậm việc, sai số, tốn chi phí…"></textarea></label>'
      +'<label class="vt-imp-wide">Đề xuất cải tiến<textarea id="impSug" rows="2" maxlength="1000" placeholder="Cách làm đề xuất"></textarea></label>'
      +'<div class="vt-imp-wide vt-imp-photo-row">'
      +'<button type="button" class="btn tinted sm" data-imp-photo>'
      +ic("img","sm")+'Ảnh kèm theo (tùy chọn)</button>'
      +'<span id="impPhotoNote">Ảnh lưu vào Google Drive · VITOT - Ảnh app / Đóng góp</span>'
      +'<input type="file" id="impPhotoInput" accept="image/*" hidden></div>'
      +'</div><div class="vt-imp-actions">'
      +'<button type="button" class="btn primary" data-imp-submit>'
      +ic("plus","sm")+' Gửi đóng góp</button></div></div>';
    var rows=list.map(function(x){
      var tone=x.state==="ĐÃ DUYỆT"||x.state==="ĐÃ LÀM"?"green"
        :x.state==="TỪ CHỐI"?"red":x.state==="ĐANG XEM XÉT"?"blue":"amber";
      var acts=[];
      if(canDecide()&&x.state!=="ĐÃ LÀM"&&x.state!=="TỪ CHỐI"){
        acts.push(["Đang xem xét","imp-decide",x.id+"|ĐANG XEM XÉT","tinted","eye"]);
        acts.push(["Duyệt","imp-decide",x.id+"|ĐÃ DUYỆT","primary","check"]);
        acts.push(["Đã làm","imp-decide",x.id+"|ĐÃ LÀM","tinted","check"]);
        acts.push(["Từ chối","imp-decide",x.id+"|TỪ CHỐI","danger-tinted","x"]);
      }
      /* v35: người gửi hoặc người duyệt xóa được đóng góp. */
      var me=(window.VITOT_AUTH_USER||{}).name||"";
      if(canDecide()||x.createdBy===me)
        acts.push(["Xóa","imp-delete",x.id,"danger-tinted","trash"]);
      return '<tr data-search="'+esc(x.title+" "+x.createdBy)+'">'
        +dtNameCell("Đóng góp",x.title,x.detail||"")
        +dtCell("Nhóm",esc(x.category||"Khác"),"dt-left")
        +dtCell("Người gửi",esc(x.createdBy||""),"dt-left")
        +dtCell("Bộ phận",esc(x.dept||""),"dt-left")
        +dtCell("Trạng thái",pill(x.state,tone)
          +(x.photoFileId?'<div><button type="button" class="btn tinted sm" data-vt-photo '
            +'data-vt-photo-kind="improvement" data-vt-photo-file="'+esc(x.photoFileId)+'" '
            +'data-vt-photo-url="'+esc(x.photoUrl||"")+'" '
            +'data-vt-photo-title="Ảnh đóng góp '+esc(x.id)+'" '
            +'data-vt-photo-sub="'+esc(x.title||"")+'">'+ic("img","sm")+'Xem ảnh</button></div>':"")
          +(x.reason?'<div class="vt-imp-reason">'+esc(x.reason)+'</div>':""),"dt-center")
        +dtActsCell(acts)+'</tr>';
    }).join("");
    h+=dtPanel("bulb","green","Danh sách đóng góp",
      pill(list.length+" đóng góp","grey"),
      listSearchHTML("Tìm đóng góp, người gửi…")
      +dtPagedWrap(dtTable("Bảng đóng góp cải tiến",
        [["Đóng góp","dt-left"],["Nhóm","dt-left"],
         ["Người gửi","dt-left"],["Bộ phận","dt-left"],
         ["Trạng thái","dt-center"],["Thao tác"]],rows),
        "Chưa có đóng góp nào"));
    return h;
  };
  window.vitotReloadImprovements=function(list){
    if(Array.isArray(list))items=list;
    else{items=null;loadItems();}
    if(state.screen==="dong-gop-cai-tien")
      renderScreen({preserve:true});
  };
  Object.keys(DEPTS).forEach(function(dk){
    def(dk+":dong-gop-cai-tien",
      {sub:"Ghi bất cập công việc, đề xuất cải tiến",src:"that",
       custom:"improvements"});
    TITLES[dk+":dong-gop-cai-tien"]="Đóng góp cải tiến";
    var groups=DEPTS[dk].groups||[];
    var g=groups.filter(function(x){return x[0]==="Tiện ích chung";})[0]
      ||groups[groups.length-1];
    if(g&&!g[1].some(function(it){return it[0]==="dong-gop-cai-tien";}))
      g[1].push(["dong-gop-cai-tien","Đóng góp cải tiến","bulb"]);
  });
  document.addEventListener("click",function(e){
    var sub=e.target.closest&&e.target.closest("[data-imp-submit]");
    var dec=e.target.closest&&e.target.closest('[data-act="imp-decide"]');
    var photoBtn=e.target.closest&&e.target.closest("[data-imp-photo]");
    if(photoBtn){
      var pin=document.getElementById("impPhotoInput");
      if(pin){pin.value="";pin.click();}
      return;
    }
    if(sub){
      var v=function(id){var el=document.getElementById(id);
        return el?el.value.trim():"";};
      var pfile=document.getElementById("impPhotoInput");
      if(!v("impTitle")||!v("impDetail")){
        toast("Điền tiêu đề và bất cập đang gặp.","err");return;
      }
      sub.disabled=true;
      var impJob=window.vitotLatestPhotoJob
        ?window.vitotLatestPhotoJob("improvement"):null;
      var sendImp=function(up){
        return window.vitotApiFetch("/api/workflow",{action:"improvement-create",
        title:v("impTitle"),category:v("impCat"),detail:v("impDetail"),
        impact:v("impImpact"),suggestion:v("impSug"),
        photoFileId:up?up.fileId:(pfile?pfile.dataset.vtDriveFile||"":""),
        photoUrl:up?up.photoUrl:(pfile?pfile.dataset.vtDriveUrl||"":"")});
      };
      var impPromise=(impJob&&!impJob.result)
        ?(toast("Đóng góp sẽ gửi ngay khi ảnh lưu xong nền.","info"),
          impJob.promise.then(sendImp))
        :sendImp(null);
      impPromise
      .then(function(j){
        items=(j&&j.improvements)||items;
        toast("Đã gửi đóng góp cải tiến.","ok");
        renderScreen({preserve:true});
      }).catch(function(err){
        sub.disabled=false;
        toast((err&&err.message)||"Chưa gửi được, đã báo Admin.","err");
      });
      return;
    }
    if(dec){
      e.preventDefault();e.stopPropagation();
      var parts=String(dec.getAttribute("data-arg")||"").split("|");
      var reason="";
      if(parts[1]==="TỪ CHỐI"){
        reason=window.prompt("Lý do từ chối (bắt buộc):","")||"";
        if(!reason.trim())return;
      }
      window.vitotApiFetch("/api/workflow",{action:"improvement-decide",
        id:parts[0],state:parts[1],reason:reason})
      .then(function(j){
        items=(j&&j.improvements)||items;
        toast("Đã cập nhật trạng thái đóng góp.","ok");
        renderScreen({preserve:true});
      }).catch(function(err){
        toast((err&&err.message)||"Chưa thực hiện được, đã báo Admin.","err");
      });
    }
  },true);
  if(typeof renderNav==="function")renderNav();
})();
