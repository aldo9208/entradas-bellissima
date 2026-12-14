import { getApps } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, doc, getDoc } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const db = getFirestore(getApps()[0]);

let DAT = { margen:null, vigentes:null, cambios:null };
let TAB = 'ofertas';
let SUC = '';          // '' = todas
let MORD = 'venta';    // orden margen: 'venta' | 'margen'

function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
function money0(n){ n=Number(n)||0; return '$'+Math.round(n).toLocaleString('es-MX'); }
function money2(n){ n=Number(n)||0; return '$'+n.toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2}); }
function p018(x){ return (x<0?'':'+')+x+'%'; }

async function ofCargar(){
  const st = document.getElementById('of-estado');
  if(st){ st.textContent = 'Cargando…'; st.style.color = '#777'; }
  try {
    const d1 = await getDoc(doc(db,'ofertasRep','margen'));
    const d2 = await getDoc(doc(db,'ofertasRep','vigentes'));
    const d3 = await getDoc(doc(db,'ofertasRep','cambios'));
    DAT.margen   = d1.exists() ? JSON.parse(d1.data().json) : null;
    DAT.vigentes = d2.exists() ? JSON.parse(d2.data().json) : null;
    DAT.cambios  = d3.exists() ? JSON.parse(d3.data().json) : null;
    if(st){ st.textContent=''; }
    pintarOfertas();
  } catch(e){
    if(st){ st.style.color='#dc2626'; st.textContent = 'No se pudieron leer los datos ('+(e&&e.code? e.code : e.message)+'). Si dice quota/resource-exhausted, la cuota diaria de Firestore se restablece en la madrugada.'; }
  }
}

function barra(pct, color){
  const w = Math.max(0, Math.min(100, pct));
  return '<div style="background:#eee;border-radius:5px;height:7px;overflow:hidden;min-width:60px"><div style="height:7px;width:'+w+'%;background:'+color+'"></div></div>';
}

function pintarOfertas(){
  const body = document.getElementById('ofertas-body');
  if(!body) return;
  let h = '';

  // ---- info de fechas ----
  const fE = DAT.margen && DAT.margen.fExist ? DAT.margen.fExist : '—';
  const fP = DAT.vigentes && DAT.vigentes.fPromo ? DAT.vigentes.fPromo : '—';
  h += '<div style="font-size:11.5px;color:#999;margin-bottom:10px">Existencias/costos: '+esc(fE)+' · Promos: '+esc(fP)+'</div>';

  // ---- tabs ----
  function tb(id,txt){ const on=(TAB===id); return '<button onclick="ofTab(\''+id+'\')" style="flex:1;padding:8px 4px;border:none;border-radius:8px;font-size:12.5px;font-weight:600;cursor:pointer;background:'+(on?'#7c3aed':'#f0f0f3')+';color:'+(on?'#fff':'#555')+'">'+txt+'</button>'; }
  h += '<div style="display:flex;gap:6px;margin-bottom:14px">'+tb('ofertas','🏷️ Ofertas')+tb('cambios','🔁 Cambios')+tb('margen','📐 Margen')+'</div>';

  h += '<div id="of-estado" style="font-size:12px;margin-bottom:8px"></div>';

  if(TAB==='ofertas') h += bloqueOfertas();
  else if(TAB==='cambios') h += bloqueCambios();
  else h += bloqueMargen();

  body.innerHTML = h;
}

