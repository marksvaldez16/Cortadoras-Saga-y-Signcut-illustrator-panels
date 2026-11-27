#target illustrator

var JOB_ID = "5000000013";
var CFG = {
  margin_mm:10, mark_mm:4, blade_mm:0.3, close_mm:0.5,
  autoSort:true, cutPen:1, creasePen:2,
  cutForce:80, creaseForce:30, cutSpeed:30, creaseSpeed:10,
  qrModule_mm:0.5, label_mm:3, frame_mm:5, frameStroke_pt:0.5
};
var PT = 2.83465;
var CFG_FILE = new File(Folder.userData + "/SagaPepperina.json");
function _loadCfg(){
  try{
    if(!CFG_FILE.exists) return;
    CFG_FILE.open("r"); var s=CFG_FILE.read(); CFG_FILE.close();
    var o=eval("("+s+")");
    for(var k in o){ if(CFG.hasOwnProperty(k)) CFG[k]=o[k]; }
  }catch(e){}
}
_loadCfg();

function ping(){ return "HOST v14 CONSOLIDADO"; }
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
function ensureLayers(){
  var d=_doc(); if(!d) return "NO_DOC";
  _layer(d,"Print Data"); _layer(d,"Cut"); _layer(d,"Crease"); _layer(d,"_Reg_Marks");
  return "OK";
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
    if(lay && lay.name==="_Reg_Marks") continue;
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
    for(i=0;i<d.layers.length;i++){ if(d.layers[i].name==="_Reg_Marks"){ l=d.layers[i]; break; } }
    if(!l) return "";
    for(i=0;i<l.textFrames.length;i++){
      var raw=String(l.textFrames[i].contents);
      var t=raw.split(" ").join(""); t=t.split("\t").join("");
      t=t.split("\r").join(""); t=t.split("\n").join("");
      if(t.length<8) continue;
      var ok=true;
      for(var k=0;k<t.length;k++){ var ch=t.charAt(k); if(ch<"0"||ch>"9"){ ok=false; break; } }
      if(ok) return t;
    }
    return "";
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
    try{ return _vectorFrame(d, items); }catch(eV){} // si el vector no se puede procesar, cae al rectangulo
    d.selection=items;
    sel=items;
    var L=Infinity,T=-Infinity,R=-Infinity,B=Infinity;
    for(var i=0;i<sel.length;i++){
      var vb=sel[i].visibleBounds;
      if(vb[0]<L)L=vb[0]; if(vb[1]>T)T=vb[1]; if(vb[2]>R)R=vb[2]; if(vb[3]<B)B=vb[3];
    }
    var o=CFG.frame_mm*PT;
    var l=_layer(d,"Cut");
    var r=l.pathItems.rectangle(T+o, L-o, (R-L)+2*o, (T-B)+2*o);
    _styleCut(r);
    return "OK | Marco en capa Cut, offset "+CFG.frame_mm+" mm";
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
  var cutL=_layer(d,"Cut");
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
  var cutL=_layer(d,"Cut");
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
  u.applyEffect('<LiveEffect name="Adobe Offset Path"><Dict data="R mlim 4 R ofst '+ofs+' I jntp 0 "/></LiveEffect>');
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
    for(j=0;j<all.length && !hole;j++){ if(i!==j && _inside(bi, all[j].geometricBounds)) hole=true; }
    if(!hole) outer.push(all[i]);
  }
  for(i=0;i<outer.length;i++){ _styleCut(outer[i].duplicate(cutL, ElementPlacement.PLACEATBEGINNING)); }
  res.remove();
  d.selection=null;
  if(!outer.length) return "AVISO | No se encontro silueta en la imagen.";
  return "OK | Contorno ("+modo+") en capa Cut: "+outer.length+" trazo/s, "+CFG.frame_mm+" mm, "+CFG.frameStroke_pt+" pt";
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
    var cut=_collectLayerV12(d,"Cut"); var cre=_collectLayerV12(d,"Crease");
    if(!cut||!cut.length) cut=[]; if(!cre||!cre.length) cre=[];
    var sourceCut="capa Cut";
    if(cut.length===0 && cre.length===0){
      stage="allLayers";
      var all=_collectAllExcept(d, {"Print Data":1, "_Reg_Marks":1});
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
}// carpeta del documento; si todavia no se guardo, el Escritorio (fullName de un doc sin guardar apunta a la carpeta de Illustrator)
function _docDir(d){
  try{ var p=String(d.path); if(p!=="" && new Folder(p).exists) return new Folder(p); }catch(e){}
  return Folder.desktop;
}
