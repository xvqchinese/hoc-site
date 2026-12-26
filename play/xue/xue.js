
(function(){
var L=window.LEVELS||{tracks:[]};
var ZC=window.ZIC||{};
var $=function(id){return document.getElementById(id)};
var LS=(function(){try{return window.localStorage}catch(e){return null}})();
function jget(k,d){try{var v=LS.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function jset(k,v){try{LS.setItem(k,JSON.stringify(v))}catch(e){}}
function stars(){return jget("hoc.stars",{})}
function X(){return jget("hoc.xue",{})}
function st(z){var x=X()[z]||{};return {r:!!x.r,w:!!x.w}}
function setSt(z,f,v){var o=X();o[z]=o[z]||{};o[z][f]=v?1:0;jset("hoc.xue",o)}

// ===== 变色龙账本：一天一色 =====
// 存法：{"字":["2026-12-20","2026-12-22"]}。一个字的颜色 = 它被打过的不同日子有几个。
// 同一天只算一次，跨端各记各的，合并时按日期天然去重。
function chamAll(){return jget("hoc.cham",{})}
function chamDays(z){var a=chamAll()[z];return a&&a.length?a:[]}
function chamCnt(z){return chamDays(z).length}
function today(){
  var d=new Date();
  return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);
}
function chamBump(z){
  var m=chamAll(),d=today(),a=m[z]||[];
  if(a.indexOf(d)<0){a.push(d);m[z]=a;jset("hoc.cham",m)}
  return a.length;
}
// 今天的两个道：拼音 p、笔画 b。两条都走过，才算这一天打了一遍（升一色）
function chamCh(){
  var m=jget("hoc.chamCh",{}),d=today(),ch=false;
  for(var z in m){if(m[z].d!==d){delete m[z];ch=true}}
  if(ch)jset("hoc.chamCh",m);
  return m;
}
function chamMark(z,f){
  if(!z)return 0;
  var m=chamCh(),e=m[z]||{d:today()};
  e.d=today();e[f]=1;m[z]=e;jset("hoc.chamCh",m);
  if(typeof chamPushOne==="function")chamPushOne(z,f);   // 登录了就顺手推上去
  if(e.p&&e.b)return chamBump(z);   // 拼音打过 + 笔画打过，才算一遍
  return chamCnt(z);
}
function chamState(z){var e=chamCh()[z];return {p:!!(e&&e.p),b:!!(e&&e.b)}}
// 老星星折算：有星就当打过，星数就是天数（用 legacy 假日期，不占真实日子）
function chamMigrate(){
  if(LS.getItem("hoc.chamMig"))return;
  var S=stars(),m=chamAll(),ch=0;
  for(var z in S){
    var n=Math.min(7,parseInt(S[z],10)||0);
    if(n<=0||chamCnt(z)>=n)continue;
    var a=m[z]||[],k=a.length;
    while(k<n){a.push("legacy-"+(++k))}
    m[z]=a;ch++;
  }
  if(ch>0)jset("hoc.cham",m);
  try{LS.setItem("hoc.chamMig","1")}catch(e){}
}

var CHCOL=[null,'#C8102E','#FF7A00','#FFC400','#00C853','#00BCD4','#1565FF','#A21CFF'];
var CHCN =[null,'赤','橙','黄','绿','青','蓝','紫'];
var CHSEAL=10;
var chamHit=null;   // 画完记下几何，供点击命中

function chamDraw(cs){
  var cv=$("chamcv");if(!cv)return;
  var wrap=cv.parentNode;
  var W=wrap.clientWidth-32;
  if(W<120)return;
  var maxH=Math.min(920,Math.max(340,window.innerHeight*0.82));
  // 找能让这一级全部字一次排进 maxH 的最大格子
  var cell=0,cols=1;
  for(var c=76;c>=7;c--){
    var co=Math.max(1,Math.floor(W/c));
    var ro=Math.ceil(cs.length/co);
    if(ro*c<=maxH){cell=c;cols=co;break;}
  }
  if(!cell){cell=7;cols=Math.max(1,Math.floor(W/7));}
  var rows=Math.ceil(cs.length/cols);
  var H=rows*cell, dpr=Math.min(2,window.devicePixelRatio||1);
  cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
  cv.style.height=H+'px';
  var ctx=cv.getContext('2d');
  ctx.setTransform(dpr,0,0,dpr,0,0);
  ctx.clearRect(0,0,W,H);
  var sub=cell>=54, x0=Math.max(0,(W-cols*cell)/2);
  for(var i=0;i<cs.length;i++){
    var z=cs[i],v=chamCnt(z);
    var x=x0+(i%cols)*cell, y=Math.floor(i/cols)*cell;
    ctx.strokeStyle= v ? CHCOL[Math.min(v,7)]+'22' : 'rgba(0,0,0,0.04)';
    ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,cell-1,cell-1);
    if(sub){
      var pc=ZC[z]||['',''];
      ctx.fillStyle = v>=5?'rgba(17,17,17,0.42)':'rgba(17,17,17,0.11)';
      ctx.font='600 '+(cell*0.1)+'px -apple-system,"PingFang SC",sans-serif';
      ctx.textAlign='left';ctx.textBaseline='top';
      var py=pc[0]||'',st=cell*0.11;
      for(var k=0;k<py.length&&k<6;k++)ctx.fillText(py[k],x+cell*0.05,y+cell*0.06+k*st);
      ctx.font='600 '+(cell*0.09)+'px ui-monospace,Menlo,monospace';
      ctx.textAlign='right';ctx.textBaseline='bottom';
      var cd=pc[1]||'',st2=cell*0.1;
      for(var k=0;k<cd.length&&k<7;k++)ctx.fillText(cd[cd.length-1-k],x+cell*0.95,y+cell*0.95-k*st2);
    }
    ctx.fillStyle = !v ? 'rgba(0,0,0,0.085)' : (v>=CHSEAL?'#6f1d1d':CHCOL[Math.min(v,7)]);
    ctx.font=(cell*0.585)+'px "KaiTi","STKaiti","楷体",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(z,x+cell/2,y+cell/2-cell*0.012);
    if(v>=CHSEAL){
      var s=Math.max(2.5,cell*0.075);
      ctx.fillStyle='#c0392b';
      ctx.fillRect(x+cell-s-cell*0.055,y+cell-s-cell*0.055,s,s);
    }
  }
  var lg='';
  for(var i=1;i<=7;i++)lg+='<span><i style="background:'+CHCOL[i]+'"></i>'+CHCN[i]+i+'遍</span>';
  lg+='<span><i style="background:#6f1d1d"></i>落印</span>';
  $("chamlg").innerHTML=lg;
  chamHit={x0:x0,cell:cell,cols:cols,cs:cs,n:cs.length};
}

var qp=new URLSearchParams(location.search);
var T=qp.get("t")||L.tracks[0]||"hsk";
var LV=qp.get("lv")||"";
var PER=24,PAGE=0;
var speech=(window.speechSynthesis&&window.SpeechSynthesisUtterance)?true:false;

function sync(){var u=new URLSearchParams();u.set("t",T);if(LV)u.set("lv",LV);u.set("p",PAGE+1);
  history.replaceState(null,"","?"+u.toString());}
function list(){return ((L.lv[T]||{})[LV])||[]}
function zc(z){return ZC[z]||["",""]}

function tops(){
  var h="";
  L.tracks.forEach(function(t){h+='<button class="xb-o'+(t===T?' on':'')+'" data-t="'+t+'">'+(L.trackname[t]||t)+'</button>';});
  $("tops").innerHTML=h;
  $("tops").onclick=function(e){var b=e.target.closest(".xb-o");if(!b)return;
    T=b.dataset.t;LV="";PAGE=0;tops();lvops();render();};
}
function lvops(){
  var ks=Object.keys((L.lv[T]||{}));
  ks.sort(function(a,b){return (parseInt(a)||0)-(parseInt(b)||0)});
  if(ks.indexOf(LV)<0)LV=ks[0]||"";
  var h="";
  ks.forEach(function(k){var n=(L.lv[T][k]||[]).length;
    h+='<button class="xb-o'+(k===LV?' on':'')+'" data-k="'+k+'">'+(L.lvname[T][k]||k)+' · '+n+'</button>';});
  $("lvops").innerHTML=h;
  $("lvops").onclick=function(e){var b=e.target.closest(".xb-o");if(!b)return;
    LV=b.dataset.k;PAGE=0;lvops();render();};
}

function speak(z){
  if(!speech)return;
  try{var u=new SpeechSynthesisUtterance(z);u.lang="zh-CN";u.rate=0.75;
    window.speechSynthesis.cancel();window.speechSynthesis.speak(u);}catch(e){}
}

function openWrite(z){
  var m=$("wrt");
  if(!m){
    m=document.createElement("div");m.id="wrt";m.className="wrt-modal";
    m.innerHTML='<div class="wm-in"><div class="wm-h"><span id="wrtT"></span><button id="wrtC">关掉</button></div><iframe id="wrtF"></iframe></div>';
    document.body.appendChild(m);
    m.addEventListener("click",function(e){if(e.target===m)m.classList.remove("on");});
    m.querySelector("#wrtC").onclick=function(){m.classList.remove("on");};
  }
  $("wrtT").textContent=z+" · 一笔一笔写";
  var f=$("wrtF");
  f.onload=function(){
    try{
      var d=f.contentDocument;
      if(d){
        var s=d.createElement("style");
        s.textContent="header,footer,.crumb,.lockbar{display:none!important}" +
                      ".wrap{padding-top:8px!important;padding-bottom:8px!important}";
        d.head.appendChild(s);
        var a=d.getElementById("anim");
        if(a){a.scrollIntoView({block:"start"});}
      }
    }catch(e){}
  };
  f.src="../zi/"+encodeURIComponent(z)+"/index.html";
  m.classList.add("on");
}

function render(){
  chamMigrate();
  var cs=list(),XM=X(),cr=0,cw=0,wall=0,seal=0;
  cs.forEach(function(z){var x=XM[z]||{};if(x.r)cr++;if(x.w)cw++;
    var n=chamCnt(z);if(n>0)wall++;if(n>=CHSEAL)seal++;});
  var pct=cs.length?Math.round(wall/cs.length*100):0;
  $("stat").innerHTML='<span><b>'+cr+'</b>/ '+cs.length+' 认下来</span>'+
    '<span><b>'+cw+'</b>会写</span><span><b>'+wall+'</b>个字上墙</span>'+
    '<span><b>'+seal+'</b>个字落印</span>'+
    '<div class="xue-bar2"><i style="width:'+pct+'%"></i></div><span>'+pct+'%</span>';
  if(!cs.length){$("wall").innerHTML='<div class="xue-empty">这一级还没排字。</div>';$("cham").style.display="none";return;}
  $("cham").style.display="";
  chamDraw(cs);
  var nxt=cs.filter(function(z){return !(XM[z]&&XM[z].r)})[0]||cs[0];
  $("gonext").href='../zi/'+encodeURIComponent(nxt)+'/index.html';
  $("gosheet").href='../tie/index.html?z='+encodeURIComponent(cs.slice(0,12).join(''));

  // 不翻页：这一级的字一次全排出来，一拉到底。多少字就多长。
  var slice=cs;
  var h="";
  slice.forEach(function(z){
    var x=XM[z]||{},cls=x.w?'done-2':(x.r?'done-1':'');
    var pc=zc(z),py=pc[0]||"",code=pc[1]||"";
    h+='<div class="zc '+cls+'" data-z="'+z+'">'+
       '<a href="../zi/'+encodeURIComponent(z)+'/index.html"><div class="z">'+z+'</div></a>'+
       '<div class="duo">'+
       '<button class="p" data-do="say" title="点一下读出来">'+py+'</button>'+
       '<button class="c" data-do="write" title="点一下一笔一笔写">'+code+'</button>'+
       '</div></div>';
  });
  $("wall").innerHTML=h;
  var pg=$("pager");if(pg)pg.style.display="none";   // 不再翻页
  sync();
}

$("wall").addEventListener("click",function(e){
  var b=e.target.closest("button[data-do]");if(!b)return;
  e.preventDefault();
  var z=b.closest(".zc").dataset.z,f=b.dataset.do;
  if(f==="say"){speak(z);setSt(z,"r",true);chamMark(z,"p");render();}
  else{openWrite(z);setSt(z,"w",true);chamMark(z,"b");render();}
});

tops();lvops();
render();
// 墙上点一个字：直接进「打一打」打这个字，打完回来它就换色
var _ccv=$("chamcv");
if(_ccv)_ccv.addEventListener("click",function(e){
  if(!chamHit)return;
  var r=this.getBoundingClientRect();
  var mx=e.clientX-r.left, my=e.clientY-r.top;
  var c=Math.floor((mx-chamHit.x0)/chamHit.cell), row=Math.floor(my/chamHit.cell);
  if(c<0||c>=chamHit.cols||row<0)return;
  var i=row*chamHit.cols+c;
  if(i<0||i>=chamHit.n)return;
  var z=chamHit.cs[i];
  if(!z)return;
  location.href="../da/index.html?z="+encodeURIComponent(z);
});
var _rz=null;
window.addEventListener("resize",function(){
  if(_rz)clearTimeout(_rz);
  _rz=setTimeout(function(){var cs=list();if(cs.length)chamDraw(cs);},160);
});

/* ---- 学习卡 ---- */
function draw(){
  var cs=list(),XM=X(),cr=0,cw=0;
  cs.forEach(function(z){var x=XM[z]||{};if(x.r)cr++;if(x.w)cw++;});
  var c=document.getElementById("card"),g=c.getContext("2d");
  g.textAlign="left";
  g.fillStyle="#fff";g.fillRect(0,0,1080,1350);
  g.fillStyle="#b3261e";g.fillRect(0,0,1080,14);
  g.fillStyle="#111";g.font="bold 54px serif";
  g.fillText("我在汉字先生学字",80,150);
  g.fillStyle="#888";g.font="32px sans-serif";
  g.fillText((L.trackname[T]||T)+" · "+(L.lvname[T][LV]||LV),80,210);
  g.fillStyle="#111";g.font="bold 130px Georgia,serif";
  g.fillText(String(cr),80,380);
  g.fillStyle="#666";g.font="34px sans-serif";
  g.fillText("/ "+cs.length+" 个字认下来，会写 "+cw+" 个",260,370);
  var bx=80,by=440,bw=920,bh=18;
  g.fillStyle="#eee";g.fillRect(bx,by,bw,bh);
  g.fillStyle="#b3261e";g.fillRect(bx,by,cs.length?bw*cr/cs.length:0,bh);
  g.font="62px KaiTi, STKaiti, serif";
  cs.slice(0,24).forEach(function(z,i){
    var col=i%8,row=Math.floor(i/8);
    var xr=XM[z]||{};
    g.fillStyle=xr.r?"#111":"#dcdcdc";
    g.fillText(z,bx+col*115,580+row*120);
  });
  g.fillStyle="#999";g.font="26px sans-serif";
  g.fillText("深色＝已经认下来，浅灰＝还没学",80,1010);
  g.fillStyle="#b3261e";g.font="bold 32px sans-serif";
  g.fillText("汉字先生 Hand of Chinese",80,1180);
  g.fillStyle="#aaa";g.font="24px sans-serif";
  g.fillText("一个字一个码，一个码一个音 · handofchinese.com",80,1235);
  $("dl").href=c.toDataURL("image/png");
  $("dl").download="汉字先生-识字卡-"+(L.lvname[T][LV]||LV)+".png";
}
$("sharebtn").onclick=function(){draw();$("modal").classList.add("on");};
$("xmclose").onclick=function(){$("modal").classList.remove("on");};
})();
