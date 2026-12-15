// Menú lateral colapsable para la pantalla de inicio (Bellíssima)
// Agrupa los botones de navegación bajo un botón ☰ Menú. Estado recordado en localStorage.
(function(){
  var KEY = 'bllMenuOpen';
  function findCont(){
    var b = document.querySelector('#s-home button.btn-sm');
    return b ? b.parentElement : null;
  }
  function isOpen(){ return localStorage.getItem(KEY) === '1'; }
  function apply(cont){
    var open = isOpen();
    var kids = cont.children;
    for(var i=0;i<kids.length;i++){
      var c = kids[i];
      if(c.id === 'menu-toggle' || c.id === 'conn-status') continue;
      c.style.display = open ? '' : 'none';
    }
    var t = document.getElementById('menu-toggle');
    if(t) t.textContent = open ? '✕ Cerrar' : '☰ Menú';
  }
  function init(n){
    n = n || 0;
    var cont = findCont();
    if(!cont){ if(n < 80) setTimeout(function(){ init(n+1); }, 250); return; }
    if(!document.getElementById('menu-toggle')){
      var t = document.createElement('button');
      t.id = 'menu-toggle';
      t.className = 'btn btn-sm btn-s';
      t.style.fontWeight = '700';
      t.addEventListener('click', function(){
        localStorage.setItem(KEY, isOpen() ? '0' : '1');
        apply(cont);
      });
      cont.insertBefore(t, cont.firstChild);
      apply(cont);
      // Re-aplica el estado cuando los módulos inyectan sus botones después de cargar.
      var pend = null;
      var obs = new MutationObserver(function(){
        if(pend) return;
        pend = setTimeout(function(){ pend = null; apply(cont); }, 50);
      });
      obs.observe(cont, { childList: true });
    } else {
      apply(cont);
    }
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ init(); });
  else init();
})();
