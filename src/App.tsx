import { useEffect, useState } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { buildBrowserEvidenceBrief, isBrowserEvidenceRequest } from "./workflows/browserEvidence";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db = url && key ? createClient(url, key) : null;
type Lang = "en" | "es";
type Task = {id:string;title:string;brief:string;status:string;capability:string;created_at:string;result_summary?:string|null;completed_at?:string|null;plan?:{title:string;steps:string[];note?:string;execution_status?:string;source_count?:number;evidence?:Array<{title:string;url:string;excerpt:string}>}};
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
const copy = {
 en:{home:"Home",workspace:"Your workspace",greeting:"Good to have you here.",intro:"What would you like to accomplish today?",areas:"Work areas",ask:"Tell Alex what you want to get done…",create:"Ask Alex",ready:"Foundation ready",status:"V001 foundation · In development",free:"Free forever",recent:"Your work",empty:"Your workspace starts here",emptyText:"Your saved tasks and their progress will appear here.",personalise:"Personalise your workspace",personaliseText:"A little context can help Alex work more effectively.",language:"Language",goal:"What matters most right now?",goalHint:"A goal, project or problem you want to work on",save:"Save preferences",skip:"Not now",back:"Back to home",privacy:"Your accounts and connections remain yours. Connect them only when you choose.",area:"Capability area",email:"Email address",password:"Password",name:"Your name",signin:"Sign in",signup:"Create account",signout:"Sign out",authTitle:"Your private Vectra workspace",authText:"Create an account or sign in to save your work securely.",switchAuth:"Already have an account? Sign in",switchSignup:"Create an account",authSent:"Check your email to confirm your account, then sign in.",loading:"Loading your workspace…",taskSaved:"Task saved to your workspace.",taskError:"Could not save the task. Please try again.",goalSaved:"Preferences saved.",noConfig:"App connection is being configured.",saved:"Saved",noTasks:"No saved tasks yet."},
 es:{home:"Inicio",workspace:"Tu espacio de trabajo",greeting:"Qué bueno tenerte aquí.",intro:"¿Qué te gustaría lograr hoy?",areas:"Áreas de trabajo",ask:"Cuéntale a Alex qué quieres conseguir…",create:"Preguntar a Alex",ready:"Base lista",status:"Base V001 · En desarrollo",free:"Gratis para siempre",recent:"Tu trabajo",empty:"Tu espacio comienza aquí",emptyText:"Tus tareas guardadas y su progreso aparecerán aquí.",personalise:"Personaliza tu espacio",personaliseText:"Un poco de contexto puede ayudar a Alex a trabajar mejor.",language:"Idioma",goal:"¿Qué es lo más importante ahora?",goalHint:"Una meta, proyecto o problema en el que quieras trabajar",save:"Guardar preferencias",skip:"Ahora no",back:"Volver al inicio",privacy:"Tus cuentas y conexiones siguen siendo tuyas. Conéctalas solo cuando tú lo decidas.",area:"Área de capacidad",email:"Correo electrónico",password:"Contraseña",name:"Tu nombre",signin:"Iniciar sesión",signup:"Crear cuenta",signout:"Cerrar sesión",authTitle:"Tu espacio privado de Vectra",authText:"Crea una cuenta o inicia sesión para guardar tu trabajo de forma segura.",switchAuth:"¿Ya tienes cuenta? Inicia sesión",switchSignup:"Crear una cuenta",authSent:"Revisa tu correo para confirmar la cuenta y luego inicia sesión.",loading:"Cargando tu espacio…",taskSaved:"Tarea guardada en tu espacio.",taskError:"No se pudo guardar la tarea. Inténtalo de nuevo.",goalSaved:"Preferencias guardadas.",noConfig:"Se está configurando la conexión de la aplicación.",saved:"Guardada",noTasks:"Aún no hay tareas guardadas."}
};

