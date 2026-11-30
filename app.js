(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
const store={get(k,d){try{const v=localStorage.getItem("ns_"+k);return v==null?d:JSON.parse(v)}catch(e){return d}},
  set(k,v){try{localStorage.setItem("ns_"+k,JSON.stringify(v))}catch(e){}}};
const esc=s=>String(s).replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
function toast(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove("on"),2500)}

/* ---------- Window manager ---------- */
const wins=new Set();let z=10,off=0;
function openWindow(app,title,icon,body,o={}){
  const w=el("div","win");w.style.cssText=`left:${80+off}px;top:${40+off}px;width:${o.w||420}px;height:${o.h||300}px`;
  off=(off+28)%140;
  const bar=el("div","tbar",`<span>${icon}</span><span class="t">${esc(title)}</span>`);
  const bm=el("button",0,"–"),bx=el("button",0,"□"),bc=el("button",0,"×");
  bm.title="Minimize";bx.title="Maximize";bc.title="Close";bar.append(bm,bx,bc);
  const b=el("div","body");b.append(body);const rz=el("div","rz");w.append(bar,b,rz);
  $("#windows").append(w);
  const tb=el("button",0,icon+" "+esc(title));$("#tasks").append(tb);
  const win={w,tb,dirty:false};wins.add(win);window.NS&&NS.award&&wins.size>=5&&NS.award("multi");
  const focus=()=>{w.style.zIndex=++z;w.classList.remove("min");wins.forEach(x=>x.tb.classList.toggle("act",x===win))};
  w.addEventListener("pointerdown",focus);focus();
  tb.onclick=()=>{if(w.classList.contains("min")||!tb.classList.contains("act"))focus();else{w.classList.add("min");tb.classList.remove("act")}};
  bm.onclick=()=>{w.classList.add("min");tb.classList.remove("act")};
  bx.onclick=()=>w.classList.toggle("max");
  bar.ondblclick=e=>{if(e.target===bar||e.target.className==="t")w.classList.toggle("max")};
  bc.onclick=()=>{if(win.dirty&&!confirm("Close without saving?"))return;w.remove();tb.remove();wins.delete(win)};
  drag(bar,e=>{const r=w.getBoundingClientRect();return{x:r.left,y:r.top}},(s,dx,dy)=>{if(w.classList.contains("max"))return;
    w.style.left=Math.max(0,s.x+dx)+"px";w.style.top=Math.max(0,s.y+dy)+"px"},e=>e.target.tagName!=="BUTTON");
  drag(rz,e=>({x:w.offsetWidth,y:w.offsetHeight}),(s,dx,dy)=>{w.style.width=Math.max(240,s.x+dx)+"px";w.style.height=Math.max(140,s.y+dy)+"px"});
  return win;
}
function drag(h,start,move,ok){
  h.addEventListener("pointerdown",e=>{if(ok&&!ok(e))return;const s=start(e),x0=e.clientX,y0=e.clientY;h.setPointerCapture(e.pointerId);
    const m=ev=>move(s,ev.clientX-x0,ev.clientY-y0);
    const u=()=>{h.removeEventListener("pointermove",m);h.removeEventListener("pointerup",u)};
    h.addEventListener("pointermove",m);h.addEventListener("pointerup",u)})
}

/* ---------- Apps ---------- */
const apps={
 terminal:{name:"Terminal",icon:"⌨",open:openTerminal},
 editor:{name:"Text Editor",icon:"📝",open:openEditor},
 calc:{name:"Calculator",icon:"🧮",open:openCalc},
 settings:{name:"Settings",icon:"⚙",open:openSettings}
};
function launch(id){const a=apps[id];if(a)a.open()}

