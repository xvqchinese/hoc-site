
/* 汉字先生 · 字卡分享（字页用：按钮带 data-z / data-py / data-code / data-def / data-word） */
(function(){
window.hocShareZi=function(el){
  if(typeof el==="string"){var ch=el;el={dataset:{z:ch}};}
  var d=el.dataset||{};
  var ch=d.z||"",py=d.py||"",code=d.code||"",mean=d.def||"",word=d.word||"";
  var c=document.createElement("canvas");c.width=1080;c.height=1350;
  var g=c.getContext("2d");
  g.fillStyle="#fff";g.fillRect(0,0,1080,1350);
  g.fillStyle="#b3261e";g.fillRect(0,0,1080,14);
  g.textAlign="center";
  g.fillStyle="#111";g.font="360px KaiTi, STKaiti, serif";
  g.fillText(ch,540,560);
  g.strokeStyle="#e8e8e8";g.lineWidth=2;g.beginPath();g.moveTo(540,636);g.lineTo(540,742);g.stroke();
  g.fillStyle="#b3261e";g.font="48px Georgia,serif";
  g.fillText(py,270,700);
  g.fillStyle="#333";g.font="26px ui-monospace,Menlo,monospace";
  g.fillText(code,810,700);
  g.fillStyle="#aaa";g.font="22px sans-serif";
  g.fillText("鼎氏拼音",270,742);g.fillText("笔母码",810,742);
  if(mean){g.font="34px sans-serif";g.fillStyle="#333";
    g.fillText(mean.length>22?mean.slice(0,22)+"\u2026":mean,540,830);}
  if(word&&!mean){g.font="30px sans-serif";g.fillStyle="#888";g.fillText(word,540,890);}
  g.fillStyle="#b3261e";g.font="bold 34px sans-serif";
  g.fillText("汉字先生 Hand of Chinese",540,1180);
  g.fillStyle="#aaa";g.font="26px sans-serif";
  g.fillText("一个字一个码，一个码一个音 \u00b7 handofchinese.com",540,1235);
  var old=document.getElementById("sharebox");if(old)old.remove();
  var box=document.createElement("div");box.id="sharebox";
  box.style.cssText="position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:999;display:flex;align-items:center;justify-content:center";
  document.body.appendChild(box);
  var inner=document.createElement("div");
  inner.style.cssText="background:#fff;border-radius:16px;padding:14px;text-align:center;max-width:92vw;max-height:92vh;overflow:auto";
  c.style.cssText="max-width:min(360px,80vw);height:auto;border-radius:10px;box-shadow:0 4px 18px rgba(0,0,0,.12)";
  inner.appendChild(c);
  var bar=document.createElement("div");
  bar.style.cssText="display:flex;gap:10px;justify-content:center;margin-top:12px";
  var a=document.createElement("a");a.href=c.toDataURL("image/png");
  a.download="汉字先生-"+ch+".png";a.textContent="保存图片";
  a.style.cssText="background:#b3261e;color:#fff;border-radius:9px;padding:9px 18px;font-size:14px";
  var b=document.createElement("button");b.textContent="关掉";
  b.style.cssText="background:#f1f1f1;border:0;border-radius:9px;padding:9px 18px;font-size:14px;cursor:pointer";
  b.onclick=function(){box.remove();};
  bar.appendChild(a);bar.appendChild(b);inner.appendChild(bar);
  var tip=document.createElement("div");tip.textContent="手机上长按图片也能存。";
  tip.style.cssText="color:#999;font-size:12px;margin-top:8px";
  inner.appendChild(tip);
  box.appendChild(inner);
};
})();