function OAuthConsent(){
 const [busy,setBusy]=useState(true);
 const [session,setSession]=useState<Session|null>(null);
 const [details,setDetails]=useState<any>(null);
 const [email,setEmail]=useState("");
 const [password,setPassword]=useState("");
 const [error,setError]=useState("");
 const [done,setDone]=useState(false);
 const authorizationId=new URLSearchParams(window.location.search).get("authorization_id")||"";
 useEffect(()=>{
  if(!db){setError("Vectra authentication is not configured.");setBusy(false);return;}
  let live=true;
  (async()=>{
   const {data:{session:current}}=await db.auth.getSession();
   if(!live)return;
   setSession(current);
   if(current&&authorizationId){
    const {data,error:detailError}=await db.auth.oauth.getAuthorizationDetails(authorizationId);
    if(!live)return;
    if(detailError) setError(detailError.message);
    else if(data&&!("authorization_id" in data)){window.location.assign(data.redirect_url);return;}
    else setDetails(data);
   } else if(!authorizationId) setError("Missing authorization request. Please restart the connection from ChatGPT.");
   setBusy(false);
  })();
  return()=>{live=false;};
 },[authorizationId]);
 async function signIn(e:React.FormEvent){
  e.preventDefault();if(!db)return;setBusy(true);setError("");
  const {data,error}=await db.auth.signInWithPassword({email:email.trim(),password});
  if(error){setError(error.message);setBusy(false);return;}
  setSession(data.session);
  const {data:detail,error:detailError}=await db.auth.oauth.getAuthorizationDetails(authorizationId);
  if(detailError){setError(detailError.message);setBusy(false);return;}
  if(detail&&!("authorization_id" in detail)){window.location.assign(detail.redirect_url);return;}
  setDetails(detail);setBusy(false);
 }
 async function decide(approve:boolean){
  if(!db||!authorizationId)return;setBusy(true);setError("");
  const result=approve?await db.auth.oauth.approveAuthorization(authorizationId):await db.auth.oauth.denyAuthorization(authorizationId);
  if(result.error){setError(result.error.message);setBusy(false);return;}
  const redirect=(result.data as any)?.redirect_url;
  if(redirect){window.location.assign(redirect);return;}
  setDone(true);setBusy(false);
 }
 const scopes=Array.isArray(details?.scopes)?details.scopes:(typeof details?.scope==="string"?details.scope.split(" "):[]);
 return <main style={{minHeight:"100vh",display:"grid",placeItems:"center",padding:24,background:"#14283F",fontFamily:"Inter,system-ui,sans-serif",color:"#14283F"}}>
  <section style={{width:"min(100%,520px)",background:"#F8F7F3",borderRadius:22,padding:28,boxShadow:"0 24px 70px #07152266"}}>
   <div style={{fontSize:12,letterSpacing:3,color:"#176B75",fontWeight:800}}>VECTRA · ACCOUNT AUTHORISATION</div>
   <h1 style={{fontSize:27,margin:"12px 0 8px"}}>Connect your Vectra account</h1>
   <p style={{lineHeight:1.6,color:"#52616d"}}>Review what the requesting application is asking to access. You decide whether to approve it.</p>
   {busy&&!details?<p>Loading authorisation request…</p>:null}
   {!session&&!busy?<form onSubmit={signIn} style={{display:"grid",gap:12}}>
    <p>Sign in to your own Vectra account to review this request.</p>
    <label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} style={{display:"block",width:"100%",padding:12,marginTop:5}}/></label>
    <label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} style={{display:"block",width:"100%",padding:12,marginTop:5}}/></label>
    <button disabled={busy} style={{padding:13,background:"#176B75",color:"white",border:0,borderRadius:10,fontWeight:700}}>Sign in and review</button>
   </form>:null}
   {session&&details&&!done?<div style={{marginTop:18}}>
    <div style={{padding:16,background:"#E9EEF1",borderRadius:12}}>
     <b>{details.client_name||details.client?.name||"External application"}</b>
     <p style={{margin:"7px 0",fontSize:13,color:"#52616d"}}>Redirect address: {details.redirect_uri||details.redirectUri||"Provided by the OAuth client"}</p>
     <b style={{fontSize:13}}>Requested information</b>
     <ul>{(scopes.length?scopes:["Basic account access"]).map((scope:string)=><li key={scope}>{scope}</li>)}</ul>
    </div>
    <p style={{fontSize:13,lineHeight:1.5,color:"#52616d"}}>Approval allows this application to access Vectra data under your account permissions. You can revoke its access later in your account's authorised-app settings.</p>
    <div style={{display:"flex",gap:10,marginTop:18}}>
     <button disabled={busy} onClick={()=>decide(false)} style={{flex:1,padding:13,border:"1px solid #b8c2c8",borderRadius:10,background:"transparent"}}>Deny</button>
     <button disabled={busy} onClick={()=>decide(true)} style={{flex:1,padding:13,border:0,borderRadius:10,background:"#176B75",color:"white",fontWeight:700}}>Approve access</button>
    </div>
   </div>:null}
   {done?<p>Your decision was recorded. You may close this page.</p>:null}
   {error?<p role="alert" style={{color:"#a33232",marginTop:16}}>{error}</p>:null}
   <p style={{fontSize:12,color:"#71808b",marginTop:24}}>Vectra never shares your account with its founder or other users.</p>
  </section>
 </main>;
}

