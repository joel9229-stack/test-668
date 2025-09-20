import React, { useEffect, useMemo, useRef, useState } from "react";

// ---------------- KPIs ----------------
const KPI = {
  sessionId: (() => {
    try {
      const existing = typeof sessionStorage !== "undefined" && sessionStorage.getItem("kpi_session_id");
      if (existing) return existing;
      const id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem("kpi_session_id", id);
      return id;
    } catch {
      return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    }
  })(),
  start: Date.now(),
  events: [],
  log(type, data = {}) {
    const evt = { t: Date.now(), type, ...data, sessionId: this.sessionId, path: (typeof window !== "undefined" && (window.location.hash || "#catalogo")) || "#catalogo" };
    this.events.push(evt);
    try {
      const stored = JSON.parse(localStorage.getItem("kpi_events") || "[]");
      stored.push(evt);
      localStorage.setItem("kpi_events", JSON.stringify(stored));
    } catch {}
  },
};
const csvEscape = (v)=>String(v).replace(/"/g,'""');
const buildCSV = (rows)=>rows.map(r=>r.map(c=>`"${csvEscape(c)}"`).join(",")).join("\n");
function exportKPItoCSV(){
  const rows=[["timestamp_ms","iso_time","sessionId","type","path","productId","productName","gender","category","price","qty","cartValue","gridIndex","extra"],
  ...KPI.events.map(e=>[e.t,new Date(e.t).toISOString(),e.sessionId,e.type,e.path,e.productId??"",e.productName??"",e.gender??"",e.category??"",e.price??"",e.qty??"",e.cartValue??"",e.gridIndex??"",JSON.stringify(e.extra??{})])];
  const csv=buildCSV(rows); const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download=`kpis_${KPI.sessionId}.csv`; a.click(); URL.revokeObjectURL(url);
}

// -------------- Datos 16 productos (con imágenes proxy-safe) --------------
const lf = (tags, lock) => `https://loremflickr.com/800/600/${tags}?lock=${lock}`;
const PRODUCTS=[
  { id:"m-u-1", name:"Zapatilla Urbana Boreal", gender:"masculino", category:"urbano", price:159.9, rating:4.4, reviews:84, img: lf("shoes,sneakers,men,urban",101) },
  { id:"m-u-2", name:"Sneaker Calle Nova", gender:"masculino", category:"urbano", price:189.9, rating:4.6, reviews:123, img: lf("shoes,sneakers,men,street",102) },
  { id:"m-u-3", name:"Skate Vulcan Rogue", gender:"masculino", category:"urbano", price:139.9, rating:4.2, reviews:71, img: lf("shoes,skate,men",103) },
  { id:"m-r-1", name:"Runner Aero X1", gender:"masculino", category:"running", price:249.0, rating:4.7, reviews:264, img: lf("shoes,running,men",104) },
  { id:"m-r-2", name:"Volta Sprint Pro", gender:"masculino", category:"running", price:279.0, rating:4.8, reviews:312, img: lf("shoes,runner,men",105) },
  { id:"m-r-3", name:"Trail Grip Terra", gender:"masculino", category:"running", price:299.0, rating:4.5, reviews:155, img: lf("shoes,trail,running,men",106) },
  { id:"m-f-1", name:"Oxford Cuero Clásico", gender:"masculino", category:"formal", price:329.0, rating:4.6, reviews:98, img: lf("shoes,oxford,leather,men",107) },
  { id:"m-f-2", name:"Mocasín Urbano Premium", gender:"masculino", category:"formal", price:309.0, rating:4.4, reviews:65, img: lf("shoes,loafer,men",108) },
  { id:"w-u-1", name:"Zapatilla Urbana Luma", gender:"femenino", category:"urbano", price:159.9, rating:4.5, reviews:143, img: lf("shoes,sneakers,women,urban",201) },
  { id:"w-u-2", name:"Sneaker Core Vibe", gender:"femenino", category:"urbano", price:179.9, rating:4.6, reviews:201, img: lf("shoes,sneakers,women,street",202) },
  { id:"w-u-3", name:"Plataforma City Rise", gender:"femenino", category:"urbano", price:199.9, rating:4.3, reviews:77, img: lf("shoes,platform,women",203) },
  { id:"w-r-1", name:"Runner Breeze W", gender:"femenino", category:"running", price:239.0, rating:4.7, reviews:188, img: lf("shoes,running,women",204) },
  { id:"w-r-2", name:"Sprint Helix W", gender:"femenino", category:"running", price:269.0, rating:4.8, reviews:254, img: lf("shoes,runner,women",205) },
  { id:"w-r-3", name:"Trail Ridge W", gender:"femenino", category:"running", price:289.0, rating:4.5, reviews:130, img: lf("shoes,trail,running,women",206) },
  { id:"w-f-1", name:"Tacón Clásico Aura", gender:"femenino", category:"formal", price:319.0, rating:4.4, reviews:91, img: lf("shoes,heels,women",207) },
  { id:"w-f-2", name:"Stiletto Minimal Noir", gender:"femenino", category:"formal", price:339.0, rating:4.6, reviews:73, img: lf("shoes,stiletto,black,women",208) },
];

const categoryBadge={ urbano:"bg-indigo-50 text-indigo-700 ring-indigo-200", running:"bg-emerald-50 text-emerald-700 ring-emerald-200", formal:"bg-amber-50 text-amber-700 ring-amber-200" };
function toSafeSrc(u){ try{ if(!u) return u; const url=new URL(u); const host=url.host; if(/shutterstock|istockphoto|images\.unsplash\.com|plus\.unsplash\.com/i.test(host)){ return `https://wsrv.nl/?url=${host}${url.pathname}${url.search}&w=800&h=600&fit=cover`; } return u; }catch{ return u; } }
function ExternalOrSvgImage({ p, className="w-full h-44 sm:h-52 md:h-56" }){
  const [broken,setBroken]=useState(false);
  const seed=Array.from(p.id).reduce((a,c)=>a+c.charCodeAt(0),0);
  const hue=(seed*37)%360, hue2=(hue+35)%360; const bg=`hsl(${hue} 70% 92%)`, fg=`hsl(${hue} 65% 35%)`, fg2=`hsl(${hue2} 65% 45%)`;
  const isFormal=p.category==="formal", isRunning=p.category==="running";
  if(p.img && !broken) return <img src={toSafeSrc(p.img)} alt={p.name} className={`${className} object-cover rounded-xl`} loading="lazy" onError={()=>setBroken(true)}/>;
  return (<svg className={`${className} object-cover rounded-xl`} viewBox="0 0 200 140" role="img" aria-label={`${p.name} (${p.category})`}>
    <defs><linearGradient id={`g-${p.id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={bg}/><stop offset="100%" stopColor={`hsl(${hue} 70% 86%)`}/></linearGradient></defs>
    <rect x="0" y="0" width="200" height="140" rx="16" fill={`url(#g-${p.id})`}/>
    <ellipse cx="110" cy="110" rx="60" ry="10" fill={`hsl(${hue} 20% 80%)`}/>
    {isFormal? <g><path d="M30 85 C60 60, 120 55, 170 80 L170 95 L30 95 Z" fill={fg}/><rect x="55" y="70" width="45" height="10" rx="4" fill={fg2}/><circle cx="70" cy="75" r="2" fill="white"/><circle cx="80" cy="75" r="2" fill="white"/><circle cx="90" cy="75" r="2" fill="white"/></g>
      : isRunning? <g><path d="M25 90 C50 60, 130 60, 165 85 L165 98 L25 98 Z" fill={fg}/><path d="M40 70 L70 70" stroke={fg2} strokeWidth="4" strokeLinecap="round"/><path d="M45 78 L78 78" stroke={fg2} strokeWidth="3" strokeLinecap="round"/><path d="M50 86 L84 86" stroke={fg2} strokeWidth="2" strokeLinecap="round"/></g>
      : <g><path d="M28 88 C60 68, 120 65, 170 86 L170 100 L28 100 Z" fill={fg}/><rect x="60" y="72" width="55" height="12" rx="6" fill={fg2}/><circle cx="70" cy="78" r="2" fill="white"/><circle cx="82" cy="78" r="2" fill="white"/><circle cx="94" cy="78" r="2" fill="white"/><circle cx="106" cy="78" r="2" fill="white"/></g>}
    <text x="16" y="30" fill={`hsl(${hue} 25% 35%)`} fontSize="14" opacity="0.25">{p.category}</text>
  </svg>);
}
function StarRating({ value }){ const full=Math.round(value); return <div className="flex items-center gap-1 text-yellow-500">{Array.from({length:5}).map((_,i)=><span key={i}>{i<full?"★":"☆"}</span>)}</div>; }
function Header({ cartCount, onSearchChange }){
  return (<header className="bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60 border-b"><div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3">
    <div className="font-bold text-xl">DemoShop</div>
    <input placeholder="Buscar..." className="flex-1 border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring" onChange={(e)=>onSearchChange(e.target.value)} />
    <a href="#carrito" className="relative px-3 py-2 rounded-lg hover:bg-gray-100" onClick={()=>KPI.log("click_cart_icon")}>🛒
      <span className="sr-only">Carrito</span>
      {cartCount>0 && <span className="absolute -top-1 -right-1 bg-black text-white text-xs rounded-full px-1">{cartCount}</span>}
    </a>
  </div></header>);
}
function Filters({ gender,setGender,category,setCategory }){
  return (<div className="flex flex-wrap items-center gap-2">
    <span className="text-sm text-gray-500">Filtrar:</span>
    <div className="flex gap-2">{[{key:"",label:"Todos"},{key:"masculino",label:"Hombre"},{key:"femenino",label:"Mujer"}].map(g=>(
      <button key={g.key} onClick={()=>{setGender(g.key); KPI.log("filter_gender",{gender:g.key});}} className={`px-3 py-1.5 rounded-full text-sm border ${gender===g.key?"bg-black text-white":"bg-white hover:bg-gray-50"}`}>{g.label}</button>
    ))}</div>
    <div className="flex gap-2">{[{key:"",label:"Todo estilo"},{key:"urbano",label:"Urbano"},{key:"running",label:"Running"},{key:"formal",label:"Formal"}].map(c=>(
      <button key={c.key} onClick={()=>{setCategory(c.key); KPI.log("filter_category",{category:c.key});}} className={`px-3 py-1.5 rounded-full text-sm border ${category===c.key?"bg-gray-900 text-white":"bg-white hover:bg-gray-50"}`}>{c.label}</button>
    ))}</div>
  </div>);
}
function GridCard({ p,index,onOpen }){
  const ref=useRef(null); const hasLogged=useRef(false);
  useEffect(()=>{ if(!ref.current || typeof IntersectionObserver==="undefined") return;
    const obs=new IntersectionObserver((entries)=>{ entries.forEach(en=>{ if(!hasLogged.current && en.isIntersecting && en.intersectionRatio>0){ hasLogged.current=true; KPI.log("impression",{productId:p.id,productName:p.name,gender:p.gender,category:p.category,price:p.price,gridIndex:index}); } }); },{threshold:0.25});
    obs.observe(ref.current); return ()=>obs.disconnect(); },[p,index]);
  return (<article ref={ref} className="group border rounded-2xl p-3 hover:shadow-sm transition bg-white">
    <button className="text-left w-full" onClick={()=>{ onOpen(p,index); KPI.log("view_product",{productId:p.id,productName:p.name,gender:p.gender,category:p.category,price:p.price,gridIndex:index}); }}>
      <div className="relative"><ExternalOrSvgImage p={p}/><span className={`absolute top-2 left-2 text-xs px-2 py-1 rounded-full ring ${categoryBadge[p.category]}`}>{p.category}</span></div>
      <h3 className="mt-3 font-semibold leading-tight group-hover:underline">{p.name}</h3>
      <div className="flex items-center justify-between mt-1"><StarRating value={p.rating}/><span className="text-xs text-gray-500">({p.reviews})</span></div>
      <div className="mt-2 font-bold">S/ {p.price.toFixed(2)}</div>
    </button>
  </article>);
}
function ProductModal({ p,onClose,onAdd }){
  const isMobile=typeof window!=="undefined" && window.matchMedia && window.matchMedia("(max-width: 640px)").matches;
  useEffect(()=>{ const onKey=(e)=>{ if(e.key==="Escape") onClose(); }; window.addEventListener("keydown",onKey); return ()=>window.removeEventListener("keydown",onKey); },[onClose]);
  if(!p) return null;
  return (<div className="fixed inset-0 z-40">
    <div className="absolute inset-0 bg-black/50" onClick={onClose}/>
    <div className={`absolute ${isMobile?"inset-0":"inset-6"} bg-white rounded-none sm:rounded-3xl overflow-auto flex flex-col`} role="dialog" aria-modal="true">
      <div className="flex items-center justify-between p-4 border-b"><h3 className="font-semibold">{p.name}</h3><button className="px-3 py-1.5 rounded-lg hover:bg-gray-100" onClick={onClose}>✕</button></div>
      <div className="p-4 grid gap-4 sm:grid-cols-2">
        <ExternalOrSvgImage p={p} className="w-full h-56 sm:h-full" />
        <div>
          <div className="flex items-center gap-2"><StarRating value={p.rating}/><span className="text-sm text-gray-500">{p.reviews} reviews</span></div>
          <div className="mt-3 text-2xl font-bold">S/ {p.price.toFixed(2)}</div>
          <p className="mt-2 text-sm text-gray-600">Calzado {p.category}. Diseñado para comodidad y durabilidad.</p>
          <div className="mt-4 flex gap-2">{[35,36,37,38,39,40,41,42,43,44].map(s=><button key={s} className="px-3 py-2 border rounded-lg text-sm hover:bg-gray-50">{s}</button>)}</div>
          <button className="mt-4 w-full bg-black text-white rounded-xl px-4 py-3 font-medium" onClick={()=>{ onAdd(p); KPI.log("add_to_cart",{productId:p.id,productName:p.name,gender:p.gender,category:p.category,price:p.price,qty:1}); }}>Agregar al carrito</button>
        </div>
      </div>
    </div>
  </div>);
}
function Cart({ items,onChangeQty,onRemove }){
  const total=items.reduce((s,it)=>s+it.price*it.qty,0);
  return (<div className="max-w-4xl mx-auto p-4">
    <h2 className="text-xl font-semibold mb-3">Carrito</h2>
    {items.length===0? <p className="text-gray-600">Tu carrito está vacío.</p> :
    <div className="space-y-3">{items.map(it=>(<div key={it.id} className="flex items-center gap-3 border rounded-xl p-3 bg-white">
      <div className="w-20"><ExternalOrSvgImage p={it} className="w-full h-16"/></div>
      <div className="flex-1"><div className="font-medium">{it.name}</div><div className="text-sm text-gray-500 capitalize">{it.gender} · {it.category}</div><div className="mt-1 font-semibold">S/ {(it.price*it.qty).toFixed(2)}</div></div>
      <div className="flex items-center gap-2"><button className="px-2 py-1 border rounded" onClick={()=>onChangeQty(it.id,Math.max(1,it.qty-1))}>-</button><span>{it.qty}</span><button className="px-2 py-1 border rounded" onClick={()=>onChangeQty(it.id,it.qty+1)}>+</button></div>
      <button className="px-3 py-2 rounded-lg hover:bg-gray-100" onClick={()=>{ onRemove(it.id); KPI.log("remove_from_cart",{productId:it.id,productName:it.name}); }}>✕</button>
    </div>))}
    <div className="flex items-center justify-between pt-2 border-t"><div className="text-lg font-bold">Total: S/ {total.toFixed(2)}</div><a href="#pago" className="bg-black text-white rounded-xl px-4 py-3" onClick={()=>{ KPI.log("start_checkout",{cartValue:total}); }}>Ir a pagar</a></div></div>}
  </div>);
}
function Checkout({ items,onPaid }){
  const total=items.reduce((s,it)=>s+it.price*it.qty,0);
  const [form,setForm]=useState({nombre:"",email:"",direccion:"",tarjeta:""});
  const valid=form.nombre&&form.email&&form.direccion&&form.tarjeta.length>=12;
  return (<div className="max-w-3xl mx-auto p-4"><h2 className="text-xl font-semibold mb-3">Pago</h2>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-2">
        <label className="text-sm">Nombre completo</label><input className="w-full border rounded-lg px-3 py-2" value={form.nombre} onChange={e=>setForm({...form,nombre:e.target.value})}/>
        <label className="text-sm">Email</label><input className="w-full border rounded-lg px-3 py-2" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/>
        <label className="text-sm">Dirección</label><input className="w-full border rounded-lg px-3 py-2" value={form.direccion} onChange={e=>setForm({...form,direccion:e.target.value})}/>
        <label className="text-sm">Tarjeta</label><input className="w-full border rounded-lg px-3 py-2" placeholder="1111 2222 3333 4444" value={form.tarjeta} onChange={e=>setForm({...form,tarjeta:e.target.value})}/>
      </div>
      <div className="border rounded-xl p-3 bg-white h-fit"><h3 className="font-medium mb-2">Resumen</h3>
        <ul className="space-y-1 text-sm">{items.map(it=>(<li key={it.id} className="flex justify-between"><span>{it.name} × {it.qty}</span><span>S/ {(it.price*it.qty).toFixed(2)}</span></li>))}</ul>
        <div className="mt-2 pt-2 border-t flex justify-between font-semibold"><span>Total</span><span>S/ {total.toFixed(2)}</span></div>
        <button className={`mt-3 w-full rounded-xl px-4 py-3 ${valid?"bg-black text-white":"bg-gray-200 text-gray-500"}`} disabled={!valid} onClick={()=>{ KPI.log("payment_submit",{cartValue:total,extra:{items:items.map(i=>({id:i.id,qty:i.qty}))}}); onPaid(); }}>Pagar ahora</button>
      </div>
    </div></div>);
}
function Success(){ return (<div className="max-w-xl mx-auto p-6 text-center"><div className="text-5xl">✅</div><h2 className="mt-3 text-2xl font-bold">¡Pago realizado!</h2><p className="mt-2 text-gray-600">Gracias por tu compra. Simulación.</p><a href="#catalogo" className="inline-block mt-4 px-4 py-2 rounded-xl border">Volver al catálogo</a></div>);}

// ----------------------- AGENTE IA (experimental) -----------------------
function AIChat({ products, cart, onAdd, onOpenProduct, onGoCheckout, setGender, setCategory, setQuery }){
  const [open,setOpen]=useState(false);
  const [input,setInput]=useState("");
  const [messages,setMessages]=useState([{role:"assistant",text:"¡Hola! Dime qué buscas (p.ej., 'running mujer <260'). Puedo agregar al carrito o llevarte a pagar."}]);

  useEffect(()=>{ if(open) KPI.log("agent_open"); },[open]);
  const push=(role,text)=>setMessages(m=>[...m,{role,text}]);
  const detect=(s,arr)=>arr.some(w=>s.includes(w));
  const priceFromText=(t)=>{ const m=t.match(/(?:s\/?|\$)?\s*(\d{2,4})(?:\.(\d{1,2}))?/); return m? parseFloat(m[0].replace(/[^\d\.]/g,"")): null; };

  function recommend(txt,n=4){
    const q=txt.toLowerCase();
    let g=""; if(detect(q,["hombre","masculino"])) g="masculino"; if(detect(q,["mujer","femenino"])) g="femenino";
    let c=""; if(detect(q,["running","correr","runner"])) c="running"; if(detect(q,["urbano","casual","sneaker","calle"])) c="urbano"; if(detect(q,["formal","elegante","oficina"])) c="formal";
    const pmax=priceFromText(q);
    let list=products.slice();
    if(g) list=list.filter(p=>p.gender===g);
    if(c) list=list.filter(p=>p.category===c);
    if(pmax) list=list.filter(p=>p.price<=pmax);
    for(const p of products){ if(q.includes(p.id) || q.includes(p.name.toLowerCase())) return [p]; }
    return list.sort((a,b)=>b.rating-a.rating).slice(0,n);
  }
  function handleAction(text,picked){
    const t=text.toLowerCase();
    if(detect(t,["ver carrito","carrito"]) && cart.length>0){ KPI.log("agent_action",{action:"open_cart"}); location.hash="#carrito"; push("assistant","Abrí tu carrito."); return true; }
    if(detect(t,["pagar","checkout","pago"])){ KPI.log("agent_action",{action:"go_checkout"}); onGoCheckout(); push("assistant","Te llevo a pago."); return true; }
    if(detect(t,["filtra","filtro","hombre","mujer","urbano","running","formal"])){
      if(t.includes("hombre")) setGender("masculino"); else if(t.includes("mujer")) setGender("femenino");
      if(t.includes("urbano")) setCategory("urbano"); else if(t.includes("running")) setCategory("running"); else if(t.includes("formal")) setCategory("formal");
      KPI.log("agent_action",{action:"apply_filters"}); push("assistant","Listo, apliqué esos filtros."); return true;
    }
    if(detect(t,["buscar","busca"])){ const q=t.replace(/.*buscar\s*/,""); setQuery(q); KPI.log("agent_action",{action:"search",q}); push("assistant",`He buscado "${q}" en el catálogo.`); return true; }
    if(picked){ onAdd(picked); KPI.log("agent_action",{action:"add_to_cart",productId:picked.id}); push("assistant",`Añadí **${picked.name}** al carrito.`); return true; }
    return false;
  }
  function onSubmit(e){
    e.preventDefault(); const txt=input.trim(); if(!txt) return; setInput(""); push("user",txt);
    const recs=recommend(txt,4);
    const direct=products.find(p=>txt.toLowerCase().includes(p.id) || txt.toLowerCase().includes(p.name.toLowerCase()));
    if(handleAction(txt,direct)) return;
    const lines=recs.map((p,i)=>`${i+1}. ${p.name} — S/ ${p.price.toFixed(2)} (${p.gender}, ${p.category})`);
    push("assistant",`Te recomiendo estas opciones:\n${lines.join("\n")}\n\nPuedes decir: "agrega 1", "ver 2", "pagar", "ver carrito" o "filtra running mujer".`);
    KPI.log("agent_recommend",{items:recs.map(r=>r.id)});
  }
  function handleChip(cmd){
    const m=cmd.match(/(agrega|ver)\s*(\d+)/i); if(!m) return; const idx=parseInt(m[2],10)-1;
    const last=messages.slice().reverse().find(x=>x.role==="assistant" && x.text.includes("Te recomiendo")); if(!last) return;
    const names=(last.text.match(/\d+\.\s([^—]+)—/g)||[]).map(s=>s.replace(/\d+\.\s|\s—/g,"").trim());
    const recs=names.map(n=>products.find(p=>p.name===n)).filter(Boolean); const pick=recs[idx]; if(!pick) return;
    if(/ver/i.test(m[1])){ onOpenProduct(pick); KPI.log("agent_action",{action:"view_from_chat",productId:pick.id}); push("assistant",`Abrí **${pick.name}**.`); }
    else { onAdd(pick); KPI.log("agent_action",{action:"add_from_chat",productId:pick.id}); push("assistant",`Añadí **${pick.name}** al carrito.`); }
  }
  return (<>
    <button className="fixed bottom-4 right-4 z-40 bg-black text-white rounded-full px-4 py-3 shadow-lg hover:opacity-90" onClick={()=>setOpen(v=>!v)} aria-expanded={open}>{open?"✕ Cerrar":"💬 Asistente"}</button>
    {open && (<div className="fixed bottom-20 right-4 z-40 w-[min(92vw,380px)] h-[min(70vh,520px)] bg-white border rounded-2xl shadow-xl flex flex-col">
      <div className="px-3 py-2 border-b flex items-center justify-between"><div className="font-medium">Asistente de Compra</div>
        <div className="flex gap-2"><button className="text-sm px-2 py-1 border rounded" onClick={()=>handleAction("ver carrito")}>Ver carrito</button>
          <button className="text-sm px-2 py-1 border rounded" onClick={()=>handleAction("pagar")}>Ir a pago</button></div></div>
      <div className="flex-1 overflow-auto p-3 space-y-2 text-sm">{messages.map((m,i)=>(<div key={i} className={m.role==="assistant"?"bg-gray-100 rounded-xl p-2":"text-right"}>{m.role==="user"?<span className="inline-block bg-black text-white rounded-xl p-2">{m.text}</span>:<span>{m.text.split("\n").map((l,idx)=><div key={idx}>{l}</div>)}</span>}</div>))}</div>
      <div className="p-2 border-t"><form onSubmit={onSubmit} className="flex gap-2"><input value={input} onChange={e=>setInput(e.target.value)} className="flex-1 border rounded-xl px-3 py-2" placeholder="Pide recomendaciones…"/><button className="px-3 py-2 rounded-xl bg-black text-white">Enviar</button></form>
        <div className="mt-2 flex flex-wrap gap-2">{["agrega 1","ver 2","ver carrito","pagar","filtra running mujer"].map(c=>(<button key={c} className="text-xs px-2 py-1 border rounded-full" onClick={()=>handleChip(c)}>{c}</button>))}</div></div>
    </div>)}
  </>);
}

// ----------------------- App principal -----------------------
export default function App(){
  const [query,setQuery]=useState("");
  const [gender,setGender]=useState("");
  const [category,setCategory]=useState("");
  const [active,setActive]=useState("catalogo");
  const [modal,setModal]=useState(null);
  const [cart,setCart]=useState([]);
  const [paid,setPaid]=useState(false);

  useEffect(()=>{ const sync=()=>{ const h=(window.location.hash||"#catalogo").replace("#",""); setActive(h); }; window.addEventListener("hashchange",sync); sync();
    KPI.log("session_start",{extra:{ua:navigator.userAgent}}); const beforeUnload=()=>KPI.log("session_end",{extra:{timeOnSite_ms:Date.now()-KPI.start}}); window.addEventListener("beforeunload",beforeUnload); return ()=>window.removeEventListener("beforeunload",beforeUnload);
  },[]);

  // self tests mínimos
  useEffect(()=>{ const assert=(c,m)=>{ if(!c){console.error("❌",m);return false;} console.log("✅",m); return true; };
    assert(PRODUCTS.length===16,"16 productos"); assert(PRODUCTS.filter(p=>p.gender==='masculino').length===8,"8 masculino"); assert(PRODUCTS.filter(p=>p.gender==='femenino').length===8,"8 femenino");
  },[]);

  const filtered=useMemo(()=>{ const q=query.trim().toLowerCase(); return PRODUCTS.filter(p=>(!gender||p.gender===gender)&&(!category||p.category===category)&&(!q||p.name.toLowerCase().includes(q))); },[query,gender,category]);
  const addToCart=(p)=>setCart(prev=>{ const ex=prev.find(i=>i.id===p.id); return ex? prev.map(i=>i.id===p.id?{...i,qty:i.qty+1}:i):[...prev,{...p,qty:1}] });
  const changeQty=(id,qty)=>setCart(prev=>prev.map(i=>i.id===id?{...i,qty}:i));
  const removeFromCart=(id)=>setCart(prev=>prev.filter(i=>i.id!==id));

  const Route=()=>{
    if(active==="carrito") return <Cart items={cart} onChangeQty={changeQty} onRemove={removeFromCart}/>;
    if(active==="pago") return paid? <Success/> : <Checkout items={cart} onPaid={()=>{ setPaid(true); setCart([]); }}/>;
    return (<div className="max-w-6xl mx-auto p-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"><h2 className="text-xl font-semibold">Catálogo</h2><Filters gender={gender} setGender={setGender} category={category} setCategory={setCategory}/></div>
      <div className="mt-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">{filtered.map((p,idx)=>(<GridCard key={p.id} p={p} index={idx} onOpen={(prod)=>setModal(prod)} />))}</div>
      {filtered.length===0 && <p className="text-gray-600 mt-6">No se encontraron productos con esos filtros.</p>}
      <div className="mt-6 text-xs text-gray-500">Tip: exporta el CSV y calcula CTR por posición con los eventos <code>impression</code> y <code>view_product</code>.</div>
    </div>);
  };

  return (<div className="min-h-screen bg-gray-50">
    <Header cartCount={cart.length} onSearchChange={(v)=>{ setQuery(v); KPI.log("search",{extra:{q:v}}); }}/>
    <main className="pb-10"><Route/></main>
    <footer className="border-t bg-white/80 backdrop-blur supports-[backdrop-filter]:bg-white/60"><div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
      <div className="text-sm text-gray-600">© DemoShop — Web de prueba para tesis.</div>
      <div className="flex gap-2"><button className="px-3 py-1.5 rounded-lg border text-sm" onClick={exportKPItoCSV}>Exportar KPIs (CSV)</button>
        <button className="px-3 py-1.5 rounded-lg border text-sm" onClick={()=>{ localStorage.removeItem("kpi_events"); location.reload(); }}>Reiniciar sesión</button>
        <a href="#carrito" className="px-3 py-1.5 rounded-lg border text-sm">Ver carrito</a>
        <a href="#pago" className="px-3 py-1.5 rounded-lg border text-sm">Ir a pago</a></div></div></footer>

    <AIChat
      products={PRODUCTS}
      cart={cart}
      onAdd={(p)=>addToCart(p)}
      onOpenProduct={(p)=>{ setModal(p); KPI.log('agent_open_product',{productId:p.id}); }}
      onGoCheckout={()=>{ location.hash = '#pago'; }}
      setGender={setGender}
      setCategory={setCategory}
      setQuery={setQuery}
    />

    {modal && <ProductModal p={modal} onClose={()=>setModal(null)} onAdd={(p)=>{ addToCart(p); setModal(null); }}/>}</div>);
}
