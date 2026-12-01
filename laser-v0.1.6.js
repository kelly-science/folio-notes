// Transient presentation ink. This model never touches document records.
export class LaserInk {
  constructor(hold=1250,fade=350){this.hold=hold;this.fade=fade;this.clear()}
  clear(){this.paths=[];this.pointer=null;this.fadeAt=null}
  begin(id,point,now){if(this.pointer!==null)return false;if(this.fadeAt!==null&&now>=this.fadeAt)this.clear();this.paths.push([point]);this.pointer=id;this.fadeAt=null;return true}
  append(id,points){if(this.pointer!==id)return false;this.paths.at(-1).push(...points);return true}
  end(id,now){if(this.pointer===null||this.pointer!==id)return false;this.pointer=null;this.fadeAt=now+this.hold;return true}
  cancel(id,now){if(this.pointer===null||this.pointer!==id)return false;this.paths.pop();this.pointer=null;this.fadeAt=this.paths.length?now+this.hold:null;return true}
  opacity(now){if(!this.paths.length)return 0;if(this.fadeAt===null||now<=this.fadeAt)return 1;return Math.max(0,1-(now-this.fadeAt)/this.fade)}
}
// Draw an opaque red halo plus a bright central beam, fading as a single group.
// Canvas pixels are used so blur and thickness track the visible page scale.
export function drawLaser(c,paths,sx,sy,unit){
  c.save();c.setTransform(1,0,0,1,0,0);c.lineCap='round';c.lineJoin='round';
  for(const [width,stroke,blur] of [[9,'#ff202f70',5],[5,'#ff202f',1.5],[2,'#fff0eb',0]]){
    c.strokeStyle=stroke;c.lineWidth=width*unit;c.shadowColor='#ff2437';c.shadowBlur=blur*unit;
    c.beginPath();for(const path of paths){if(!path.length)continue;const first=path[0];c.moveTo(first.x*sx,first.y*sy);if(path.length===1)c.lineTo(first.x*sx+.01,first.y*sy);else for(const p of path.slice(1))c.lineTo(p.x*sx,p.y*sy)}c.stroke();
  }c.restore();
}
