
(function(){
"use strict";
const {apps,openWindow,toast,store,el,esc,addAppUI}=NS;

/* ---------- Trophies (secret achievements) ---------- */
const T={matrix:["Wake Up","Run the matrix command"],sudo:["Nice Try","Try sudo in the terminal"],
  multi:["Multitasker","Have 5 windows open at once"],snake:["Snake Charmer","Score 10 in Snake"],
  dust:["Disintegrator","Delete a file in Files"],files:["Collector","Add a file to Files"]};
NS.award=id=>{const got=store.get("trophies",{});if(got[id]||!T[id])return;got[id]=1;store.set("trophies",got);toast("Trophy unlocked: "+T[id][0])};
apps.trophies={name:"Trophies",icon:"🏆",open(){
  const b=el("div"),got=store.get("trophies",{});
  Object.keys(T).forEach(k=>b.append(el("div","trophy"+(got[k]?"":" lock"),got[k]?`<b>${T[k][0]}</b><br><small>${T[k][1]}</small>`:"??? <small>Secret trophy</small>")));
  openWindow("trophies","Trophies","🏆",b,{w:300,h:280})}};

/* ---------- Files ---------- */
const files=[];
const fmt=n=>n>1048576?(n/1048576).toFixed(1)+" MB":Math.ceil(n/1024)+" KB";
const kind=f=>{const t=f.type,n=f.name.toLowerCase();
  if(t.startsWith("image/"))return"img";if(t.startsWith("audio/"))return"aud";if(t.startsWith("video/"))return"vid";
  if(t==="application/pdf"||n.endsWith(".pdf"))return"pdf";return"txt"};
const ico={img:"🖼",aud:"🎵",vid:"🎬",pdf:"📄",txt:"📝"};

apps.files={name:"Files",icon:"📁",open(){
  const root=el("div","files"),zone=el("div","drop","Drop files here, or:"),list=el("div");
  const fi=el("input"),fo=el("input");fi.type=fo.type="file";fi.multiple=true;fo.multiple=true;fo.setAttribute("webkitdirectory","");
  fi.hidden=fo.hidden=true;
  const b1=el("button",0,"Add files"),b2=el("button",0,"Add folder");b1.onclick=()=>fi.click();b2.onclick=()=>fo.click();
  zone.append(" ",b1," ",b2,fi,fo);root.append(zone,list);
  const add=fl=>{[...fl].forEach(f=>files.push(f));if(fl.length)NS.award("files");draw()};
  fi.onchange=()=>{add(fi.files);fi.value=""};fo.onchange=()=>{add(fo.files);fo.value=""};
  root.addEventListener("dragover",e=>{e.preventDefault();zone.classList.add("over")});
  root.addEventListener("dragleave",()=>zone.classList.remove("over"));
  root.addEventListener("drop",e=>{e.preventDefault();zone.classList.remove("over");add(e.dataTransfer.files)});
  function draw(){list.innerHTML="";
    if(!files.length)list.append(el("div","pad","No files yet. Files stay on your computer and are not uploaded anywhere."));
    files.forEach((f,i)=>{const k=kind(f),r=el("div","frow",`<span>${ico[k]}</span><span class="n">${esc(f.name)}</span><small>${fmt(f.size)}</small>`);
      const o=el("button",0,"Open"),d=el("button",0,"Delete");o.onclick=()=>preview(f,k);
      d.onclick=()=>{dust(r);NS.award("dust");setTimeout(()=>{files.splice(files.indexOf(f),1);draw()},600)};
      r.append(o,d);list.append(r)})}
  draw();openWindow("files","Files","📁",root,{w:460,h:340})}};

function dust(row){ // neon particle disintegration
  const r=row.getBoundingClientRect();row.style.pointerEvents="none";
  row.animate([{opacity:1},{opacity:0}],{duration:600,fill:"forwards"});
  for(let i=0;i<24;i++){const p=el("div");
    p.style.cssText=`position:fixed;z-index:999;width:5px;height:5px;left:${r.left+Math.random()*r.width}px;top:${r.top+Math.random()*r.height}px;background:${i%2?"var(--p)":"var(--a)"};box-shadow:0 0 6px currentColor;pointer-events:none`;
    document.body.append(p);
    p.animate([{transform:"none",opacity:1},{transform:`translate(${Math.random()*120-20}px,${Math.random()*-90-10}px)`,opacity:0}],{duration:700+Math.random()*300}).onfinish=()=>p.remove()}
}

function preview(f,k){
  const u=URL.createObjectURL(f),box=el("div","pv"),st=el("div","st");box.append(st);
  if(k==="img"){const im=el("img");im.src=u;im.alt=f.name;im.style.maxWidth="100%";let s=1,r=0;const up=()=>im.style.transform=`scale(${s}) rotate(${r}deg)`;
    const bar=el("div","pad");bar.style.cssText="grid-auto-flow:column;padding:6px";
    [["＋",()=>s=Math.min(5,s*1.25)],["－",()=>s=Math.max(.2,s/1.25)],["⟳",()=>r+=90],["Reset",()=>{s=1;r=0}]].forEach(([n,fn])=>{const b=el("button",0,n);b.onclick=()=>{fn();up()};bar.append(b)});
    st.append(im);box.prepend(bar)}
  else if(k==="aud"||k==="vid"){const m=el(k==="aud"?"audio":"video");m.src=u;m.controls=true;if(k==="aud")m.style.width="90%";st.append(m)}
  else if(k==="pdf"){const fr=el("iframe");fr.src=u;fr.title=f.name;st.append(fr);
    box.append(el("div","pad","If the PDF stays blank, your school may block the built-in viewer. A PDF.js viewer is planned."))}
  else{const p=el("pre");f.slice(0,200000).text().then(t=>p.textContent=t);st.append(p)}
  openWindow("view",f.name,ico[k],box,{w:480,h:360});
}

/* ---------- Neon Snake ---------- */
apps.snake={name:"Snake",icon:"🐍",open(){
  const C=15,N=20,box=el("div","snake"),cv=el("canvas"),info=el("div");cv.width=cv.height=C*N;cv.tabIndex=0;
  const x=cv.getContext("2d");box.append(info,cv,el("small",0,"Arrow keys or WASD. Click the game, then press any arrow to start."));
  let s,d,nd,f,sc,run,t;const best=()=>store.get("snakebest",0);
  const reset=()=>{s=[[10,10],[9,10],[8,10]];d=nd=[1,0];sc=0;run=false;food();show()};
  const food=()=>{do{f=[Math.random()*N|0,Math.random()*N|0]}while(s.some(c=>c[0]===f[0]&&c[1]===f[1]))};
  const show=()=>info.textContent=`Score ${sc}   Best ${best()}`;
  const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n);
  function draw(){x.fillStyle="#000";x.fillRect(0,0,C*N,C*N);x.fillStyle=css("--a");x.fillRect(f[0]*C+2,f[1]*C+2,C-4,C-4);
    x.fillStyle=css("--p");s.forEach(c=>x.fillRect(c[0]*C+1,c[1]*C+1,C-2,C-2))}
  function step(){if(!cv.isConnected){clearInterval(t);return}if(!run)return;d=nd;
    const h=[(s[0][0]+d[0]+N)%N,(s[0][1]+d[1]+N)%N];
    if(s.some(c=>c[0]===h[0]&&c[1]===h[1])){run=false;if(sc>best())store.set("snakebest",sc);toast("Game over. Score "+sc);reset();draw();return}
    s.unshift(h);if(h[0]===f[0]&&h[1]===f[1]){sc++;if(sc>=10)NS.award("snake");food();show()}else s.pop();draw()}
  const K={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
  cv.addEventListener("keydown",e=>{const v=K[e.key];if(!v)return;e.preventDefault();
    if(v[0]!==-d[0]||v[1]!==-d[1])nd=v;run=true});
  reset();draw();t=setInterval(step,110);
  openWindow("snake","Snake","🐍",box,{w:350,h:420});setTimeout(()=>cv.focus(),50)}};

["files","snake","trophies"].forEach(addAppUI);
})();
