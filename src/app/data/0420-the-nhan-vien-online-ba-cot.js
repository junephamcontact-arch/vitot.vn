"use strict";
/* v6.311226.2 (June 31/12/2026): thẻ Nhân sự online thấp gọn,
   chuyên nghiệp: avatar chữ đầu + chấm online, họ tên, bộ phận /
   chức vụ / màn đang làm, thiết bị / hoạt động gần nhất, STT nhỏ
   ở góc, nút Xem nhân sự nhỏ cùng hàng. Chỉ trình bày lại dữ liệu
   presence thật đã có; không thêm truy vấn/polling/logic online. */
(function(){
  function initials(name){
    var parts=String(name||"").trim().split(/\s+/).filter(Boolean);
    if(!parts.length)return "?";
    var first=parts[0].charAt(0);
    var last=parts.length>1?parts[parts.length-1].charAt(0):"";
    return (first+last).toUpperCase();
  }
  function el(tag,cls,text){
    var node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  }
  function metaLine(parts){
    var text=parts.filter(function(x){return x;}).join(" · ");
    var node=el("div","vt-online-meta",text);
    node.title=text;
    return node;
  }
  function decorateCard(card,user){
    if(!card||!user||card.dataset.vtOnlineCompact)return;
    card.dataset.vtOnlineCompact="1";
    card.classList.add("vt-online-card");
    var badge=card.querySelector(":scope > .vt-stt-badge");
    var actions=card.querySelector(":scope > .row-actions");
    card.innerHTML="";
    if(badge)card.appendChild(badge);

    var main=el("div","vt-online-main");
    var avatar=el("div","vt-online-avatar",initials(user.name));
    avatar.setAttribute("aria-hidden","true");
    var dot=el("span","vt-online-dot");
    dot.title="Đang online";
    avatar.appendChild(dot);
    main.appendChild(avatar);

    var info=el("div","vt-online-info");
    var nameRow=el("div","vt-online-name-row");
    var name=el("h4","vt-online-name",user.name||"Nhân viên");
    name.title=user.name||"Nhân viên";
    nameRow.appendChild(name);
    nameRow.appendChild(el("span","vt-online-state","Đang online"));
    info.appendChild(nameRow);

    var role=user.role&&user.role!==user.dept?user.role:"";
    info.appendChild(metaLine([
      user.dept,role,user.doing||"Đang dùng app"
    ]));
    info.appendChild(metaLine([
      user.device||"Chưa rõ thiết bị",
      "hoạt động "+(user.last||"vừa xong"),
      (user.sessions||1)>1?user.sessions+" phiên":""
    ]));
    main.appendChild(info);

    if(actions){
      actions.classList.add("vt-online-actions");
      main.appendChild(actions);
    }
    card.appendChild(main);
  }
  function tagOnlineCards(){
    if(typeof state==="undefined"||state.screen!=="nhan-vien-dang-lam")
      return;
    var screen=document.querySelector("#content .screen");
    if(!screen)return;
    screen.classList.add("vt-online-screen");
    var cards=screen.querySelector(":scope > .cards");
    if(!cards)return;
    cards.classList.add("vt-online-cards");
    var users=Array.isArray(state.onlineUsers)?state.onlineUsers:[];
    Array.prototype.forEach.call(cards.children,function(card,i){
      if(card.hasAttribute("data-empty"))return;
      if(users[i])decorateCard(card,users[i]);
      else card.classList.add("vt-online-empty");
    });
  }

  if(typeof renderScreen==="function"){
    var origRenderScreen=renderScreen;
    renderScreen=function(opts){
      var out=origRenderScreen(opts);
      tagOnlineCards();
      return out;
    };
    window.renderScreen=renderScreen;
  }
  tagOnlineCards();
  window.vitotTagOnlineCards=tagOnlineCards;
})();
