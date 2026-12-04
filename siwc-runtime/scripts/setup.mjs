import { spawnSync } from "node:child_process";
import { mkdirSync, existsSync } from "node:fs";
import { resolve } from "node:path";
const root=resolve(import.meta.dirname,"../..");
const vendor=resolve(root,"vendor/sign-in-with-chatgpt-devkit");
const revision="0a36fefeb913055c8c7a1a29b63d82b96b2e841a";
mkdirSync(resolve(root,"vendor"),{recursive:true});
if(!existsSync(vendor)){
 const clone=spawnSync("git",["clone","--filter=blob:none","--no-checkout","https://github.com/openai/sign-in-with-chatgpt-devkit.git",vendor],{stdio:"inherit"});
 if(clone.status!==0) process.exit(clone.status??1);
}
for(const args of [["-C",vendor,"fetch","origin",revision],["-C",vendor,"checkout","--detach",revision]]){
 const result=spawnSync("git",args,{stdio:"inherit"}); if(result.status!==0)process.exit(result.status??1);
}
const install=spawnSync("npm",["install"],{cwd:vendor,stdio:"inherit"}); if(install.status!==0)process.exit(install.status??1);
const build=spawnSync("npm",["run","build","-w","@siwc/local"],{cwd:vendor,stdio:"inherit"}); if(build.status!==0)process.exit(build.status??1);
const local=spawnSync("npm",["install"],{cwd:resolve(root,"siwc-runtime"),stdio:"inherit"}); if(local.status!==0)process.exit(local.status??1);
console.log("Pinned OpenAI SIWC DevKit installed and local SDK built.");
