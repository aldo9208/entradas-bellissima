import { getApps, initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import { getFirestore, collection, getDocs, getDoc, doc, setDoc } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';
const _apps = getApps();
const _app = _apps.length ? _apps[0] : initializeApp({ apiKey:'AIzaSyCpFCqO25oDdBne1mOiJarY-ZEBBX0jOVk', authDomain:'bellissima-entradas.firebaseapp.com', projectId:'bellissima-entradas' });
const db = getFirestore(_app);
const NOMSUC = {'1':'Matriz','2':'Morelos','3':'Hidalgo','4':'Allende','5':'CEDIS','6':'Tlapacoyan','7':'Papantla','8':'Puebla','9':'Perote','10':'Independencia','11':'Ávila Camacho','12':'Misantla'};
const MESN = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const esc = s => String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const money = n => { n=Math.round(n||0); if(Math.abs(n)>=1e6) return '$'+(n/1e6).toFixed(2)+'M'; if(Math.abs(n)>=1e3) return '$'+Math.round(n/1e3)+'K'; return '$'+n; };
const moneyF = n => '$'+Math.round(n||0).toLocaleString('es-MX');
const num = n => Math.round(n||0).toLocaleString('es-MX');
const mesLabel = m => { const p=String(m).split('-'); return p.length===2 ? MESN[parseInt(p[1])-1]+' '+p[0] : m; };
let MESES=[];
let DATA=null;
let METAS=[];
let mesSel=null;
let expandV=null;
window.ventOpen = function(){ show('s-ventas'); renderVentas(); };
window.renderVentas = async function(){
  const cont=document.getElementById('ventas-body'); if(!cont) return;
  cont.innerHTML='<p style="color:#777;padding:20px;text-align:center">Cargando ventas…</p>';
  try{
    const s=await getDocs(collection(db,'ventasMes2'));
    MESES=[]; let docs={}; s.forEach(d=>{ MESES.push(d.id); docs[d.id]=d.data(); });
    MESES.sort();
    if(!mesSel || MESES.indexOf(mesSel)<0) mesSel = MESES.length?MESES[MESES.length-1]:null;
    DATA = mesSel? docs[mesSel] : null;
    try{ const m=await getDoc(doc(db,'ventasMetas','config')); METAS = m.exists()&&Array.isArray(m.data().metas)? m.data().metas : []; }catch(e){ METAS=[]; }
  }catch(e){ cont.innerHTML='<p style="color:#dc2626;padding:20px">Error: '+esc(e.message)+'</p>'; return; }
  pintarVentas();
};
function metaDe(v, l){
  for(const m of METAS){ if(m.v===v && (m.l||'')===(l||'')) return m.monto||0; } return 0;
}
function pintarVentas(){
  const cont=document.getElementById('ventas-body'); if(!cont) return;
  if(!DATA){ cont.innerHTML='<div style="padding:24px;text-align:center;color:#777">Aún no hay ventas guardadas.<br>Sube el reporte de SAIT abajo.</div>'+bloqueCargaV(); return; }
  const vend=(DATA.vendedores||[]).slice().sort((a,b)=>b.i-a.i);
  const sucs=(DATA.sucs||[]).slice().sort((a,b)=>b.i-a.i);
  const tot=DATA.total||{importe:0,piezas:0};
  let metaTot=0; METAS.forEach(m=>{ if(!(m.l||'')) metaTot+=(m.monto||0); });
  let h='';
  h+='<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px">';
  MESES.forEach(m=>{ const a=m===mesSel; h+='<button onclick="ventSetMes(\''+m+'\')" style="padding:6px 12px;border-radius:99px;border:1px solid '+(a?'#7c3aed':'#ddd')+';background:'+(a?'#7c3aed':'#fff')+';color:'+(a?'#fff':'#555')+';font-size:12px;cursor:pointer">'+mesLabel(m)+'</button>'; });
  h+='<button onclick="ventMetas()" style="margin-left:auto;padding:6px 12px;border-radius:8px;border:1px solid #7c3aed;background:#fff;color:#7c3aed;font-size:12px;cursor:pointer;font-weight:600">🎯 Metas</button>';
  h+='</div>';
  h+='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-bottom:16px">';
  h+='<div style="background:#f0fdf4;border-radius:12px;padding:12px"><div style="font-size:12px;color:#555">Venta del mes</div><div style="font-size:22px;font-weight:700;color:#16a34a">'+money(tot.importe)+'</div></div>';
  h+='<div style="background:#eff6ff;border-radius:12px;padding:12px"><div style="font-size:12px;color:#555">Piezas</div><div style="font-size:22px;font-weight:700;color:#2563eb">'+num(tot.piezas)+'</div></div>';
  h+='<div style="background:#faf5ff;border-radius:12px;padding:12px"><div style="font-size:12px;color:#555">Vendedores</div><div style="font-size:22px;font-weight:700;color:#7c3aed">'+vend.length+'</div></div>';
  if(metaTot>0){ const pct=Math.round(tot.importe/metaTot*100); h+='<div style="background:#fff7ed;border-radius:12px;padding:12px"><div style="font-size:12px;color:#555">Avance vs metas</div><div style="font-size:22px;font-weight:700;color:'+(pct>=100?'#16a34a':'#d97706')+'">'+pct+'%</div></div>'; }
  h+='</div>';
  h+='<div style="font-size:13px;font-weight:600;color:#333;margin-bottom:8px">Por vendedor</div>';
  vend.forEach(x=>{
    const mg=metaDe(x.v,'');
    const pct=mg>0?Math.round(x.i/mg*100):null;
    const abierto=expandV===x.v;
    h+='<div style="border:1px solid #eee;border-radius:10px;margin-bottom:6px;overflow:hidden">';
    h+='<div onclick="ventExpand(\''+esc(x.v).replace(/'/g,"\\'")+'\')" style="display:flex;align-items:center;gap:8px;padding:9px 11px;cursor:pointer">';
    h+='<div style="flex:1;min-width:0"><div style="font-weight:600;font-size:13px">'+esc(x.v)+'</div><div style="font-size:11px;color:#999">'+num(x.p)+' pz'+(mg>0?' · meta '+moneyF(mg):'')+'</div></div>';
    h+='<div style="text-align:right"><div style="font-weight:700;font-size:14px">'+moneyF(x.i)+'</div>';
    if(pct!=null) h+='<div style="font-size:11px;color:'+(pct>=100?'#16a34a':'#d97706')+'">'+pct+'%</div>';
    h+='</div><div style="color:#bbb;font-size:12px">'+(abierto?'▲':'▼')+'</div></div>';
    if(pct!=null){ const w=Math.min(100,pct); h+='<div style="height:5px;background:#f1f1f1"><div style="height:5px;background:'+(pct>=100?'#16a34a':'#7c3aed')+';width:'+w+'%"></div></div>'; }
    if(abierto){
      const lineas=(x.lineas||[]).slice().sort((a,b)=>b.i-a.i);
      h+='<div style="padding:8px 11px;background:#fafafa;border-top:1px solid #f0f0f0">';
      if(!lineas.length) h+='<div style="font-size:12px;color:#999">Sin desglose.</div>';
      lineas.forEach(li=>{
        const ml=metaDe(x.v, li.l);
        h+='<div style="display:flex;justify-content:space-between;font-size:12px;padding:2px 0"><span style="color:#555">'+esc(li.l)+(ml>0?' <span style="color:#7c3aed">(meta '+moneyF(ml)+')</span>':'')+'</span><span style="font-weight:600">'+moneyF(li.i)+(ml>0?' · '+Math.round(li.i/ml*100)+'%':'')+'</span></div>';
      });
      h+='</div>';
    }
    h+='</div>';
  });
  h+='<div style="font-size:13px;font-weight:600;color:#333;margin:16px 0 8px">Por sucursal</div>';
  const maxS=sucs.length?sucs[0].i:1;
  sucs.forEach(x=>{ const pct=Math.round(x.i/maxS*100);
    h+='<div style="margin-bottom:7px"><div style="display:flex;justify-content:space-between;font-size:12.5px"><span>'+x.s+'-'+esc(NOMSUC[x.s]||x.s)+'</span><span style="font-weight:600">'+moneyF(x.i)+'</span></div><div style="height:6px;background:#eee;border-radius:9px;margin-top:2px"><div style="height:6px;background:#2a78d6;border-radius:9px;width:'+pct+'%"></div></div></div>';
  });
  h+=bloqueCargaV();
  cont.innerHTML=h;
}
window.ventSetMes=function(m){ mesSel=m; expandV=null; renderVentas(); };
window.ventExpand=function(v){ expandV = (expandV===v)?null:v; pintarVentas(); };
window.ventMetas=function(){
  const vends = DATA? (DATA.vendedores||[]).map(x=>x.v).sort() : [];
  const lins = DATA? (DATA.lineas||[]).map(x=>x.l).sort() : [];
  let h='<div style="position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:9999;display:flex;align-items:center;justify-content:center;padding:14px" onclick="if(event.target===this)ventMetasCerrar()">';
  h+='<div style="background:#fff;border-radius:14px;max-width:460px;width:100%;max-height:85vh;overflow:auto;padding:18px">';
  h+='<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h3 style="margin:0;font-size:16px">🎯 Metas por vendedor</h3><button onclick="ventMetasCerrar()" style="border:none;background:none;font-size:20px;cursor:pointer;color:#999">×</button></div>';
  h+='<div style="font-size:12px;color:#777;margin-bottom:10px">Monto fijo mensual. Deja la línea en "General" para la meta total, o elige una línea específica.</div>';
  h+='<div style="display:grid;gap:7px;background:#faf5ff;padding:10px;border-radius:10px;margin-bottom:12px">';
  h+='<select id="mt-v" style="padding:7px;border:1px solid #ccc;border-radius:7px"><option value="">— Vendedor —</option>'+vends.map(v=>'<option>'+esc(v)+'</option>').join('')+'</select>';
  h+='<select id="mt-l" style="padding:7px;border:1px solid #ccc;border-radius:7px"><option value="">General (toda su venta)</option>'+lins.map(l=>'<option>'+esc(l)+'</option>').join('')+'</select>';
  h+='<input id="mt-m" type="number" placeholder="Monto de la meta ($)" style="padding:7px;border:1px solid #ccc;border-radius:7px">';
  h+='<button onclick="ventMetaAdd()" style="padding:8px;background:#7c3aed;color:#fff;border:none;border-radius:7px;font-weight:600;cursor:pointer">Guardar meta</button>';
  h+='</div>';
  h+='<div style="font-size:12px;font-weight:600;color:#555;margin-bottom:6px">Metas actuales</div>';
  if(!METAS.length) h+='<div style="font-size:12px;color:#999">Aún no hay metas.</div>';
  METAS.slice().sort((a,b)=>(a.v+a.l).localeCompare(b.v+b.l)).forEach((m,idx)=>{
    h+='<div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding:5px 0;border-top:1px solid #f2f2f2"><span>'+esc(m.v)+' · '+(m.l?esc(m.l):'General')+'</span><span><b>'+moneyF(m.monto)+'</b> <button onclick="ventMetaDel('+METAS.indexOf(m)+')" style="border:none;background:none;color:#dc2626;cursor:pointer;font-size:13px">🗑</button></span></div>';
  });
  h+='<div id="mt-status" style="font-size:12px;margin-top:8px;color:#16a34a"></div>';
  h+='</div></div>';
  const d=document.createElement('div'); d.id='mt-modal'; d.innerHTML=h; document.body.appendChild(d);
};
window.ventMetasCerrar=function(){ const m=document.getElementById('mt-modal'); if(m) m.remove(); };
window.ventMetaAdd=async function(){
  const v=(document.getElementById('mt-v')||{}).value, l=(document.getElementById('mt-l')||{}).value, mo=parseFloat((document.getElementById('mt-m')||{}).value);
  const st=document.getElementById('mt-status');
  if(!v || !mo || mo<=0){ st.style.color='#dc2626'; st.textContent='Elige vendedor y un monto válido.'; return; }
  METAS = METAS.filter(x=>!(x.v===v && (x.l||'')===(l||'')));
  METAS.push({v:v, l:l||'', monto:Math.round(mo)});
  try{ await setDoc(doc(db,'ventasMetas','config'), {metas:METAS, ts:Date.now()}); st.style.color='#16a34a'; st.textContent='✓ Meta guardada.'; ventMetasCerrar(); pintarVentas(); ventMetas(); }
  catch(e){ st.style.color='#dc2626'; st.textContent='Error: '+e.message; }
};
window.ventMetaDel=async function(idx){
  METAS.splice(idx,1);
  try{ await setDoc(doc(db,'ventasMetas','config'), {metas:METAS, ts:Date.now()}); ventMetasCerrar(); pintarVentas(); ventMetas(); }catch(e){}
};
function bloqueCargaV(){
  return '<div style="margin-top:20px;border-top:1px solid #eee;padding-top:14px">'+
    '<div style="font-size:12px;font-weight:600;color:#555;margin-bottom:6px">Actualizar ventas (subir reporte de SAIT)</div>'+
    '<div style="font-size:11.5px;color:#999;margin-bottom:8px">vtas_x_vendedor del mes en curso — CSV</div>'+
    '<label style="display:block;border:2px dashed #cbd5e1;border-radius:10px;padding:16px;text-align:center;cursor:pointer;background:#f8fafc"><span style="font-weight:600;font-size:13px">Seleccionar archivo</span>'+
    '<input type="file" accept=".csv" style="display:none" onchange="ventProcesar(this.files)"></label>'+
    '<div id="vent-status" style="font-size:12.5px;margin-top:8px;min-height:16px;color:#16a34a"></div></div>';
}
function leerTextoV(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(String(r.result)); r.onerror=()=>rej(new Error('read')); r.readAsText(file,'latin1'); }); }
function celdasV(linea){
  if(linea.indexOf('"')<0) return linea.split(',');
  const out=[]; let cur='', q=false;
  for(let i=0;i<linea.length;i++){ const ch=linea[i];
    if(ch==='"'){ if(q && (i+1>=linea.length||linea[i+1]===',')) q=false; else if(!q && (i===0||linea[i-1]===',')) q=true; else cur+=ch; }
    else if(ch===',' && !q){ out.push(cur); cur=''; } else cur+=ch; }
  out.push(cur); return out;
}
window.ventProcesar=async function(files){
  const st=document.getElementById('vent-status'); if(!files||!files.length) return;
  const file=files[0];
  st.style.color='#555'; st.textContent='Leyendo…';
  try{
    const txt=await leerTextoV(file);
    const filas=txt.split(/\r?\n/);
    const seg=/([^()]*)\(([-\d.]+)\/([-\d.]+)\/([-\d.]*)\)/g;
    const meses={}; let nSeg=0;
    for(let i=0;i<filas.length;i++){ const linea=filas[i]; if(!linea||linea.indexOf('(')<0) continue;
      const c=celdasV(linea); if(c.length<28) continue;
      const suc=String(c[0]==null?'':c[0]).trim(); if(!/^([1-9]|1[0-2])$/.test(suc)) continue;
      const ln=String(c[6]==null?'':c[6]).trim()||'(sin linea)';
      const fp=String(c[1]==null?'':c[1]).trim().split('/'); if(fp.length<3||!fp[2]) continue;
      const mes=fp[2]+'-'+('0'+fp[1]).slice(-2);
      const M=meses[mes]||(meses[mes]={total:{importe:0,piezas:0},vend:{},sucs:{},lin:{}});
      const last=String(c[c.length-1]==null?'':c[c.length-1]); let cur='(sin vendedor)', mm; seg.lastIndex=0;
      while((mm=seg.exec(last))!==null){ const pre=mm[1].replace(/^[\s,]+|[\s,]+$/g,''); const vm=/^(\d+)-(.+)$/.exec(pre);
        if(vm) cur=vm[2].replace(/^\s+|\s+$/g,''); else if(/-$/.test(pre)) cur='(sin vendedor)';
        const imp=(parseFloat(mm[2])||0)*(parseFloat(mm[3])||0), cant=parseFloat(mm[3])||0;
        M.total.importe+=imp; M.total.piezas+=cant;
        const V=M.vend[cur]||(M.vend[cur]={importe:0,piezas:0,lin:{}}); V.importe+=imp; V.piezas+=cant; V.lin[ln]=(V.lin[ln]||0)+imp;
        M.sucs[suc]=(M.sucs[suc]||0)+imp; M.lin[ln]=(M.lin[ln]||0)+imp; nSeg++;
      }
    }
    if(nSeg<50){ st.style.color='#dc2626'; st.textContent='No detecté ventas (¿archivo correcto?).'; return; }
    const ms=Object.keys(meses);
    st.textContent='Guardando '+ms.length+' mes(es)…';
    for(const mes of ms){ const M=meses[mes];
      const vend=Object.keys(M.vend).map(v=>{ const o=M.vend[v]; return {v, i:Math.round(o.importe*100)/100, p:Math.round(o.piezas), lineas:Object.keys(o.lin).filter(l=>Math.round(o.lin[l])!==0).map(l=>({l, i:Math.round(o.lin[l]*100)/100}))}; });
      const sucs=Object.keys(M.sucs).map(s=>({s, i:Math.round(M.sucs[s]*100)/100}));
      const lineas=Object.keys(M.lin).filter(l=>Math.round(M.lin[l])!==0).map(l=>({l, i:Math.round(M.lin[l]*100)/100}));
      await setDoc(doc(db,'ventasMes2',mes), { mes, ts:Date.now(), fuente:'SAIT vtas_x_vendedor (manual)', total:{importe:Math.round(M.total.importe*100)/100, piezas:Math.round(M.total.piezas)}, vendedores:vend, sucs, lineas });
    }
    st.style.color='#16a34a'; st.textContent='✓ Guardado. '+ms.join(', ');
    mesSel=ms[ms.length-1]; renderVentas();
  }catch(e){ st.style.color='#dc2626'; st.textContent='Error: '+e.message; }
};
const SCREEN=`
<div id="s-ventas" class="screen">
  <div class="topbar"><button class="btn-ico" onclick="show('s-home');window.renderHome&&window.renderHome()">←</button><h2>📈 Ventas</h2></div>
  <p style="font-size:13px;color:var(--muted,#777);margin-bottom:12px">Venta por vendedor y sucursal, con metas mensuales. Se actualiza subiendo el reporte de SAIT.</p>
  <div id="ventas-body"></div>
</div>`;
function initUIV(n){ n=n||0; const home=document.getElementById('s-home');
  if(!home){ if(n<40) setTimeout(()=>initUIV(n+1),300); return; }
  if(!document.getElementById('s-ventas')){ const t=document.createElement('div'); t.innerHTML=SCREEN; const p=home.parentNode; while(t.firstChild) p.appendChild(t.firstChild); }
  if(!document.getElementById('vent-navbtn')){
    let ref=document.getElementById('niv-navbtn')||document.getElementById('rz-navbtn')||document.getElementById('gar-navbtn');
    const nb=document.createElement('button'); nb.id='vent-navbtn'; nb.className=ref?ref.className:'btn btn-sm btn-s';
    nb.textContent='📈 Ventas';
    nb.setAttribute('onclick',"(window.__gate?window.__gate:function(f){f()})(function(){ventOpen()})");
    if(ref&&ref.parentNode) ref.parentNode.insertBefore(nb, ref.nextSibling); else home.insertBefore(nb, home.firstChild);
  }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',()=>initUIV()); else initUIV();
