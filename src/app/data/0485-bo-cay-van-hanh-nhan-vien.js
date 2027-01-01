"use strict";
/* June 01/01/2027: bỏ Cây vận hành · Luồng kín khỏi mọi tài
   khoản nhân viên. Admin/Giám đốc giữ mục Giám sát vận hành;
   tài khoản Quản trị chỉ giữ khi đúng quyền Admin/Giám đốc.
   Gỡ menu/tab/màn/tiêu đề/registry của bộ phận nhân viên, chặn
   go() và deep-link về trang chủ bộ phận, dọn nút tắt sót trong
   nội dung (vd Tổng quan Quản trị). Không đổi dữ liệu/API/quyền
   nghiệp vụ khác; Điểm nghẽn (luong-kin-diem-nghen) giữ nguyên. */
(function(){
  if(window.__vtBoCayVanHanhNhanVien485)return;
  window.__vtBoCayVanHanhNhanVien485=true;
  var BLOCKED=["cay-luong-kin","cay-van-hanh","luong-kin-van-hanh"];
  function blocked(screen){return BLOCKED.indexOf(screen)>=0;}
  function leaderDept(dept){
    return dept==="admin"||dept==="giamdoc";
  }
  function leaderAccount(){
    var u=window.VITOT_AUTH_USER||{};
    return leaderDept(state.dept)||!!u.admin||!!u.director
      ||leaderDept(u.dept);
  }
  function homeScreen(){
    var d=(typeof DEPTS!=="undefined")?DEPTS[state.dept]:null;
    return (d&&d.home)||"trang-chu";
  }

  /* Menu/tab/màn: bộ phận nhân viên mất hẳn lối vào. Quản trị
     giữ định nghĩa cho tài khoản Admin/Giám đốc; nhân viên
     Quản trị bị dọn DOM + chặn go/deep-link ở dưới. */
  if(typeof DEPTS!=="undefined"){
    Object.keys(DEPTS).forEach(function(dept){
      if(leaderDept(dept))return;
      var d=DEPTS[dept];
      if(dept!=="quantri"){
        (d.groups||[]).forEach(function(g){
          g[1]=(g[1]||[]).filter(function(it){
            return !blocked(it[0]);
          });
        });
        d.groups=(d.groups||[]).filter(function(g){
          return g[1]&&g[1].length;
        });
        if(d.tabs)d.tabs=d.tabs.filter(function(t){
          return !blocked(t[0]);
        });
        BLOCKED.forEach(function(screen){
          if(typeof S!=="undefined")delete S[dept+":"+screen];
          if(typeof TITLES!=="undefined")
            delete TITLES[dept+":"+screen];
        });
      }
      var reg=window.VITOT_SCREENS&&window.VITOT_SCREENS[dept];
      if(reg&&reg.screens)
        reg.screens=reg.screens.filter(function(s){
          return !blocked(s.screen);
        });
    });
  }

  function cleanDom(){
    if(leaderAccount())return;
    BLOCKED.forEach(function(screen){
      document.querySelectorAll('[data-go="'+screen+'"]')
        .forEach(function(el){el.remove();});
    });
  }

  if(typeof go==="function"){
    var origGo485=go;
    go=function(screen){
      if(blocked(screen)&&!leaderAccount())
        screen=homeScreen();
      return origGo485(screen);
    };
    window.go=go;
  }
  if(typeof renderNav==="function"){
    var origRenderNav485=renderNav;
    renderNav=function(){
      var r=origRenderNav485.apply(this,arguments);
      cleanDom();
      return r;
    };
    window.renderNav=renderNav;
  }
  if(typeof renderScreen==="function"){
    var origRenderScreen485=renderScreen;
    renderScreen=function(opts){
      if(blocked(state.screen)&&!leaderAccount())
        state.screen=homeScreen();
      var r=origRenderScreen485.apply(this,arguments);
      cleanDom();
      return r;
    };
    window.renderScreen=renderScreen;
  }
  if(blocked(state.screen)&&!leaderAccount())
    state.screen=homeScreen();
  cleanDom();
})();
