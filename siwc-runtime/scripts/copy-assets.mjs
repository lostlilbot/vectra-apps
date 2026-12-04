import { copyFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
const root=resolve(import.meta.dirname,"..");
const out=resolve(root,"dist");
mkdirSync(out,{recursive:true});
for(const name of ["index.html","renderer.js"]) copyFileSync(resolve(root,"src",name),resolve(out,name));
