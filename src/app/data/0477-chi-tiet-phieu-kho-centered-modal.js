"use strict";
/* v5.281226.45 June 28/12/2026: ấn phiếu Kho xem chi tiết bằng
   centered modal PC/Mobile, không mở inline dưới danh sách.
   Lớp 0350 đã thôi bắt stock-detail thành inline; lớp này dọn
   panel cũ còn sót, giữ vị trí cuộn danh sách khi đóng modal.
   Áp dụng phiếu nhập/xuất/kiểm/chế biến/cân/đề xuất dùng chung
   openModal. Dòng sản phẩm thành thẻ riêng, chữ không chồng. */
(function(){
  if(window.__vtSlipDetailModal)return;
  window.__vtSlipDetailModal=true;
  var slipScroll=null;

  var css=[
    ".scrim:has(>.modal.vt-slip-detail-modal){place-items:center!important;",
    "align-items:center!important;justify-content:center!important;padding:14px!important}",
    "#scrim .modal.vt-slip-detail-modal,body.mobile-mode #scrim .modal.vt-slip-detail-modal,",
    ".shell.mobile #scrim .modal.vt-slip-detail-modal{width:min(760px,100%)!important;",
    "max-width:100%!important;max-height:calc(100dvh - 28px)!important;margin:auto!important;",
    "border-radius:20px!important;display:flex;flex-direction:column;overflow:hidden}",
    ".modal.vt-slip-detail-modal #modalBody{overflow-y:auto!important;min-height:0;",
    "padding:12px 14px 6px!important;overscroll-behavior:contain}",
    ".vt-slip-lines{display:grid;gap:10px;margin:2px 0 12px}",
    ".vt-slip-line{border:1px solid var(--border);border-radius:14px;padding:12px;",
    "background:var(--surface-2,#f4f8f4);min-width:0}",
    ".vt-slip-line-head{display:flex;align-items:flex-start;justify-content:space-between;",
    "gap:12px;min-width:0}",
    ".vt-slip-line-name{font-weight:700;line-height:1.4;overflow-wrap:anywhere;min-width:0}",
    ".vt-slip-line-qty{flex:none;text-align:right;color:var(--primary);font-weight:800;",
    "font-size:16px;line-height:1.3;white-space:nowrap}",
    ".vt-slip-line-qty small{display:block;color:var(--muted);font-size:11px;font-weight:600}",
    ".vt-slip-line-meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}",
    ".vt-slip-chip{display:inline-flex;align-items:center;gap:4px;border-radius:999px;",
    "padding:3px 9px;font-size:12px;line-height:1.35;background:var(--surface,#fff);",
    "border:1px solid var(--border);overflow-wrap:anywhere}",
    ".vt-slip-chip b{color:var(--muted);font-weight:600}",
    ".vt-slip-chip.code{color:#137333;border-color:#9fd3ae}",
    ".vt-slip-chip.sample{color:#c2185b;border-color:#f3a8c6}",
    ".vt-slip-line-note{margin-top:8px;color:var(--muted);line-height:1.45;overflow-wrap:anywhere}",
    ".vt-slip-meta{border:1px solid var(--border);border-radius:14px;padding:2px 14px;",
    "background:var(--surface,#fff)}",
    ".vt-slip-meta .d-row{display:grid;grid-template-columns:minmax(110px,.7fr) minmax(0,1.6fr);",
    "gap:14px;align-items:start;padding:10px 0;border-top:1px solid var(--border)}",
    ".vt-slip-meta .d-row:first-child{border-top:0}",
    ".vt-slip-meta .d-row span{color:var(--muted);line-height:1.45}",
    ".vt-slip-meta .d-row b{text-align:right;line-height:1.45;overflow-wrap:anywhere}",
    ".vt-slip-total{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;",
    "margin:0 0 12px;padding:10px 12px;border-radius:12px;background:var(--primary-soft,#e6f4ea);",
    "font-weight:700}",
    ".vt-slip-photos{display:grid;gap:10px;margin-bottom:12px}",
    ".vt-slip-photos img{display:block;width:100%;max-height:340px;object-fit:contain;",
    "border-radius:14px;background:var(--surface-2,#f4f8f4)}",
    ".vt-slip-note{margin-top:10px;padding:10px 12px;border-radius:12px;",
    "background:var(--surface-2,#f4f8f4);line-height:1.5;overflow-wrap:anywhere}",
    ".stock-card,.vt452-hist-card,.vt452-slip-card{cursor:pointer}",
    "@media(max-width:767px){",
    ".scrim:has(>.modal.vt-slip-detail-modal){padding:10px!important}",
    "#scrim .modal.vt-slip-detail-modal{max-height:calc(100dvh - 20px)!important}",
    ".modal.vt-slip-detail-modal #modalBody{padding:10px 10px 4px!important}",
    ".vt-slip-line-head{gap:10px}.vt-slip-line-qty{font-size:15px}",
    ".vt-slip-meta{padding:2px 12px}",
    ".vt-slip-meta .d-row{grid-template-columns:minmax(92px,.68fr) minmax(0,1.55fr);gap:10px}",
    "}"
  ].join("");
  var style=document.createElement("style");
  style.id="vt-slip-detail-modal-css";
  style.textContent=css;
  document.head.appendChild(style);

  function escHtml(v){
    return String(v==null?"":v).replace(/[&<>"']/g,function(c){
      return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
    });
  }
  function text(el){return el?String(el.textContent||"").replace(/\s+/g," ").trim():"";}
  function slipCode(title,sub){
    var m=String(title+" "+sub).match(/\b(?:NH|XH|KT|CB|CAN|DX|DS)-[A-Z0-9-]+\b/i);
    return m?m[0].toUpperCase():"";
  }
  function isSlipDetail(title,sub,body){
    if(/xóa phiếu|xoá phiếu|từ chối đề xuất|tạo phiếu|sửa phiếu/i.test(title))return false;
    if(!/kho-lines|d-row|vt451-note/.test(body))return false;
    return !!slipCode(title,sub)
      ||/phiếu (nhập|xuất|kiểm|chế biến|cân)|đề xuất nhập/i.test(title+" "+sub);
  }
  function findSlip(code){
    if(typeof state==="undefined"||!code)return null;
    var lists=[["in",state.stockIn],["out",state.stockOut],
      ["check",state.khoChecks],["process",state.khoProcess],
      ["weigh",state.weighTickets]];
    for(var i=0;i<lists.length;i++){
      var hit=(lists[i][1]||[]).filter(function(x){
        return String(x.id||x.code||"").toUpperCase()===code;
      })[0];
      if(hit)return {kind:lists[i][0],slip:hit};
    }
    return null;
  }
  function lineField(l,names){
    for(var i=0;i<names.length;i++){
      var v=l&&l[names[i]];
      if(v!=null&&String(v).trim()!=="")return v;
    }
    return "";
  }
  function enrichLines(parsed,found){
    var raw=found&&found.slip&&(found.slip.lines||[]);
    if(!raw||!raw.length)return parsed;
    return parsed.map(function(p,i){
      var l=raw[i]||{};
      return {
        name:p.name||lineField(l,["prod","name","productName","finishedName"]),
        sku:lineField(l,["sku","productCode","posCode","maSP","codeSP"])||p.sku,
        sample:lineField(l,["sampleCode","sample_code","maMau"])||p.sample,
        attribute:lineField(l,["attribute","variant","variantName","thuocTinh","spec"])||p.attribute,
        qty:p.qty,unit:p.unit,note:p.note
      };
    });
  }
  function parseBody(bodyEl){
    var photos=Array.prototype.slice.call(
      bodyEl.querySelectorAll(".stock-detail-photo img,img"))
      .map(function(img){return img.getAttribute("src")||"";})
      .filter(Boolean);
    var lines=Array.prototype.slice.call(
      bodyEl.querySelectorAll("table.kho-lines tbody tr")).map(function(tr){
        var cells={};
        Array.prototype.forEach.call(tr.querySelectorAll("td"),function(td){
          cells[td.getAttribute("data-label")||""]=td;
        });
        var prod=cells["Sản phẩm"]||tr.querySelector("td");
        var name=text(prod&&prod.querySelector("b"))||text(prod);
        var code=text(prod&&prod.querySelector(".dt-sub,.vt451-code"));
        var qty=text(cells["Số lượng"]);
        var unit=text(cells["ĐVT"]);
        var kg=text(cells["Kg"]),bi=text(cells["Bì"]);
        var note=text(cells["Ghi chú"]);
        var extra=[];
        if(kg&&kg!=="—")extra.push("Kg: "+kg);
        if(bi&&bi!=="0")extra.push("Bì: "+bi);
        if(note)extra.push(note);
        return {name:name,sku:"",sample:code,attribute:"",
          qty:qty,unit:unit,note:extra.join(" · ")};
      });
    var total=text(bodyEl.querySelector(".kho-total"));
    var meta=Array.prototype.slice.call(bodyEl.querySelectorAll(".d-row"))
      .map(function(row){
        return {label:text(row.querySelector("span")),
          value:text(row.querySelector("b"))};
      }).filter(function(x){return x.label&&x.value;});
    var note=text(bodyEl.querySelector(".vt451-note"));
    return {photos:photos,lines:lines,total:total,meta:meta,note:note};
  }
  function chip(cls,label,value){
    if(!value)return "";
    return '<span class="vt-slip-chip '+cls+'"><b>'+escHtml(label)
      +'</b>'+escHtml(value)+'</span>';
  }
  function renderDetail(parsed){
    var h="";
    if(parsed.photos.length){
      h+='<div class="vt-slip-photos">'+parsed.photos.map(function(src){
        return '<img src="'+escHtml(src)+'" alt="Ảnh phiếu">';
      }).join("")+"</div>";
    }
    if(parsed.lines.length){
      h+='<div class="vt-slip-lines">'+parsed.lines.map(function(l){
        var qty=l.qty&&l.qty!=="—"?l.qty:"—";
        var chips=chip("code","Mã SP",l.sku)
          +chip("sample","Mã mẫu",l.sample)
          +chip("","Thuộc tính",l.attribute);
        return '<article class="vt-slip-line"><div class="vt-slip-line-head">'
          +'<div class="vt-slip-line-name">'+escHtml(l.name||"Sản phẩm")+"</div>"
          +'<div class="vt-slip-line-qty"><small>Số lượng</small>'
          +escHtml(qty+(l.unit?" "+l.unit:""))+"</div></div>"
          +(chips?'<div class="vt-slip-line-meta">'+chips+"</div>":"")
          +(l.note?'<div class="vt-slip-line-note">'+escHtml(l.note)+"</div>":"")
          +"</article>";
      }).join("")+"</div>";
    }
    if(parsed.total)h+='<div class="vt-slip-total">'+escHtml(parsed.total)+"</div>";
    if(parsed.meta.length){
      h+='<div class="vt-slip-meta">'+parsed.meta.map(function(x){
        return '<div class="d-row"><span>'+escHtml(x.label)+"</span><b>"
          +escHtml(x.value)+"</b></div>";
      }).join("")+"</div>";
    }
    if(parsed.note)h+='<div class="vt-slip-note">'+escHtml(parsed.note)+"</div>";
    return h;
  }
  function decorateSlipModal(title,sub){
    var modal=document.querySelector("#scrim.on .modal,.modal");
    var bodyEl=document.getElementById("modalBody");
    if(!modal||!bodyEl)return;
    var code=slipCode(title,sub);
    /* Không để panel inline của chính phiếu này còn trong DOM
       phía sau modal, kể cả khi vừa cập nhật bản mới. */
    document.querySelectorAll(
      "#content .inline-detail,#content .inline-detail-row")
      .forEach(function(panel){
        if(!code||String(panel.textContent||"")
            .toUpperCase().indexOf(code)>=0)
          panel.remove();
      });
    document.querySelectorAll("#content .inline-open")
      .forEach(function(el){
        if(!code||String(el.textContent||"")
            .toUpperCase().indexOf(code)>=0){
          el.classList.remove("inline-open");
          el.setAttribute("aria-expanded","false");
        }
      });
    if(typeof state!=="undefined"&&state.inlineDetail
        &&state.inlineDetail.kind==="stock-detail")
      state.inlineDetail=null;
    var found=findSlip(code);
    var parsed=parseBody(bodyEl);
    if(found&&["in","out","process"].indexOf(found.kind)>=0&&found.slip.posConfirm
        &&found.slip.posConfirm.confirmed
        &&found.slip.posConfirm.posSlipId){
      var pc=found.slip.posConfirm;
      parsed.meta=parsed.meta.filter(function(x){
        return ["Xóa phiếu","ID phiếu POS","Kế toán xác nhận",
          "Người xác nhận Kế toán","Thời gian xác nhận"]
          .indexOf(x.label)<0;
      });
      parsed.meta.push({label:"ID phiếu POS",value:String(pc.posSlipId)});
      parsed.meta.push({label:"Người xác nhận Kế toán",
        value:pc.by||"Chưa ghi nhận"});
      parsed.meta.push({label:"Thời gian xác nhận",
        value:pc.at||"Chưa ghi nhận"});
    }
    if(found&&found.kind==="out"){
      parsed.meta=parsed.meta.filter(function(x){
        return ["Mục đích","Thông tin"].indexOf(x.label)<0;
      });
      parsed.meta.push({label:"Mục đích",
        value:found.slip.why||found.slip.exportType
          ||"Chưa ghi mục đích"});
    }
    parsed.lines=enrichLines(parsed.lines,found);
    if(parsed.lines.length||parsed.meta.length)
      bodyEl.innerHTML=renderDetail(parsed);
    modal.classList.add("wide","vt-slip-detail-modal");
    modal.dataset.vtModalType="detail";
    var foot=document.getElementById("modalFoot");
    if(foot&&found&&["in","out","process"].indexOf(found.kind)>=0&&found.slip.posConfirm
        &&found.slip.posConfirm.confirmed
        &&found.slip.posConfirm.posSlipId){
      foot.querySelectorAll("[data-vt-slip-delete]").forEach(function(el){
        el.remove();
      });
    }
    if(foot){
      /* Modal chung đã có nút Đóng; không thêm nút trùng. */
      var close=foot.querySelector("#modalCancel");
      if(close)close.textContent="Đóng";
      /* Phiếu nhập/xuất chưa hủy: giữ đường xóa kèm lý do
         hiện hữu ngay trong modal chi tiết. */
      if(found&&(found.kind==="in"||found.kind==="out")
          &&!found.slip.cancelled
          &&!(found.slip.posConfirm
            &&found.slip.posConfirm.confirmed
            &&found.slip.posConfirm.posSlipId)
          &&!foot.querySelector("[data-vt-slip-delete]")){
        var del=document.createElement("button");
        del.type="button";del.className="btn danger";
        del.setAttribute("data-vt-slip-delete","1");
        del.textContent="Xóa phiếu";
        del.addEventListener("click",function(){
          if(typeof handleAct==="function")
            handleAct("slip-cancel",found.kind+"|"+found.slip.id,
              "Xóa phiếu",del);
        });
        if(close)foot.insertBefore(del,close);
        else foot.appendChild(del);
      }
    }
    bodyEl.scrollTop=0;
  }

  if(typeof openModal==="function"){
    var rawOpenModal=openModal;
    openModal=function(title,sub,bodyHTML,okLabel,onOk){
      var slip=isSlipDetail(String(title||""),String(sub||""),
        String(bodyHTML||""));
      if(slip){
        var contentEl=document.getElementById("content");
        slipScroll={
          content:contentEl?contentEl.scrollTop||0:0,
          window:window.scrollY||0
        };
      }
      var out=rawOpenModal.apply(this,arguments);
      if(slip)
        decorateSlipModal(String(title||""),String(sub||""));
      return out;
    };
    window.openModal=openModal;
  }
  if(typeof closeModal==="function"){
    var rawCloseModal=closeModal;
    closeModal=function(){
      var modal=document.querySelector(".modal");
      var wasSlip=!!(modal&&modal.classList
        .contains("vt-slip-detail-modal"));
      var out=rawCloseModal.apply(this,arguments);
      if(wasSlip){
        modal.classList.remove("vt-slip-detail-modal","wide");
        if(slipScroll){
          var contentEl=document.getElementById("content");
          if(contentEl)contentEl.scrollTop=slipScroll.content;
          if(window.scrollTo)
            window.scrollTo(0,slipScroll.window);
          slipScroll=null;
        }
      }
      return out;
    };
    window.closeModal=closeModal;
  }

  /* Ấn cả thẻ phiếu mở chi tiết, không bắt buộc đúng nút Chi tiết.
     Nút hành động riêng (Xóa, Mở chế biến...) giữ nguyên. */
  document.addEventListener("click",function(e){
    var card=e.target.closest
      &&e.target.closest(
        ".stock-card,.vt452-hist-card,.vt452-slip-card");
    if(!card)return;
    if(e.target.closest("button,a,input,select,textarea,label"))return;
    var detail=card.querySelector(
      '[data-act="stock-detail"],[data-vt451-hist-detail],'
      +'[data-act="kho450-check-detail"],'
      +'[data-act="kho450-process-detail"]');
    if(detail)detail.click();
  });
})();
