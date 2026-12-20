"use strict";
/* v90 (June 20/12/2026): thẻ Nhân viên online PC 3 thẻ/dòng,
   Mobile tự xếp theo bề rộng. Chỉ gắn lớp riêng cho màn này để
   không đổi lưới thẻ của các màn khác. */
(function(){
  function tagOnlineCards(){
    if(typeof state==="undefined"||state.screen!=="nhan-vien-dang-lam")
      return;
    var screen=document.querySelector("#content .screen");
    if(!screen)return;
    screen.classList.add("vt-online-screen");
    var cards=screen.querySelector(":scope > .cards");
    if(cards)cards.classList.add("vt-online-cards");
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
