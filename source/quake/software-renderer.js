import * as THREE from '/quake/three.js';
// CPU raster path for browsers without WebGL. It projects the same 3D meshes,
// sorts their triangles by depth and shades their world-space normals.
export class SoftwareRenderer {
 constructor({canvas}){this.domElement=canvas;this.ctx=canvas.getContext('2d',{alpha:false});if(!this.ctx)throw Error('Canvas unavailable');this.shadowMap={};this.ratio=1;this.width=1;this.height=1;this.cache=new WeakMap;this.light=new THREE.Vector3(-7,15,9).normalize();this.mv=new THREE.Matrix4;this.norm=new THREE.Matrix3;this.pa=new THREE.Vector3;this.pb=new THREE.Vector3;this.pc=new THREE.Vector3;this.n=new THREE.Vector3;this.ab=new THREE.Vector3;this.ac=new THREE.Vector3;this.worldCenter=new THREE.Vector3;this.cameraPos=new THREE.Vector3;this.view=new THREE.Vector3;this.color=new THREE.Color;this.last=0;this.isSoftware=true}
 setPixelRatio(){this.ratio=1}
 setSize(w,h){this.width=w;this.height=h;this.domElement.width=w;this.domElement.height=h}
 render(scene,camera){
 const now=performance.now();if(now-this.last<33)return;this.last=now;
 scene.updateMatrixWorld();camera.updateMatrixWorld();this.cameraPos.setFromMatrixPosition(camera.matrixWorld);this.mv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
 const faces=[],texts=[],dots=[],W=this.width,H=this.height,ctx=this.ctx;
 const project=v=>{v.applyMatrix4(this.mv);return [(v.x*.5+.5)*W,(-v.y*.5+.5)*H,v.z]};
 scene.traverseVisible(obj=>{
 if(obj.isPoints){const p=obj.geometry.attributes.position;const opacity=obj.material.opacity;if(opacity<=.01)return;for(let i=0;i<p.count;i++){this.pa.fromBufferAttribute(p,i).applyMatrix4(obj.matrixWorld);const v=project(this.pa);if(v[2]>-1&&v[2]<1)dots.push([v[0],v[1],opacity])}return}
 if(!obj.isMesh)return;
 const geometry=obj.geometry,material=Array.isArray(obj.material)?obj.material[0]:obj.material;if(!material||material.opacity<=.005)return;
 const pos=geometry.attributes.position,colors=geometry.attributes.color,index=geometry.index;
 if(!pos)return;const count=index?index.count:pos.count;this.norm.getNormalMatrix(obj.matrixWorld);
 for(let k=0;k<count;k+=3){
 const a=index?index.getX(k):k,b=index?index.getX(k+1):k+1,c=index?index.getX(k+2):k+2;
 this.pa.fromBufferAttribute(pos,a);this.pb.fromBufferAttribute(pos,b);this.pc.fromBufferAttribute(pos,c);
 this.ab.subVectors(this.pb,this.pa);this.ac.subVectors(this.pc,this.pa);this.n.crossVectors(this.ab,this.ac).normalize().applyNormalMatrix(this.norm);
 this.pa.applyMatrix4(obj.matrixWorld);this.pb.applyMatrix4(obj.matrixWorld);this.pc.applyMatrix4(obj.matrixWorld);this.worldCenter.copy(this.pa).add(this.pb).add(this.pc).multiplyScalar(1/3);this.view.subVectors(this.cameraPos,this.worldCenter);
 if(material.side!==THREE.DoubleSide&&this.n.dot(this.view)<=0)continue;
 const av=project(this.pa),bv=project(this.pb),cv=project(this.pc);
 if(av[2]<-1||bv[2]<-1||cv[2]<-1||av[2]>1||bv[2]>1||cv[2]>1)continue;
 if((av[0]<0&&bv[0]<0&&cv[0]<0)||(av[0]>W&&bv[0]>W&&cv[0]>W)||(av[1]<0&&bv[1]<0&&cv[1]<0)||(av[1]>H&&bv[1]>H&&cv[1]>H))continue;
 const col=obj.userData.softwareText?this.color.set('#153540'):(material.color||this.color.set('#cccccc'));let r=col.r,g=col.g,bl=col.b;if(material.vertexColors&&colors){r*=(colors.getX(a)+colors.getX(b)+colors.getX(c))/3;g*=(colors.getY(a)+colors.getY(b)+colors.getY(c))/3;bl*=(colors.getZ(a)+colors.getZ(b)+colors.getZ(c))/3}
 let light=material.isMeshBasicMaterial?1:.48+Math.max(0,this.n.dot(this.light))*.72;if(material.emissive){light+=material.emissiveIntensity*.15}
 const convert=x=>Math.round(Math.max(0,Math.min(1,Math.pow(Math.max(0,x*light),1/2.2)))*255);
 faces.push({av,bv,cv,depth:(av[2]+bv[2]+cv[2])/3,color:`rgb(${convert(r)},${convert(g)},${convert(bl)})`,opacity:material.opacity,wire:material.wireframe});
 }
 if(obj.userData.softwareText){this.pa.setFromMatrixPosition(obj.matrixWorld);const v=project(this.pa);texts.push([v[0],v[1],obj.userData.softwareText])}
 });
 ctx.fillStyle=scene.background?.getStyle()||'#102b38';ctx.fillRect(0,0,W,H);const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#1b3d4b');sky.addColorStop(1,'#0e2935');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 faces.sort((a,b)=>b.depth-a.depth);
 for(const f of faces){ctx.globalAlpha=f.opacity;ctx.beginPath();ctx.moveTo(f.av[0],f.av[1]);ctx.lineTo(f.bv[0],f.bv[1]);ctx.lineTo(f.cv[0],f.cv[1]);ctx.closePath();if(f.wire){ctx.strokeStyle=f.color;ctx.lineWidth=.6;ctx.stroke()}else{ctx.fillStyle=f.color;ctx.fill();if(f.opacity>.98){ctx.strokeStyle=f.color;ctx.lineWidth=.4;ctx.stroke()}}}
 ctx.globalAlpha=1;ctx.direction='rtl';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${Math.max(10,Math.min(21,W/55))}px Tahoma,Arial`;ctx.fillStyle='#f6e1b5';for(const t of texts)ctx.fillText(t[2],t[0],t[1]);for(const p of dots){ctx.globalAlpha=p[2];ctx.fillStyle='#e4c4a0';ctx.beginPath();ctx.arc(p[0],p[1],1.6,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 }
}
