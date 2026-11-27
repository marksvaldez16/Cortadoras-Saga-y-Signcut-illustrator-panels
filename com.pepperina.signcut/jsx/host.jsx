#target illustrator

var JOB_ID = "5000000013";
var CFG = {
  margin_mm:10, mark_mm:4, blade_mm:0.3, close_mm:0.5,
  autoSort:true, cutPen:1, creasePen:2,
  cutForce:80, creaseForce:30, cutSpeed:30, creaseSpeed:10,
  qrModule_mm:0.5, label_mm:3, frame_mm:5, frameStroke_pt:0.5,
  // Signcut Pepperina
  mType:"vulcan500", segments:1, mL:10, mR:10, mT:10, mB:10,
  printMask:false, useQR:true, printQRName:true, qr2:false, qrSize_mm:8,
  autoName:true, qr1Name:"", qr2Name:"",
  sharp:false, rasterize:false, keepInner:false, scOnlyCut:true
};
var PT = 2.83465;
var CFG_FILE = new File(Folder.userData + "/SignCutPepperina.json");
function _loadCfg(){
  try{
    if(!CFG_FILE.exists) return;
    CFG_FILE.open("r"); var s=CFG_FILE.read(); CFG_FILE.close();
    var o=eval("("+s+")");
    for(var k in o){ if(CFG.hasOwnProperty(k)) CFG[k]=o[k]; }
  }catch(e){}
}
_loadCfg();

