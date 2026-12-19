"use strict";
(function(){
  var g=DEPTS.admin.groups.filter(function(x){return x[0]==="Nhân sự & Hệ thống";})[0];
  if(g&&!g[1].some(function(it){return it[0]==="du-lieu-ket-noi";}))
    g[1].splice(3,0,["du-lieu-ket-noi","Dữ liệu hệ thống","globe"]);
})();
