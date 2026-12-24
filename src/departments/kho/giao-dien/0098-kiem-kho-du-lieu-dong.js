"use strict";
DYNAMIC["kho:kiem-kho"]=function(){
  return {items:state.khoChecks.map(function(c){
    return {t:"Kiểm "+c.prod.charAt(0).toLowerCase()+c.prod.slice(1),s:c.s,amt:c.amt,badge:c.badge,acts:c.acts};
  })};
};
