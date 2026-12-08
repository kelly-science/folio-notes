// Sample the displayed background and committed ink, not cursor or selection overlays.
export function samplePageColor(background,ink,u,v){
 if(!Number.isFinite(u)||!Number.isFinite(v)||!background.width||!background.height||!ink.width||!ink.height)throw Error('Page is not ready');
 const sample=c=>c.getContext('2d').getImageData(Math.max(0,Math.min(c.width-1,Math.floor(u*c.width))),Math.max(0,Math.min(c.height-1,Math.floor(v*c.height))),1,1).data;
 const b=sample(background),i=sample(ink),a=i[3]/255,ba=b[3]/255;
 const rgb=[0,1,2].map(k=>Math.round(i[k]*a+(b[k]*ba+255*(1-ba))*(1-a)));
 return '#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('');
}