function openTerminal(){
  const t=el("div","term"),out=el("div"),row=el("div",0,"neon@shell:~$ "),inp=el("input");
  inp.setAttribute("aria-label","command");row.append(inp);t.append(out,row);
  const print=s=>{out.append(document.createTextNode(s+"\n"));t.scrollTop=t.scrollHeight};
  print("NeonShell terminal. Type 'help'.");
  const hist=[];let hi=0;
  const cmds={
   help:()=>"Commands: help, ls, open <app>, theme <purple|cyber|matrix>, date, version, whoami, echo, clear, matrix",
   ls:()=>Object.keys(apps).join("  "),
   open:a=>apps[a[0]]?(launch(a[0]),"Opening "+a[0]):"No such app. Try 'ls'.",
   theme:a=>["purple","cyber","matrix"].includes(a[0])?(setTheme(a[0]),"Theme: "+a[0]):"Usage: theme purple|cyber|matrix",
   date:()=>new Date().toString(),version:()=>"NeonShell build "+NS_BUILD,whoami:()=>"guest",
   echo:a=>a.join(" "),clear:()=>{out.textContent="";return ""},
   matrix:()=>{matrix();window.NS&&NS.award&&NS.award("matrix");return "Wake up..."},
   sudo:()=>{window.NS&&NS.award&&NS.award("sudo");return "Nice try. Permission denied."},
   hack:()=>"Access granted. (Just kidding.)"
  };
  inp.addEventListener("keydown",e=>{
    if(e.key==="Enter"){const v=inp.value.trim();inp.value="";print("neon@shell:~$ "+v);if(!v)return;hist.push(v);hi=hist.length;
      const [c,...a]=v.split(/\s+/);const f=cmds[c.toLowerCase()];const r=f?f(a):"Unknown command: "+c;if(r)print(r)}
    else if(e.key==="ArrowUp"&&hi>0)inp.value=hist[--hi];
    else if(e.key==="ArrowDown"){hi=Math.min(hist.length,hi+1);inp.value=hist[hi]||""}
  });
  t.onclick=()=>inp.focus();
  openWindow("terminal","Terminal","⌨",t,{w:480,h:320});setTimeout(()=>inp.focus(),50);
}

function openEditor(){
  const box=el("div"),ta=el("textarea"),bar=el("div","pad");bar.style.cssText="grid-auto-flow:column;padding:6px";
  ta.style.cssText="flex:1;resize:none;width:100%;border:0";ta.setAttribute("aria-label","text");
  const nb=el("button",0,"New"),ob=el("button",0,"Open"),sb=el("button",0,"Save"),name=el("input");name.value="note.txt";name.style.width="140px";
  const fi=el("input");fi.type="file";fi.accept=".txt,.md,.js,.html,.css,.json,text/*";fi.hidden=true;
  bar.append(nb,ob,sb,name);box.style.cssText="display:flex;flex-direction:column;height:100%";box.append(bar,ta,fi);
  const win=openWindow("editor","Text Editor","📝",box,{w:480,h:340});
  ta.oninput=()=>win.dirty=true;
  nb.onclick=()=>{if(!win.dirty||confirm("Discard changes?")){ta.value="";win.dirty=false}};
  ob.onclick=()=>fi.click();
  fi.onchange=()=>{const f=fi.files[0];if(!f)return;f.text().then(t=>{ta.value=t;name.value=f.name;win.dirty=false})};
  sb.onclick=()=>{const a=el("a");a.href=URL.createObjectURL(new Blob([ta.value],{type:"text/plain"}));a.download=name.value||"note.txt";a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),1000);win.dirty=false;toast("Saved to your downloads")};
  box.addEventListener("dragover",e=>e.preventDefault());
  box.addEventListener("drop",e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)f.text().then(t=>{ta.value=t;name.value=f.name;win.dirty=false})});
}

function openCalc(){
  const c=el("div","calc"),d=el("input");d.readOnly=true;d.value="0";c.append(d);
  let cur="";
  "C ⌫ % ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 . ( ) =".split(" ").forEach(k=>{
    const b=el("button",0,k);b.onclick=()=>press(k);c.append(b)});
  function press(k){
    if(k==="C")cur="";else if(k==="⌫")cur=cur.slice(0,-1);
    else if(k==="="){try{
        const ex=cur.replace(/÷/g,"/").replace(/×/g,"*").replace(/−/g,"-").replace(/%/g,"/100");
        if(!/^[0-9+\-*/().\s]*$/.test(ex))throw 0;
        const r=Function('"use strict";return ('+ex+')')();cur=isFinite(r)?String(+r.toFixed(10)):"";if(!cur)toast("Cannot divide by zero")}catch(e){toast("Invalid expression");cur=""}}
    else cur+=k;
    d.value=cur||"0"}
  openWindow("calc","Calculator","🧮",c,{w:260,h:340});
}

function openSettings(){
  const p=el("div","pad");
  p.innerHTML="<b>Theme</b>";const sw=el("div","sw");
  [["purple","Purple + Lime"],["cyber","Cyan + Pink"],["matrix","Matrix"]].forEach(([k,n])=>{
    const b=el("button",0,n);b.onclick=()=>setTheme(k);sw.append(b)});
  const g=el("label",0,"<input type=checkbox> Show grid on desktop"),gi=$("input",g);gi.checked=store.get("grid",true);
  gi.onchange=()=>{store.set("grid",gi.checked);applyGrid()};
  p.append(sw,g,el("div",0,"<small>Build "+NS_BUILD+". Preferences save in this browser. More wallpapers coming in v2.</small>"));
  openWindow("settings","Settings","⚙",p,{w:340,h:240});
}
function setTheme(t){document.documentElement.dataset.theme=t;store.set("theme",t)}
function applyGrid(){$("#desktop").classList.toggle("grid",store.get("grid",true))}