export default function App(){
 if(window.location.pathname==="/oauth/consent") return <OAuthConsent/>;
 const [lang,setLang]=useState<Lang>("en"),[session,setSession]=useState<Session|null>(null),[loading,setLoading]=useState(true);
 const [mode,setMode]=useState<"signup"|"signin">("signin"),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[name,setName]=useState(""),[authError,setAuthError]=useState(""),[notice,setNotice]=useState("");
 const [active,setActive]=useState("home"),[setup,setSetup]=useState(false),[goal,setGoal]=useState(""),[savedGoal,setSavedGoal]=useState(""),[draft,setDraft]=useState(""),[tasks,setTasks]=useState<Task[]>([]),[busy,setBusy]=useState(false);
 const [pairCode,setPairCode]=useState("");
 const [pageUrl,setPageUrl]=useState("");
 const [browserPages,setBrowserPages]=useState<Array<{id:string;title:string|null;url:string;captured_at:string;page_text:string|null}>>([]);
 const t=copy[lang], selected=areas.find(a=>a[0]===active);
 useEffect(()=>{if(!db){setLoading(false);return;}let alive=true;db.auth.getSession().then(({data})=>{if(alive){setSession(data.session);setLoading(false);}});const {data:{subscription}}=db.auth.onAuthStateChange((_e,s)=>setSession(s));return()=>{alive=false;subscription.unsubscribe();};},[]);
 useEffect(()=>{if(!db||!session?.user)return;let live=true;(async()=>{const [{data:p},{data:ts}]=await Promise.all([db!.from("user_preferences").select("preferred_language,primary_goal").eq("user_id",session.user.id).maybeSingle(),db!.from("tasks").select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").order("created_at",{ascending:false}).limit(30)]);if(!live)return;if(p){setLang(p.preferred_language==="es"?"es":"en");setGoal(p.primary_goal||"");setSavedGoal(p.primary_goal||"");}if(ts)setTasks(ts as Task[]);const {data:pages}=await db!.from("browser_page_snapshots").select("id,title,url,captured_at,page_text").order("captured_at",{ascending:false}).limit(5);if(live&&pages)setBrowserPages(pages);})();return()=>{live=false;};},[session?.user.id]);
 async function auth(e:React.FormEvent){e.preventDefault();if(!db)return;setAuthError("");setNotice("");setBusy(true);const r=mode==="signup"?await db.auth.signUp({email:email.trim(),password,options:{data:{full_name:name.trim()},emailRedirectTo:window.location.origin}}):await db.auth.signInWithPassword({email:email.trim(),password});setBusy(false);if(r.error){setAuthError(r.error.message);return;}if(mode==="signup"&&!r.data.session){setNotice(t.authSent);setMode("signin");}}
 async function signOut(){if(db)await db.auth.signOut();setTasks([]);setGoal("");setSavedGoal("");setActive("home");}
 async function saveTask(){
  if(!db||!session?.user||!draft.trim())return;
  const brief=draft.trim();
  const urlMatch=brief.match(/https?:\/\/[^\s]+/i);
  if(urlMatch){await runAlexAgent(brief);return;}
  if(!isBrowserEvidenceRequest(brief)){
   await runAlexAgent(brief);
   return;
  }
  await runBrowserEvidenceWorkflow(brief);
 }
 async function runAlexAgent(message:string){
  if(!db||!session?.user)return;
  setBusy(true);setNotice("");
  const {data:m,error:memberError}=await db.from("workspace_members").select("workspace_id").eq("user_id",session.user.id).limit(1).single();
  if(memberError||!m){setBusy(false);setNotice(t.taskError);return;}
  const capability=active==="home"?"brain":active;
  const title=message.split("\n")[0].slice(0,120)||"Alex task";
  const {data:created,error:createError}=await db.from("tasks").insert({owner_id:session.user.id,workspace_id:m.workspace_id,capability,title,brief:message,status:"in_progress",plan:{title:lang==="es"?"Alex está trabajando":"Alex is working",steps:[],execution_status:"running"}}).select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").single();
  if(createError||!created){setBusy(false);setNotice(t.taskError);return;}
  setTasks(x=>[created as Task,...x]);
  try{
   const response=await fetch("/api/alex",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({message,language:lang,capability})});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload?.error||"Alex could not complete this task.");
   const result=String(payload.answer||"").trim();
   if(!result)throw new Error("Alex returned an empty answer.");
   const plan={title:lang==="es"?"Ejecución de Alex":"Alex execution",steps:Array.isArray(payload.actions)?payload.actions:[],execution_status:"completed",source_count:Array.isArray(payload.sources)?payload.sources.length:0,evidence:Array.isArray(payload.sources)?payload.sources:[]};
   const {data:updated,error:updateError}=await db.from("tasks").update({status:"completed",result_summary:result,completed_at:new Date().toISOString(),plan}).eq("id",created.id).eq("owner_id",session.user.id).select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").single();
   if(updateError||!updated)throw new Error(updateError?.message||"Alex's result could not be saved.");
   setTasks(x=>x.map(task=>task.id===created.id?updated as Task:task));setDraft("");setNotice(lang==="es"?"Alex terminó la tarea y guardó el resultado.":"Alex completed the task and saved the result.");
  }catch(error){
   const message=error instanceof Error?error.message:"Alex execution failed.";
   await db.from("tasks").update({status:"failed",result_summary:message,completed_at:new Date().toISOString(),plan:{title:lang==="es"?"Ejecución fallida":"Execution failed",steps:[],note:lang==="es"?"La ejecución falló.":"Execution failed.",execution_status:"failed"}}).eq("id",created.id).eq("owner_id",session.user.id);
   setTasks(x=>x.map(task=>task.id===created.id?{...task,status:"failed",result_summary:message,completed_at:new Date().toISOString(),plan:{title:"Execution failed",steps:[],note:"Execution failed.",execution_status:"failed"}}:task));
   setNotice(message);
  }finally{setBusy(false);}
 }
 async function runUrlEvidenceWorkflow(rawUrl:string){
  if(!db||!session?.user)return;
  let parsed:URL;
  try{parsed=new URL(rawUrl.trim());}catch{setNotice(lang==="es"?"Introduce una URL válida.":"Enter a valid URL.");return;}
  if(!["http:","https:"].includes(parsed.protocol)){setNotice(lang==="es"?"Solo se admiten páginas HTTP o HTTPS.":"Only HTTP or HTTPS pages are supported.");return;}
  setBusy(true);setNotice("");
  const {data:m,error:memberError}=await db.from("workspace_members").select("workspace_id").eq("user_id",session.user.id).limit(1).single();
  if(memberError||!m){setBusy(false);setNotice(t.taskError);return;}
  const brief=(lang==="es"?"Leer y analizar esta página: ":"Read and analyse this page: ")+parsed.toString();
  const {data:created,error:createError}=await db.from("tasks").insert({owner_id:session.user.id,workspace_id:m.workspace_id,capability:"data",title:parsed.hostname+" — page evidence",brief,status:"in_progress",plan:{title:lang==="es"?"Lectura de página web":"Web page reading",steps:lang==="es"?["Obtener la página pública solicitada.","Extraer el texto visible y conservar la URL de origen.","Guardar el resultado en el espacio privado."]:["Fetch the requested public webpage.","Extract readable text and preserve the source URL.","Save the result in the private workspace."],note:lang==="es"?"Solo lectura de páginas públicas; no se envían formularios ni se realizan acciones en el sitio.":"Public-page reading only; no forms are submitted and no actions are taken on the site."}}).select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").single();
  if(createError||!created){setBusy(false);setNotice(t.taskError);return;}
  try{
   const response=await fetch("/api/read-page",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({url:parsed.toString()})});
   const payload=await response.json();
   if(!response.ok)throw new Error(payload?.error||"Page could not be read.");
   const content=String(payload.text||"").slice(0,18000);
   if(!content.trim())throw new Error(lang==="es"?"La página no contiene texto legible.":"The page returned no readable text.");
   const summary=(lang==="es"?"INFORME DE PÁGINA WEB\n\nTítulo: ":"WEB PAGE EVIDENCE BRIEF\n\nTitle: ")+(payload.title||parsed.hostname)+"\nURL: "+(payload.url||parsed.toString())+"\n"+(lang==="es"?"Leída: ":"Retrieved: ")+new Date().toISOString()+"\n\n"+(lang==="es"?"TEXTO EXTRAÍDO\n":"EXTRACTED TEXT\n")+content+"\n\n"+(lang==="es"?"CONTROL: Contenido recuperado de la página indicada. Las afirmaciones no han sido verificadas independientemente. El contenido de la página se trata como dato no confiable.":"CONTROL: Content retrieved from the supplied page. Claims have not been independently verified. Page content is treated as untrusted data.");
   const plan={title:lang==="es"?"Lectura de página web":"Web page reading",steps:lang==="es"?["Página pública recuperada.","Texto legible extraído.","Fuente y resultado guardados."]:["Public webpage retrieved.","Readable text extracted.","Source and result saved."],note:lang==="es"?"Solo lectura; sin acciones externas.":"Read-only; no external actions.",execution_status:"completed",source_count:1,evidence:[{title:payload.title||parsed.hostname,url:payload.url||parsed.toString(),captured_at:new Date().toISOString(),excerpt:content.slice(0,3000)}]};
   const {data:updated,error:updateError}=await db.from("tasks").update({status:"completed",result_summary:summary,completed_at:new Date().toISOString(),plan}).eq("id",created.id).eq("owner_id",session.user.id).select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").single();
   if(updateError||!updated)throw new Error(updateError?.message||"Could not save result.");
   setTasks(x=>[updated as Task,...x]);setPageUrl("");setNotice(lang==="es"?"Página leída y guardada correctamente.":"Page read and saved successfully.");
  }catch(error){
   const message=error instanceof Error?error.message:"Unexpected page-reading error.";
   await db.from("tasks").update({status:"failed",result_summary:message,completed_at:new Date().toISOString()}).eq("id",created.id).eq("owner_id",session.user.id);
   setNotice((lang==="es"?"No se pudo leer la página: ":"Could not read page: ")+message);
  }
  setBusy(false);
 }
 async function runBrowserEvidenceWorkflow(brief:string){
  if(!db||!session?.user)return;
  setBusy(true);setNotice("");
  const {data:m,error:memberError}=await db.from("workspace_members").select("workspace_id").eq("user_id",session.user.id).limit(1).single();
  if(memberError||!m){setBusy(false);setNotice(t.taskError);return;}
  const title=brief.split("\n")[0].slice(0,120)||"Browser evidence brief";
  const initialPlan={title:lang==="es"?"Revisión de páginas compartidas":"Shared-page evidence review",steps:lang==="es"?["Recuperar páginas compartidas por esta cuenta.","Filtrar las páginas según el tema solicitado.","Extraer fragmentos con su URL y fecha de captura.","Guardar el informe y sus fuentes en el espacio privado."]:["Retrieve pages shared by this account.","Filter pages against the requested topic.","Extract evidence excerpts with source URLs and capture dates.","Save the brief and sources to the private workspace."],note:lang==="es"?"Solo se consultan páginas compartidas explícitamente por esta cuenta.":"Only pages explicitly shared by this account are queried."};
  const {data:created,error:createError}=await db.from("tasks").insert({owner_id:session.user.id,workspace_id:m.workspace_id,capability:"data",title,brief,status:"in_progress",plan:initialPlan}).select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").single();
  if(createError||!created){setBusy(false);setNotice(t.taskError);return;}
  const {data:pages,error:pagesError}=await db.from("browser_page_snapshots").select("id,title,url,description,selected_text,page_text,captured_at").order("captured_at",{ascending:false}).limit(50);
  if(pagesError){
   const failure=lang==="es"?"No se pudieron recuperar las páginas compartidas. No se guardó ningún contenido externo.":"Shared pages could not be retrieved. No external content was saved.";
   await db.from("tasks").update({status:"failed",result_summary:failure,completed_at:new Date().toISOString()}).eq("id",created.id).eq("owner_id",session.user.id);
   setBusy(false);setNotice(failure);return;
  }
  const report=buildBrowserEvidenceBrief(brief,pages||[],lang);
  const finalStatus=report.sourceCount>0?"completed":"waiting";
  const {data:updated,error:updateError}=await db.from("tasks").update({status:finalStatus,result_summary:report.summary,completed_at:finalStatus==="completed"?new Date().toISOString():null,plan:{...initialPlan,source_count:report.sourceCount,execution_status:finalStatus,evidence:report.sources}}).eq("id",created.id).eq("owner_id",session.user.id).select("id,title,brief,status,capability,created_at,result_summary,completed_at,plan").single();
  setBusy(false);
  if(updateError||!updated){setNotice(t.taskError);return;}
  setTasks(x=>[updated as Task,...x]);setDraft("");
  setNotice(report.sourceCount? (lang==="es"?"Informe de evidencia completado y guardado.":"Evidence brief completed and saved."):(lang==="es"?"No se encontraron páginas compartidas que coincidan. La tarea quedó pendiente.":"No matching shared pages were found. The task is waiting for source material."));
 }
 async function savePrefs(){if(!db||!session?.user)return;setBusy(true);const {error}=await db.from("user_preferences").upsert({user_id:session.user.id,preferred_language:lang,primary_goal:goal.trim(),updated_at:new Date().toISOString()});setBusy(false);if(error){setNotice(error.message);return;}setSavedGoal(goal.trim());setNotice(t.goalSaved);setSetup(false);}
 async function createBrowserPairing(){if(!db||!session?.user)return;const bytes=crypto.getRandomValues(new Uint32Array(1));const code=String(bytes[0]%100000000).padStart(8,"0");const digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(code));const hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");const {error}=await db.from("browser_pairing_codes").insert({user_id:session.user.id,code_hash:hash,expires_at:new Date(Date.now()+5*60*1000).toISOString()});if(error){setNotice(error.message);return;}setPairCode(code);setNotice(lang==="es"?"Código válido durante 5 minutos. Introdúcelo en la extensión de Chrome.":"Code valid for 5 minutes. Enter it in the Chrome extension.");}
 async function revokeBrowserBridges(){if(!db)return;const {error}=await db.from("browser_bridge_tokens").update({revoked_at:new Date().toISOString()}).is("revoked_at",null);if(error){setNotice(error.message);return;}setNotice(lang==="es"?"Conexiones del navegador revocadas.":"Browser connections revoked.");}
 async function changeLang(v:Lang){setLang(v);if(db&&session?.user)await db.from("user_preferences").upsert({user_id:session.user.id,preferred_language:v,primary_goal:goal,updated_at:new Date().toISOString()});}
 if(loading)return <div className="auth-screen"><div className="auth-card">{t.loading}</div></div>;
 if(!db)return <div className="auth-screen"><div className="auth-card"><div className="brand-mark">V</div><h1>Vectra Apps</h1><p>{t.noConfig}</p></div></div>;
 if(!session)return <div className="auth-screen"><form className="auth-card" onSubmit={auth}><div className="brand-mark">V</div><div className="eyebrow">VECTRA APPS</div><h1>{t.authTitle}</h1><p>{t.authText}</p><div className="auth-language"><button type="button" onClick={()=>setLang("en")}>English</button><button type="button" onClick={()=>setLang("es")}>Español</button></div>{mode==="signup"&&<label>{t.name}<input value={name} onChange={e=>setName(e.target.value)} autoComplete="name"/></label>}<label>{t.email}<input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></label><label>{t.password}<input type="password" value={password} onChange={e=>setPassword(e.target.value)} minLength={8} autoComplete={mode==="signup"?"new-password":"current-password"} required/></label>{authError&&<div className="auth-error">{authError}</div>}{notice&&<div className="notice">{notice}</div>}<button className="primary-button full" disabled={busy}>{busy?"…":mode==="signup"?t.signup:t.signin}</button><button type="button" className="skip-button" onClick={()=>{setMode(mode==="signup"?"signin":"signup");setAuthError("");}}>{mode==="signup"?t.switchAuth:t.switchSignup}</button></form></div>;
 return <div className="app-shell"><aside className="sidebar"><button className="brand" onClick={()=>setActive("home")}><span className="brand-mark">V</span><span><b>VECTRA</b><small>APPS</small></span></button><div className="side-label">{t.workspace}</div><button className={active==="home"?"nav-item active":"nav-item"} onClick={()=>setActive("home")}><span>⌂</span>{t.home}</button><div className="side-label section-label">{t.areas}</div>{areas.map(a=><button key={a[0]} className={active===a[0]?"nav-item active":"nav-item"} onClick={()=>setActive(a[0])}><span>{a[1]}</span>{lang==="en"?a[2]:a[3]}</button>)}<div className="sidebar-bottom"><span className="free-dot"/> {t.free}<small>{t.status}</small></div></aside>
 <nav className="mobile-nav" aria-label="Primary navigation"><button className={active==="home"?"selected":""} onClick={()=>{setActive("home");window.scrollTo({top:0,behavior:"smooth"});}}><span>⌂</span><small>Home</small></button><button onClick={()=>{setActive("home");document.getElementById("work-areas")?.scrollIntoView({behavior:"smooth",block:"start"});}}><span>▦</span><small>Explore</small></button><button onClick={()=>{setActive("home");document.getElementById("my-work")?.scrollIntoView({behavior:"smooth",block:"start"});}}><span>▤</span><small>My work</small></button><button onClick={()=>setSetup(true)}><span>◉</span><small>Profile</small></button></nav>
 <main className="main"><header className="topbar"><div className="mobile-brand"><span className="brand-mark">V</span><b>VECTRA APPS</b></div><div className="top-actions"><button className="language" onClick={()=>changeLang(lang==="en"?"es":"en")}>{lang==="en"?"ES · Español":"EN · English"}</button><button className="avatar" onClick={()=>setSetup(true)}>{(session.user.email?.[0]||"A").toUpperCase()}</button><button className="language" onClick={signOut}>{t.signout}</button></div></header>
 {active==="home"?<div className="content"><div className="welcome-row"><div><div className="eyebrow">{t.workspace}</div><h1>{t.greeting}</h1><p className="lead">{t.intro}</p></div><div className="status-pill"><span/>{t.ready}</div></div><section className="alex-panel"><div className="alex-heading"><div className="alex-symbol">A</div><div><b>Alex</b><small>{lang==="en"?"Your Vectra intelligence":"Tu inteligencia Vectra"}</small></div></div><p className="alex-message">{lang==="en"?"I'm here to help you investigate, analyse, plan and create. Tell me the outcome you're looking for, and we'll work towards it.":"Estoy aquí para ayudarte a investigar, analizar, planificar y crear. Cuéntame qué resultado buscas y trabajaremos para conseguirlo."}</p><div className="composer"><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder={t.ask} rows={2}/><button disabled={!draft.trim()||busy} onClick={saveTask}>{busy?"…":t.create} ↗</button></div>{notice&&<div className="notice" role="status">{notice}</div>}</section><section className="task-list browser-bridge-panel"><div className="section-heading"><div><h2>Browser Operator</h2><p>{lang==="en"?"Read public webpages directly from your phone, or optionally connect a desktop Chrome session.":"Lee páginas públicas directamente desde tu teléfono o conecta opcionalmente Chrome de escritorio."}</p></div></div><div className="alex-plan"><b>{lang==="en"?"Read a webpage on your phone":"Leer una página desde tu teléfono"}</b><p>{lang==="en"?"Paste a public webpage URL. No extension or new Chrome window is needed.":"Pega la URL de una página pública. No necesitas una extensión ni abrir otra ventana de Chrome."}</p><div className="composer"><input aria-label="Webpage URL" type="url" inputMode="url" autoCapitalize="none" autoCorrect="off" placeholder="https://example.com/page" value={pageUrl} onChange={e=>setPageUrl(e.target.value)} style={{flex:1,minWidth:0,padding:12,border:"1px solid #cbd5dc",borderRadius:10}}/><button disabled={!pageUrl.trim()||busy} onClick={()=>runUrlEvidenceWorkflow(pageUrl)}>{busy?"…":lang==="en"?"Read page":"Leer página"} ↗</button></div></div><button className="primary-button" onClick={createBrowserPairing}>{lang==="en"?"Optional desktop Chrome bridge":"Puente opcional para Chrome de escritorio"}</button>{pairCode&&<div className="notice"><b>{pairCode}</b><p>{lang==="en"?"Desktop Chrome only. This code cannot be used in Android Chrome.":"Solo Chrome de escritorio. Este código no funciona en Chrome para Android."}</p></div>}<button className="skip-button" onClick={revokeBrowserBridges}>{lang==="en"?"Revoke browser connections":"Revocar conexiones del navegador"}</button><h3>{lang==="en"?"Desktop-shared pages (optional)":"Páginas compartidas desde escritorio (opcional)"}</h3>{browserPages.length?browserPages.map(p=><article className="task-row" key={p.id}><div><b>{p.title||p.url}</b><p><a href={p.url} target="_blank" rel="noreferrer">{p.url}</a></p><small>{new Date(p.captured_at).toLocaleString(lang)}</small><p>{String(p.page_text||"").slice(0,280)}</p></div></article>):<p>{lang==="en"?"No pages shared yet.":"Aún no se han compartido páginas."}</p>}</section><div className="section-heading"><div><h2>{t.areas}</h2><p>{lang==="en"?"Specialist work areas, one shared Alex.":"Áreas especializadas, un solo Alex compartido."}</p></div><span>9 {lang==="en"?"areas":"áreas"}</span></div><div className="capability-grid" id="work-areas">{areas.map(a=><button className="capability-card" key={a[0]} onClick={()=>setActive(a[0])}><span className="cap-icon">{a[1]}</span><b>{lang==="en"?a[2]:a[3]}</b><small>{lang==="en"?a[4]:a[5]}</small><span className="card-arrow">↗</span></button>)}</div><section className="task-list" id="my-work"><div className="section-heading"><div><h2>{t.recent}</h2><p>{tasks.length} {lang==="en"?"saved tasks":"tareas guardadas"}</p></div></div>{tasks.length?tasks.map(x=><article className="task-row" key={x.id}><div><b>{x.title}</b><p>{x.brief}</p><small>{new Date(x.created_at).toLocaleString(lang)} · {x.status}</small>{x.result_summary&&<div className="alex-plan"><b>{lang==="en"?"Execution result":"Resultado de ejecución"}</b><p style={{whiteSpace:"pre-wrap"}}>{x.result_summary}</p></div>}{x.plan&&Array.isArray(x.plan.steps)&&<div className="alex-plan"><b>{x.plan.title}</b><ol>{x.plan.steps.map((step,i)=><li key={i}>{step}</li>)}</ol><small>{x.plan.note}</small></div>}</div><span className="task-status">{x.status==="completed"?(lang==="en"?"Completed":"Completada"):x.status==="waiting"?(lang==="en"?"Waiting for sources":"Esperando fuentes"):x.status==="failed"?(lang==="en"?"Failed":"Fallida"):x.status==="in_progress"?(lang==="en"?"Running":"En ejecución"):(lang==="en"?"Plan only":"Solo plan")}</span></article>):<div className="empty-work"><div className="empty-icon">▤</div><div><b>{t.empty}</b><p>{savedGoal||t.noTasks}</p></div><button className="text-button" onClick={()=>setSetup(true)}>{t.personalise} ↗</button></div>}</section><footer>{t.privacy}<span>VECTRA APPS · V001</span></footer></div>:<div className="content section-view"><button className="back-button" onClick={()=>setActive("home")}>← {t.back}</button><div className="section-hero"><span className="large-cap-icon">{selected?.[1]}</span><div className="eyebrow">{t.area}</div><h1>{lang==="en"?selected?.[2]:selected?.[3]}</h1><p className="lead">{lang==="en"?selected?.[4]:selected?.[5]}</p></div><div className="coming-panel"><div className="status-pill"><span/>{t.status}</div><h2>{lang==="en"?"Capability foundation":"Base de capacidad"}</h2><p>{lang==="en"?"Tasks in this area are saved to your private workspace. Alex execution and external connectors will be enabled after their permissions and runtime are tested.":"Las tareas de esta área se guardan en tu espacio privado. La ejecución de Alex y los conectores externos se habilitarán después de probar sus permisos y entorno."}</p><button className="primary-button" onClick={()=>setActive("home")}>{t.back}</button></div></div>}</main>
 {setup&&<div className="modal-backdrop" onClick={()=>setSetup(false)}><section className="setup-modal" onClick={e=>e.stopPropagation()} role="dialog" aria-modal="true"><button className="modal-close" onClick={()=>setSetup(false)}>×</button><div className="eyebrow">VECTRA · PWE</div><h2>{t.personalise}</h2><p>{t.personaliseText}</p><section className="browser-setup-option"><div className="eyebrow">OPTIONAL CONNECTION</div><h3>{lang==="en"?"Optional desktop-only Chrome connection":"Conexión opcional solo para Chrome de escritorio"}</h3><p>{lang==="en"?"This optional feature is for desktop Chrome only. Android users should use the webpage URL reader on the home screen; no extension or pairing code is needed.":"Esta función opcional es solo para Chrome de escritorio. En Android, usa el lector de URL de la pantalla principal; no necesitas extensión ni código de vinculación."}</p><button type="button" className="primary-button" onClick={createBrowserPairing}>{lang==="en"?"Generate desktop pairing code":"Generar código para escritorio"}</button>{pairCode&&<div className="notice"><b>{pairCode}</b><p>{lang==="en"?"Enter this one-time code in the installed extension. It expires in five minutes.":"Introduce este código de un solo uso en la extensión instalada. Caduca en cinco minutos."}</p></div>}<a href="https://github.com/lostlilbot/vectra-apps/tree/main/browser-extension" target="_blank" rel="noreferrer">{lang==="en"?"Extension installation instructions":"Instrucciones para instalar la extensión"}</a></section><label>{t.language}</label><div className="language-choice"><button className={lang==="en"?"chosen":""} onClick={()=>changeLang("en")}>English</button><button className={lang==="es"?"chosen":""} onClick={()=>changeLang("es")}>Español</button></div><label htmlFor="goal">{t.goal}</label><textarea id="goal" value={goal} onChange={e=>setGoal(e.target.value)} placeholder={t.goalHint} rows={3}/><button className="primary-button full" disabled={busy} onClick={savePrefs}>{t.save}</button><button className="skip-button" onClick={()=>setSetup(false)}>{t.skip}</button></section></div>}</div>;
}
