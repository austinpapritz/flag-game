import {useState,useEffect,useRef,useMemo} from 'react';
import {FLAGS,PALETTE} from './flags.js';
const ROUNDS=10, EMPTY='#d6dae0';
const NAMES={white:'White',black:'Black',red:'Red',orange:'Orange',yellow:'Yellow',green:'Green',dgreen:'Dark green',blue:'Blue',sky:'Sky blue'};
const pick=()=>[...FLAGS].sort(()=>Math.random()-.5).slice(0,ROUNDS);

function Flag({flag,colors,hover,refEl}){
  const vars={};for(const r of flag.regions)vars['--c-'+r]=colors[r]||EMPTY;
  return <div className="flag" ref={refEl} style={vars}>
    {hover&&<style>{`.flag [data-r="${hover}"]{filter:brightness(1.12) saturate(1.2);stroke-opacity:1}`}</style>}
    <svg viewBox={flag.vb} dangerouslySetInnerHTML={{__html:flag.svg}}/>
  </div>;
}
const truth=f=>Object.fromEntries(f.regions.map(r=>[r,PALETTE[r]]));

export default function App(){
  const [screen,setScreen]=useState('start');
  const [deck,setDeck]=useState([]);
  const [i,setI]=useState(0);
  const [fills,setFills]=useState({});      // region -> palette key
  const [checked,setChecked]=useState(false);
  const [scores,setScores]=useState([]);    // {name,correct,total}
  const [drag,setDrag]=useState(null);      // {key,x,y}
  const [hover,setHover]=useState(null);
  const flagRef=useRef(null);
  const flag=deck[i];

  const start=()=>{setDeck(pick());setI(0);setFills({});setChecked(false);setScores([]);setScreen('play')};
  const regionAt=(x,y)=>{
    const el=document.elementsFromPoint(x,y).find(e=>e.dataset?.r&&flagRef.current?.contains(e));
    return el?.dataset.r||null;
  };
  useEffect(()=>{
    if(!drag)return;
    const move=e=>{setDrag(d=>({...d,x:e.clientX,y:e.clientY}));setHover(regionAt(e.clientX,e.clientY))};
    const up=e=>{const r=regionAt(e.clientX,e.clientY);if(r)setFills(f=>({...f,[r]:drag.key}));setDrag(null);setHover(null)};
    window.addEventListener('pointermove',move);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
    return()=>{window.removeEventListener('pointermove',move);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',up)};
  },[drag?.key]);

  const colors=useMemo(()=>Object.fromEntries(Object.entries(fills).filter(([,v])=>v).map(([r,k])=>[r,PALETTE[k]])),[fills]);
  const allFilled=flag&&flag.regions.every(r=>fills[r]);
  const correct=flag?flag.regions.filter(r=>fills[r]===r).length:0;

  const check=()=>{setChecked(true);setScores(s=>[...s,{name:flag.name,code:flag.code,correct,total:flag.regions.length}])};
  const next=()=>{if(i+1>=deck.length)setScreen('end');else{setI(i+1);setFills({});setChecked(false)}};
  const startDrag=(key)=>e=>{if(checked)return;e.preventDefault();setDrag({key,x:e.clientX,y:e.clientY})};

  if(screen==='start')return <main className="card center">
    <div className="logo">🎨</div><h1>Flag Painter</h1>
    <p className="sub">Color the flags of the world's most populous countries from memory. Drag a color onto each part of the flag, then check your answer.</p>
    <ul className="how"><li>{ROUNDS} random flags from the top 50 most populated countries</li><li>One point per correctly colored region</li><li>Matching colors share a region, so one drop fills every stripe or star of that color</li></ul>
    <button className="btn" onClick={start}>Start quiz</button>
  </main>;

  if(screen==='end'){
    const c=scores.reduce((a,s)=>a+s.correct,0),t=scores.reduce((a,s)=>a+s.total,0),p=Math.round(100*c/t);
    const msg=p>=90?'Vexillology master! 🏆':p>=70?'Great eye for flags! 🌍':p>=45?'Not bad, keep practicing!':'Time to brush up on your flags!';
    return <main className="card center">
      <h1>Quiz complete</h1><div className="big">{p}%</div><p className="sub">{c} of {t} regions correct — {msg}</p>
      <div className="grid">{scores.map(s=><div key={s.code} className="row"><span className={`fi fi-${s.code}`}/><b>{s.name}</b><span className={s.correct===s.total?'ok':''}>{s.correct}/{s.total}</span></div>)}</div>
      <div className="actions"><button className="btn" onClick={start}>Play again</button><button className="btn ghost" onClick={()=>setScreen('start')}>Home</button></div>
    </main>;
  }

  return <main className="card">
    <header><span>Flag {i+1} / {deck.length}</span><div className="bar"><i style={{width:`${(i+(checked?1:0))/deck.length*100}%`}}/></div><span>Score {scores.reduce((a,s)=>a+s.correct,0)}</span></header>
    <h2>{flag.name}</h2>
    <p className="hint">{checked?`You got ${correct} of ${flag.regions.length} regions right`:'Drag a color from below onto the flag'}</p>
    <div className={`stage ${checked?'two':''}`}>
      <figure><Flag flag={flag} colors={colors} hover={hover} refEl={flagRef}/>{checked&&<figcaption>Your flag</figcaption>}</figure>
      {checked&&<figure><Flag flag={flag} colors={truth(flag)}/><figcaption>Actual flag</figcaption></figure>}
    </div>
    {checked&&<div className="chips">{flag.regions.map(r=><span key={r} className={fills[r]===r?'chip good':'chip bad'}><i style={{background:PALETTE[r]}}/>{NAMES[r]} {fills[r]===r?'✓':`✗ (you chose ${NAMES[fills[r]]})`}</span>)}</div>}
    <div className="actions">
      {!checked?<>
        <button className="btn ghost" onClick={()=>setFills({})}>Clear</button>
        <button className="btn" disabled={!allFilled} onClick={check}>{allFilled?'Check answer':`Fill all ${flag.regions.length} regions`}</button>
      </>:<button className="btn" onClick={next}>{i+1>=deck.length?'See results':'Next flag →'}</button>}
    </div>
    <div className={`palette ${checked?'off':''}`}>
      {Object.entries(PALETTE).map(([k,hex])=><div key={k} className="sw-wrap"><div className="swatch" title={NAMES[k]} style={{background:hex}} onPointerDown={startDrag(k)}/><span>{NAMES[k]}</span></div>)}
    </div>
    {drag&&<div className="ghost-sw" style={{background:PALETTE[drag.key],left:drag.x,top:drag.y}}/>}
  </main>;
}