/* ---------- Easter egg: matrix rain ---------- */
function matrix(){
  const c=$("#rain"),x=c.getContext("2d");c.width=c.offsetWidth;c.height=c.offsetHeight;
  const cols=Math.floor(c.width/16),y=Array(cols).fill(0);const end=Date.now()+6000;
  (function f(){x.fillStyle="#0008";x.fillRect(0,0,c.width,c.height);x.fillStyle=getComputedStyle(document.documentElement).getPropertyValue("--a");x.font="14px monospace";
    y.forEach((v,i)=>{x.fillText(String.fromCharCode(0x30A0+Math.random()*60),i*16,v*16);y[i]=v*16>c.height&&Math.random()>.97?0:v+1});
    if(Date.now()<end)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height)})();
}

/* ---------- Desktop, start menu, clock, to-do ---------- */
function addAppUI(id){const a=apps[id],i=el("div","icon",`<span>${a.icon}</span>${a.name}`);
  i.tabIndex=0;i.ondblclick=()=>launch(id);i.onkeydown=e=>{if(e.key==="Enter")launch(id)};$("#icons").append(i);
  const b=el("button",0,a.icon+" "+a.name);b.onclick=()=>{launch(id);$("#start").hidden=true};$("#start").append(b)}
function buildDesktop(){
  Object.keys(apps).forEach(addAppUI);
  $("#startbtn").onclick=e=>{e.stopPropagation();$("#start").hidden=!$("#start").hidden};
  document.addEventListener("pointerdown",e=>{if(!e.target.closest("#start,#startbtn"))$("#start").hidden=true});
  const tick=()=>{const d=new Date();$("#clock").textContent=d.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+"\n"+d.toLocaleDateString()};
  tick();setInterval(tick,10000);
  let todos=store.get("todos",[]);
  const draw=()=>{const u=$("#todolist");u.innerHTML="";todos.forEach((t,i)=>{const li=el("li",t.d?"d":"",esc(t.t));
    li.title="Click to toggle, double-click to delete";li.onclick=()=>{t.d=!t.d;save()};li.ondblclick=()=>{todos.splice(i,1);save()};u.append(li)})};
  const save=()=>{store.set("todos",todos);draw()};
  $("#todoin").onkeydown=e=>{if(e.key==="Enter"&&e.target.value.trim()){todos.push({t:e.target.value.trim(),d:false});e.target.value="";save()}};
  draw();applyGrid();
  document.documentElement.dataset.theme=store.get("theme","purple");
}

/* ---------- Boot sequence ---------- */
function boot(){
  const lines=["NeonShell BIOS v1.0","Checking memory ........ OK","Mounting local storage .. OK","Loading window manager .. OK","Starting shell .......... OK"];
  const log=$("#bootlog");let i=0;
  const next=()=>{if(i<lines.length){log.textContent+=lines[i++]+"\n";setTimeout(next,260)}
    else{$("#bootlogo").classList.add("on");setTimeout(()=>{$("#boot").classList.add("done")},1400)}};
  if(matchMedia("(prefers-reduced-motion:reduce)").matches){$("#boot").classList.add("done")}else next();
}

/* ---------- Auto update (every 45s, no loops, protects unsaved work) ---------- */
function anyDirty(){for(const w of wins)if(w.dirty)return true;return false}
async function checkUpdate(){
  try{
    const r=await fetch("version.json?t="+Date.now(),{cache:"no-store"});if(!r.ok)return;
    const v=(await r.json()).version;if(!v||v===NS_BUILD)return;
    if(sessionStorage.getItem("ns_reloaded")===v)return;          // already tried this version: never loop
    if(anyDirty()){toast("Update "+v+" ready. Save your work to apply it.");return}
    sessionStorage.setItem("ns_reloaded",v);
    location.replace(location.pathname+"?v="+encodeURIComponent(v));  // new URL busts cached index.html
  }catch(e){/* offline or blocked: try again next cycle */}
}

window.NS={apps,openWindow,toast,store,el,esc,launch,addAppUI,wins};buildDesktop();boot();
setInterval(checkUpdate,45000);checkUpdate();
window.addEventListener("beforeunload",e=>{if(anyDirty()){e.preventDefault();e.returnValue=""}});
})();
