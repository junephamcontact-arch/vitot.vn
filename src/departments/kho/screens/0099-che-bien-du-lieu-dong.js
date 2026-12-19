"use strict";
DYNAMIC["kho:che-bien"]=function(){
  return {items:state.khoProcess.map(function(c){
    return {t:c.title,s:c.s,badge:c.badge,acts:c.acts};
  })};
};
