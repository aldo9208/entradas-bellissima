// Folio de entrada (SAIT) en la recepción de traspasos.
// - Inyecta un campo "Folio de entrada (SAIT)" en la pantalla de recibir.
// - Muestra ese folio en el detalle de la recepción (para cruzar con SAIT).
// El guardado del campo lo hace confirmarRecepcion (editado en index.html).
import { getApps } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, query, where, getDocs } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

const db = getFirestore(getApps()[0]);

function limpio(s){ return String(s==null?'':s).replace(/[<>&]/g,''); }

// ---- 1. Campo en la pantalla de recibir ----
function inyectarInput(){
  const sd = document.getElementById('rec-suc-dest');
  if(!sd) return;
  const card = sd.parentElement;
  if(!document.getElementById('rec-folio-sait-wrap')){
    const wrap = document.createElement('div');
    wrap.id = 'rec-folio-sait-wrap';
    wrap.style.marginTop = '12px';
    wrap.innerHTML =
      '<label style="display:block;font-size:10px;color:var(--muted,#777);font-weight:600;text-transform:uppercase;margin-bottom:4px">Folio de entrada (SAIT)</label>'
      + '<input id="rec-folio-sait" type="text" autocomplete="off" placeholder="Captura el folio de la entrada en SAIT" '
      + 'style="width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid #ccc;border-radius:8px;font-size:14px">';
    card.appendChild(wrap);
    const nuevo = document.getElementById('rec-folio-sait');
    if(nuevo) nuevo.addEventListener('input', function(){ nuevo.style.borderColor = '#ccc'; });
  }
  const inp = document.getElementById('rec-folio-sait');
  if(inp){ inp.value = ''; inp.style.borderColor = '#ccc'; } // se limpia en cada recepción
}

// ---- 2. Mostrar el folio SAIT en el detalle ----
async function inyectarDetalle(recId){
  try{
    const qs = await getDocs(query(collection(db,'recepciones'), where('id','==', String(recId))));
    let fs = '';
    qs.forEach(d=>{ const v = d.data(); if(v && v.folioSait != null) fs = v.folioSait; });
    const scr = document.querySelector('.screen.active');
    if(!scr) return;
    let box = document.getElementById('det-folio-sait');
    if(!box){
      box = document.createElement('div');
      box.id = 'det-folio-sait';
      box.style.cssText = 'margin:10px 0;padding:9px 11px;background:#f0f9ff;border:1px solid #bae6fd;border-radius:8px;font-size:13px';
      const host = scr.querySelector('.card') || scr;
      if(host.firstChild) host.insertBefore(box, host.firstChild); else host.appendChild(box);
    }
    box.innerHTML = '<b>Folio de entrada (SAIT):</b> ' + (fs ? limpio(fs) : '<span style="color:#999">no capturado</span>');
  }catch(e){ /* best-effort */ }
}

// ---- Enganchar a las funciones globales de la app ----
let hooked = false;
function hook(){
  if(hooked) return true;
  if(typeof window.iniciarRecepcion !== 'function' || typeof window.verDetalle !== 'function' || typeof window.confirmarRecepcion !== 'function') return false;
  hooked = true;
  const origIni = window.iniciarRecepcion;
  window.iniciarRecepcion = function(){ const r = origIni.apply(this, arguments); setTimeout(inyectarInput, 80); return r; };
  const origVer = window.verDetalle;
  window.verDetalle = function(recId){ const r = origVer.apply(this, arguments); setTimeout(function(){ inyectarDetalle(recId); }, 60); return r; };
  // Folio SAIT obligatorio: no deja confirmar sin capturarlo.
  const origConf = window.confirmarRecepcion;
  window.confirmarRecepcion = function(){
    const e = document.getElementById('rec-folio-sait');
    const v = e ? String(e.value).trim() : '';
    if(!v){
      alert('Captura el folio de entrada (SAIT) antes de confirmar la recepción.');
      if(e){ e.focus(); e.style.borderColor = '#dc2626'; e.scrollIntoView({block:'center'}); }
      return;
    }
    return origConf.apply(this, arguments);
  };
  return true;
}
let tries = 0;
(function t(){ if(hook()) return; if(tries++ < 120) setTimeout(t, 100); })();