function bloqueOfertas(){
  const V = DAT.vigentes;
  if(!V) return '<div style="color:#999;font-size:13px">Sin datos de ofertas todavía.</div>';
  let items = V.items || [];
  // filtro por sucursal
  if(SUC){ items = items.filter(function(it){ return (it.sucs||[]).indexOf(SUC)>=0; }); }
  let h = '';
  // selector sucursal
  h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">';
  h += '<span style="font-size:12px;color:#777">Sucursal:</span>';
  h += '<select onchange="ofSuc(this.value)" style="padding:6px 8px;border:1px solid #ccc;border-radius:7px;font-size:13px">';
  h += '<option value=""'+(SUC===''?' selected':'')+'>Todas</option>';
  for(let s=1;s<=12;s++){ const cnt=(V.porSuc&&V.porSuc[String(s)])?V.porSuc[String(s)]:0; h += '<option value="'+s+'"'+(SUC===String(s)?' selected':'')+'>Suc '+s+' ('+cnt+')</option>'; }
  h += '</select>';
  h += '<span style="font-size:12px;color:#7c3aed;font-weight:600">'+items.length+' ofertas</span>';
  h += '</div>';

  if(!items.length) return h+'<div style="color:#999;font-size:13px">No hay ofertas vigentes para esta sucursal.</div>';

  h += '<div style="display:grid;gap:7px">';
  items.forEach(function(it){
    const desc = (it.descPct||0);
    h += '<div style="border:1px solid #eee;border-radius:10px;padding:9px 11px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">';
    h += '<div style="min-width:0"><div style="font-size:13px;font-weight:600;line-height:1.25">'+esc(it.desc)+'</div>';
    h += '<div style="font-size:11px;color:#999;margin-top:2px">'+esc(it.clave)+(it.cat?' · '+esc(it.cat):'')+'</div></div>';
    h += '<div style="text-align:right;white-space:nowrap"><span style="display:inline-block;background:#fef2f2;color:#dc2626;font-weight:700;font-size:12px;padding:2px 8px;border-radius:999px">-'+desc+'%</span></div>';
    h += '</div>';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:7px;font-size:12.5px">';
    h += '<span style="color:#777"><s>'+money2(it.pub)+'</s> &rarr; <b style="color:#16a34a">'+money2(it.oferta)+'</b></span>';
    h += '<span style="color:#999;font-size:11px">hasta '+esc(it.fin)+'</span>';
    h += '</div>';
    if(!SUC){
      const sucs = it.sucs||[];
      const txt = sucs.length>=11 ? 'todas las sucursales' : 'suc '+sucs.join(', ');
      h += '<div style="font-size:10.5px;color:#aaa;margin-top:4px">'+esc(txt)+'</div>';
    }
    h += '</div>';
  });
  h += '</div>';
  return h;
}

function bloqueCambios(){
  const C = DAT.cambios;
  if(!C) return '<div style="color:#999;font-size:13px">Sin datos todavía.</div>';
  let h = '';
  if(!C.hayBase){
    h += '<div style="background:#fffbeb;border:1px solid #fde68a;border-radius:10px;padding:12px;font-size:12.5px;color:#92400e">Se guardó la foto base de costos y precios de hoy. Los cambios aparecerán aquí a partir de la próxima actualización del existencias (comparando contra esta base).</div>';
    return h;
  }
  const nc=(C.costo||[]).length, np=(C.precio||[]).length;
  h += '<div style="font-size:11.5px;color:#999;margin-bottom:10px">Comparado contra el corte anterior. '+nc+' cambios de costo, '+np+' de precio público.</div>';

  function lista(titulo, arr, label){
    let s = '<div style="font-size:12.5px;font-weight:700;color:#555;margin:6px 0">'+titulo+'</div>';
    if(!arr.length){ return s+'<div style="font-size:12px;color:#999;margin-bottom:10px">Sin cambios.</div>'; }
    s += '<div style="display:grid;gap:6px;margin-bottom:12px">';
    arr.forEach(function(x){
      const up = x.nue>=x.old; const col = up?'#dc2626':'#16a34a'; const arr2 = up?'▲':'▼';
      s += '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;border-bottom:1px solid #f4f4f4;padding:4px 0">';
      s += '<span style="min-width:0"><span style="font-weight:600">'+esc(x.desc)+'</span><span style="color:#aaa"> · '+esc(x.cat)+'</span></span>';
      s += '<span style="white-space:nowrap;color:'+col+';font-weight:600">'+money2(x.old)+' &rarr; '+money2(x.nue)+' <span style="font-size:11px">'+arr2+' '+p018(x.pct)+'</span></span>';
      s += '</div>';
    });
    s += '</div>';
    return s;
  }
  h += lista('Costo', C.costo||[], 'costo');
  h += lista('Precio público (P1)', C.precio||[], 'precio');
  return h;
}

