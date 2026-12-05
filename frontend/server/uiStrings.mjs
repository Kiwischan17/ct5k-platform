import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
export function uiStringsPlugin(){
 const id='virtual:ct5k-ui-strings',resolved='\0'+id;
 return {name:'ct5k-ui-strings',resolveId(source){if(source===id)return resolved},load(source){if(source!==resolved)return;const found=new Set();const add=text=>{const value=text.trim().replace(/\s+/g,' ');if(value.length>=2&&value.length<=500&&/[À-ỹđĐ]/.test(value))found.add(value)};
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory()){walk.call(this,file);continue}if(entry.name==='metadata.json'&&file.includes(path.join('datasets','registry'))){this.addWatchFile(file);try{const m=JSON.parse(fs.readFileSync(file,'utf8'));for(const v of [m.title,m.description,m.frequency,m.unit,m.source,...(m.indicators??[]),...(m.publicNotes??[]),...(m.notes??[]),...(m.geography??[]),...(m.topicPath??[]),...(m.columns??[]).map(c=>c.label)])if(typeof v==='string')add(v)}catch{}continue}if(!/\.tsx?$/.test(entry.name)||/\.d\.ts$/.test(entry.name)||file.includes(path.join('shared','preferences')))continue;if(entry.name==='jsx-runtime.tsx'||entry.name==='preferences.tsx')continue;this.addWatchFile(file);const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,entry.name.endsWith('.tsx')?ts.ScriptKind.TSX:ts.ScriptKind.TS);function visit(n){if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)||ts.isJsxText(n))add(n.text);ts.forEachChild(n,visit)}visit(ast)}}
 walk.call(this,path.resolve('src'));return 'export const uiStrings='+JSON.stringify([...found])}}
}