function ping(){ return "Signcut Pepperina v1"; }
function _doc(){ if(!app.documents.length) return null; return app.activeDocument; }
function _rgb(r,g,b){ var c=new RGBColor(); c.red=r; c.green=g; c.blue=b; return c; }
function _layer(d, name){
  for(var i=0;i<d.layers.length;i++){ if(d.layers[i].name===name) return d.layers[i]; }
  var l = d.layers.add();
  l.name = name;
  l.printable = (name !== "_Reg_Marks");
  l.visible = true;
  try{
    if(name==="Cut") l.color=_rgb(0,255,255);
    else if(name==="Crease") l.color=_rgb(255,0,255);
    else if(name==="_Reg_Marks") l.color=_rgb(255,0,0);
    else l.color=_rgb(0,0,0);
  }catch(e){}
  return l;
}
// Capas como SignCut: contornos arriba (libre), el diseño en el medio,
// y abajo bloqueadas: printonly (QR, numeros, flecha, mascara), regmarks (puntos) y printmargin (guia)
var SC_CUT="scpro2_contours", SC_PRINT="scpro2_printonly", SC_MARKS="scpro2_regmarks", SC_MARGIN="scpro2_printmargin";
var SC_LOCKED=[SC_PRINT, SC_MARKS, SC_MARGIN];
function _findLayer(d, name){ for(var i=0;i<d.layers.length;i++){ if(d.layers[i].name===name) return d.layers[i]; } return null; }
function _scLayer(d, name){
  var l=_findLayer(d, name); if(l) return l;
  l=d.layers.add(); l.name=name; l.visible=true;
  if(name===SC_CUT){ l.color=_rgb(40,40,40); l.printable=true; l.zOrder(ZOrderMethod.BRINGTOFRONT); }
  else {
    if(name===SC_PRINT) l.color=_rgb(0,200,0);
    else if(name===SC_MARKS) l.color=_rgb(60,60,255);
    else if(name===SC_MARGIN) l.color=_rgb(255,0,255);
    l.printable=(name!==SC_MARGIN);
    l.zOrder(ZOrderMethod.SENDTOBACK);
  }
  return l;
}
function ensureLayers(){
  var d=_doc(); if(!d) return "NO_DOC";
  var act=d.activeLayer;
  _scLayer(d,SC_CUT);
  var lg=_scLayer(d,SC_MARGIN), lp=_scLayer(d,SC_PRINT), lm=_scLayer(d,SC_MARKS);
  // orden de abajo hacia arriba: regmarks, printonly, printmargin (y encima el diseño)
  var lk=[lg.locked, lp.locked, lm.locked]; lg.locked=lp.locked=lm.locked=false;
  lm.zOrder(ZOrderMethod.SENDTOBACK);
  lp.move(lm, ElementPlacement.PLACEBEFORE);
  lg.move(lp, ElementPlacement.PLACEBEFORE);
  lg.locked=lk[0]; lp.locked=lk[1]; lm.locked=lk[2];
  try{ d.activeLayer=act; }catch(e){}
  return "OK";
}
function _lockSC(d, lock){
  for(var i=0;i<SC_LOCKED.length;i++){ var l=_findLayer(d, SC_LOCKED[i]); if(l) l.locked=lock; }
}
function _clearMarks(d){
  var l=_layer(d,"_Reg_Marks");
  while(l.pageItems.length>0) l.pageItems[0].remove();
  return l;
}
function _dot(l, cx, cy, rr, blk){
  var c=l.pathItems.ellipse(cy+rr, cx-rr, rr*2, rr*2);
  c.filled=true; c.stroked=false; c.fillColor=blk;
}
function addRegMarks(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    ensureLayers();
    var l=_clearMarks(d); d.activeLayer=l;
    var ab=d.artboards[0].artboardRect;
    var L=ab[0], T=ab[1], R=ab[2], B=ab[3];
    var mx=CFG.margin_mm*PT, my=CFG.margin_mm*PT;
    var rr=(CFG.mark_mm*PT)/2;
    var blk=_rgb(0,0,0);
    _dot(l, L+mx, T-my, rr, blk);
    _dot(l, R-mx, T-my, rr, blk);
    _dot(l, L+mx, B+my, rr, blk);
    _dot(l, R-mx, B+my, rr, blk);
    return "OK | 4 marcas negras 4mm";
  }catch(e){ return "ERR:"+e.message; }
}
function newJobId(){
  JOB_ID = "50000000" + Math.floor(Math.random()*90+10);
  return JOB_ID;
}
function drawQR(matrix){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    ensureLayers();
    var l=_clearMarks(d); d.activeLayer=l;
    var n=matrix.length;
    var cell=CFG.qrModule_mm*PT;
    var size=n*cell;
    var ab=d.artboards[0].artboardRect;
    var L=ab[0], T=ab[1], R=ab[2], B=ab[3];
    var mx=CFG.margin_mm*PT, my=CFG.margin_mm*PT;
    var rr=(CFG.mark_mm*PT)/2;
    var blk=_rgb(0,0,0);
    _dot(l, L+mx, T-my, rr, blk);
    _dot(l, R-mx, T-my, rr, blk);
    _dot(l, L+mx, B+my, rr, blk);
    _dot(l, R-mx, B+my, rr, blk);
    var gap=rr;
    var qrLeft=(L+mx)+rr+gap;
    var qrTop=(T-my)+rr;
    var qrBottom=qrTop-size;
    for(var r=0;r<n;r++){
      var row=matrix[r];
      var ty=qrTop - r*cell;
      for(var c=0;c<n;c++){
        if(row.charAt(c)!=="1") continue;
        var rc=l.pathItems.rectangle(ty, qrLeft + c*cell, cell, cell);
        rc.filled=true; rc.stroked=false; rc.fillColor=blk;
      }
    }
    var fs=CFG.label_mm*PT;
    var t=l.textFrames.add();
    t.contents=JOB_ID;
    try{ t.textColor=blk; }catch(e){}
    try{ t.textRange.characterAttributes.size=fs; }catch(e){}
    var w=0, h=0;
    try{ w=t.width; h=t.height; }catch(e){}
    if(!(w>0)) w=JOB_ID.length*fs*0.55;
    if(!(h>0)) h=fs*1.2;
    if(w>size){
      var sc=size/w; fs=fs*sc;
      try{ t.textRange.characterAttributes.size=fs; }catch(e){}
      w=w*sc; h=h*sc;
    }
    try{ t.left=qrLeft+(size-w)/2; }catch(e){}
    try{ t.top=qrBottom-0.5*PT; }catch(e){}
    return "OK | QR real "+n+"x"+n+" + ID centrado | "+JOB_ID;
  }catch(e){ return "ERR:"+e.message; }
}
function _mm2plt(mm){ return Math.round(mm*40); }
function _pt2plt(pt){ return _mm2plt(pt*0.352778); }
function _toPoints(path, samples){
  samples = samples||12; var pts=[];
  if(path.typename==="CompoundPathItem"){
    for(var i=0;i<path.pathItems.length;i++) pts=pts.concat(_toPoints(path.pathItems[i],samples));
    return pts;
  }
  if(!path.pathPoints || path.pathPoints.length<2) return pts;
  var pp=path.pathPoints;
  for(var i=0;i<pp.length;i++){
    var a=pp[i], b=pp[(i+1)%pp.length];
    var curve = !(a.anchor[0]===a.rightDirection[0] && a.anchor[1]===a.rightDirection[1] &&
                  b.anchor[0]===b.leftDirection[0] && b.anchor[1]===b.leftDirection[1]);
    if(curve){
      var p0=a.anchor,p1=a.rightDirection,p2=b.leftDirection,p3=b.anchor;
      for(var t=0;t<=samples;t++){
        var u=1-t;
        pts.push([u*u*u*p0[0]+3*u*u*t*p1[0]+3*u*t*t*p2[0]+t*t*t*p3[0],
                  u*u*u*p0[1]+3*u*u*t*p1[1]+3*u*t*t*p2[1]+t*t*t*p3[1]]);
      }
    } else { pts.push(a.anchor); }
  }
  if(!path.closed && pts.length) pts.pop();
  return pts;
}
function _sortNearest(strokes){
  if(strokes.length<2) return strokes;
  var used=[],out=[],cur=[0,0];
  for(var i=0;i<strokes.length;i++) used.push(false);
  while(out.length<strokes.length){
    var best=-1,bd=Infinity,rev=false;
    for(var j=0;j<strokes.length;j++){
      if(used[j]) continue;
      var s=strokes[j];
      var d1=(cur[0]-s[0][0])*(cur[0]-s[0][0])+(cur[1]-s[0][1])*(cur[1]-s[0][1]);
      var e=s[s.length-1];
      var d2=(cur[0]-e[0])*(cur[0]-e[0])+(cur[1]-e[1])*(cur[1]-e[1]);
      if(d1<bd){bd=d1;best=j;rev=false;}
      if(d2<bd){bd=d2;best=j;rev=true;}
    }
    var seg=strokes[best];
    if(rev) seg=seg.slice().reverse();
    used[best]=true; out.push(seg); cur=seg[seg.length-1];
  }
  return out;
}
function _walkAll(container, bucket){
  if(!container) return;
  var j, it, pts;
  try{
    var pis = container.pageItems;
    for(j=0; j<pis.length; j++){
      it = pis[j];
      if(!it) continue;
      if(it.typename==="PathItem" || it.typename==="CompoundPathItem"){
        try{ pts = _toPoints(it, 16); if(pts && pts.length>1) bucket.paths.push(pts); }catch(eI){}
      }
    }
  }catch(eP){}
  try{
    var gis = container.groupItems;
    for(j=0; j<gis.length; j++){ _walkAll(gis[j], bucket); }
  }catch(eG){}
  try{
    var lis = container.layers;
    for(j=0; j<lis.length; j++){ _walkAll(lis[j], bucket); }
  }catch(eL){}
}
function _collectLayerV12(d, layerName){
  var l=null, i;
  try{ for(i=0;i<d.layers.length;i++){ if(d.layers[i].name===layerName){ l=d.layers[i]; break; } } }catch(e){ return []; }
  if(!l) return [];
  var bucket={paths:[]};
  _walkAll(l, bucket);
  return bucket.paths;
}
function _collectAllExcept(d, skip){
  var strokes=[], i, l;
  try{
    for(i=0;i<d.layers.length;i++){
      l=d.layers[i];
      if(!l) continue;
      if(skip[l.name]) continue;
      var bucket={paths:strokes};
      try{ _walkAll(l, bucket); }catch(eW){}
    }
  }catch(e){}
  return strokes;
}
function _topLayerOf(item){
  var cur=item, guard=0;
  while(cur && guard<64){
    if(cur.typename==="Layer") return cur;
    cur=cur.parent; guard++;
  }
  return null;
}
function _collectSelV12(d){
  var strokes=[];
  var sel=null;
  try{ sel=d.selection; }catch(e){ return strokes; }
  if(!sel) return strokes;
  var i, it, lay, pts, bucket;
  for(i=0;i<sel.length;i++){
    it=sel[i];
    if(!it) continue;
    lay=_topLayerOf(it);
    if(lay && (lay.name==="_Reg_Marks" || lay.name.indexOf("scpro2_print")===0 || lay.name==="scpro2_regmarks")) continue;
    if(it.typename==="PathItem" || it.typename==="CompoundPathItem"){
      try{ pts=_toPoints(it,16); if(pts && pts.length>1) strokes.push(pts); }catch(eI){}
    } else {
      bucket={paths:strokes};
      try{ _walkAll(it, bucket); }catch(eW){}
    }
  }
  return strokes;
}
function _strokesToHPGL(strokes, blade, close){
  var cmds=[]; var off=_mm2plt(blade), cls=_mm2plt(close);
  for(var i=0;i<strokes.length;i++){
    var pts=strokes[i]; if(pts.length<2) continue;
    var dx=pts[1][0]-pts[0][0], dy=pts[1][1]-pts[0][1];
    var len=Math.sqrt(dx*dx+dy*dy)||1;
    var sx=_pt2plt(pts[0][0])-(dx/len)*off, sy=_pt2plt(pts[0][1])-(dy/len)*off;
    cmds.push("PU"+Math.round(sx)+","+Math.round(sy)+";PD;");
    for(var k=1;k<pts.length;k++){
      cmds.push("PA"+Math.round(_pt2plt(pts[k][0]))+","+Math.round(_pt2plt(pts[k][1]))+";");
    }
    var last=pts[pts.length-1], first=pts[0];
    var cdx=first[0]-last[0], cdy=first[1]-last[1];
    var clen=Math.sqrt(cdx*cdx+cdy*cdy)||1;
    cmds.push("PA"+Math.round(_pt2plt(first[0])+(cdx/clen)*cls)+","+Math.round(_pt2plt(first[1])+(cdy/clen)*cls)+";");
    cmds.push("PU;");
  }
  return cmds;
}
function readIdFromDoc(){
  try{
    var d=_doc(); if(!d) return "";
    var l=null,i;
    l=_findLayer(d,SC_PRINT)||_findLayer(d,"_Reg_Marks");
    if(!l) return "";
    for(i=0;i<l.pathItems.length;i++){ var nm=String(l.pathItems[i].name); if(nm.indexOf("pepperina_qr1:")===0) return nm.substring(14); }
    var best="", bestTop=-Infinity; // marcas viejas: gana el numero de mas arriba
    for(i=0;i<l.textFrames.length;i++){
      var raw=String(l.textFrames[i].contents);
      var t=raw.split(" ").join(""); t=t.split("\t").join("");
      t=t.split("\r").join(""); t=t.split("\n").join("");
      if(t.length<8) continue;
      var ok=true;
      for(var k=0;k<t.length;k++){ var ch=t.charAt(k); if(ch<"0"||ch>"9"){ ok=false; break; } }
      if(ok && l.textFrames[i].top>bestTop){ best=t; bestTop=l.textFrames[i].top; }
    }
    return best;
  }catch(e){ return ""; }
}
function _treeLines(container, depth, arr){
  if(!container) return;
  var pad="", k; for(k=0;k<depth;k++) pad+="  ";
  var nm="?"; try{ nm=String(container.name); }catch(e){}
  var np=0,ng=0,nl=0;
  try{ np=container.pageItems.length; }catch(e){}
  try{ ng=container.groupItems.length; }catch(e){}
  try{ nl=container.layers.length; }catch(e){}
  arr.push(pad+container.typename+" | name="+nm+" | pageItems="+np+" groupItems="+ng+" layers="+nl);
  var j;
  try{ var pis=container.pageItems; for(j=0;j<pis.length;j++){ arr.push(pad+"  - "+pis[j].typename); } }catch(e){}
  try{ var gis=container.groupItems; for(j=0;j<gis.length;j++){ _treeLines(gis[j], depth+1, arr); } }catch(e){}
  try{ var lis=container.layers; for(j=0;j<lis.length;j++){ _treeLines(lis[j], depth+1, arr); } }catch(e){}
}
function debugTreeToFile(d){
  var arr=[], i;
  try{
    arr.push("SAGA DEBUG - arbol de capas");
    arr.push("artboards="+d.artboards.length);
    for(i=0;i<d.layers.length;i++){ _treeLines(d.layers[i], 0, arr); }
  }catch(e){ arr.push("ERR tree: "+e.message); }
  var txt=arr.join("\r\n");
  var paths=[Folder.desktop.fsName+"/saga_debug.txt", Folder.myDocuments.fsName+"/saga_debug.txt"];
  for(i=0;i<paths.length;i++){
    try{
      var f=new File(paths[i]); f.encoding="UTF-8"; f.lineFeed="Unix";
      f.open("w"); f.write(txt); f.close();
      return paths[i];
    }catch(eW){}
  }
  return "NO_SE_PUDO_ESCRIBIR";
}
function moveSelToLayer(name){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var sel=null; try{ sel=d.selection; }catch(e){}
    if(!sel || sel.length===0) return "AVISO | No hay nada seleccionado.";
    var layer=_layer(d, name);
    var copy=[], i;
    for(i=0;i<sel.length;i++) copy.push(sel[i]);
    var moved=0;
    for(i=0;i<copy.length;i++){
      try{ copy[i].move(layer, ElementPlacement.PLACEATEND); moved++; }catch(eM){}
    }
    return "OK | "+moved+" objetos movidos a la capa "+name;
  }catch(e){ return "ERR:"+e.message; }
}
function addFrame(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var sel=d.selection;
    if(!sel || !sel.length) return "AVISO | Selecciona el diseño para enmarcar.";
    if(sel.length===1 && (sel[0].typename==="PlacedItem" || sel[0].typename==="RasterItem")) return _contourFrame(d, sel[0]);
    var items=[]; for(var s=0;s<sel.length;s++) items.push(sel[s]);
    if(CFG.rasterize){ // vectores tratados como imagen: rasteriza una copia, calca y la borra
      var tmp=_rasterCopy(d, items);
      try{ var rr=_contourFrame(d, tmp); tmp.remove(); return rr; }catch(eR){ try{ tmp.remove(); }catch(e0){} throw eR; }
    }
    try{ return _vectorFrame(d, items); }catch(eV){} // si el vector no se puede procesar, cae al rectangulo
    d.selection=items;
    sel=items;
    var L=Infinity,T=-Infinity,R=-Infinity,B=Infinity;
    for(var i=0;i<sel.length;i++){
      var vb=sel[i].visibleBounds;
      if(vb[0]<L)L=vb[0]; if(vb[1]>T)T=vb[1]; if(vb[2]>R)R=vb[2]; if(vb[3]<B)B=vb[3];
    }
    var o=CFG.frame_mm*PT;
    var l=_scLayer(d,SC_CUT);
    var r=l.pathItems.rectangle(T+o, L-o, (R-L)+2*o, (T-B)+2*o);
    _styleCut(r); r.name=CONTOUR_TAG;
    return "OK | Marco en capa "+SC_CUT+", offset "+CFG.frame_mm+" mm";
  }catch(e){ return "ERR:"+e.message; }
}
function _styleCut(p){
  p.filled=false; p.stroked=true; p.strokeWidth=CFG.frameStroke_pt; p.strokeColor=_rgb(0,255,255);
}
function _flatPaths(it, out){
  if(it.typename==="PathItem"){ out.push(it); return; }
  var k;
  if(it.typename==="CompoundPathItem"){ for(k=0;k<it.pathItems.length;k++) out.push(it.pathItems[k]); return; }
  if(it.typename==="GroupItem"){ for(k=0;k<it.pageItems.length;k++) _flatPaths(it.pageItems[k], out); }
}
function _inside(a, b){ // bounds a dentro de b
  return a[0]>=b[0] && a[1]<=b[1] && a[2]<=b[2] && a[3]>=b[3];
}
// Contorno tipo sticker: calca la imagen (lo transparente queda afuera), une, hace offset y deja solo el borde exterior
function _contourFrame(d, img){
  var cutL=_scLayer(d,SC_CUT);
  var ib=img.geometricBounds, modo="sin fondo";
  // 1) transparente o fondo blanco puro: todo lo que no es blanco es figura (respeta luces de la piel)
  var g=_traceBW(img, cutL);
  var sh=[], i, cover=0; _shapes(g, sh);
  for(i=0;i<sh.length;i++) cover+=_realArea(sh[i]);
  if(cover > 0.95*_bArea(ib)){
    // 2) la figura tapa casi toda la imagen: el fondo no es blanco puro, se detecta por color
    var gc=_traceColor(d, img, cutL);
    if(_removeBackground(gc, ib)){ g.remove(); g=gc; modo="fondo de color"; }
    else gc.remove();
  }
  return _finishContour(d, g, cutL, modo);
}
// Vectores: copia, rellena los trazados, pasa texto y lineas a formas, y usa el mismo contorno que las imagenes
function _vectorFrame(d, items){
  var cutL=_scLayer(d,SC_CUT);
  var g=cutL.groupItems.add(), i;
  for(i=0;i<items.length;i++) items[i].duplicate(g, ElementPlacement.PLACEATEND);
  d.selection=null; g.selected=true;
  try{ app.executeMenuCommand("outline"); }catch(e1){}        // texto a contornos
  d.selection=null; g.selected=true;
  var ps=[]; _flatPaths(g, ps);
  var blk=_rgb(0,0,0);
  for(i=0;i<ps.length;i++){
    var p=ps[i];
    if(p.closed || p.pathPoints.length>2){ p.filled=true; p.fillColor=blk; }
  }
  try{ app.executeMenuCommand("Outline Stroke"); }catch(e2){} // grosor de lineas como forma
  var gg=d.selection[0];
  try{ return _finishContour(d, gg, cutL, "vector"); }
  catch(e3){ try{ gg.remove(); }catch(e4){} throw e3; } // no dejar la copia tirada si algo falla
}
function _finishContour(d, g, cutL, modo){
  d.selection=null; g.selected=true;
  app.executeMenuCommand("Live Pathfinder Add");
  app.executeMenuCommand("expandStyle");
  var u=d.selection[0];
  var ofs=CFG.frame_mm*PT;
  u.applyEffect('<LiveEffect name="Adobe Offset Path"><Dict data="R mlim 4 R ofst '+ofs+' I jntp '+(CFG.sharp?2:0)+' "/></LiveEffect>'); // 2 = esquinas vivas, 0 = redondeadas
  d.selection=null; u.selected=true;
  app.executeMenuCommand("expandStyle");
  // segunda union: islas que al agrandarse se pisan quedan en un solo corte
  app.executeMenuCommand("Live Pathfinder Add");
  app.executeMenuCommand("expandStyle");
  var res=d.selection[0];
  var all=[]; _flatPaths(res, all);
  var outer=[], i, j, big=0;
  for(i=0;i<all.length;i++){ big=Math.max(big, _bArea(all[i].geometricBounds)); }
  for(i=0;i<all.length;i++){
    var hole=false, bi=all[i].geometricBounds;
    if(_bArea(bi) < big*0.01) continue; // manchitas sueltas del fondo
    if(!CFG.keepInner){ for(j=0;j<all.length && !hole;j++){ if(i!==j && _inside(bi, all[j].geometricBounds)) hole=true; } }
    if(!hole) outer.push(all[i]);
  }
  for(i=0;i<outer.length;i++){ var cp=outer[i].duplicate(cutL, ElementPlacement.PLACEATBEGINNING); _styleCut(cp); cp.name=CONTOUR_TAG; }
  res.remove();
  d.selection=null;
  if(!outer.length) return "AVISO | No se encontro silueta en la imagen.";
  return "OK | Contorno ("+modo+") en capa "+cutL.name+": "+outer.length+" trazo/s, "+CFG.frame_mm+" mm, "+CFG.frameStroke_pt+" pt";
}
function _cdist(a,b){ var r=a[0]-b[0], g=a[1]-b[1], l=a[2]-b[2]; return Math.sqrt(r*r+g*g+l*l); }
function _realArea(s){
  if(s.typename==="PathItem") return Math.abs(s.area);
  var a=0; for(var k=0;k<s.pathItems.length;k++) a+=s.pathItems[k].area;
  return Math.abs(a); // con huecos el area se resta sola por el sentido del trazo
}
function _bArea(b){ return Math.abs((b[2]-b[0])*(b[1]-b[3])); }
function _traceBW(img, cutL){
  var tr=img.duplicate(cutL, ElementPlacement.PLACEATEND).trace();
  var o=tr.tracing.tracingOptions;
  o.tracingMode=TracingModeType.TRACINGMODEBLACKANDWHITE;
  o.threshold=254;          // todo lo que no es blanco puro cuenta como figura
  o.ignoreWhite=true;
  o.noiseFidelity=40;       // ignora manchitas sueltas
  o.pathFidelity=20;        // curvas suaves
  app.redraw();
  return tr.tracing.expandTracing();
}
function _traceColor(d, img, cutL){
  var tr=img.duplicate(cutL, ElementPlacement.PLACEATEND).trace();
  var o=tr.tracing.tracingOptions;
  o.tracingMode=TracingModeType.TRACINGMODECOLOR;
  try{ o.tracingColorTypeValue=TracingColorType.LIMITEDCOLOR; }catch(e1){}
  try{ o.colorFidelity=8; }catch(e2){}   // pocos colores: el fondo queda en una sola mancha
  try{ o.ignoreWhite=false; }catch(e3){}
  try{ o.tracingMethod=TracingMethodType.TRACINGMETHODABUTTING; }catch(e4){}
  o.noiseFidelity=60;
  o.pathFidelity=20;
  app.redraw();
  return tr.tracing.expandTracing();
}
function _rgbOf(c){
  if(!c) return null;
  if(c.typename==="RGBColor") return [c.red,c.green,c.blue];
  if(c.typename==="CMYKColor"){ var k=1-c.black/100; return [255*(1-c.cyan/100)*k, 255*(1-c.magenta/100)*k, 255*(1-c.yellow/100)*k]; }
  if(c.typename==="GrayColor"){ var v=255*(1-c.gray/100); return [v,v,v]; }
  if(c.typename==="SpotColor") return _rgbOf(c.spot.color);
  return null;
}
function _shapes(it, out){
  if(it.typename==="PathItem" || it.typename==="CompoundPathItem"){ out.push(it); return; }
  if(it.typename==="GroupItem"){ for(var k=0;k<it.pageItems.length;k++) _shapes(it.pageItems[k], out); }
}
function _shapeColor(s){
  try{ return _rgbOf(s.typename==="CompoundPathItem" ? s.pathItems[0].fillColor : s.fillColor); }catch(e){ return null; }
}
// El fondo es la mancha de color que ocupa todo el borde de la imagen; se borra ese color en toda la imagen
function _removeBackground(g, ib){
  var sh=[]; _shapes(g, sh);
  if(sh.length<2) return false;
  // agrupa por color las manchas que tocan el borde; el fondo es el color que (sumando sus manchas) toca los 4 lados
  var tol=2, buckets=[], i, k;
  var corners=[[ib[0],ib[1]],[ib[2],ib[1]],[ib[0],ib[3]],[ib[2],ib[3]]];
  for(i=sh.length-1;i>=0;i--){ // el calco pone un rectangulo blanco de base del tamaño de la imagen: no es contenido
    var s0=sh[i], b0=s0.geometricBounds;
    if(s0.typename==="PathItem" && Math.abs(s0.area)>0.98*_bArea(ib) && Math.abs(b0[0]-ib[0])<tol && Math.abs(b0[1]-ib[1])<tol && Math.abs(b0[2]-ib[2])<tol && Math.abs(b0[3]-ib[3])<tol){ s0.remove(); sh.splice(i,1); }
  }
  if(sh.length<2) return false;
  for(i=0;i<sh.length;i++){
    var b=sh[i].geometricBounds, c=_shapeColor(sh[i]); if(!c) continue;
    var sides=(b[0]<=ib[0]+tol?1:0)|(b[1]>=ib[1]-tol?2:0)|(b[2]>=ib[2]-tol?4:0)|(b[3]<=ib[3]+tol?8:0);
    if(!sides) continue;
    var bk=null;
    for(k=0;k<buckets.length && !bk;k++){ if(_cdist(buckets[k].c,c)<45) bk=buckets[k]; }
    if(!bk){ bk={c:c, sides:0, area:0, corners:0}; buckets.push(bk); }
    bk.sides|=sides; bk.area+=_realArea(sh[i]);
    for(k=0;k<4;k++){
      var p=corners[k];
      if(p[0]>=b[0]-tol && p[0]<=b[2]+tol && p[1]<=b[1]+tol && p[1]>=b[3]-tol) bk.corners|=(1<<k);
    }
  }
  var best=null;
  for(k=0;k<buckets.length;k++){
    var bb=buckets[k], nc=(bb.corners&1)+((bb.corners>>1)&1)+((bb.corners>>2)&1)+((bb.corners>>3)&1);
    if(bb.sides===15 && nc>=3 && (!best || bb.area>best.area)) best=bb;
  }
  if(!best) return false;
  var bc=best.c;
  var removed=0;
  for(i=sh.length-1;i>=0;i--){
    var c=_shapeColor(sh[i]); if(!c) continue;
    if(_cdist(c,bc) < 45){ sh[i].remove(); sh.splice(i,1); removed++; }
  }
  // tiritas de borde (pixeles del canto de la imagen): pegadas al borde y casi sin superficie
  for(i=sh.length-1;i>=0;i--){
    var bs=sh[i].geometricBounds;
    var edge=bs[0]<=ib[0]+tol || bs[1]>=ib[1]-tol || bs[2]>=ib[2]-tol || bs[3]<=ib[3]+tol;
    if(edge && _realArea(sh[i]) < 0.01*_bArea(ib)){ sh[i].remove(); sh.splice(i,1); }
  }
  return removed>0 && removed<sh.length;
}
function moveSelToCut(){ return moveSelToLayer("Cut"); }
function moveSelToCrease(){ return moveSelToLayer("Crease"); }
function exportPLT(){
  var stage="init";
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    stage="ensureLayers"; ensureLayers();
    stage="readId";
    var id=""; try{ id=readIdFromDoc(); }catch(eR){ id=""; }
    var usandoDefault=(id===""); if(usandoDefault) id=JOB_ID;
    stage="collect";
    var cut=_collectLayerV12(d,"Cut").concat(_collectLayerV12(d,SC_CUT)); var cre=_collectLayerV12(d,"Crease");
    if(!cut||!cut.length) cut=[]; if(!cre||!cre.length) cre=[];
    var sourceCut="capa Cut";
    if(cut.length===0 && cre.length===0){
      stage="allLayers";
      var all=_collectAllExcept(d, {"Print Data":1, "_Reg_Marks":1, "scpro2_printonly":1, "scpro2_regmarks":1, "scpro2_printmargin":1});
      if(all && all.length>0){ cut=all; sourceCut="TODAS LAS CAPAS (menos Print/Marcas)"; }
    }
    if(cut.length===0 && cre.length===0){
      stage="selectionFallback";
      var sel=_collectSelV12(d);
      if(sel && sel.length>0){ cut=sel; sourceCut="SELECCION"; }
    }
    if(cut.length===0 && cre.length===0){
      stage="debug";
      var dbg=debugTreeToFile(d);
      return "AVISO | No encontre trazos de corte en ninguna capa ni seleccion. Se volco el arbol en: "+dbg+" . Pegame ese archivo para ver donde esta tu rectangulo. No se guardo nada.";
    }
    stage="dialog";
    var dir=Folder.desktop;
    dir=_docDir(d);
    var f=null;
    // saveDlg sobre un File con nombre deja el ID ya escrito en el dialogo
    try{ f=new File(dir.fsName+"/"+id+".plt").saveDlg("Exportar PLT (nombre = ID del QR)","HPGL:*.plt"); }
    catch(ed){ return "ERR@dialog: "+ed.message; }
    if(!f) return "CANCEL";
    stage="build";
    var target=/\.plt$/i.test(f.fsName) ? f : new File(f.fsName+".plt");
    stage="hpgl";
    if(CFG.autoSort){ cut=_sortNearest(cut); cre=_sortNearest(cre); }
    var out=[];
    out.push("IN;");
    out.push("SP"+CFG.cutPen+";VS"+Math.round(CFG.cutSpeed*10)+";FS"+Math.round(CFG.cutForce)+";");
    out=out.concat(_strokesToHPGL(cut,CFG.blade_mm,CFG.close_mm));
    out.push("SP"+CFG.creasePen+";VS"+Math.round(CFG.creaseSpeed*10)+";FS"+Math.round(CFG.creaseForce)+";");
    out=out.concat(_strokesToHPGL(cre,CFG.blade_mm,CFG.close_mm));
    out.push("SP0;IN;;");
    stage="write";
    target.encoding="ASCII"; target.lineFeed="Unix";
    target.open("w"); target.write(out.join("")); target.close();
    var msg="OK | "+target.displayName+" | cut="+cut.length+" ["+sourceCut+"] crease="+cre.length;
    if(sourceCut==="SELECCION") msg+=" | AVISO: Cut estaba vacia, use la SELECCION como corte. Para fijarlo, mueve los trazos a la capa Cut.";
    if(usandoDefault) msg+=" | AVISO: no habia QR en la hoja, use ID por defecto";
    return msg;
  }catch(e){ return "ERR@"+stage+": "+e.message; }
}
function exportPDF(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var f=File.saveDialog("Exportar PDF","PDF:*.pdf");
    if(!f) return "CANCEL";
    if(!/\.pdf$/i.test(f.fsName)) f=new File(f.fsName+".pdf");
    var hide=["Cut","Crease","_Reg_Marks"], prev={};
    for(var i=0;i<hide.length;i++){
      for(var j=0;j<d.layers.length;j++){
        if(d.layers[j].name===hide[i]){ prev[hide[i]]=d.layers[j].visible; d.layers[j].visible=false; }
      }
    }
    var o=new PDFSaveOptions();
    o.compatibility=PDFCompatibility.ACROBAT8;
    o.preserveEditability=false;
    d.saveAs(f,o);
    for(var k in prev){
      for(var j=0;j<d.layers.length;j++){ if(d.layers[j].name===k) d.layers[j].visible=prev[k]; }
    }
    return "OK | "+f.displayName+" (Cut/Crease/Marcas ocultos)";
  }catch(e){ return "ERR:"+e.message; }
}
function setConfig(s){
  try{
    var o=eval("("+s+")");
    for(var k in o){ if(CFG.hasOwnProperty(k)) CFG[k]=o[k]; }
    try{ CFG_FILE.encoding="UTF-8"; CFG_FILE.open("w"); CFG_FILE.write(getConfig().split("|")[0]); CFG_FILE.close(); }catch(eW){}
    return "OK";
  }catch(e){ return "ERR:"+e.message; }
}
function getConfig(){
  var parts=[];
  for(var k in CFG){
    var v=CFG[k];
    if(typeof v==="string") parts.push('"'+k+'":"'+v+'"');
    else parts.push('"'+k+'":'+v);
  }
  return "{"+parts.join(",")+"}|ID="+JOB_ID;
}
// ================= Signcut Pepperina =================
var CONTOUR_TAG = "pepperina_contour";
function _sq(l, cx, cy, side, col){ // cuadrado relleno centrado (mascara blanca)
  var r=l.pathItems.rectangle(cy+side/2, cx-side/2, side, side);
  r.filled=true; r.stroked=false; r.fillColor=col; return r;
}
function _drawQR(l, rows, left, top, size, blk){
  var n=rows.length, cell=size/n, first=null;
  for(var r=0;r<n;r++){
    var row=rows[r];
    for(var c=0;c<n;c++){
      if(row.charAt(c)!=="1") continue;
      var rc=l.pathItems.rectangle(top-r*cell, left+c*cell, cell, cell);
      rc.filled=true; rc.stroked=false; rc.fillColor=blk;
      if(!first) first=rc;
    }
  }
  return first;
}
// guarda el numero en la primera celda del QR: el PLT lo encuentra aunque no se imprima el numero
function _qrTag(cell, id, n){ if(cell) cell.name="pepperina_qr"+n+":"+id; }
function _label(l, txt, cx, y, maxW, below, blk){
  var t=l.textFrames.add(); t.contents=txt;
  var fs=CFG.label_mm*PT;
  try{ t.textRange.characterAttributes.size=fs; t.textRange.characterAttributes.fillColor=blk; }catch(e){}
  if(t.width>maxW){ fs=fs*maxW/t.width; t.textRange.characterAttributes.size=fs; }
  t.left=cx-t.width/2;
  t.top = below ? y-0.5*PT : y+t.height+0.5*PT;
}
// Marcas: puntos en los 4 bordes de cada segmento, mascara opcional y 1 o 2 QR
function createRegmarks(s){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var p=eval("("+s+")");
    var act=d.activeLayer;
    ensureLayers();
    _lockSC(d,false);
    var lm=_findLayer(d,SC_MARKS), lp=_findLayer(d,SC_PRINT), lg=_findLayer(d,SC_MARGIN);
    _emptyLayer(lm); _emptyLayer(lp); _emptyLayer(lg);
    var ab=d.artboards[d.artboards.getActiveArtboardIndex()].artboardRect;
    var xL=ab[0]+CFG.mL*PT, xR=ab[2]-CFG.mR*PT, yT=ab[1]-CFG.mT*PT, yB=ab[3]+CFG.mB*PT;
    var rr=CFG.mark_mm*PT/2, blk=_rgb(0,0,0), wht=_rgb(255,255,255);
    var n=Math.max(1, Math.round(CFG.segments)), k, ys=[];
    for(k=0;k<=n;k++) ys.push(yT-(yT-yB)*k/n);
    var L=ab[0], T=ab[1], R=ab[2], B=ab[3], mg=rr*0.75;
    var zones=[]; // zona de cada marca: [izq, arriba, der, abajo] en coordenadas de Illustrator
    function zone(cx,cy){ var z=[cx-rr*2, cy+rr*2, cx+rr*2, cy-rr*2]; zones.push(z); return z; }
    function grow(z,b){ z[0]=Math.min(z[0],b[0]); z[1]=Math.max(z[1],b[1]); z[2]=Math.max(z[2],b[2]); z[3]=Math.min(z[3],b[3]); }
    var count=0, zl=[], zr=[];
    for(k=0;k<ys.length;k++){ zl.push(zone(xL,ys[k])); zr.push(zone(xR,ys[k])); }
    var ids=[];
    if(p.qr && p.qr.length){
      var size=CFG.qrSize_mm*PT, gap=rr;
      // QR 1 (principal): a la izquierda de la marca de abajo a la derecha, donde la maquina empieza a leer
      var q=p.qr[0], left=xR-rr-gap-size, top=yB-rr+size;
      _qrTag(_drawQR(lp,q.rows,left,top,size,blk), q.id, 1);
      if(CFG.printQRName) _label(lp,q.id,left+size/2,top,size,false,blk);
      grow(zr[zr.length-1], [left-mg, top+(CFG.printQRName?CFG.label_mm*PT*1.6:0)+mg, left+size+mg, top-size-mg]);
      ids.push(q.id);
      if(p.qr.length>1){ // QR 2: a la derecha de la marca de arriba a la izquierda
        q=p.qr[1]; left=xL+rr+gap; top=yT+rr;
        _qrTag(_drawQR(lp,q.rows,left,top,size,blk), q.id, 2);
        if(CFG.printQRName) _label(lp,q.id,left+size/2,top-size,size,true,blk);
        grow(zl[0], [left-mg, top+mg, left+size+mg, top-size-(CFG.printQRName?CFG.label_mm*PT*1.6:0)-mg]);
        ids.push(q.id);
      }
      JOB_ID=ids[0];
    } else {
      // sin QR: "^" de linea a la izquierda de la marca de abajo a la derecha (indica como entra la hoja)
      var aw=rr*0.89, ah=rr*0.39, ax1=xR-rr*2, ax0=ax1-aw, cy=yB;
      var ar=lp.pathItems.add();
      ar.setEntirePath([[ax0, cy-ah/2], [ax0+aw/2, cy+ah/2], [ax1, cy-ah/2]]);
      ar.closed=false; ar.filled=false; ar.stroked=true; ar.strokeWidth=0.5; ar.strokeColor=blk;
      grow(zr[zr.length-1], [ax0-mg, cy+ah/2, ax1, cy-ah/2]);
    }
    // mascara blanca y punto en regmarks (la mascara debajo del punto)
    for(k=0;k<ys.length;k++){
      if(CFG.printMask){ var zs=[zl[k],zr[k]]; for(var m=0;m<2;m++){ var z=zs[m], w=lm.pathItems.rectangle(z[1], z[0], z[2]-z[0], z[1]-z[3]); w.filled=true; w.stroked=false; w.fillColor=wht; } }
      _dot(lm,xL,ys[k],rr,blk); _dot(lm,xR,ys[k],rr,blk); count+=2;
    }
    // marco guia (no se imprime): borde de la hoja que se mete esquivando cada zona de marca, QR y flecha
    var pts=[], last=zl.length-1;
    pts.push([zl[0][2],T],[zr[0][0],T],[zr[0][0],zr[0][3]],[R,zr[0][3]]);
    for(k=1;k<last;k++){ pts.push([R,zr[k][1]],[zr[k][0],zr[k][1]],[zr[k][0],zr[k][3]],[R,zr[k][3]]); }
    pts.push([R,zr[last][1]],[zr[last][0],zr[last][1]],[zr[last][0],B],[zl[last][2],B],[zl[last][2],zl[last][1]],[L,zl[last][1]]);
    for(k=last-1;k>0;k--){ pts.push([L,zl[k][3]],[zl[k][2],zl[k][3]],[zl[k][2],zl[k][1]],[L,zl[k][1]]); }
    pts.push([L,zl[0][3]],[zl[0][2],zl[0][3]]);
    var gr=lg.pathItems.add(); gr.setEntirePath(pts); gr.closed=true;
    gr.filled=false; gr.stroked=true; gr.strokeWidth=0.5; gr.strokeColor=_rgb(255,0,255);
    _lockSC(d,true);
    try{ d.activeLayer=act; }catch(eA){}
    return "OK | "+count+" marcas, "+n+" segmento/s"+(ids.length?" | QR "+ids.join(" y "):" | flecha abajo a la derecha");
  }catch(e){ return "ERR:"+e.message; }
}
function _emptyLayer(l){ if(!l) return 0; var n=l.pageItems.length; l.locked=false; while(l.pageItems.length>0) l.pageItems[0].remove(); return n; }
function clearRegmarks(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var n=0; _lockSC(d,false);
    for(var i=0;i<SC_LOCKED.length;i++) n+=_emptyLayer(_findLayer(d,SC_LOCKED[i]));
    n+=_emptyLayer(_findLayer(d,"_Reg_Marks")); // marcas viejas de Saga Pepperina
    _lockSC(d,true);
    return n ? "OK | "+n+" objetos de marcas borrados" : "AVISO | No hay marcas para borrar.";
  }catch(e){ return "ERR:"+e.message; }
}
// Borra solo los contornos que hizo el panel (no toca otros cortes de la capa Cut)
function clearContours(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var n=0;
    for(var i=d.pathItems.length-1;i>=0;i--){ if(d.pathItems[i].name===CONTOUR_TAG){ d.pathItems[i].remove(); n++; } }
    return n ? "OK | "+n+" contorno/s borrados" : "AVISO | No hay contornos del panel para borrar.";
  }catch(e){ return "ERR:"+e.message; }
}
function _rasterCopy(d, items){
  var g=d.activeLayer.groupItems.add();
  for(var i=0;i<items.length;i++) items[i].duplicate(g, ElementPlacement.PLACEATEND);
  var o=new RasterizeOptions(); o.resolution=150; o.transparency=true; o.antiAliasingMethod=AntiAliasingMethod.ARTOPTIMIZED;
  var r=d.rasterize(g, g.visibleBounds, o);
  try{ g.remove(); }catch(e){}
  return r;
}
function _setLayersVisible(d, names, vis){
  var prev={};
  for(var j=0;j<d.layers.length;j++){
    var L=d.layers[j];
    if(names[L.name]){ prev[L.name]=L.visible; L.visible=vis; }
  }
  return prev;
}
function _restoreLayers(d, prev){
  for(var j=0;j<d.layers.length;j++){ if(prev.hasOwnProperty(d.layers[j].name)) d.layers[j].visible=prev[d.layers[j].name]; }
}
// PDF para imprimir: oculta corte y doblez, deja marcas y QR (la camara del plotter las necesita)
function exportPrintPDF(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    var id=readIdFromDoc()||JOB_ID, dir=Folder.desktop;
    dir=_docDir(d);
    var f=new File(dir.fsName+"/"+id+".pdf").saveDlg("Exportar PDF para imprimir","PDF:*.pdf");
    if(!f) return "CANCEL";
    if(!/\.pdf$/i.test(f.fsName)) f=new File(f.fsName+".pdf");
    for(var j=0;j<d.layers.length;j++){ var nm=d.layers[j].name; if(nm==="_Reg_Marks"||nm===SC_MARKS||nm===SC_PRINT) d.layers[j].printable=true; }
    var hideP={"Cut":1,"Crease":1}; hideP[SC_CUT]=1; hideP[SC_MARGIN]=1;
    var prev=_setLayersVisible(d, hideP, false);
    var o=new PDFSaveOptions(); o.compatibility=PDFCompatibility.ACROBAT8; o.preserveEditability=false;
    try{ d.saveAs(f,o); } finally { _restoreLayers(d, prev); }
    return "OK | "+f.displayName+" (con marcas y QR, sin lineas de corte)";
  }catch(e){ return "ERR:"+e.message; }
}
// Experimental: exporta SVG a la carpeta de importacion de SignCut y abre signcut.exe con ese archivo
function sendToSignCut(){
  try{
    var d=_doc(); if(!d) return "NO_DOC";
    if($.os.indexOf("Windows")<0) return "AVISO | Enviar a SignCut solo esta hecho para Windows.";
    var exe=new File("C:/Program Files (x86)/SignCut2/signcut.exe");
    if(!exe.exists) return "AVISO | No encontre SignCut en C:/Program Files (x86)/SignCut2";
    var dir=new Folder(Folder.userData+"/SignCut2/Import"); if(!dir.exists) dir.create();
    var id=readIdFromDoc()||JOB_ID;
    var f=new File(dir.fsName+"/"+id+".svg");
    var prev={};
    if(CFG.scOnlyCut){
      var keepV={"Cut":1,"Crease":1,"_Reg_Marks":1}; keepV[SC_CUT]=1; keepV[SC_MARKS]=1;
      var hide={}; for(var j=0;j<d.layers.length;j++){ var n=d.layers[j].name; if(!keepV[n]) hide[n]=1; }
      prev=_setLayersVisible(d, hide, false);
    }
    try{ d.exportFile(f, ExportType.SVG, new ExportOptionsSVG()); } finally { _restoreLayers(d, prev); }
    var bat=new File(Folder.temp+"/pepperina_signcut.bat");
    bat.encoding="UTF-8"; bat.lineFeed="Windows";
    bat.open("w"); bat.writeln('@start "" "'+exe.fsName+'" /FILE="'+f.fsName+'"'); bat.close();
    bat.execute();
    return "OK | Enviado a SignCut: "+f.displayName+(CFG.scOnlyCut?" (solo corte y marcas)":"");
  }catch(e){ return "ERR:"+e.message; }
}
// carpeta del documento; si todavia no se guardo, el Escritorio (fullName de un doc sin guardar apunta a la carpeta de Illustrator)
function _docDir(d){
  try{ var p=String(d.path); if(p!=="" && new Folder(p).exists) return new Folder(p); }catch(e){}
  return Folder.desktop;
}