function bloqueMargen(){
  const M = DAT.margen;
  if(!M) return '<div style="color:#999;font-size:13px">Sin datos todavía.</div>';
  let cats = (M.categorias||[]).slice();
  if(MORD==='margen') cats.sort(function(a,b){ return b.margenPond-a.margenPond; });
  else cats.sort(function(a,b){ return b.ventaPot-a.ventaPot; });

  let h = '';
  h += '<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">';
  h += '<span style="font-size:12px;color:#777">'+cats.length+' categorías · ordenar:</span>';
  function ob(id,txt){ const on=(MORD===id); return '<button onclick="ofMord(\''+id+'\')" style="padding:5px 10px;border:1px solid '+(on?'#7c3aed':'#ddd')+';border-radius:7px;font-size:11.5px;cursor:pointer;background:'+(on?'#f5f3ff':'#fff')+';color:'+(on?'#7c3aed':'#666')+';font-weight:600">'+txt+'</button>'; }
  h += ob('venta','Inversión')+ob('margen','Margen %');
  h += '</div>';

  h += '<div style="font-size:10.5px;color:#aaa;margin-bottom:8px">Margen = (precio público P1 − costo) / precio público, ponderado por inventario.</div>';

  h += '<div style="display:grid;gap:6px">';
  cats.forEach(function(c){
    const mp = c.margenPond;
    const col = mp>=40?'#16a34a':(mp>=25?'#7c3aed':(mp>=12?'#d97706':'#dc2626'));
    h += '<div style="border:1px solid #eee;border-radius:10px;padding:9px 11px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px">';
    h += '<div style="font-size:13px;font-weight:600;min-width:0">'+esc(c.cat)+'</div>';
    h += '<div style="font-weight:700;font-size:14px;color:'+col+'">'+c.margenPond+'%</div>';
    h += '</div>';
    h += '<div style="margin:6px 0">'+barra(mp,col)+'</div>';
    h += '<div style="display:flex;justify-content:space-between;font-size:10.5px;color:#999">';
    h += '<span>'+c.claves+' art · prom '+c.margenProm+'%</span>';
    h += '<span>inv '+money0(c.costoInv)+' · venta pot '+money0(c.ventaPot)+'</span>';
    h += '</div>';
    h += '</div>';
  });
  h += '</div>';
  return h;
}

window.ofTab = function(t){ TAB=t; pintarOfertas(); };
window.ofSuc = function(s){ SUC=s; pintarOfertas(); };
window.ofMord = function(o){ MORD=o; pintarOfertas(); };

window.ofOpen = function(){
  if(typeof show==='function') show('s-ofertas');
  ofCargar();
};

const SCREEN = ''
+ '<div id="s-ofertas" class="screen">'
+ '  <div class="topbar"><button class="btn-ico" onclick="show(\'s-home\');window.renderHome&&window.renderHome()">←</button><h2>🏷️ Ofertas y márgenes</h2></div>'
+ '  <p style="font-size:13px;color:var(--muted,#777);margin-bottom:12px">Ofertas vigentes por sucursal, cambios de costo y precio público, y margen por categoría. Se actualiza con los reportes de SAIT.</p>'
+ '  <div id="ofertas-body"></div>'
+ '</div>';

function initUIO(n){
  n = n||0;
  const home = document.getElementById('s-home');
  if(!home){ if(n<40) setTimeout(function(){ initUIO(n+1); },300); return; }
  if(!document.getElementById('s-ofertas')){
    const t = document.createElement('div'); t.innerHTML = SCREEN;
    const p = home.parentNode; while(t.firstChild) p.appendChild(t.firstChild);
  }
  if(!document.getElementById('of-navbtn')){
    let ref = document.getElementById('vent-navbtn') || document.getElementById('niv-navbtn') || document.getElementById('rz-navbtn') || document.getElementById('gar-navbtn');
    const nb = document.createElement('button'); nb.id='of-navbtn'; nb.className = ref?ref.className:'btn btn-sm btn-s';
    nb.textContent = '🏷️ Ofertas';
    nb.setAttribute('onclick', "(window.__gate?window.__gate:function(f){f()})(function(){ofOpen()})");
    if(ref && ref.parentNode) ref.parentNode.insertBefore(nb, ref.nextSibling); else home.insertBefore(nb, home.firstChild);
  }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', function(){ initUIO(); }); else initUIO();
