/* Beranda kawaii: tombol buka menu */
(function(){"use strict";
function open(go){
  if(go==="trx"){var m=document.querySelector('.dock__btn[data-page="more"]');if(m)m.click();
    setTimeout(function(){var b=[].slice.call(document.querySelectorAll(".more-list button")).filter(function(x){return /transaksi/i.test(x.textContent)})[0];if(b)b.click()},40);return}
  if(/Modal$/.test(go)){var j=document.querySelector('.dock__btn[data-page="joki"]');if(j)j.click();
    setTimeout(function(){var b=document.querySelector('[data-open-modal="'+go+'"]');if(b)b.click()},60);return}
  var btn=document.querySelector('.dock__btn[data-page="'+go+'"]');if(btn)btn.click()}
function run(){var r=document.getElementById("home");if(!r)return;
  r.addEventListener("click",function(e){var c=e.target.closest("[data-go]");if(c)open(c.getAttribute("data-go"))})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",run);else run();
})();
