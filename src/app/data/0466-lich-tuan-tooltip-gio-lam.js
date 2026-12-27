"use strict";
/* v4.271226.91 (June 27/12/2026): bảng lịch tuần bỏ giờ cố định
   trong từng ô (rối mắt); ô mặc định đi làm để trống, chỉ hiện
   nghỉ/ca đăng kí đặc biệt. Rê chuột (PC),
   focus bàn phím hoặc chạm (mobile) vào ô mới hiện tooltip giờ
   làm. Tooltip neo fixed theo khung nhìn nên không bị vùng cuộn
   của bảng cắt mất ở hàng đầu/cột mép. Admin bấm ô vẫn mở sửa
   lịch như cũ (0419), lớp này không chặn thao tác đó. */
(function(){
  var tip=null,current=null,pinned=false;
  function cellOf(e){
    return e.target&&e.target.closest
      ?e.target.closest(
        ".ws-week-table tbody td.wk-cell[data-wk-tip],"
        +".week-table tbody td.wk-cell[data-wk-tip]")
      :null;
  }
  function ensureTip(){
    if(tip&&document.body.contains(tip))return tip;
    tip=document.createElement("div");
    tip.className="vt-wk-tip";
    tip.id="vtWkTip";
    tip.setAttribute("role","tooltip");
    tip.hidden=true;
    document.body.appendChild(tip);
    return tip;
  }
  function hide(){
    if(tip)tip.hidden=true;
    if(current)current.removeAttribute("aria-describedby");
    current=null;pinned=false;
  }
  function show(cell,pin){
    if(!cell)return;
    var text=cell.getAttribute("data-wk-tip")||"";
    if(!text)return;
    var el=ensureTip();
    if(current&&current!==cell)
      current.removeAttribute("aria-describedby");
    current=cell;pinned=!!pin;
    el.textContent=text;
    el.hidden=false;
    cell.setAttribute("aria-describedby","vtWkTip");
    var r=cell.getBoundingClientRect();
    var vw=window.innerWidth,vh=window.innerHeight;
    var w=el.offsetWidth,h=el.offsetHeight;
    var left=Math.max(8,Math.min(
      r.left+r.width/2-w/2,vw-w-8));
    var top=r.top-h-8;
    if(top<8)top=Math.min(r.bottom+8,vh-h-8);
    el.style.left=Math.round(left)+"px";
    el.style.top=Math.round(Math.max(8,top))+"px";
  }
  /* PC: rê chuột vào/ra ô */
  document.addEventListener("mouseover",function(e){
    var cell=cellOf(e);
    if(cell&&cell!==current)show(cell,false);
  });
  document.addEventListener("mouseout",function(e){
    var cell=cellOf(e);
    if(!cell||pinned)return;
    if(e.relatedTarget&&cell.contains(e.relatedTarget))return;
    if(cell===current)hide();
  });
  /* Bàn phím: focus hiện, rời focus ẩn */
  document.addEventListener("focusin",function(e){
    var cell=cellOf(e);
    if(cell)show(cell,false);
  });
  document.addEventListener("focusout",function(e){
    var cell=cellOf(e);
    if(cell&&cell===current&&!pinned)hide();
  });
  /* Mobile: chạm ô ghim tooltip, chạm lại/chạm ngoài đóng.
     Admin chạm ô là sửa lịch (0419 chặn ở capture trước), nên
     ở đây chỉ xử lí người không phải Admin; đồng thời chặn
     click lan lên hàng (mở chi tiết chấm công) khi chạm ô. */
  document.addEventListener("click",function(e){
    var cell=cellOf(e);
    if(!cell){if(pinned)hide();return;}
    if(typeof isAdminLike==="function"&&isAdminLike()){
      hide();return;
    }
    e.preventDefault();e.stopPropagation();
    if(cell===current&&pinned)hide();
    else show(cell,true);
  },true);
  document.addEventListener("keydown",function(e){
    if(e.key==="Escape"&&current)hide();
  });
  window.addEventListener("resize",hide);
  document.addEventListener("scroll",function(){
    if(current&&!pinned)hide();
    else if(current)show(current,true);
  },true);
})();
