export type SharedBrowserPage = {
 id:string; title:string|null; url:string; description:string|null;
 selected_text:string|null; page_text:string|null; captured_at:string;
};
export type BrowserEvidenceReport = { summary:string; sourceCount:number; sources:Array<{id:string;title:string;url:string;captured_at:string;excerpt:string}> };

export function isBrowserEvidenceRequest(brief:string):boolean {
 const value=brief.toLocaleLowerCase();
 return /(shared browser pages|pages i shared|my shared pages|shared pages|p[aá]ginas compartidas|p[aá]ginas que compart[ií]|mis p[aá]ginas compartidas)/i.test(value);
}

export function buildBrowserEvidenceBrief(brief:string,pages:SharedBrowserPage[],language:"en"|"es"):BrowserEvidenceReport {
 const match=brief.match(/(?:about|on|regarding|sobre|acerca de|respecto a)\s+(.+)$/i);
 const query=(match?.[1]||"").replace(/[?.!]+$/g,"").trim().toLocaleLowerCase();
 const terms=query.split(/\s+/).filter(x=>x.length>2);
 const ranked=pages.map(page=>{
  const haystack=[page.title,page.url,page.description,page.selected_text,page.page_text].filter(Boolean).join(" ").toLocaleLowerCase();
  const hits=terms.filter(term=>haystack.includes(term)).length;
  return {page,hits};
 }).filter(x=>!terms.length||x.hits>0).sort((a,b)=>b.hits-a.hits||Date.parse(b.page.captured_at)-Date.parse(a.page.captured_at)).slice(0,5);
 const sources=ranked.map(({page})=>({
  id:page.id,title:page.title||page.url,url:page.url,captured_at:page.captured_at,
  excerpt:(page.selected_text||page.description||page.page_text||"").replace(/\s+/g," ").trim().slice(0,1200)
 }));
 if(!sources.length){
  return {sourceCount:0,sources:[],summary:language==="es"
   ? "No se encontraron páginas compartidas que coincidan con el tema. Comparte una página desde tu navegador y vuelve a ejecutar la solicitud. No se inventaron fuentes."
   : "No matching shared pages were found for this topic. Share a page from your browser and run the request again. No sources were invented."};
 }
 const heading=language==="es"?"INFORME DE EVIDENCIA · PÁGINAS COMPARTIDAS":"EVIDENCE BRIEF · SHARED BROWSER PAGES";
 const scope=language==="es"?(query?"Tema solicitado: "+query:"Alcance: últimas páginas compartidas disponibles"):(query?"Requested topic: "+query:"Scope: latest available shared pages");
 const body=sources.map((source,index)=>[
  (index+1)+". "+source.title,
  "URL: "+source.url,
  (language==="es"?"Capturada: ":"Captured: ")+new Date(source.captured_at).toISOString(),
  (language==="es"?"Fragmento de la página: ":"Page excerpt: ")+(source.excerpt|| (language==="es"?"No hay texto extraído disponible.":"No extracted text is available."))
 ].join("\n")).join("\n\n");
 const footer=language==="es"
  ? "\n\nCONTROL DE EVIDENCIA: Los fragmentos se reproducen del contenido capturado; no se verificaron de forma independiente las afirmaciones de las páginas. La propiedad y el acceso se limitan a la cuenta autenticada mediante RLS."
  : "\n\nEVIDENCE CONTROL: Excerpts are reproduced from captured page content; claims on those pages have not been independently verified. Ownership and access are limited to the authenticated account through RLS.";
 return {sourceCount:sources.length,sources,summary:[heading,scope,"Sources: "+sources.length,body,footer].join("\n\n")};
}
