export const VERSION='0.1.18';
export const PDF_VERSION='4.10.38';
export const PDF_LIB_VERSION='1.17.1';
export const VENDOR=`./vendor/pdfjs-${PDF_VERSION}-pdflib-${PDF_LIB_VERSION}/`;
export function retryableEngineError(error){
 const text=String(error?.message||error);
 return /worker|api version|module|fetch|network|loading chunk|importing|mime|HTTP (?:400|404|5\d\d)|unexpected server response \((?:400|404|5\d\d)\)/i.test(text)&&! /password|invalid pdf|missing pdf|invalidpdf/i.test(text);
}
export function assetURL(base,name,retry=false){const u=new URL(VENDOR+name,base);if(retry)u.searchParams.set('retry',`${VERSION}-${Date.now()}`);return u.href}
export async function probeAsset(url,fetcher=fetch){
 try{const response=await fetcher(url,{cache:'no-store'});const type=response.headers.get('content-type')||'unknown';
 const ok=response.ok&&/javascript|ecmascript/i.test(type);await response.body?.cancel().catch(()=>{});return {ok,detail:`HTTP ${response.status} · ${type}`};
 }catch(e){return {ok:false,detail:e.message||String(e)}}
}
export function compareVersions(a,b){const aa=a.split('.').map(Number),bb=b.split('.').map(Number);for(let i=0;i<Math.max(aa.length,bb.length);i++){const diff=(aa[i]||0)-(bb[i]||0);if(diff)return Math.sign(diff)}return 0}
// Tiny valid PDF with exact xref offsets for an independent engine/worker smoke test.
export function samplePDF(){const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] /Contents 4 0 R >>','<< /Length 0 >>\nstream\n\nendstream'];let text='%PDF-1.4\n';const offsets=[0];objects.forEach((obj,i)=>{offsets.push(text.length);text+=`${i+1} 0 obj\n${obj}\nendobj\n`});const start=text.length;text+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;return new TextEncoder().encode(text)}
