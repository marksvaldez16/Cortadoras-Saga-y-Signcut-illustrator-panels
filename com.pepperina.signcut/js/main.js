var cs = new CSInterface();
function $(id){ return document.getElementById(id); }
function setStatus(t,k){ var e=$('status'); e.textContent=t; e.className='status'+(k?' '+k:''); }
function show(r){
  var s=(r==null)?'(null)':String(r);
  if(s.indexOf('ERR')===0||s.indexOf('Error ')===0) setStatus('X '+s,'err');
  else if(s==='NO_DOC') setStatus('Abrí un documento primero','err');
  else if(s==='CANCEL') setStatus('Cancelado.','');
  else setStatus(s, s.indexOf('AVISO')===0?'':'ok');
}
// recarga host.jsx en cada accion: los cambios al codigo se toman sin reiniciar Illustrator
var HOST=(function(){
  var p=decodeURI(String(cs.getSystemPath('extension'))).replace(/\\/g,'/');
  if(/^file:\/\/\/[A-Za-z]:/.test(p)) p=p.slice(8); else p=p.replace(/^file:\/\//,''); // Windows "C:/..." / Mac "/Users/..."
  return p+'/jsx/host.jsx';
})();
function call(fn, arg, label){
  setStatus(label+'...','');
  cs.evalScript('$.evalFile(new File('+JSON.stringify(HOST)+'));'+fn+'('+(arg===undefined?'':JSON.stringify(arg))+')', show);
}

// pestañas
var tabs=document.querySelectorAll('.tab');
for(var i=0;i<tabs.length;i++) tabs[i].onclick=function(){
  for(var j=0;j<tabs.length;j++){ tabs[j].classList.remove('on'); $(tabs[j].getAttribute('data-p')).classList.add('hidden'); }
  this.classList.add('on'); $(this.getAttribute('data-p')).classList.remove('hidden');
};

// perfiles de maquina: tamaño de marca y margenes en mm
var TYPES={ vulcan500:{mark_mm:5, mL:10, mR:10, mT:10, mB:10} };
var NUM={m_size:'mark_mm', m_seg:'segments', m_l:'mL', m_r:'mR', m_t:'mT', m_b:'mB', m_qrsize:'qrSize_mm', c_dist:'frame_mm', c_stroke:'frameStroke_pt'};
var CHK={m_mask:'printMask', m_qr:'useQR', m_qrname:'printQRName', m_qr2:'qr2', m_auto:'autoName', c_sharp:'sharp', c_raster:'rasterize', c_inner:'keepInner', e_only:'scOnlyCut'};
var TXT={m_q1:'qr1Name', m_q2:'qr2Name', m_type:'mType'};

function applyType(){
  var t=TYPES[$('m_type').value], k;
  var ids=['m_size','m_l','m_r','m_t','m_b'];
  for(k=0;k<ids.length;k++) $(ids[k]).disabled=!!t;
  if(t){ $('m_size').value=t.mark_mm; $('m_l').value=t.mL; $('m_r').value=t.mR; $('m_t').value=t.mT; $('m_b').value=t.mB; }
}
function refresh(){
  $('qrOpts').className='sub'+($('m_qr').checked?'':' off');
  $('m_q1').disabled=$('m_q2').disabled=$('m_auto').checked;
  $('m_q2').parentNode.style.display=$('m_qr2').checked?'':'none';
}
function formCfg(){
  var o={}, k;
  for(k in NUM){ var v=parseFloat($(k).value); if(!isNaN(v)) o[NUM[k]]=v; }
  for(k in CHK) o[CHK[k]]=$(k).checked;
  for(k in TXT) o[TXT[k]]=String($(k).value).replace(/[^0-9A-Za-z_\-]/g,'');
  if(!(o.segments>=1)) o.segments=1;
  o.segments=Math.round(o.segments);
  return o;
}
function save(cb){ cs.evalScript('setConfig('+JSON.stringify(JSON.stringify(formCfg()))+')', function(){ if(cb) cb(); }); }
function load(){
  cs.evalScript('getConfig()', function(r){
    var s=String(r||''), o={}; try{ o=JSON.parse(s.split('|')[0]); }catch(e){}
    var k;
    for(k in NUM) if(o[NUM[k]]!==undefined) $(k).value=o[NUM[k]];
    for(k in CHK) $(k).checked=!!o[CHK[k]];
    for(k in TXT) if(o[TXT[k]]!==undefined) $(k).value=o[TXT[k]];
    applyType(); refresh();
  });
}
// cada cambio del formulario se guarda solo
var inputs=document.querySelectorAll('input,select');
for(i=0;i<inputs.length;i++) inputs[i].onchange=function(){ if(this.id==='m_type') applyType(); refresh(); save(); };

function newId(){ return '50'+String(Math.floor(Math.random()*1e8)+1e8).substring(1); }
function qrRows(text){
  var qr=qrcode(0,'M'); qr.addData(text); qr.make();
  var n=qr.getModuleCount(), rows=[];
  for(var r=0;r<n;r++){ var s=''; for(var c=0;c<n;c++) s+=qr.isDark(r,c)?'1':'0'; rows.push(s); }
  return rows;
}

$('m_create').onclick=function(){
  if($('m_qr').checked && $('m_auto').checked){ $('m_q1').value=newId(); $('m_q2').value=newId(); }
  var o=formCfg(), p={qr:[]};
  if(o.useQR){
    if(!o.qr1Name){ setStatus('Falta el número del QR 1','err'); return; }
    p.qr.push({id:o.qr1Name, rows:qrRows(o.qr1Name)});
    if(o.qr2){ if(!o.qr2Name){ setStatus('Falta el número del QR 2','err'); return; } p.qr.push({id:o.qr2Name, rows:qrRows(o.qr2Name)}); }
  }
  save(function(){ call('createRegmarks', JSON.stringify(p), 'Creando marcas'); });
};
$('m_clear').onclick=function(){ call('clearRegmarks', undefined, 'Borrando marcas'); };
$('c_create').onclick=function(){ save(function(){ call('addFrame', undefined, 'Creando contorno'); }); };
$('c_clear').onclick=function(){ call('clearContours', undefined, 'Borrando contornos'); };
$('e_plt').onclick=function(){ call('exportPLT', undefined, 'Exportando PLT'); };
$('e_pdf').onclick=function(){ call('exportPrintPDF', undefined, 'Exportando PDF'); };
$('e_sc').onclick=function(){ save(function(){ call('sendToSignCut', undefined, 'Enviando a SignCut'); }); };

window.addEventListener('load', load);
