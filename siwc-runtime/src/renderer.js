const api=window.vectraSIWC;
const $=id=>document.getElementById(id);
let connected=false;
function showError(e){$("error").textContent=e?.message||String(e);}
async function refresh(){
 try{
  const s=await api.getState(); connected=s.status==="connected"&&s.sharing;
  $("status").textContent=s.status==="connected"?(s.sharing?"Connected · plan usage enabled":"Connected · identity only; plan usage not enabled"):s.status;
  $("identity").textContent=s.identity?.email||s.identity?.name||"";
  $("profile").replaceChildren(...(s.profiles||[]).map(p=>{const o=document.createElement("option");o.value=p.id;o.textContent=p.label+(p.sharing?" · usage enabled":"");return o;}));
  $("disconnect").disabled=s.status==="disconnected";
  $("ask").disabled=!connected;
  if(connected){const models=await api.listModels();$("model").replaceChildren(...models.map(m=>{const o=document.createElement("option");o.value=m.slug;o.textContent=m.displayName;return o;}));}
 }catch(e){showError(e);}
}
$("connect").onclick=async()=>{showError(null);try{await api.signIn();await refresh();}catch(e){showError(e);}};
$("disconnect").onclick=async()=>{showError(null);try{await api.disconnect();await refresh();}catch(e){showError(e);}};
$("usage").onclick=()=>api.openUsage();
$("profile").onchange=async e=>{try{await api.selectProfile(e.target.value);await refresh();}catch(err){showError(err);}};
$("ask").onclick=async()=>{
 $("requestStatus").textContent="Working…";$("answer").textContent="";
 try{$("answer").textContent=await api.respond({prompt:$("prompt").value,model:$("model").value});$("requestStatus").textContent="Completed";}
 catch(e){$("requestStatus").textContent="Not completed";showError(e);}
};
$("clear").onclick=()=>{$("prompt").value="";$("answer").textContent="Your response will appear here.";};
api.onState(()=>refresh());refresh();
