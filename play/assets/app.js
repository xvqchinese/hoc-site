function jget(k,d){var L=LS();try{var v=L&&L.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function jset(k,v){var L=LS();try{if(!L)return;L.setItem(k,JSON.stringify(v))}catch(e){}}
/* 汉字先生 网页版（无依赖） */
var BIMU={H:"横",S:"竖",P:"撇",D:"点",N:"捺",Z:"折"};
/* ---- 声音：字出声，笔母也出声 ---- */
var SPK=(function(){var s=window.speechSynthesis;if(!s)return null;var vs=[];
  function load(){try{vs=s.getVoices()||[]}catch(e){vs=[]}}
  load();try{s.onvoiceschanged=load}catch(e){}
  function pick(lang){
    var tag=(lang==="jp")?"^ja":(lang==="en"?"^en":"^zh|cmn|Chinese");
    var re=new RegExp(tag,"i");
    var z=vs.filter(function(x){return re.test(x.lang||"")||/Chinese|Japanese/i.test(x.name||"")});
    if(lang==="jp")z=vs.filter(function(x){return /^ja|Japanese/i.test((x.lang||"")+x.name)});
    if(lang==="en")z=vs.filter(function(x){return /^en|English/i.test((x.lang||"")+x.name)});
    if(!z.length&&lang!=="zh")z=vs.filter(function(x){return re.test(x.lang||"")});
    if(lang==="zh"){var c=z.filter(function(x){return /Ting|Tingting|Meijia|Mei-Jia|Sinji|Yu|Li|Hui|Xiaoxiao/i.test(x.name||"")});
      return c[0]||z[0]||null;}
    return z[0]||null;}
  return {say:function(t,rate,lang){if(!t)return;try{s.cancel();var u=new SpeechSynthesisUtterance(String(t));
    var L=(lang==="jp")?"ja-JP":(lang==="en"?"en-US":"zh-CN");
    u.lang=L;u.rate=rate||0.9;u.pitch=1;var v=pick(lang);if(v)u.voice=v;s.speak(u)}catch(e){}}};
})();
function say(t,rate,lang){if(SPK)SPK.say(t,rate,lang);}
/* 字音：中文界面直接用 App 的鼎氏语音（assets/say），读的就是鼎氏拼音本身；
   日文、英文界面走各自语言的语音，绝不拿中文音去念日文字 */
function playUrl(u){
  try{var a=new Audio(u);var p=a.play();if(p&&p.catch)p.catch(function(){});return true}catch(e){return false}
}
function sayZi(ch){
  if(!ch)return;
  var l=(typeof langGet==="function")?langGet():"zh";
  var c=ch.charAt(0);
  if(l==="zh"){
    var hex=("0000"+c.charCodeAt(0).toString(16)).slice(-4);
    if(window.SAYLIST&&window.SAYLIST[hex]){if(playUrl(BASE()+"assets/say/"+hex.slice(0,2)+"/"+hex+".wav"))return;}
    say(c,0.85,"zh");return;
  }
  say(c,0.85,l);
}
function sayBi(b){say(BIMU[b]||b,0.8);}
/* 笔母读音：直接用 App 里的录音（bimei_h/s/p/d/n/z.wav），不用机器音 */
var BIWAV={H:"h",S:"s",P:"p",D:"d",N:"n",Z:"z"};
/* 用 WebAudio 播：不受 Safari 自动播放拦截，也不会被别的音掐断 */
var _ac=null,_abi={},_biSrc=null,_biw={},_abTried={};
function abCtx(){
  if(_ac)return _ac;
  var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return null;
  try{_ac=new AC();}catch(e){_ac=null;}
  return _ac;
}
function abLoad(){
  var c=abCtx();if(!c)return;
  "hspdnz".split("").forEach(function(k){
    if(_abi[k]||_abTried[k])return;
    _abTried[k]=1;
    try{
      var x=new XMLHttpRequest();
      x.open("GET",BASE()+"assets/voice_"+k+".wav",true);
      x.responseType="arraybuffer";
      x.onload=function(){
        if(x.status&&x.status!==200){_abTried[k]=0;return;}
        c.decodeAudioData(x.response,function(buf){_abi[k]=buf;},function(){_abTried[k]=0;});
      };
      x.onerror=function(){_abTried[k]=0;};
      x.send();
    }catch(e){_abTried[k]=0;}
  });
}
function playBi(b){
  var k=BIWAV[b];if(!k){sayBi(b);return;}
  var c=abCtx();
  if(c&&_abi[k]){
    try{
      if(c.state==="suspended")c.resume();
      if(_biSrc){try{_biSrc.onended=null;_biSrc.stop(0);}catch(e){}_biSrc=null;}
      var s=c.createBufferSource();s.buffer=_abi[k];s.connect(c.destination);s.start(0);_biSrc=s;
      return;
    }catch(e){}
  }
  /* 还没解码好：先用 <audio> 兜一下，等解码完就走上面那条 */
  try{
    var a=_biw[k];
    if(!a){a=_biw[k]=new Audio();a.src=BASE()+"assets/voice_"+k+".wav";a.preload="auto";}
    for(var kk in _biw){if(kk!==k){try{_biw[kk].pause();_biw[kk].currentTime=0}catch(e){}}}
    a.currentTime=0;
    var p=a.play();if(p&&p.catch)p.catch(function(){});
  }catch(e){sayBi(b)}
}
/* ---- 笔顺动画：跟 App 同一套——楷体轮廓逐笔显影，实物录音念笔母 ---- */
/* 网页的限制：没人点过页面，浏览器不许出声。第一次点页面就把音频上下文解冻 */
function unlockAudio(){
  if(window._auOk)return;window._auOk=true;
  var c=abCtx();
  if(c){try{if(c.state==="suspended")c.resume();}catch(e){}}
  abLoad();
}
document.addEventListener("pointerdown",unlockAudio,true);
document.addEventListener("keydown",unlockAudio,true);
/* 页面一打开就把六个笔母音抓好，别等点击 */
window.addEventListener("DOMContentLoaded",function(){setTimeout(abLoad,0);});
var HW=null,HWT=null;
function hwDone(n){
  if(!HW)return;
  var done={},sk=HW.sk,i,j,parts,p;
  for(i=0;i<n&&i<sk.length;i++){
    parts=String(sk[i]).split("+");
    for(j=0;j<parts.length;j++){
      p=parts[j].replace(/[tblr]$/,"");
      if(/^\d+$/.test(p))done[parseInt(p,10)]=1;
    }
  }
  for(i=0;i<HW.paths.length;i++){
    var el=HW.paths[i],idx=parseInt(el.getAttribute("data-i"),10);
    if(done[idx]){el.setAttribute("fill","#141414");el.setAttribute("stroke","#141414");}
    else{el.setAttribute("fill","none");el.setAttribute("stroke","#cfc9bb");}
  }
}
function hwInit(ch){
  var el=document.getElementById("hwBox");
  if(!el||!window.HZKAI)return;
  var d=window.HZKAI,P=d.d,W=d.w,H=d.h,pad=Math.round(Math.max(W,H)*0.06)||15;
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(-pad)+' '+(-pad)+' '+(W+pad*2)+' '+(H+pad*2)+'" preserveAspectRatio="xMidYMid meet" class="hwsvg">';
  for(var i=0;i<P.length;i++){
    s+='<path class="hwp" data-i="'+(i+1)+'" d="'+P[i]+'" fill="none" stroke="#cfc9bb" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  s+='</svg>';
  el.innerHTML=s;
  HW={paths:el.querySelectorAll(".hwp"),sk:d.sk};
  hwDone(0);
  if(location.hash.indexOf("play")>=0){
    try{el.scrollIntoView({block:"center"})}catch(e){}
  }
  setTimeout(hwPlay,600);   /* 没人点就自己循环写，一进页面就动 */
}
function hwStroke(i){hwDone(i+1);}
function hwBtnText(t){var b=document.getElementById("hwBtn");if(b)b.textContent=t;}
function hwToggle(){
  if(HWT){clearInterval(HWT);HWT=null;hwBtnText("接着写");}
  else{hwPlay();}
}
function hwPlay(){
  var el=document.getElementById("hwBox");
  if(!el||!HW)return;
  var code=el.getAttribute("data-code")||"",tot=HW.sk.length,n=0;
  if(HWT){clearInterval(HWT);HWT=null;}
  hwBtnText("停一下");
  hwDone(0);n=0;
  var step=function(){
    window._inPlay=true;
    if(n>=tot){hwDone(0);n=0;window._inPlay=false;return;}   /* 写完停一拍，清空从头再来：一直循环 */
    var b=code.charAt(n)||"";
    /* 字页用 zs/zcap，拆一拆页用 cStrokes/cCap，同一套循环两处都能用 */
    var _bx=document.getElementById("zs")?"zs":"cStrokes",_cp=document.getElementById("zcap")?"zcap":"cCap";
    if(b)pickStroke(_bx,_cp,n,b);else hwDone(n+1);
    n++;
    window._inPlay=false;
  };
  step();
  HWT=setInterval(step,1000);
}
/* ---- 日文轨笔顺：KanjiVG 官方中线，一套完全独立的函数和变量，不与中文那套共任何东西 ---- */
var JPH=null,JPT=null;
function jpDone(n){
  if(!JPH)return;
  for(var i=0;i<JPH.length;i++){
    var el=JPH[i];
    if(i<n){el.setAttribute("stroke","#141414");el.setAttribute("stroke-width","8");}
    else{el.setAttribute("stroke","#cfc9bb");el.setAttribute("stroke-width","2.4");}
  }
}
function jpInit(ch){
  var el=document.getElementById("hwBox");
  if(!el||!window.HZJP)return;
  var d=window.HZJP,W=d.w,H=d.h,pad=Math.round(Math.max(W,H)*0.06)||7;
  var s='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(-pad)+' '+(-pad)+' '+(W+pad*2)+' '+(H+pad*2)+'" preserveAspectRatio="xMidYMid meet" class="hwsvg jpsvg">';
  for(var i=0;i<d.d.length;i++){
    s+='<path class="jpp" data-i="'+i+'" d="'+d.d[i]+'" fill="none" stroke="#cfc9bb" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  s+='</svg>';
  el.innerHTML=s;
  JPH=el.querySelectorAll(".jpp");
  jpDone(0);
  if(location.hash.indexOf("play")>=0){
    try{el.scrollIntoView({block:"center"})}catch(e){}
  }
  setTimeout(jpPlay,600);
}
function jpBtnText(t){var b=document.getElementById("jpBtn");if(b)b.textContent=t;}
function jpToggle(){
  if(JPT){clearInterval(JPT);JPT=null;jpBtnText("接着写");}
  else{jpPlay();}
}
function jpPlay(){
  if(!JPH)return;
  if(JPT){clearInterval(JPT);JPT=null;}
  jpBtnText("停一下");
  var n=0,tot=JPH.length;
  jpDone(0);
  var step=function(){
    if(n>=tot){jpDone(0);n=0;return;}
    jpDone(n+1);
    n++;
  };
  step();
  JPT=setInterval(step,1000);
}
function BASE(){var p=location.pathname;var m=p.match(/\/(zi|cha|chai|cidian|da|ji)\//);
  if(!m)return "";return m[1]==="zi"?"../../":(m[1]==="ji"?"../../":"../");}
function toast(m){var t=document.getElementById("toast");if(!t)return;t.textContent=m;
  t.classList.add("on");clearTimeout(window._tt);window._tt=setTimeout(function(){t.classList.remove("on")},2400);}
function pickStroke(boxId,capId,i,b){
  if(!window._inPlay){
    if(HWT){clearInterval(HWT);HWT=null;hwBtnText("接着写");}
    if(_play){stopStrokes();}
  }
  document.querySelectorAll("#"+boxId+" .stroke").forEach(function(e){e.classList.remove("on")});
  var el=document.querySelector("#"+boxId+' .stroke[data-i="'+i+'"]');
  if(el)el.classList.add("on");
  var c=document.getElementById(capId);
  if(c)c.innerHTML="第 <b>"+(i+1)+"</b> 笔：<b>"+(BIMU[b]||b)+"</b>";
  playBi(b);hwStroke(i);}
var _play=null,_playBtn=null;
function _playBtnTxt(t){if(!_playBtn)return;var sp=_playBtn.querySelector("span");(sp||_playBtn).textContent=t;}
function stopStrokes(){
  if(_play){clearInterval(_play);_play=null;}
  window._inPlay=false;
  _playBtnTxt("一笔一笔放");
  _playBtn=null;
}
/* 一直循环念、一直循环写，直到再点一次按钮才停 */
function playStrokes(boxId,capId,code,btn){
  if(_play){stopStrokes();return;}
  if(HWT){clearInterval(HWT);HWT=null;hwBtnText("接着写");}
  _playBtn=btn||null;
  _playBtnTxt("停一下");
  var arr=code.split(""),n=0,tot=arr.length,rest=0;
  var step=function(){
    if(n<tot){
      window._inPlay=true;
      pickStroke(boxId,capId,n,arr[n]);n++;window._inPlay=false;return;
    }
    /* 写完整字，清空，歇三拍，再从头来 */
    document.querySelectorAll("#"+boxId+" .stroke").forEach(function(e){e.classList.remove("on")});
    if(window.HW)hwDone(0);
    var c=document.getElementById(capId);
    if(c)c.innerHTML="共 <b>"+tot+"</b> 笔";
    rest++;
    if(rest>3){rest=0;n=0;}
  };
  step();_play=setInterval(step,520);}
window.addEventListener("DOMContentLoaded",function(){
  var el=document.getElementById("hwBox");
  if(!el)return;
  if(window.HZKAI)hwInit(el.getAttribute("data-ch")||"");
  else if(window.HZJP)jpInit(el.getAttribute("data-ch")||"");
});
var DMAP=null;
function initMap(){if(DMAP||!window.DATA)return;DMAP={};
  window.DATA.forEach(function(r){if(!DMAP[r[0]])DMAP[r[0]]=r;});}
function doSearch(ev){ev.preventDefault();
  var v=document.getElementById("q").value.trim();if(!v)return false;
  initMap();
  var A=window.ALLCODE||{};
  if((DMAP&&DMAP[v])||(Array.from(v).length===1&&A[v])){
    location.href=BASE()+"zi/"+encodeURIComponent(v)+"/index.html";return false;}
  location.href=BASE()+"cha/index.html?q="+encodeURIComponent(v);return false;}
/* ---- 星星 ---- */
function LS(){try{return window.localStorage}catch(e){return null}}
function starsGet(){var L=LS();if(!L)return {};try{return JSON.parse(L.getItem("hoc.stars")||"{}")}catch(e){return {}}}
function starsSave(o){var L=LS();if(!L)return;try{L.setItem("hoc.stars",JSON.stringify(o))}catch(e){}}
function starAdd(z){var s=starsGet();s[z]=Math.min(5,(s[z]||0)+1);starsSave(s);return s[z];}
function starStr(n){n=n||0;var s="";for(var i=0;i<5;i++)s+=(i<n?"★":"☆");return s;}
function paintStars(){var el=document.getElementById("mystars");if(!el)return;
  el.textContent=starStr(starsGet()[el.dataset.z]||0);}
/* ---- 变色龙：一天一色，与变色龙页共用同一本账 ---- */
// ===== 账号同步：一个号，几台机器一本账 =====
var HOCAPI="";   /* 走同域反代 /api/，不跨域，省掉一堆麻烦 */
var HOCVER="20261224c";
function hocTk(){var L=LS();try{return (L&&L.getItem("hoc.tk"))||""}catch(e){return ""}}
function hocSetTk(t){var L=LS();try{if(!L)return;if(t)L.setItem("hoc.tk",t);else L.removeItem("hoc.tk")}catch(e){}}
function hocApi(path,opt,cb){
  opt=opt||{};
  var tk=hocTk(),x=new XMLHttpRequest();
  var u=HOCAPI+path+(tk?((path.indexOf("?")<0?"?":"&")+"token="+encodeURIComponent(tk)):"");
  try{x.open(opt.method||"GET",u,true);x.setRequestHeader("Content-Type","application/json");if(tk)x.setRequestHeader("X-HOC-Token",tk);}catch(e){if(cb)cb(0,null);return}
  x.onload=function(){var d=null;try{d=JSON.parse(x.responseText)}catch(e){}if(cb)cb(x.status,d)};
  x.onerror=function(){if(cb)cb(0,null)};
  try{x.send(opt.body?JSON.stringify(opt.body):null)}catch(e){if(cb)cb(0,null)}
}
function hocBanner(t,ok){
  var b=document.getElementById("hocmsg");if(!b)return;
  b.textContent=t;b.style.color=ok?"#1C6B45":"#B33";
}
function chamMerge(days,td){
  var m=chamAll(),d=chamToday(),n=0,i,z,a,add;
  for(z in days){
    a=m[z]||[];add=days[z]||[];
    for(i=0;i<add.length;i++)if(a.indexOf(add[i])<0){a.push(add[i]);n++}
    m[z]=a;
  }
  if(n)chamSave(m);
  var cc=chamCh();
  for(z in td){
    var e=cc[z];
    if(!e||e.d!==d)e={d:d};
    if(td[z].p)e.p=1;
    if(td[z].b)e.b=1;
    cc[z]=e;
  }
  chSet("hoc.chamCh",cc);
  return n;
}
function chamPushToday(){
  if(!hocTk())return;
  var m=chamCh(),items=[],z;
  for(z in m)items.push({zi:z,p:m[z].p?1:0,b:m[z].b?1:0,day:m[z].d});
  if(items.length)hocApi("/api/cham",{method:"POST",body:{items:items}},function(){});
}
function chamPushOne(z,f){
  if(!hocTk()||!z)return;
  var o={zi:z};o[f]=1;
  hocApi("/api/cham",{method:"POST",body:o},function(){});
}
function chamSync(cb){
  if(!hocTk()){if(cb)cb(false,"没有令牌");return}
  hocApi("/api/cham",{},function(st,d){
    if(st===401){hocSetTk("");if(cb)cb(false,"令牌被服务器拒了(401)");return}
    if(st!==200||!d||!d.ok){if(cb)cb(false,"拉取失败 HTTP "+st+(d&&d.msg?(" "+d.msg):""));return}
    chamMerge(d.days||{},d.today||{});
    chamPushToday();
    if(typeof repaint==="function")try{repaint()}catch(e){}
    if(typeof chamPaint==="function"&&window.QZ)try{chamPaint(QZ)}catch(e){}
    if(cb)cb(true,d);
  });
}
function hocAfterLogin(d){
  hocSetTk(d.token);
  hocBanner("登录成功（UID "+(d.uid||"?")+"），正在同步…",true);
  chamSync(function(ok,dd,why){
    if(ok){var n=0;for(var z in (dd.days||{}))n++;hocBanner("同步好了，这台机器记了 "+n+" 个字",true);
      if(typeof repaint==="function")try{repaint()}catch(e){}}
    else hocBanner("登录了，但同步没成功："+(why||"未知"),false);
    hocBarRefresh();hocLine();
  });
}
function hocLoginPanel(){
  if(document.getElementById("hocp")){document.getElementById("hocp").style.display="block";return}
  var tabOn="flex:1;text-align:center;padding:7px 0;font-size:13px;cursor:pointer;background:#C8102E;color:#fff";
  var tabOff="flex:1;text-align:center;padding:7px 0;font-size:13px;cursor:pointer;background:#fff;color:#9A8C77";
  var p=document.createElement("div");
  p.id="hocp";
  p.style.cssText="position:fixed;right:14px;bottom:56px;z-index:10000;width:288px;background:#fff;border:1px solid #E0D6C8;border-radius:14px;box-shadow:0 10px 34px rgba(0,0,0,.16);padding:16px;font:13px/1.6 -apple-system,'PingFang SC',sans-serif;color:#241F1A";
  p.innerHTML=
   '<div style="font-size:14px;font-weight:600;margin-bottom:2px">账号同步</div>'+
   '<div style="color:#9A8C77;font-size:12px;margin-bottom:9px">登一个号，几台机器一本账</div>'+
   '<div style="display:flex;border:1px solid #E0D6C8;border-radius:8px;overflow:hidden;margin-bottom:10px">'+
     '<div id="hoctabp" style="'+tabOn+'">手机号</div>'+
     '<div id="hoctabe" style="'+tabOff+'">邮箱</div>'+
   '</div>'+
   '<div id="hocphone">'+
     '<div style="background:#F2F8F4;border:1px dashed #A8CBB6;color:#1C6B45;font-size:11.5px;line-height:1.5;padding:7px 9px;border-radius:7px;margin-bottom:10px">验证码会发到你手机的短信里。60 秒内只能发一条，没收到就等一分钟再点「取码」。</div>'+
     '<input id="hocph" placeholder="手机号" inputmode="numeric" style="width:100%;padding:9px 11px;border:1px solid #DDD3C4;border-radius:8px;font-size:15px;margin-bottom:8px;box-sizing:border-box">'+
     '<div style="display:flex;gap:6px;margin-bottom:10px">'+
       '<input id="hocc" placeholder="验证码" inputmode="numeric" style="flex:1;padding:9px 11px;border:1px solid #DDD3C4;border-radius:8px;font-size:15px;box-sizing:border-box">'+
       '<button id="hocsend" style="flex:none;padding:0 12px;border:1px solid #C8102E;background:#fff;color:#C8102E;border-radius:8px;font-size:13px;cursor:pointer">取码</button>'+
     '</div>'+
     '<button id="hocgo" style="width:100%;padding:10px;border:0;background:#C8102E;color:#fff;border-radius:8px;font-size:15px;cursor:pointer">登录并同步</button>'+
   '</div>'+
   '<div id="hocemail" style="display:none">'+
     '<div style="background:#F2F8F4;border:1px dashed #A8CBB6;color:#1C6B45;font-size:11.5px;line-height:1.5;padding:7px 9px;border-radius:7px;margin-bottom:10px">没有中国手机号也能用。填邮箱加密码就行，不用等验证邮件。</div>'+
     '<input id="hocem" placeholder="邮箱" inputmode="email" autocomplete="email" style="width:100%;padding:9px 11px;border:1px solid #DDD3C4;border-radius:8px;font-size:15px;margin-bottom:8px;box-sizing:border-box">'+
     '<input id="hocpw" placeholder="密码（至少 6 位）" type="password" style="width:100%;padding:9px 11px;border:1px solid #DDD3C4;border-radius:8px;font-size:15px;margin-bottom:10px;box-sizing:border-box">'+
     '<div style="display:flex;gap:6px">'+
       '<button id="hocelogin" style="flex:1;padding:10px;border:0;background:#C8102E;color:#fff;border-radius:8px;font-size:15px;cursor:pointer">登录并同步</button>'+
       '<button id="hocegireg" style="flex:none;padding:0 12px;border:1px solid #C8102E;background:#fff;color:#C8102E;border-radius:8px;font-size:13px;cursor:pointer">注册</button>'+
     '</div>'+
   '</div>'+
   '<div id="hocmsg" style="font-size:12px;color:#9A8C77;margin-top:9px;min-height:16px"></div>'+
   '<div style="margin-top:6px;display:flex;justify-content:space-between;align-items:center">'+
     '<span style="font-size:10.5px;color:#C4BAA9">v'+HOCVER+' · 令牌'+(hocTk()?'有':'无')+'</span>'+
     '<a id="hocout" href="javascript:;" style="font-size:12px;color:#9A8C77;display:none">退出登录</a></div>';
  document.body.appendChild(p);
  (function(){
    var _p=document.getElementById("hocph"),_c=document.getElementById("hocc");
    function onlyNum(el,max){el.addEventListener("input",function(){var v=(this.value||"").replace(/[^0-9]/g,"");if(max)v=v.slice(0,max);if(v!==this.value)this.value=v;});}
    if(_p){onlyNum(_p,11);_p.addEventListener("keydown",function(e){if(e.key==="Enter"||e.keyCode===13){e.preventDefault();document.getElementById("hocsend").click();}});}
    if(_c){onlyNum(_c,6);_c.addEventListener("keydown",function(e){if(e.key==="Enter"||e.keyCode===13){e.preventDefault();document.getElementById("hocgo").click();}});}
  })();
  document.getElementById("hoctabp").onclick=function(){
    document.getElementById("hocphone").style.display="";
    document.getElementById("hocemail").style.display="none";
    this.style.cssText=tabOn;
    document.getElementById("hoctabe").style.cssText=tabOff;
  };
  document.getElementById("hoctabe").onclick=function(){
    document.getElementById("hocphone").style.display="none";
    document.getElementById("hocemail").style.display="";
    this.style.cssText=tabOn;
    document.getElementById("hoctabp").style.cssText=tabOff;
  };
  document.getElementById("hocsend").onclick=function(){
    var ph=(document.getElementById("hocph").value||"").trim();
    if(!/^1\d{10}$/.test(ph)){hocBanner("手机号不对",false);return}
    hocBanner("取码中…",true);
    hocApi("/api/sms/send",{method:"POST",body:{phone:ph}},function(st,d){
      if(!st){hocBanner("连不上服务器，检查网络",false);return}
      if(d&&d.ok&&d.dev_code){
        document.getElementById("hocc").value=d.dev_code;
        hocBanner("码已填好："+d.dev_code+"，点“登录并同步”",true);
      }else if(d&&d.ok){
        hocBanner("短信已发出，看看手机",true);
      }else{
        hocBanner((d&&d.msg)||("取码失败("+st+")"),false);
      }
    });
  };
  document.getElementById("hocgo").onclick=function(){
    var ph=(document.getElementById("hocph").value||"").trim();
    var cd=(document.getElementById("hocc").value||"").replace(/[^0-9]/g,"");
    if(!ph||!cd){hocBanner("手机号和验证码都要填",false);return}
    hocBanner("登录中…",true);
    hocApi("/api/login",{method:"POST",body:{phone:ph,code:cd}},function(st,d){
      if(d&&d.ok&&d.token){hocAfterLogin(d);}
      else hocBanner((d&&d.msg)||("登录失败"+(st?("（"+st+"）"):"，连不上服务器")),false);
    });
  };
  document.getElementById("hocelogin").onclick=function(){
    var em=(document.getElementById("hocem").value||"").trim();
    var pw=(document.getElementById("hocpw").value||"");
    if(!em||!pw){hocBanner("邮箱和密码都要填",false);return}
    hocBanner("登录中…",true);
    hocApi("/api/login/email",{method:"POST",body:{email:em,password:pw}},function(st,d){
      if(d&&d.ok&&d.token){hocAfterLogin(d);}
      else hocBanner((d&&d.msg)||("登录失败"+(st?("（"+st+"）"):"，连不上服务器")),false);
    });
  };
  document.getElementById("hocegireg").onclick=function(){
    var em=(document.getElementById("hocem").value||"").trim();
    var pw=(document.getElementById("hocpw").value||"");
    if(!em||!pw){hocBanner("邮箱和密码都要填",false);return}
    if(pw.length<6){hocBanner("密码至少 6 位",false);return}
    hocBanner("注册中…",true);
    hocApi("/api/register/email",{method:"POST",body:{email:em,password:pw}},function(st,d){
      if(d&&d.ok&&d.token){hocAfterLogin(d);}
      else hocBanner((d&&d.msg)||("注册失败"+(st?("（"+st+"）"):"，连不上服务器")),false);
    });
  };
  document.getElementById("hocout").onclick=function(){
    hocSetTk("");hocBanner("已退出，本机数据还在",true);
    document.getElementById("hocout").style.display="none";
    hocBarRefresh();hocLine();
  };
  if(hocTk())document.getElementById("hocout").style.display="inline";
}
function hocBarRefresh(){
  var b=document.getElementById("hocbarBtn");if(!b)return;
  b.textContent=hocTk()?"☁ 账号已同步":"☁ 登录同步";
  b.style.background=hocTk()?"#1C6B45":"#C8102E";
}
function hocLine(){
  /* 页面上明写一行，别让人找按钮 */
  var old=document.getElementById("hocline");
  if(old)old.parentNode.removeChild(old);
  var st=document.querySelector(".chst");
  if(!st)return;
  var tk=hocTk();
  var d=document.createElement("div");
  d.id="hocline";
  d.style.cssText="margin:6px 0 14px;font-size:13px;color:"+(tk?"#1C6B45":"#8B3A2E");
  if(tk){
    d.innerHTML='☁ 已登录，颜色跟着账号走　<a href="javascript:;" onclick="hocLoginPanel()" style="color:#9A8C77;text-decoration:underline">账号</a>';
  }else{
    d.innerHTML='⚠ 颜色只存在这台电脑里　<a href="javascript:;" onclick="hocLoginPanel()" style="color:#C8102E;text-decoration:underline;font-weight:600">点这儿登录，换机器不丢</a>';
  }
  st.parentNode.insertBefore(d, st.nextSibling);
}
function hocBar(){
  if(document.getElementById("hocbar"))return;
  var d=document.createElement("div");
  d.id="hocbar";
  d.style.cssText="position:fixed;right:14px;bottom:14px;z-index:9999";
  var b=document.createElement("button");
  b.id="hocbarBtn";
  b.style.cssText="padding:9px 15px;border:0;border-radius:22px;color:#fff;font:13px/1 -apple-system,'PingFang SC',sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.18)";
  b.onclick=function(){hocLoginPanel()};
  d.appendChild(b);document.body.appendChild(d);
  hocBarRefresh();
  if(typeof hocLine==="function")hocLine();
  if(hocTk())chamSync(function(){});
}
/* 只在变色龙和打一打两页挂这个按钮 */
(function(){
  if(document.getElementById("hocbar"))return;
  var p=location.pathname;
  if(p.indexOf("/ji/")<0&&p.indexOf("/da/")<0)return;
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",hocBar);
  else hocBar();
})();

var CHCOL=[null,'#C8102E','#FF7A00','#FFC400','#00C853','#00BCD4','#1565FF','#A21CFF'];
var CHCN =[null,'赤','橙','黄','绿','青','蓝','紫'];
function chamAll(){var L=LS();if(!L)return {};try{return JSON.parse(L.getItem("hoc.cham")||"{}")}catch(e){return {}}}
function chamSave(m){var L=LS();if(!L)return;try{L.setItem("hoc.cham",JSON.stringify(m))}catch(e){}}
function chamToday(){var d=new Date();
  return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2);}
function chamCnt(z){var a=chamAll()[z];return a&&a.length?a.length:0;}
function chamBump(z){
  var m=chamAll(),d=chamToday(),a=m[z]||[];
  if(a.indexOf(d)>=0)return a.length;        // 今天已经升过，不重复
  a.push(d);m[z]=a;chamSave(m);
  return a.length;
}
function chamColor(n){if(n>=10)return '#C00000';return n>0?CHCOL[Math.min(n,7)]:'#bbb';}
function chamWord(n){if(n>=10)return '落印';if(n<=0)return '';if(n>=7)return '紫 · 打透';return CHCN[n]+' · '+n+' 遍';}
// 今天的两条道：拼音 p、笔画 b。两条都走过才算这一天打了一遍（升一色）
function chGet(k,d){var L=LS();if(!L)return d;try{var v=L.getItem(k);return v?JSON.parse(v):d}catch(e){return d}}
function chSet(k,v){var L=LS();if(!L)return;try{L.setItem(k,JSON.stringify(v))}catch(e){}}
function chamCh(){
  var m=chGet("hoc.chamCh",{}),d=chamToday(),ch=false;
  for(var z in m){if(m[z].d!==d){delete m[z];ch=true}}
  if(ch)chSet("hoc.chamCh",m);
  return m;
}
function chamMark(z,f){
  if(!z)return 0;
  var m=chamCh(),e=m[z]||{d:chamToday()};
  e.d=chamToday();e[f]=1;m[z]=e;chSet("hoc.chamCh",m);
  if(e.p&&e.b)return chamBump(z);   // 拼音打过 + 笔画打过，才算一遍
  return chamCnt(z);
}
function chamState(z){var e=chamCh()[z];return {p:!!(e&&e.p),b:!!(e&&e.b)}}
/* ---- 查一查 ---- */
var chaQ="",chaTr="ALL";
function chaScore(r,q){if(!q)return 9;var qq=q.trim();if(!qq)return 9;
  var lo=qq.toLowerCase(),up=qq.toUpperCase();
  if(r[0]===qq)return 0; if(r[2]===up)return 1; if(r[2].indexOf(up)>=0)return 2;
  if(r[3]===lo)return 3;
  if(r[3].split("/").indexOf(lo)>=0)return 3;
  if((r[4]||"").replace(/\s/g,"").indexOf(qq)>=0)return 4;
  if((r[5]||"").indexOf(qq)>=0)return 5; if((r[7]||"").indexOf(qq)>=0)return 6; return 99;}
function chaTrOf(r){return r[8]||"";}
function chaRender(){var rl=document.getElementById("rl");if(!rl)return;
  var list=[];
  window.DATA.forEach(function(r){
    if(chaTr!=="ALL"&&chaTrOf(r).indexOf(chaTr)<0)return;
    var sc=chaScore(r,chaQ); if(sc<99)list.push([sc,r]);});
  list.sort(function(a,b){return a[0]-b[0]});
  document.getElementById("rc").textContent=list.length?("找到 "+list.length+" 个"+(list.length>120?"，先显示前 120 个":"")):"";
  if(!list.length){rl.className="";rl.innerHTML='<div class="empty">没找到。换个拼音或笔母码试试，比如 <b>SZH</b>。</div>';return;}
  rl.className="reslist";
  rl.innerHTML=list.slice(0,120).map(function(x){var r=x[1];
    return '<a class="res" href="'+BASE()+'zi/'+encodeURIComponent(r[0])+'/index.html"><div class="zi">'+r[0]+
    '</div><div class="info"><div class="p">'+(r[4]||r[3])+'</div><div class="m">'+r[1]+' 画 · '+(r[8]||'')+'</div></div></a>';}).join("");}
function chaInput(v){chaQ=v;chaRender();}
function chaClear(){chaQ="";chaTr="ALL";var i=document.getElementById("cq");if(i)i.value="";chaSet(chaTr);}
function chaSet(k){chaTr=k;document.querySelectorAll("#trf button").forEach(function(b){b.classList.toggle("on",b.dataset.t===k)});chaRender();}
function chaInit(){var i=document.getElementById("cq");if(!i)return;
  document.getElementById("total").textContent=window.DATA.length;
  var f=document.getElementById("trf");
  f.innerHTML=[["ALL","全部"],["H","HSK"],["C","中文"],["J","日本"]].map(function(p){
    return '<button data-t="'+p[0]+'" class="'+(p[0]==="ALL"?"on":"")+'" onclick="chaSet(\''+p[0]+'\')">'+p[1]+'</button>';}).join("");
  var q=new URLSearchParams(location.search);
  if(q.get("q")){chaQ=q.get("q");i.value=chaQ;} chaRender();}
/* ---- 拆一拆 ---- */
function chaiTry(c){var i=document.getElementById("cz");if(i)i.value=c;chaiInput(c);}
function chaiInput(v){var out=document.getElementById("chaiOut");if(!out)return;initMap();
  /* 扩展B区的字在 JS 里占两个码元，取 [0] 会切出半个字，必须按码点取 */
  var _ca=Array.from((v||"").trim()),ch=_ca.length?_ca[0]:"";if(!ch){out.innerHTML="";return;}
  /* 字页表里有的字，码可能是空的（没笔顺数据），必须回落到一字一码表 */
  var r=(DMAP&&DMAP[ch])||null, raw=(window.ALLCODE||{})[ch]||"";
  var code=(r&&r[2])?r[2]:raw;
  if(!code){
    var _v=(v||"").trim();
    if(/^[A-Za-z]+$/.test(_v)){
      out.innerHTML='<div class="empty">这里是<b>按字拆码</b>：请在框里输一个汉字。要按笔母码反查字，走 <a href="'+BASE()+'cha/index.html?q='+encodeURIComponent(_v)+'">查一查</a>。</div>';
    }else{
      out.innerHTML='<div class="empty">「'+esc1(ch)+'」不在一字一码表（9191 字）里。</div>';
    }
    return;}
  var cells=code.split("").map(function(b,i){return '<div class="stroke" data-i="'+i+
    '" onclick="pickStroke(\'cStrokes\',\'cCap\','+i+',\''+b+'\')"><div class="n">'+(i+1)+'</div><div class="b">'+b+
    '</div><div class="c">'+(BIMU[b]||"")+'</div></div>';}).join("");
  var nb=(r&&r[1])?r[1]:code.length;
  var head=r?((r[4]||r[3]||'')+' · '+nb+' 笔 · '+(r[8]||'')):(code.length+' 笔');
  var cap=r?(r[5]||""):"";
  var link=(r&&r[2])?('<a class="btn" href="'+BASE()+'zi/'+encodeURIComponent(r[0])+'/index.html">看这个字</a>'):'';
  out.innerHTML='<div class="demo-grid" style="margin-top:32px"><div class="demo-zi" id="hwBox" data-ch="'+esc1(ch)+'" data-code="'+code+'" onclick="sayZi(\''+esc1(ch)+'\')" title="点一下，读这个字"><span>'+esc1(ch)+'</span></div><div>'+
    '<div class="demo-read">'+head+'</div>'+
    '<div class="demo-head">笔母码 <b>'+code+'</b></div><div class="strokes" id="cStrokes">'+cells+'</div>'+
    '<div class="stroke-caption" id="cCap">'+cap+'</div><div class="btns">'+
    '<button class="btn solid" onclick="playStrokes(\'cStrokes\',\'cCap\',\''+code+'\',this)">一笔一笔放</button>'+link+'</div></div></div>';
  chAnim(ch);}
/* ---- 拆一拆页的笔顺动画：轮廓按需取片，只取用到的那一片 ---- */
var KAISH_N=120,KAISHL={};
function chAnim(ch){
  var box=document.getElementById("hwBox");if(!box)return;
  if(HWT){clearInterval(HWT);HWT=null;}
  HW=null;
  if(window.HZKAI&&window.HZKAI.ch===ch){hwInit(ch);return;}
  var idx=ch.codePointAt(0)%KAISH_N;
  var fire=function(){var d=window.KAISH&&window.KAISH[ch];if(!d||!document.getElementById("hwBox"))return;
    d.ch=ch;window.HZKAI=d;hwInit(ch);};
  if(window.KAISH&&window.KAISH[ch]){fire();return;}
  if(window.HZKAI)delete window.HZKAI;
  if(KAISHL[idx]){KAISHL[idx].push(fire);return;}
  KAISHL[idx]=[fire];
  var s=document.createElement("script");
  s.src=BASE()+"assets/kai/s"+("00"+idx).slice(-3)+".js";
  s.onload=function(){var q=KAISHL[idx]||[];KAISHL[idx]=null;for(var i=0;i<q.length;i++)q[i]();};
  s.onerror=function(){KAISHL[idx]=null;};
  document.head.appendChild(s);}
function esc1(s){return String(s).replace(/[&<>"\']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* ---- 词典 ---- */
var _shard={};
function W(k,a){_shard[k]=a;}
function dictInput(v){
  var list=document.getElementById("dlist"),cnt=document.getElementById("dc"),hint=document.getElementById("dhint");
  v=(v||"").trim();
  if(!v){list.innerHTML="";cnt.textContent="";hint.style.display="block";return;}
  hint.style.display="none";
  var k=v[0];
  if(_shard[k]!==undefined){dictShow(k,v);return;}
  var s=document.createElement("script");s.src=BASE()+"cidian/d/"+encodeURIComponent(k)+".js";
  s.onload=function(){dictShow(k,v)};s.onerror=function(){cnt.textContent="没有以「"+k+"」开头的词";list.innerHTML="";};
  document.head.appendChild(s);}
function dictShow(k,v){
  var items=(_shard[k]||[]).filter(function(w){return w[0].indexOf(v)===0;});
  document.getElementById("dc").textContent=items.length?("以「"+v+"」开头的词 "+items.length+" 条"):"没有以「"+v+"」开头的词";
  document.getElementById("dlist").innerHTML=items.slice(0,80).map(function(x){
    return '<div class="dw" onclick="dwOpen(this)"><div class="w">'+x[0]+'</div><div class="c">'+x[1]+'</div></div>';}).join("");}
function dwOpen(el){
  var nx=el.nextElementSibling;
  if(nx&&nx.className==="dwexp"){nx.remove();el.classList.remove("on");return;}
  el.classList.add("on");
  var w=el.querySelector(".w").textContent;
  if(window.DATA){paintDictExp(el,w);return;}
  var s=document.createElement("script");s.src=BASE()+"assets/data.js";
  s.onload=function(){initMap();paintDictExp(el,w)};
  s.onerror=function(){paintDictExp(el,w)};
  document.head.appendChild(s);}
function paintDictExp(el,w){
  initMap();
  var cells=w.split("").map(function(ch){var r=DMAP?DMAP[ch]:null;
    return '<a class="dch" href="'+BASE()+'zi/'+encodeURIComponent(ch)+'/index.html"><b>'+ch+'</b>'+
      '<span>'+(r?r[2]:"—")+'</span><i>'+(r&&r[3]?r[3]:"")+'</i></a>';}).join("");
  var d=document.createElement("div");d.className="dwexp";
  d.innerHTML='<div class="dwh">这个字怎么写</div>'+cells;
  if(el.nextSibling){el.parentNode.insertBefore(d,el.nextSibling);}else{el.parentNode.appendChild(d);}}
function dictClear(){var i=document.getElementById("dw");if(i)i.value="";
  var j=document.getElementById("dcw");if(j)j.value="";dictInput("");dictCode("");}

/* ---- 按码查：笔母码反查字和词 ---- */
function dictCode(v){
  var cnt=document.getElementById("dc"),list=document.getElementById("dlist"),hint=document.getElementById("dhint");
  v=(v||"").toUpperCase().replace(/[^HSPDNZ+]/g,"");
  if(!v){list.innerHTML="";cnt.textContent="";hint.style.display="block";return;}
  hint.style.display="none";
  var bs=v.split("+")[0],py=(v.split("+")[1]||"").toLowerCase();
  if(!bs){list.innerHTML="";cnt.textContent="";return;}
  function go(){
    var zs=(window.DATA||[]).filter(function(r){return (r[2]||"").toUpperCase()===bs;});
    var ws=((BSW[bs[0]]||{})[bs])||[];
    var h="";
    if(zs.length)h+='<div class="dsec">同码的字 · '+zs.length+'</div><div class="dchrow">'+zs.map(function(r){
      return '<a class="dch" href="'+BASE()+'zi/'+encodeURIComponent(r[0])+'/index.html"><b>'+r[0]+
        '</b><span>'+(r[4]||r[3]||"")+'</span></a>';}).join("")+'</div>';
    if(ws.length)h+='<div class="dsec">同码的词 · '+ws.length+'</div>'+ws.map(function(w){
      return '<div class="dw" onclick="dwOpen(this)"><div class="w">'+w+'</div><div class="c">'+bs+(py?"+"+py:"")+'</div></div>';}).join("");
    cnt.textContent=(zs.length+ws.length)?('码 '+bs+'：'+zs.length+' 个字，'+ws.length+' 个词'):('没找到码 '+bs+' 的字和词');
    list.innerHTML=h;
  }
  var left=2;
  function fin(){left--;if(left<=0)go();}
  if(window.DATA)fin();else{var s=document.createElement("script");s.src=BASE()+"assets/data.js";
    s.onload=function(){initMap();fin()};s.onerror=fin;document.head.appendChild(s);}
  if(BSW[bs[0]]||BSWL[bs[0]]===false)fin();else wbsLoad(bs[0],fin);
}
/* ---- 打一打 ---- */
var QZ="";
function pyIndex(){var m={};window.DATA.forEach(function(r){
  [r[3],r[4]].forEach(function(p){if(!p)return;p=p.trim().toLowerCase();
    (m[p]=m[p]||[]).push(r);});});return m;}
var PYI=null;
function typeInput(v){
  if(!PYI)PYI=pyIndex();
  var out=document.getElementById("tout"),q=(v||"").trim().toLowerCase();
  if(!q){out.innerHTML="";return;}
  var hit=PYI[q]||[];
  if(!hit.length){out.innerHTML='<div class="empty">这个词库里没这个音。试试 renx、tian、aiq。</div>';return;}
  if(hit.length===1){showOne(hit[0]);return;}
  out.innerHTML='<div class="demo-head" style="margin-top:26px">这个音有 '+hit.length+' 个字</div><div class="cands">'+
    hit.slice(0,24).map(function(r){return '<a class="cand" href="javascript:;" onclick="showOne(DMAP[\''+r[0]+'\'])">'+r[0]+'</a>';}).join("")+'</div>';}
function showOne(r){
  if(!r)return;initMap();
  var out=document.getElementById("tout");
  var cells=r[2].split("").map(function(b,i){return '<div class="stroke" data-i="'+i+
    '" onclick="pickStroke(\'ts\',\'tcap\','+i+',\''+b+'\')"><div class="n">'+(i+1)+'</div><div class="b">'+b+
    '</div><div class="c">'+(BIMU[b]||"")+'</div></div>';}).join("");
  out.innerHTML='<div class="typer"><div class="zi">'+r[0]+'</div><div class="info">'+
    '<div class="py">'+(r[3]||'')+'</div><div class="meta">'+(r[4]||'')+' · '+r[1]+' 画 · '+(r[8]||'')+'</div>'+
    '<div class="chamt" id="chamt" style="margin-top:6px;font-size:13px;color:#666"></div>'+
    '<div class="strokes" id="ts" style="margin-top:16px">'+cells+'</div>'+
    '<div class="stroke-caption" id="tcap">'+(r[5]||'')+'</div>'+
    '<div class="btns"><button class="btn solid" onclick="starThis(\''+r[0]+'\')">认得了，给颗星</button>'+
    '<a class="btn" href="'+BASE()+'xue/index.html">回墙</a>'+
    '<a class="btn" href="'+BASE()+'zi/'+encodeURIComponent(r[0])+'/index.html">看这个字</a></div></div></div>';
  // 进来看一下不算打过：显示这道字现在两条道各走没走、已经几色
  QZ=r[0];chamPaint(r[0]);}
function chamLSOK(){try{localStorage.setItem("__hoc_t","1");localStorage.removeItem("__hoc_t");return true}catch(e){return false}}
function chamPaint(z){
  z=z||QZ;if(!z)return;
  var ct=document.getElementById("chamt");if(!ct)return;
  if(!chamLSOK()){
    ct.innerHTML='<span style="color:#c0392b;font-weight:700">⚠ 这个浏览器不让存进度（本地存储被禁）</span>';
    return;}
  var cn=chamCnt(z), cs9=chamState(z);
  var tip='';
  if(cs9.p&&cs9.b){tip='<span style="color:#c0392b;font-weight:700">　✓ 已变色</span>';}
  else if(cs9.p||cs9.b){tip='<span style="color:#e8892b;font-weight:700">　再补'+(cs9.p?'笔画':'拼音')+'一遍就变色</span>';}
  else{tip='<span style="color:#999">　拼音一遍＋笔画一遍 = 一遍</span>';}
  ct.innerHTML='<i style="display:inline-block;width:10px;height:10px;border-radius:2px;'+
    'background:'+chamColor(cn)+';margin-right:6px;vertical-align:-1px"></i>'+
    '<b style="font-size:15px">'+z+'</b>　变色龙 '+(chamWord(cn)||'还没上色')+'　'+
    '<span style="color:'+(cs9.p?'#2b8f8a':'#bbb')+'">拼音'+(cs9.p?'✓':'·')+'</span> '+
    '<span style="color:'+(cs9.b?'#2b8f8a':'#bbb')+'">笔画'+(cs9.b?'✓':'·')+'</span>'+tip;
  if(z===QZ){var zi=document.querySelector('.typer .zi');if(zi)zi.style.color=chamColor(cn);}
}
var COMBO=0,COMBEST=0;
function comboPaint(){var e=document.getElementById("combo");if(e)e.textContent="连击 ×"+COMBO;}
function comboAdd(n){COMBO+=n;if(COMBO>COMBEST)COMBEST=COMBO;comboPaint();
  if(COMBO>=5&&COMBO%5===0)toast("连击 ×"+COMBO+" 稳！");}
function comboBreak(){if(COMBO>0){COMBO=0;comboPaint();}}
function starThis(z){var n=starAdd(z);paintNum();
  toast('「'+z+'」'+starStr(n)+'  '+n+'/5');}
function paintNum(){var el=document.getElementById("starnum");if(!el)return;
  var s=starsGet(),t=0;for(var k in s)t+=s[k];el.textContent=t+" 颗星";}
function quizNew(){initMap();
  var arr=window.DATA, pick=arr[Math.floor(Math.random()*arr.length)];
  document.getElementById("tout").innerHTML='<div class="demo-head" style="margin-top:26px">考一个：这个字怎么打？</div>'+
    '<div class="typer"><div class="zi">'+pick[0]+'</div><div class="info">'+
    '<div class="meta">敲它的鼎氏拼音，回车看对不对。</div>'+
    '<input id="qz" class="qzinput" placeholder="敲拼音…" onkeydown="if(event.key===\'Enter\')qzCheck(\''+pick[0]+'\')">'+
    '<div id="qres" class="meta" style="margin-top:12px"></div></div></div>';}
function qzCheck(z){initMap();var v=(document.getElementById("qz").value||"").trim().toLowerCase();
  var r=DMAP[z];var ok=(r[3]||"").toLowerCase()===v||(r[4]||"").toLowerCase()===v;
  if(ok){var n=starAdd(z);paintNum();
    document.getElementById("qres").innerHTML='<b style="color:var(--red)">对了 '+starStr(n)+'</b>';}
  else{document.getElementById("qres").innerHTML='再想想，正确答案是 <b>'+r[3]+'</b>';}}
/* ---- 猜一猜 ---- */
var CAI_R=null;
function caiNew(){initMap();
  var box=document.getElementById("caiBox");if(!box)return;
  var arr=window.DATA||[],L=LS();
  var lg=new URLSearchParams(location.search).get("lang")||(L&&L.getItem("hoc.lang"))||"zh";
  var K={zh:"中",en:"H",jp:"日"}[lg]||"中";
  var pool=arr.filter(function(x){var t=x[8]||"",py=x[3]||"";
    if(!py)return false;
    if(lg==="jp")return t.indexOf("日")>=0&&py.indexOf("/")>=0;
    if(t.indexOf(K)<0)return false;
    if(t.indexOf("日")>=0)return false;
    return py.indexOf("/")<0;});
  if(pool.length<30)pool=arr;
  arr=pool;
  if(!arr.length){box.innerHTML='<div class="empty">字库还没到。</div>';return;}
  var r=arr[Math.floor(Math.random()*arr.length)],right=r[3]||"";
  if(!right)return caiNew();
  var opts=[right],g=0;
  while(opts.length<4&&g++<300){var o=arr[Math.floor(Math.random()*arr.length)][3]||"";
    if(o&&opts.indexOf(o)<0)opts.push(o);}
  opts.sort(function(){return Math.random()-0.5});
  CAI_R=r;
  box.innerHTML='<div class="caizi">'+r[0]+'</div><div class="caibts">'+
    opts.map(function(o){return '<button class="btn" onclick="caiPick(this,\''+o+'\')">'+o+'</button>';}).join("")+
    '</div><div class="caihint" id="caihint" data-t="cai_hint">猜一个，不扣分。</div>';
  paintCaiStar();}
function caiPick(btn,o){
  var r=CAI_R;if(!r)return;
  var h=document.getElementById("caihint"),right=r[3];
  if(o===right){btn.className="btn ok";
    var n=starAdd(r[0]);
    h.innerHTML='对了！「'+r[0]+'」念 <b>'+right+'</b>　'+starStr(n);
    paintCaiStar();toast('「'+r[0]+'」'+n+'/5 颗星');}
  else{btn.className="btn bad";h.innerHTML='不是 '+o+'，再猜猜。';}}
function paintCaiStar(){var el=document.getElementById("caiStar");if(!el)return;
  var st=starsGet(),t=0;for(var k in st)t+=st[k];el.textContent="已经亮 "+t+" 颗";}

/* ---- 打一打：网页里的输入法（行内组字 + 候选条 + 可开关） ---- */
var BUF="",ICANDS=[],PYI2=null,IME_ON=true,COMP=null;
function langRows(){
  var lg="zh";
  try{lg=localStorage.getItem("hoc.lang")||"zh";}catch(e){}
  return window.DATA.filter(function(r){
    var t=r[8]||"";
    if(lg==="jp")return t.indexOf("日")>=0;
    return !(t.indexOf("日")>=0&&t.indexOf("中")<0&&t.indexOf("H")<0);
  });
}
function pyIdx(){if(PYI2)return PYI2;var m={};langRows().forEach(function(r){
  var p=(r[3]||"").trim().toLowerCase();
  if(!p)return;(m[p]=m[p]||[]).push(r);});PYI2=m;return m;}

/* ---- 词组（一词一码） ---- */
var WORDS={},WLOAD={};
function Ww(k,arr){WORDS[k]=arr;}
function wLoad(k,cb){
  if(WORDS[k]){cb();return;}
  if(WLOAD[k]){WLOAD[k].push(cb);return;}
  WLOAD[k]=[cb];
  var sc=document.createElement("script");
  sc.src=BASE()+"assets/words/"+k+".js";
  sc.onload=function(){var q=WLOAD[k]||[];WLOAD[k]=[];q.forEach(function(f){f()});};
  sc.onerror=function(){WORDS[k]=[];var q=WLOAD[k]||[];WLOAD[k]=[];q.forEach(function(f){f()});};
  document.head.appendChild(sc);
}
function wMatch(buf){
  var arr=WORDS[buf[0]]||[],ex=[],pre=[];
  for(var i=0;i<arr.length;i++){
    var w=arr[i];
    if(w[0]===buf||w[2]===buf){ex.push(w);if(ex.length>=40)break;}
    else if(buf.length>=4&&w[0].indexOf(buf)===0&&pre.length<40)pre.push(w);
  }
  return ex.concat(pre);
}

/* ---- 笔画模式打词：笔母码 → 词 ---- */
var BSW={},BSWL={};
function Wbw(k,o){BSW[k]=o;}
function wbsLoad(k,cb){
  if(BSW[k]){cb();return;}
  if(BSWL[k]){BSWL[k].push(cb);return;}
  if(BSWL[k]===false){cb();return;}
  BSWL[k]=[cb];
  var sc=document.createElement("script");
  sc.src=BASE()+"assets/bsw/"+k+".js";
  sc.onload=function(){var q=BSWL[k]||[];BSWL[k]=[];q.forEach(function(f){f()});};
  sc.onerror=function(){BSW[k]={};var q=BSWL[k]||[];BSWL[k]=false;q.forEach(function(f){f()});};
  document.head.appendChild(sc);
}
function wbsMatch(code){
  var o=BSW[code[0]]||{},ex=[],pre=[],k;
  for(k in o){
    if(k===code){ex=ex.concat(o[k]);}
    else if(k.indexOf(code)===0&&pre.length<120)pre.push([o[k],k]);
  }
  pre.sort(function(a,b){return a[1].length-b[1].length;});
  var out=ex.map(function(w){return [w,code];});
  pre.forEach(function(p){p[0].forEach(function(w){if(out.length<60)out.push([w,p[1]]);});});
  return out;
}

/* ---- 组字：在光标处插一个黄字，上屏时换成汉字 ---- */
function edEl(){return document.getElementById("ed");}
function caretInEd(){var e=edEl(),s=window.getSelection();
  return !!(e&&s&&s.rangeCount&&e.contains(s.anchorNode));}
function caretEnd(){var e=edEl();if(!e)return;e.focus();
  var r=document.createRange();r.selectNodeContents(e);r.collapse(false);
  var s=window.getSelection();s.removeAllRanges();s.addRange(r);}
function compOpen(){
  var e=edEl();e.focus();
  if(!caretInEd())caretEnd();
  var s=window.getSelection(),r=s.getRangeAt(0).cloneRange();r.collapse(false);
  var sp=document.createElement("span");sp.className="comp";sp.id="comp";
  r.insertNode(sp);
  var r2=document.createRange();r2.setStart(sp,0);r2.collapse(true);
  s.removeAllRanges();s.addRange(r2);
  COMP=sp;
}
function compClose(){
  if(COMP&&COMP.parentNode)COMP.parentNode.removeChild(COMP);
  COMP=null;var bar=document.getElementById("candbar");if(bar)bar.style.display="none";
}
function placeBar(){
  var bar=document.getElementById("candbar");if(!bar||!COMP)return;
  var rc=COMP.getBoundingClientRect(),e0=edEl();
  var cap=(e0&&e0.clientWidth)||560;
  bar.style.maxWidth=Math.min(Math.max(300,cap),window.innerWidth*0.92)+"px";
  bar.style.display="block";
  var bw=bar.offsetWidth,left=Math.max(8,rc.left+window.scrollX);
  if(left+bw>window.scrollX+window.innerWidth-8)left=Math.max(8,rc.right+window.scrollX-bw);
  bar.style.left=left+"px";
  bar.style.top=(rc.bottom+window.scrollY+8)+"px";
}
var ICAND_ALL=[],PG=0,PER=12;
function setCands(arr){
  arr=arr||[];
  // 正在学哪个字，候选第一位就放哪个字：打 ding 出来的第一个必是「丁」，不会点到同音的别的字
  if(window.QZ){
    for(var qi=0;qi<arr.length;qi++){
      if(arr[qi][1]===QZ){if(qi>0){var t=arr.splice(qi,1)[0];arr.unshift(t);}break;}
    }
  }
  ICAND_ALL=arr;PG=0;ICANDS=ICAND_ALL.slice(0,PER);paintCands();}
function setPage(d){var n=Math.max(1,Math.ceil(ICAND_ALL.length/PER));
  PG=(PG+d+n)%n;ICANDS=ICAND_ALL.slice(PG*PER,PG*PER+PER);paintCands();}
function paintCands(){
  var box=document.getElementById("cands");
  var n=Math.max(1,Math.ceil(ICAND_ALL.length/PER));
  var pg="";
  if(n>1)pg='<div class="pg"><button onmousedown="event.preventDefault()" onclick="setPage(-1)">‹</button><span>'+
    (PG+1)+' / '+n+'</span><button onmousedown="event.preventDefault()" onclick="setPage(1)">›</button></div>';
  box.innerHTML=ICANDS.map(function(x,i){
    return '<button class="cand2'+(x[0]==="词"?" wd":"")+'" onmousedown="event.preventDefault()" onclick="imePick('+i+')"><b>'+(i+1)+'</b><span>'+x[1]+'</span><i>'+pyShow(x[2])+'</i></button>';
  }).join("")+pg;
  placeBar();
}
function esc(s){return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
function isToneAt(t,i){var c=t.charAt(i);
  if(c==="v")return true;
  if(c==="x"||c==="q"){var n=t.charAt(i+1);return !(n&&"aeiou".indexOf(n)>=0);}
  return false;}
function markTone(s){s=String(s||"");var o="";
  for(var i=0;i<s.length;i++){var c=s.charAt(i),e=esc(c);
    o+=(/[xvq]/.test(c)&&isToneAt(s,i))?('<b class="tn">'+e+'</b>'):e;}
  return o;}
function pyShow(s){s=String(s||"");return /^[a-z]+$/i.test(s)?markTone(s):esc(s);}
function imeUpdate(){
  if(!BUF){compClose();ICAND_ALL=[];PG=0;ICANDS=[];return;}
  if(!COMP)compOpen();
  COMP.innerHTML=markTone(BUF);
  if(!caretInEd()){var s=window.getSelection();s.removeAllRanges();
    var r=document.createRange();r.selectNodeContents(COMP);r.collapse(false);s.addRange(r);}
  var idx=pyIdx(),hit=idx[BUF]||[],wh=[],waiting=false;
  if(BUF.length>=2){
    if(!WORDS[BUF[0]]){waiting=true;wLoad(BUF[0],function(){imeUpdate();});}
    else wh=wMatch(BUF);
  }
  var RK=window.CHR_RANK||{};
  hit=hit.slice().sort(function(x,y){return (RK[x[0]]||99)-(RK[y[0]]||99);});
  if(waiting&&!hit.length){ICAND_ALL=[];PG=0;ICANDS=[];paintCands();return;}
  var out=[];
  if(hit.length||wh.length){
    hit.forEach(function(r){if(out.length<40)out.push(["字",r[0],r[4]||r[3],0]);});
    wh.forEach(function(w){if(out.length<80)out.push(["词",w[1],w[0],w[3]]);});
  }else{
    var pre=[],seen={};
    for(var k in idx){if(k.indexOf(BUF)===0&&k!==BUF){pre=pre.concat(idx[k]);if(pre.length>=120)break;}}
    pre.forEach(function(r){if(!seen[r[0]]){seen[r[0]]=1;out.push(["字",r[0],r[4]||r[3],0]);}});
  }
  setCands(out);
}
var MODE="bs",BSI=null;
function bsIdx(){if(BSI)return BSI;var m={};langRows().forEach(function(r){
  var c=(r[2]||"").toUpperCase();
  if(c)(m[c]=m[c]||[]).push(r);});BSI=m;return m;}
function setMode(m){
  MODE=m;imeClear();
  document.getElementById("m_py").className=(m==="py"?"on":"");
  document.getElementById("m_bs").className=(m==="bs"?"on":"");
  document.getElementById("keysPy").style.display=(m==="py"?"grid":"none");
  document.getElementById("keysBs").style.display=(m==="bs"?"grid":"none");
  document.getElementById("swhint").innerHTML=(m==="py"
    ?'<b style="color:#c0392b;font-size:15px">现在用的是【拼音键盘】</b>　点下面的键最稳；用电脑键盘打字，先把电脑的中文输入法切成英文。候选多了按 - = 翻页'
    :'<b style="color:#c0392b;font-size:15px">现在用的是【笔画键盘】</b>　一笔一笔按：横、竖、撇、点、捺、折。按几笔就出几个字，连着按几笔也能出词。候选多了按 - = 翻页');
  if(IME_ON)edEl().focus();
}
function bsUpdate(){
  var idx=bsIdx(),RK=window.CHR_RANK||{},pre=[],ex=[],k,max=200;
  for(k in idx){
    if(k===BUF){ex=ex.concat(idx[k]);continue;}
    if(k.indexOf(BUF)===0&&pre.length<max)pre=pre.concat(idx[k]);
  }
  ex.sort(function(x,y){return (RK[x[0]]||99)-(RK[y[0]]||99);});
  pre.sort(function(x,y){return (x[2].length-y[2].length)||((RK[x[0]]||99)-(RK[y[0]]||99));});
  var out=ex.map(function(r){return ["字",r[0],r[1]+" 笔",0];})
          .concat(pre.map(function(r){return ["字",r[0],r[1]+" 笔",0];}));
  /* 纯笔母串：代表笔形（一丨丿丶乀㇕）排第一，打一笔就看见这一笔本身 */
  if(/^[HSPDNZ]+$/.test(BUF)){
    var BREP={H:"一",S:"丨",P:"丿",D:"丶",N:"乀",Z:"㇕"};
    var rep=BUF.split("").map(function(x){return BREP[x]||x;}).join("");
    out=out.filter(function(r){return r[1]!==rep;});
    out.unshift(["字",rep,rep.length+" 笔",0]);
  }
  if(out.length>40)out=out.slice(0,40);
  setCands(out);
  var sb=BUF;
  if(sb.length>=3){
    wbsLoad(sb[0],function(){
      if(BUF!==sb)return;
      var wl=wbsMatch(sb);
      if(!wl.length)return;
      setCands(out.concat(wl.map(function(x){return ["词",x[0],x[0].length+" 字"];})));
    });
  }
}
function imeKey(c){
  if(!IME_ON||!edEl())return;
  if(MODE==="bs")c=c.toUpperCase();
  BUF+=c;
  if(MODE==="bs"){
    if(!COMP)compOpen();
    COMP.textContent=BUF.split("").map(function(x){return ({H:"一",S:"丨",P:"丿",D:"丶",N:"㇏",Z:"㇕"})[x]||x;}).join("");
    if(!caretInEd()){var s2=window.getSelection();s2.removeAllRanges();
      var r2=document.createRange();r2.setStart(COMP.firstChild||COMP,1);r2.collapse(true);s2.addRange(r2);}
    bsUpdate();
  }
  else imeUpdate();
  /* 笔母录音：按 H/S/P/D/N/Z 就念出来（横/竖/撇/点/捺/折） */
  if(MODE==="bs"&&BIWAV[c]&&typeof playBi==="function")playBi(c);
}
function imeBack(){
  if(!BUF){compClose();return false;}
  BUF=BUF.slice(0,-1);
  if(!BUF){compClose();ICANDS=[];return true;}
  if(MODE==="bs"){
    COMP.textContent=BUF.split("").map(function(x){return ({H:"一",S:"丨",P:"丿",D:"丶",N:"㇏",Z:"㇕"})[x]||x;}).join("");
    bsUpdate();
  }else imeUpdate();
  return true;
}
function imeClear(){BUF="";ICANDS=[];compClose();}
function imeSpace(){if(BUF&&ICANDS.length){imePick(0);return true;}return false;}
function imePick(i){
  var it=ICANDS[i];if(!it||!COMP)return;
  var tx=document.createTextNode(it[1]);
  COMP.parentNode.insertBefore(tx,COMP.nextSibling);
  var s=window.getSelection(),r=document.createRange();
  r.setStartAfter(tx);r.collapse(true);
  s.removeAllRanges();s.addRange(r);
  COMP.parentNode.removeChild(COMP);COMP=null;BUF="";ICANDS=[];
  var bar=document.getElementById("candbar");if(bar)bar.style.display="none";
  comboAdd(it[1].length);
  // 变色龙：拼音打＝拼音道，笔画打＝笔画道；两样都打过这个字才升一色
  var cn=0;
  for(var q=0;q<it[1].length;q++){
    var ch1=it[1].charAt(q);
    if(/[\u4e00-\u9fff]/.test(ch1))cn=chamMark(ch1,MODE==="bs"?"b":"p");
  }
  if(it[1].length===1){
    if(typeof sayZi==="function")sayZi(it[1]);
    var n=starAdd(it[1]);paintNum();
    var cs8=chamState(it[1]);
    if(typeof chamPaint==="function"&&document.getElementById("chamt"))chamPaint(it[1]);
    toast("「"+it[1]+"」"+(cs8.p?"拼音✓":"拼音·")+" "+(cs8.b?"笔画✓":"笔画·")+"　"+
      (cs8.p&&cs8.b?("变色 · "+chamWord(chamCnt(it[1]))):"两样都打过才升一色")+" · 连击 ×"+COMBO);
  }
  else{toast("「"+it[1]+"」上屏了 · 连击 ×"+COMBO);}
}
function toggleIme(){
  IME_ON=!IME_ON;
  var b=document.getElementById("sw"),h=document.getElementById("swhint");
  b.textContent="汉字先生 · "+(IME_ON?"开":"关");
  b.className="sw"+(IME_ON?" on":"");
  h.textContent=IME_ON?"点下面的键最稳；用电脑键盘打字，先把电脑的中文输入法切成英文":"现在是你自己的输入法，汉字先生让开了";
  if(!IME_ON)imeClear();
  if(IME_ON){var e=edEl();if(e)e.focus();}
}
document.addEventListener("keydown",function(e){
  var e0=edEl();if(!e0||!IME_ON)return;
  if(!e0.contains(e.target))return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.isComposing||e.keyCode===229)return;
  if(MODE==="bs"){
    if(/^[hsdpnzHSDPNZ]$/.test(e.key)){imeKey(e.key.toUpperCase());e.preventDefault();return;}
  }else if(/^[a-zA-Z]$/.test(e.key)){imeKey(e.key.toLowerCase());e.preventDefault();return;}
  if(e.key===" "){if(imeSpace())e.preventDefault();return;}
  if(e.key==="-"&&BUF&&ICAND_ALL.length>PER){setPage(-1);e.preventDefault();return;}
  if(e.key==="="&&BUF&&ICAND_ALL.length>PER){setPage(1);e.preventDefault();return;}
  if(PUNC[e.key]){imePunc(PUNC[e.key]);e.preventDefault();return;}
  if(e.key==="Backspace"){if(imeBack())e.preventDefault();return;}
  if(e.key==="Escape"){if(BUF){imeClear();e.preventDefault();}return;}
  if(/^[1-9]$/.test(e.key)&&BUF&&ICANDS.length){imePick(parseInt(e.key,10)-1);e.preventDefault();}
});

var PUNC={",":"，",".":"。","?":"？","!":"！",";":"；",":":"：","\'":"’","\"":"”"};
function insertAt(txt){
  var e0=edEl();if(!e0)return;
  var sel=window.getSelection(),node,rng;
  if(sel&&sel.rangeCount&&e0.contains(sel.anchorNode)){
    rng=sel.getRangeAt(0);rng.deleteContents();
    node=document.createTextNode(txt);rng.insertNode(node);
    rng.setStartAfter(node);rng.collapse(true);
    sel.removeAllRanges();sel.addRange(rng);
  }else{
    if(COMP){compClose();}
    node=document.createTextNode(txt);e0.appendChild(node);
    rng=document.createRange();rng.setStartAfter(node);rng.collapse(true);
    sel.removeAllRanges();sel.addRange(rng);
  }
}
function imePunc(c){
  if(!IME_ON)return false;
  if(BUF){var first=ICANDS[0];if(first)imePick(0);else imeClear();}
  insertAt(c);return true;
}
function starReset(){var L=LS();if(L)try{L.removeItem("hoc.stars")}catch(e){}paintNum();paintStars();COMBO=0;comboPaint();toast("星星清空了");}

/* ---- 开通码 ---- */
var AL="23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
function codeCheck(body){var h=7;for(var i=0;i<body.length;i++)h=(h*31+body.charCodeAt(i))%1024;
  return AL[h>>5]+AL[h&31];}
function parseCode(raw){
  var c=(raw||"").toUpperCase().replace(/[^A-Z0-9]/g,"");
  if(c.indexOf("HOC")!==0)return null;
  var rest=c.slice(3);
  var lv=null;
  if(rest.indexOf("ALL")===0){lv="ALL";rest=rest.slice(3);}
  else{lv=rest[0];rest=rest.slice(1);}
  if("ABCDEFGHI".indexOf(lv)<0&&lv!=="ALL")return null;
  if(rest.length!==6)return null;
  var body="HOC-"+lv+"-"+rest.slice(0,4), cc=rest.slice(4);
  if(codeCheck(body)!==cc)return null;
  return lv;}
function unlocks(){var L=LS();if(!L)return {};try{return JSON.parse(L.getItem("hoc.unlock")||"{}")}catch(e){return {}}}
function saveUnlocks(o){var L=LS();if(!L)return;try{L.setItem("hoc.unlock",JSON.stringify(o))}catch(e){}}
function isOpen(lv){if(!lv||lv==="A")return true;var u=unlocks();if(u.ALL)return true;if(lv==="PAY")return false;return !!u[lv];}
function applyGate(){
  document.querySelectorAll(".gated").forEach(function(g){
    var lv=g.dataset.lv;if(!lv)return;
    if(isOpen(lv))g.classList.remove("locked");
    else g.classList.add("locked");
  });}
function redeem(){
  var el=document.getElementById("code"),m=document.getElementById("cmsg"),st=document.getElementById("cstate");
  var lv=parseCode(el.value);
  if(!lv){m.textContent="这个码不对，核对一下再填。";m.style.color="var(--red)";return;}
  var u=unlocks();
  if(lv==="ALL"){u.ALL=1;}else{u[lv]=1;}
  saveUnlocks(u);
  m.textContent="开通成功："+(lv==="ALL"?"全九级":("Level "+lv))+" 已解锁，这一台机器永久有效。";
  m.style.color="var(--ink2)";
  applyGate();paintUnlock();
}
/* ---- 我的 ---- */
function mePaint(){
  var lg="zh";try{lg=localStorage.getItem("hoc.lang")||"zh";}catch(e){}
  var T={zh:{none:"还没开通（A 级本来就免费）",lv:"第 %s 级",all:"九步全开",star:"%s 颗",zi:"%s 个",sep:" · "},
         en:{none:"Not yet — level A is free",lv:"Level %s",all:"Everything open",star:"%s ★",zi:"%s",sep:", "},
         jp:{none:"未開通（A 級は無料）",lv:"第 %s 級",all:"全部開通",star:"%s 個",zi:"%s 字",sep:"・"}}[lg]
      ||{none:"还没开通（A 级本来就免费）",lv:"第 %s 级",all:"九步全开",star:"%s 颗",zi:"%s 个",sep:" · "};
  var u=unlocks(),ks=[];
  for(var k in u)ks.push(k==="ALL"?T.all:T.lv.replace("%s",k));
  var lv=document.getElementById("melv");
  if(lv)lv.textContent=ks.length?ks.join(T.sep):T.none;
  var s=starsGet(),tot=0,n=0;
  for(var z in s){tot+=s[z];n++;}
  var es=document.getElementById("mestar");if(es)es.textContent=T.star.replace("%s",tot);
  var ez=document.getElementById("mezi");if(ez)ez.textContent=T.zi.replace("%s",n);
}
function meMsg(ok,lv){
  var lg="zh";try{lg=localStorage.getItem("hoc.lang")||"zh";}catch(e){}
  if(!ok)return {zh:"这个码不对，核对一下再填。",en:"That code is not valid — check it and try again.",jp:"コードが合いません。確認して、もう一度入れてください。"}[lg]||"这个码不对，核对一下再填。";
  var L=lv==="ALL"?({zh:"全九级",en:"all nine levels",jp:"全九級"}[lg]||"全九级"):({zh:"第 "+lv+" 级",en:"Level "+lv,jp:"第 "+lv+" 級"}[lg]||("第 "+lv+" 级"));
  return {zh:"开通成功："+L+"，这台电脑永久有效。",en:"Done — "+L+" unlocked on this computer for good.",jp:"開通しました："+L+"、このパソコンでずっと使えます。"}[lg]||("开通成功："+L+"，这台电脑永久有效。");
}
function meRedeem(){
  var el=document.getElementById("mecode"),m=document.getElementById("mecmsg");
  var lv=parseCode(el.value);
  if(!lv){m.textContent=meMsg(false);m.style.color="var(--red)";return;}
  var u=unlocks();
  if(lv==="ALL"){u.ALL=1;}else{u[lv]=1;}
  saveUnlocks(u);
  m.textContent=meMsg(true,lv);
  m.style.color="var(--ink2)";
  mePaint();applyGate();
}
function paintUnlock(){
  var el=document.getElementById("cstate");if(!el)return;
  var u=unlocks(),ks=[];for(var k in u)ks.push(k==="ALL"?"九步全开":("第 "+k+" 步"));
  el.textContent=ks.length?("当前已开通："+ks.join(" · ")):"当前还没开通任何级别。";
}

document.addEventListener("DOMContentLoaded",function(){
  initMap();paintStars();paintNum();applyGate();paintUnlock();mePaint();
  if(document.getElementById("rl"))chaInit();
  if(document.getElementById("cz")){var q=new URLSearchParams(location.search);
    if(q.get("z")){var el=document.getElementById("cz");el.value=q.get("z");chaiInput(el.value);}}
  if(document.getElementById("tp")||document.getElementById("tout")){var q2=new URLSearchParams(location.search);
    if(q2.get("z")){initMap();var r=DMAP[q2.get("z")];if(r){showOne(r);setMode("bs");
      var tt=document.getElementById("tout");if(tt)setTimeout(function(){tt.scrollIntoView({block:"center",behavior:"smooth"})},260);}}}
  if(document.getElementById("caiBox"))caiNew();
  if(document.getElementById("ed")){var e=document.getElementById("ed");
    e.addEventListener("click",function(){if(BUF&&COMP)placeBar();});
    window.addEventListener("scroll",function(){if(BUF)placeBar();},true);}
});
var I18N = {"nav_cai": {"en": "Guess", "jp": "当てる"}, "nav_cha": {"en": "Look up", "jp": "検索"}, "nav_chai": {"en": "Break down", "jp": "分解"}, "nav_dic": {"en": "Dictionary", "jp": "辞書"}, "nav_da": {"en": "Type", "jp": "タイピング"}, "nav_ji": {"en": "Chameleon", "jp": "カメレオン"}, "nav_xue": {"en": "Literacy card", "jp": "識字カード"}, "nav_home": {"en": "Home", "jp": "ホーム"}, "nav_vip": {"en": "Pricing", "jp": "購入"}, "nav_me": {"en": "Me", "jp": "私"}, "me_e": {"en": "ME", "jp": "私"}, "me_h": {"en": "Mine", "jp": "私の"}, "me_p": {"en": "No sign-up needed. Your stars and what you have unlocked stay on this computer for now.", "jp": "登録はいりません。星と開通した級は、今はこのパソコンに残ります。"}, "me_lv": {"en": "Unlocked", "jp": "開通"}, "me_star": {"en": "My stars", "jp": "星"}, "me_zi": {"en": "Characters learned", "jp": "覚えた字"}, "me_code_h": {"en": "Enter a code", "jp": "開通コードを入れる"}, "me_code_btn": {"en": "Apply", "jp": "入れる"}, "me_code_d": {"en": "Buy in Pricing, and the code arrives by email and WeChat. One code, one computer, yours for good.", "jp": "購入で買うと、コードがメールと WeChat に届きます。ひとつのコード、ひとつのパソコン、ずっと使えます。"}, "me_login_h": {"en": "Sign in", "jp": "ログイン"}, "me_login_d": {"en": "Sign-in is not open yet — the site has no server yet. Once hosting is approved, sign in with phone or email and your levels follow you across computers.", "jp": "ログインはまだです。サイトにまだサーバーがありません。開通したら、電話番号かメールで入れます。"}, "f_brand": {"en": "Hand of Chinese · Learning characters online", "jp": "漢字先生・オンライン識字"}, "f_slogan": {"en": "One character, one code. One code, one sound.<br>No association guessing, no padded candidates.", "jp": "一字に一コード、一コードに一音。<br>連想しない、候補を水増ししない。"}, "f_l0": {"en": "Guess", "jp": "当てる"}, "f_l1": {"en": "Look up", "jp": "検索"}, "f_l2": {"en": "Break down", "jp": "分解"}, "f_l3": {"en": "Dictionary", "jp": "辞書"}, "f_l4": {"en": "Type", "jp": "タイピング"}, "f_l5": {"en": "Chameleon", "jp": "カメレオン"}, "f_l6": {"en": "Dictionary", "jp": "辞書"}, "f_l7": {"en": "Literacy card", "jp": "識字カード"}, "f_tools": {"en": "Tools", "jp": "ツール"}, "f_more": {"en": "More", "jp": "つづき"}, "hero_kicker": {"en": "HAND OF CHINESE · WEB EDITION", "jp": "HAND OF CHINESE · ウェブ版"}, "hero_h1": {"en": "The same Hand of Chinese,<br>open the page and <em>play</em>", "jp": "同じ漢字先生、<br>ブラウザですぐ<em>遊べる</em>"}, "hero_lede": {"en": "Take a character apart: break it down, look it up, type it back. Play a little and it sticks — nothing to install.", "jp": "漢字は分解して覚える。分解する、調べる、打つ。少し遊べば身につく。インストール不要。"}, "hero_ph": {"en": "Character, pinyin, stroke code or word", "jp": "漢字・拼音・筆母コード・語"}, "hero_btn": {"en": "Go", "jp": "検索"}, "hero_try": {"en": "Try", "jp": "試す"}, "cardzi_py": {"en": "Dingshi pinyin", "jp": "鼎氏拼音"}, "cardzi_code": {"en": "Stroke code", "jp": "筆母コード"}, "sec_tr_e": {"en": "ONE ROAD", "jp": "ひとつの道"}, "sec_tr_h": {"en": "Nine steps, one at a time", "jp": "九つの歩み、一歩ずつ"}, "sec_tr_p": {"en": "The number is how many characters sit on that step. Open one and they are all there.", "jp": "数字はその段の字数。ひらけば全部の字が並びます。"}, "sec_bm_e": {"en": "SIX STROKE UNITS", "jp": "六つの筆母"}, "sec_bm_h": {"en": "Six stroke units spell every Chinese character", "jp": "六つの筆母で、すべての漢字を綴る"}, "sec_bm_r": {"en": "Rule of thumb: dot and press stay apart · 撇 and 捺 come in pairs · 竖钩 counts as 竖 · 提 counts as 横", "jp": "口诀：点と捺は分ける・撇と捺は対で・縦鉤は縦・提は横"}, "sec_tool_e": {"en": "FIVE WAYS TO PLAY", "jp": "五つの遊び方"}, "sec_tool_h": {"en": "Break down, look up, type, guess, read", "jp": "分解する・調べる・打つ・当てる・読む"}, "tool_cha": {"en": "Look up", "jp": "検索"}, "tool_cha_d": {"en": "Reverse search by character, pinyin or stroke code", "jp": "字・拼音・筆母コードで逆引き"}, "tool_chai": {"en": "Break down", "jp": "分解"}, "tool_chai_d": {"en": "Split a character into stroke units and see the order", "jp": "一字を筆母に分けて筆順を見る"}, "tool_dic": {"en": "Word Code Index", "jp": "語コード表"}, "tool_dic_d": {"en": "Hand of Chinese Word Code Index — 169,000 entries", "jp": "漢字先生・語コード表 169,000 項目"}, "tool_da": {"en": "Type", "jp": "タイピング"}, "trn_hsk": {"en": "Just starting Chinese", "jp": "中国語を始めたばかり"}, "trd_hsk": {"en": "From the most common characters upward, one step at a time — no need to memorise a dictionary.", "jp": "よく使う字から一歩ずつ。辞書を丸暗記しなくていい。"}, "trn_cn": {"en": "The Chinese way", "jp": "中国のみち"}, "trd_cn": {"en": "Follow the textbooks, one volume at a time. Reading and writing counted apart.", "jp": "教科書を一冊ずつ。読む字と書く字は別に数える。"}, "trn_jp": {"en": "Japanese friends", "jp": "日本の友だち"}, "trd_jp": {"en": "The characters Japanese children meet growing up — reading and writing counted apart.", "jp": "日本の子が育つ中で出会う漢字。読みと書きは別に数える。"}, "trn_ko": {"en": "Korean friends", "jp": "韓国の友だち"}, "trd_ko": {"en": "Three years of middle school, three of high school — three hundred a year, 1,800 in all.", "jp": "中学三年、高校三年、年に三百字、合わせて千八百字。"}, "trn_tw": {"en": "Taiwan friends", "jp": "台湾の友だち"}, "trd_tw": {"en": "Taiwan's common characters, step by step.", "jp": "台湾の常用字を一歩ずつ。"}, "trn_sg": {"en": "Singapore friends", "jp": "シンガポールの友だち"}, "trd_sg": {"en": "Six years of primary school, the character count climbing a bit each year.", "jp": "小学校六年で、覚える字が少しずつ増えていく。"}, "trn_hk": {"en": "Hong Kong friends", "jp": "香港の友だち"}, "trd_hk": {"en": "Primary 1 to 6 in Hong Kong, one step at a time, written in traditional characters.", "jp": "香港の小学一年から六年まで、一段ずつ上がる。字は繁体字。"}, "trn_mo": {"en": "Macao friends", "jp": "マカオの友だち"}, "trd_mo": {"en": "Six years of primary school in Macao, three thousand common characters, written in traditional characters.", "jp": "マカオの小学六年で、常用漢字三千字。字は繁体字。"}, "trn_my": {"en": "Malaysian friends", "jp": "マレーシアの友だち"}, "trd_my": {"en": "Chinese primary schools in Malaysia, year one to six, following the textbooks.", "jp": "マレーシアの華文小学校、一年から六年まで、教科書どおりに。"}, "ji_e": {"en": "CHAMELEON", "jp": "カメレオン"}, "ji_h": {"en": "Nine roads, one step at a time", "jp": "九つの道、一歩ずつ"}, "ji_p": {"en": "Open any level to see every character in it.", "jp": "級をひらくと、その級の字がすべて並びます。"}, "tool_cai": {"en": "Guess", "jp": "当てる"}, "tool_cai_d": {"en": "See a character, guess how it sounds", "jp": "字を見て音を当てる"}, "cai_e": {"en": "GUESS", "jp": "当てる"}, "cai_h": {"en": "Look at this character — how is it read?", "jp": "この字、何と読む？"}, "cai_p": {"en": "Right answer lights a star. Wrong costs nothing.", "jp": "当たれば星がひとつ。外しても減りません。"}, "cai_hint": {"en": "Pick one — no penalty.", "jp": "ひとつ選んで。外しても減りません。"}, "cai_new": {"en": "Another one", "jp": "もう一問"}, "tool_da_d": {"en": "Type pinyin, get the character, earn stars", "jp": "拼音を打って字を出し、星をもらう"}, "tb_cn": {"en": "Chinese", "jp": "中国語"}, "tb_jp": {"en": "Japanese", "jp": "日本語"}, "zi_code": {"en": "Stroke code", "jp": "筆母コード"}, "zi_py": {"en": "Dingshi pinyin", "jp": "鼎氏拼音"}, "zi_std": {"en": "Standard pinyin", "jp": "標準拼音"}, "zi_strokes": {"en": "Strokes", "jp": "画数"}, "zi_units": {"en": "Stroke units", "jp": "筆母数"}, "zi_tracks": {"en": "Tracks", "jp": "コース"}, "zi_bd": {"en": "Stroke units", "jp": "筆母の分解"}, "zi_bd_hint": {"en": "Tap a unit to see its place.", "jp": "ひとつ押すと順番が見えます。"}, "zi_play": {"en": "Play one by one", "jp": "一画ずつ再生"}, "zi_type": {"en": "Type this character", "jp": "この字を打つ"}, "zi_def": {"en": "Meaning", "jp": "意味"}, "zi_words": {"en": "Common words", "jp": "よく使う語"}, "zi_in": {"en": "Which tracks", "jp": "どのコース"}, "zi_tgrid": {"en": "Which step on each road", "jp": "それぞれ何歩目"}, "zi_goto": {"en": "See this level", "jp": "この級を見る"}, "zi_samecode": {"en": "Same stroke code", "jp": "同じ筆母コード"}, "zi_samecode_d": {"en": "written exactly the same way.", "jp": "書き方がまったく同じ字。"}, "zi_samepy": {"en": "Same sound", "jp": "同じ音"}, "zi_samepy_d": {"en": "same pronunciation.", "jp": "読みが同じ字。"}, "zi_only": {"en": "Only this one", "jp": "これだけ"}, "zi_star": {"en": "My stars", "jp": "わたしの星"}, "zi_star_d": {"en": "Type it right in Type and a star lights up.", "jp": "「タイピング」で正しく打つと星がひとつ。"}, "zi_bm_h": {"en": "horizontal", "jp": "横"}, "zi_bm_s": {"en": "vertical", "jp": "縦"}, "zi_bm_p": {"en": "left-falling", "jp": "左はらい"}, "zi_bm_d": {"en": "dot", "jp": "点"}, "zi_bm_n": {"en": "right-falling", "jp": "右はらい"}, "zi_bm_z": {"en": "turn", "jp": "折れ"}};
var LK = "hoc.lang";
function langGet(){try{return localStorage.getItem(LK)||"zh"}catch(e){return "zh"}}
function setLang(l){try{localStorage.setItem(LK,l)}catch(e){}applyLang(l);
  if(document.getElementById("caiBox")&&window.caiNew)caiNew();}
function applyLang(l){
  document.documentElement.setAttribute("lang", l==="zh"?"zh-CN":(l==="jp"?"ja":"en"));
  var ns=document.querySelectorAll("[data-t]");
  for(var i=0;i<ns.length;i++){var el=ns[i];
    if(!el.hasAttribute("data-zh"))el.setAttribute("data-zh",el.innerHTML);
    var o=I18N[el.getAttribute("data-t")], z=el.getAttribute("data-zh");
    el.innerHTML=(l!=="zh"&&o&&o[l])?o[l]:z;}
  var ps=document.querySelectorAll("[data-tp]");
  for(var j=0;j<ps.length;j++){var pe=ps[j];
    if(!pe.hasAttribute("data-zhp"))pe.setAttribute("data-zhp",pe.getAttribute("placeholder")||"");
    var po=I18N[pe.getAttribute("data-tp")], pz=pe.getAttribute("data-zhp");
    pe.setAttribute("placeholder",(l!=="zh"&&po&&po[l])?po[l]:pz);}
  var TRACK_OF={zh:"cn",en:"hsk",jp:"jp"}, want=TRACK_OF[l]||"cn";
  var allT=(location.pathname.indexOf("/ji/")>=0);
  var ts=document.querySelectorAll("[data-track]");
  for(var t=0;t<ts.length;t++){ts[t].style.display=(allT||ts[t].getAttribute("data-track")===want)?"":"none";}
  var ls=document.querySelectorAll(".langsw a");
  for(var k=0;k<ls.length;k++){ls[k].className=(ls[k].getAttribute("data-l")===l)?"on":"";}
  var ds=document.querySelectorAll("[data-l]:not(.def)");
  for(var m=0;m<ds.length;m++){
    if(ds[m].closest(".langsw"))continue;
    ds[m].style.display=(ds[m].getAttribute("data-l")===l)?"":"none";}
  var df=document.querySelectorAll(".def[data-l]"),hit=0;
  for(var n=0;n<df.length;n++){
    var ok2=(df[n].getAttribute("data-l")===l);
    df[n].style.display=ok2?"":"none";if(ok2)hit++;}
  if(!hit){for(var q=0;q<df.length;q++)if(df[q].getAttribute("data-l")==="zh")df[q].style.display="";}
  if(document.getElementById("melv")&&typeof mePaint==="function")mePaint();
}
document.addEventListener("DOMContentLoaded",function(){
  var qp=new URLSearchParams(location.search).get("lang");
  if(qp==="en"||qp==="jp"||qp==="zh"){try{localStorage.setItem(LK,qp)}catch(e){}applyLang(qp);return;}
  applyLang(langGet());});
