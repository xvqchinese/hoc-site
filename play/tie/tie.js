
(function(){
var grid='tian', rows=1, blanks=2, cols=10, showPy=true, showCode=true;
var D={};
function loadData(cb){
  var s=document.createElement('script');
  s.src=TIE_DATA_URL+'?v=20261220';
  s.onload=function(){
    try{ (window.DATA||[]).forEach(function(r){ if(r && r[1]>1) D[r[0]]={py:r[4]||'',code:r[2]||''}; }); }catch(e){}
    cb();
  };
  s.onerror=function(){ cb(); };
  document.head.appendChild(s);
}
function q(id){return document.getElementById(id);}
function chars(){
  var t=q('zin').value||'';
  var out=[];
  for(var i=0;i<t.length;i++){ var c=t[i]; if(/[\u3400-\u9fff\uf900-\ufaff]/.test(c)) out.push(c); }
  return out.slice(0,40);
}
function cellHTML(ch, trace){
  var cls='cell '+grid+(trace?' trace':'');
  var inner = trace ? '<span class="ch">'+ch+'</span>' : '';
  return '<div class="'+cls+'">'+inner+'</div>';
}
function render(){
  var sheet=q('sheet'), cs=chars();
  if(!cs.length){ sheet.innerHTML='<div class="tie-empty">上面输入要练的字，这里就出格子。</div>'; return; }
  var cellMM=Math.min(26, Math.floor(180/cols));
  var size = Math.max(9, Math.round(cellMM*0.34)) + 'vmin';
  var h='';
  cs.forEach(function(ch){
    var d=D[ch]||{};
    h+='<div class="tie-block" style="--cols:'+cols+';--cell:'+cellMM+'mm">';
    h+='<div class="tie-bh"><span class="zi">'+ch+'</span>';
    if(showPy && d.py) h+='<span class="py">'+d.py.split(/\s+/)[0]+'</span>';
    if(showCode && d.code) h+='<span class="cd">'+d.code+'</span>';
    h+='</div>';
    for(var r=0;r<rows;r++){
      var row='';
      for(var c=0;c<cols;c++) row+=cellHTML(ch,true);
      h+='<div class="trow">'+row+'</div>';
    }
    for(var b=0;b<blanks;b++){
      var row2='';
      for(var c2=0;c2<cols;c2++) row2+=cellHTML(ch,false);
      h+='<div class="trow">'+row2+'</div>';
    }
    h+='</div>';
  });
  sheet.innerHTML=h;
  // 字号跟着格子走
  var fs=Math.round(cellMM*0.72)+'mm';
  Array.prototype.forEach.call(sheet.querySelectorAll('.ch'),function(e){ e.style.fontSize=fs; });
}
function bindGroup(id, fn){
  var box=q(id);
  box.addEventListener('click',function(ev){
    var b=ev.target.closest?ev.target.closest('.tf-o'):ev.target;
    if(!b||!b.classList.contains('tf-o')) return;
    Array.prototype.forEach.call(box.querySelectorAll('.tf-o'),function(x){x.classList.remove('on');});
    b.classList.add('on'); fn(b); render();
  });
}
function readURL(){
  var u=new URLSearchParams(location.search);
  if(u.get('z')){ q('zin').value=u.get('z'); }
  if(u.get('g')){ grid=u.get('g'); }
  if(u.get('n')!==null&&u.get('n')!==''){ rows=parseInt(u.get('n'))||0; }
  if(u.get('m')!==null&&u.get('m')!==''){ blanks=parseInt(u.get('m'))||0; }
  if(u.get('c')){ cols=parseInt(u.get('c'))||10; }
  // 同步按钮状态
  Array.prototype.forEach.call(q('gridopts').querySelectorAll('.tf-o'),function(b){ b.classList.toggle('on', b.dataset.g===grid); });
  Array.prototype.forEach.call(q('rowopts').querySelectorAll('.tf-o'),function(b){ b.classList.toggle('on', b.dataset.n==String(rows)); });
  Array.prototype.forEach.call(q('blankopts').querySelectorAll('.tf-o'),function(b){ b.classList.toggle('on', b.dataset.m==String(blanks)); });
  Array.prototype.forEach.call(q('colopts').querySelectorAll('.tf-o'),function(b){ b.classList.toggle('on', b.dataset.c==String(cols)); });
}
bindGroup('gridopts',function(b){ grid=b.dataset.g; });
bindGroup('rowopts',function(b){ rows=parseInt(b.dataset.n)||0; });
bindGroup('blankopts',function(b){ blanks=parseInt(b.dataset.m)||0; });
bindGroup('colopts',function(b){ cols=parseInt(b.dataset.c)||10; });
q('op').addEventListener('click',function(){ showPy=!showPy; this.classList.toggle('on',showPy); render(); });
q('oc').addEventListener('click',function(){ showCode=!showCode; this.classList.toggle('on',showCode); render(); });
q('zin').addEventListener('input',function(){
  var z=this.value;
  history.replaceState(null,'','?z='+encodeURIComponent(z)+'&g='+grid+'&n='+rows+'&m='+blanks+'&c='+cols);
  render();
});
readURL();
render();
loadData(render);
})();
