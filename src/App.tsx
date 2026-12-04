import { useState } from "react";

// Preferences stay in this browser until secure account sync is implemented.
function readPreferences(){try{const raw=localStorage.getItem("vectra-pwe-v001");return raw?JSON.parse(raw):null;}catch{return null;}}

type Lang = "en" | "es";
const areas = [
  ["opportunities","◎","Opportunity Hunter","Cazador de Oportunidades","Opportunities, tenders and buyer demand","Oportunidades, licitaciones y demanda"],
  ["mail","✉","Mail Monster","Mail Monster","Correspondence and follow-ups","Correspondencia y seguimiento"],
  ["marketing","✳","Marketing Magic","Marketing Magic","Positioning, campaigns and content","Posicionamiento, campañas y contenido"],
  ["data","⌕","Data Detective","Detective de Datos","Research, extraction and verification","Investigación, extracción y verificación"],
  ["matching","⇄","Matchmaker","Matchmaker","Buyers, suppliers and partners","Compradores, proveedores y socios"],
  ["writing","¶","Word Wizard","Word Wizard","Writing, proposals and reports","Redacción, propuestas e informes"],
  ["documents","▤","Document Magic","Document Magic","Professional documents and quality checks","Documentos profesionales y control de calidad"],
  ["radar","◉","Radar Room","Radar Room","Monitoring and market intelligence","Seguimiento e inteligencia de mercado"],
  ["brain","✧","Brain Factory","Brain Factory","Analysis, strategy and planning","Análisis, estrategia y planificación"]
] as const;

const words = {
 en:{home:"Home",workspace:"Your workspace",greeting:"Good to have you here.",intro:"What would you like to accomplish today?",areas:"Work areas",ask:"Tell Alex what you want to get done…",create:"Create task",ready:"Foundation ready",status:"V001 foundation · In development",free:"Free forever",notReady:"Alex execution is not connected yet",notReadyText:"This interface is live. The ChatGPT execution route and connected services are being integrated and tested before being enabled.",recent:"Your work",empty:"Your workspace starts here",emptyText:"When you begin a task, your work and its progress will appear here.",personalise:"Personalise your workspace",personaliseText:"Vectra works without setup. A little context can help Alex work more effectively.",language:"Language",goal:"What matters most right now?",goalHint:"A goal, project or problem you want to work on",save:"Save preferences",skip:"Not now",back:"Back to home",privacy:"Your accounts and connections remain yours. Connect them only when you choose.",area:"Capability area"},
 es:{home:"Inicio",workspace:"Tu espacio de trabajo",greeting:"Qué bueno tenerte aquí.",intro:"¿Qué te gustaría lograr hoy?",areas:"Áreas de trabajo",ask:"Cuéntale a Alex qué quieres conseguir…",create:"Crear tarea",ready:"Base lista",status:"Base V001 · En desarrollo",free:"Gratis para siempre",notReady:"La ejecución de Alex aún no está conectada",notReadyText:"Esta interfaz está activa. La vía de ejecución de ChatGPT y los servicios conectados se están integrando y probando antes de habilitarlos.",recent:"Tu trabajo",empty:"Tu espacio comienza aquí",emptyText:"Cuando inicies una tarea, tu trabajo y su progreso aparecerán aquí.",personalise:"Personaliza tu espacio",personaliseText:"Vectra funciona sin configuración. Un poco de contexto puede ayudar a Alex a trabajar mejor.",language:"Idioma",goal:"¿Qué es lo más importante ahora?",goalHint:"Una meta, proyecto o problema en el que quieras trabajar",save:"Guardar preferencias",skip:"Ahora no",back:"Volver al inicio",privacy:"Tus cuentas y conexiones siguen siendo tuyas. Conéctalas solo cuando tú lo decidas.",area:"Área de capacidad"}
};

