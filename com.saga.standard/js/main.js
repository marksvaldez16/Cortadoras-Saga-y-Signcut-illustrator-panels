var cs = new CSInterface();
function setStatus(t,k){ var e=document.getElementById('status'); e.textContent=t; e.className='status'+(k?' '+k:''); }
function callRaw(fn,label){
  setStatus(label+': llamando '+fn+'() ...','');
  cs.evalScript(fn+'()', function(r){
    var s=(r==null)?'(null)':String(r);
    if(s.indexOf('Error ')===0||s.indexOf('ERR:')===0) setStatus('X '+s,'err');
    else if(s==='NO_DOC') setStatus('Abra un documento primero','err');
    else if(s==='CANCEL') setStatus('Cancelado.','');
    else setStatus('OK '+s,'ok');
  });
}
document.getElementById('b1').onclick=function(){ callRaw('addRegMarks','Marcas'); };
document.getElementById('b3').onclick=function(){ callRaw('moveSelToCut','Cut'); };
document.getElementById('b4').onclick=function(){ callRaw('moveSelToCrease','Crease'); };
document.getElementById('b5').onclick=function(){ callRaw('addFrame','Marco'); };
document.getElementById('b6').onclick=function(){ callRaw('exportPLT','PLT'); };
document.getElementById('b7').onclick=function(){ callRaw('exportPDF','PDF'); };
document.getElementById('b8').onclick=function(){
  setStatus('1 Marcas · 2 QR · 3 a Cut · 4 a Crease · 5 Marco · 6 PLT · 7 PDF · llave: Config','');
};

document.getElementById('b2').onclick=function(){
  setStatus('QR: generando ID...', '');
  cs.evalScript('newJobId()', function(idRes){
    var id=String(idRes||'');
    if(id.indexOf('Error ')===0||id===''){ setStatus('X '+id,'err'); return; }
    try{
      var qr=qrcode(0,'M'); qr.addData(id); qr.make();
      var n=qr.getModuleCount(); var rows=[];
      for(var r=0;r<n;r++){ var s=''; for(var c=0;c<n;c++){ s+=qr.isDark(r,c)?'1':'0'; } rows.push(s); }
      cs.evalScript('drawQR('+JSON.stringify(rows)+')', function(res){
        var t=(res==null)?'(null)':String(res);
        if(t.indexOf('Error ')===0||t.indexOf('ERR:')===0) setStatus('X '+t,'err');
        else setStatus('OK '+t,'ok');
      });
    }catch(e){ setStatus('X QR lib: '+e.message,'err'); }
  });
};

function $(id){ return document.getElementById(id); }
function openCfg(){
  cs.evalScript('getConfig()', function(r){
    var s=(r==null)?'':String(r);
    var pipe=s.indexOf('|'); var json=(pipe>=0)?s.substring(0,pipe):s;
    var o={}; try{ o=eval('('+json+')'); }catch(e){}
    $('c_margin').value=o.margin_mm; $('c_mark').value=o.mark_mm; $('c_qr').value=o.qrModule_mm; $('c_frame').value=o.frame_mm; $('c_stroke').value=o.frameStroke_pt;
    $('c_blade').value=o.blade_mm; $('c_close').value=o.close_mm;
    $('c_cutforce').value=o.cutForce; $('c_cutspeed').value=o.cutSpeed;
    $('c_creaseforce').value=o.creaseForce; $('c_creasespeed').value=o.creaseSpeed;
    $('c_autosort').checked=!!o.autoSort;
    $('c_cutpen').textContent=o.cutPen; $('c_crepen').textContent=o.creasePen;
    $('cfg').classList.remove('hidden');
  });
}
function saveCfg(){
  var o={
    margin_mm:parseFloat($('c_margin').value)||10,
    mark_mm:parseFloat($('c_mark').value)||4,
    qrModule_mm:parseFloat($('c_qr').value)||0.5,
    frame_mm:isNaN(parseFloat($('c_frame').value))?5:parseFloat($('c_frame').value),
    frameStroke_pt:parseFloat($('c_stroke').value)||0.5,
    blade_mm:parseFloat($('c_blade').value)||0.3,
    close_mm:parseFloat($('c_close').value)||0.5,
    cutForce:parseFloat($('c_cutforce').value)||80,
    cutSpeed:parseFloat($('c_cutspeed').value)||30,
    creaseForce:parseFloat($('c_creaseforce').value)||30,
    creaseSpeed:parseFloat($('c_creasespeed').value)||10,
    autoSort:$('c_autosort').checked
  };
  var parts=[]; for(var k in o){ parts.push('"'+k+'":'+o[k]); }
  var json='{'+parts.join(',')+'}';
  cs.evalScript('setConfig('+JSON.stringify(json)+')', function(r){
    var s=(r==null)?'':String(r);
    if(s.indexOf('OK')===0){ setStatus('Configuracion guardada.','ok'); $('cfg').classList.add('hidden'); }
    else setStatus('X '+s,'err');
  });
}
$('b9').onclick=function(){ if($('cfg').classList.contains('hidden')) openCfg(); else $('cfg').classList.add('hidden'); };
$('cfgSave').onclick=saveCfg;
$('cfgCancel').onclick=function(){ $('cfg').classList.add('hidden'); };

window.addEventListener('load', function(){
  cs.evalScript('ping()', function(r){
    var s=(r==null)?'(null)':String(r);
    if(s.indexOf('HOST v')===0) setStatus('GREEN '+s,'ok');
    else setStatus('RED '+s,'err');
  });
});