export default function App(){
 const [initial]=useState(()=>readPreferences());
 const [lang,setLang]=useState<Lang>(initial?.lang==="es"?"es":"en");
 const [active,setActive]=useState("home");
 const [setup,setSetup]=useState(false);
 const [goal,setGoal]=useState<string>(typeof initial?.goal==="string"?initial.goal:"");
 const [savedGoal,setSavedGoal]=useState<string>(typeof initial?.goal==="string"?initial.goal:"");
 const [draft,setDraft]=useState("");
 const [notice,setNotice]=useState("");
 const t=words[lang];
 const selected=areas.find(a=>a[0]===active);
 function persistPreferences(nextLang:Lang,nextGoal:string){try{localStorage.setItem("vectra-pwe-v001",JSON.stringify({lang:nextLang,goal:nextGoal,updatedAt:new Date().toISOString()}));}catch{setNotice(lang==="en"?"This browser could not save preferences.":"Este navegador no pudo guardar las preferencias.");}}
 function changeLanguage(next:Lang){setLang(next);persistPreferences(next,goal);}
 function createTask(){if(!draft.trim())return;setNotice(lang==="en"?"Task brief captured locally. Alex execution is not connected yet.":"Tarea registrada localmente. La ejecución de Alex aún no está conectada.");setDraft("");}
 return <div className="app-shell">
  <aside className="sidebar">
   <button className="brand" onClick={()=>setActive("home")}><span className="brand-mark">V</span><span><b>VECTRA</b><small>APPS</small></span></button>
   <div className="side-label">{t.workspace}</div>
   <button className={active==="home"?"nav-item active":"nav-item"} onClick={()=>setActive("home")}><span>⌂</span>{t.home}</button>
   <div className="side-label section-label">{t.areas}</div>
   {areas.map(a=><button key={a[0]} className={active===a[0]?"nav-item active":"nav-item"} onClick={()=>setActive(a[0])}><span>{a[1]}</span>{lang==="en"?a[2]:a[3]}</button>)}
   <div className="sidebar-bottom"><span className="free-dot"/> {t.free}<small>{t.status}</small></div>
  </aside>
  <main className="main">
   <header className="topbar"><div className="mobile-brand"><span className="brand-mark">V</span><b>VECTRA APPS</b></div><div className="top-actions"><button className="language" onClick={()=>changeLanguage(lang==="en"?"es":"en")}>{lang==="en"?"ES · Español":"EN · English"}</button><button className="avatar" onClick={()=>setSetup(true)}>A</button></div></header>
   {active==="home"?<div className="content">
    <div className="welcome-row"><div><div className="eyebrow">{t.workspace}</div><h1>{t.greeting}</h1><p className="lead">{t.intro}</p></div><div className="status-pill"><span/>{t.ready}</div></div>
    <section className="alex-panel"><div className="alex-heading"><div className="alex-symbol">A</div><div><b>Alex</b><small>{lang==="en"?"Your Vectra intelligence":"Tu inteligencia Vectra"}</small></div></div>
     <p className="alex-message">{lang==="en"?"I'm here to help you investigate, analyse, plan and create. Tell me the outcome you're looking for, and we'll work towards it.":"Estoy aquí para ayudarte a investigar, analizar, planificar y crear. Cuéntame qué resultado buscas y trabajaremos para conseguirlo."}</p>
     <div className="composer"><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t.ask} rows={2}/><button disabled={!draft.trim()} onClick={createTask}>{t.create} ↗</button></div>
     <div className="execution-note"><span className="info-icon">i</span><div><b>{t.notReady}</b><small>{t.notReadyText}</small></div></div>{notice&&<div className="notice" role="status">{notice}</div>}
    </section>
    <div className="section-heading"><div><h2>{t.areas}</h2><p>{lang==="en"?"Specialist work areas, one shared Alex.":"Áreas especializadas, un solo Alex compartido."}</p></div><span>9 {lang==="en"?"areas":"áreas"}</span></div>
    <div className="capability-grid">{areas.map(a=><button className="capability-card" key={a[0]} onClick={()=>setActive(a[0])}><span className="cap-icon">{a[1]}</span><b>{lang==="en"?a[2]:a[3]}</b><small>{lang==="en"?a[4]:a[5]}</small><span className="card-arrow">↗</span></button>)}</div>
    <section className="empty-work"><div className="empty-icon">▤</div><div><b>{t.empty}</b><p>{savedGoal||t.emptyText}</p></div><button className="text-button" onClick={()=>setSetup(true)}>{t.personalise} ↗</button></section>
    <footer>{t.privacy}<span>VECTRA APPS · V001</span></footer>
   </div>:<div className="content section-view"><button className="back-button" onClick={()=>setActive("home")}>← {t.back}</button><div className="section-hero"><span className="large-cap-icon">{selected?.[1]}</span><div className="eyebrow">{t.area}</div><h1>{lang==="en"?selected?.[2]:selected?.[3]}</h1><p className="lead">{lang==="en"?selected?.[4]:selected?.[5]}</p></div><div className="coming-panel"><div className="status-pill"><span/>{t.status}</div><h2>{t.notReady}</h2><p>{t.notReadyText}</p><button className="primary-button" onClick={()=>setActive("home")}>{t.back}</button></div></div>}
  </main>
  {setup&&<div className="modal-backdrop" onClick={()=>setSetup(false)}><section className="setup-modal" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true"><button className="modal-close" onClick={()=>setSetup(false)}>×</button><div className="eyebrow">VECTRA · PWE</div><h2>{t.personalise}</h2><p>{t.personaliseText}</p><label>{t.language}</label><div className="language-choice"><button className={lang==="en"?"chosen":""} onClick={()=>changeLanguage("en")}>English</button><button className={lang==="es"?"chosen":""} onClick={()=>changeLanguage("es")}>Español</button></div><label htmlFor="goal">{t.goal}</label><textarea id="goal" value={goal} onChange={e=>setGoal(e.target.value)} placeholder={t.goalHint} rows={3}/><button className="primary-button full" onClick={()=>{const nextGoal=goal.trim();setSavedGoal(nextGoal);persistPreferences(lang,nextGoal);setSetup(false);}}>{t.save}</button><button className="skip-button" onClick={()=>setSetup(false)}>{t.skip}</button></section></div>}
 </div>;
}
