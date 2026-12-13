/* Optional native-3D helper. Pass the project's existing THREE module; no downloads. */
export function createThreeStage(canvas,{THREE,width=1200,height=800,build}={}){
 if(!THREE)throw new Error('Pass the THREE module already used by your project');
 const renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true});
 renderer.setPixelRatio(1);renderer.setSize(width,height,false);renderer.setClearColor(0x10161e,0);
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
 const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(34,width/height,.1,100);
 camera.position.set(3,1.9,6);camera.lookAt(0,0,0);
 const fill=new THREE.HemisphereLight(0xd6e5ff,0x273528,2);scene.add(fill);
 const key=new THREE.PointLight(0xffd1b4,65,30,2);key.position.set(-3,3,4);scene.add(key);
 const rim=new THREE.DirectionalLight(0x9cafff,3);rim.position.set(3,2,-2);scene.add(rim);
 const group=new THREE.Group();scene.add(group);
 if(build)build({THREE,group,scene});else{
  for(let k=0;k<21;k++){
   const shape=new THREE.Shape();shape.moveTo(-.2,-1);shape.bezierCurveTo(-.5,-.2,-.2,.8,.25,1);shape.bezierCurveTo(.5,.4,.4,-.5,.2,-1);shape.closePath();
   const geometry=new THREE.ExtrudeGeometry(shape,{depth:.035,steps:1,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:24});
   const material=new THREE.MeshPhysicalMaterial({color:0xc7d7df,metalness:.25,roughness:.28,clearcoat:1,side:THREE.DoubleSide});
   const blade=new THREE.Mesh(geometry,material),u=k/20;blade.position.set((u-.5)*2.8,Math.sin(u*Math.PI)*.35,Math.sin(u*Math.PI)*.4);blade.rotation.set(0,(u-.5)*1.2,(u-.5)*-.6);group.add(blade);
  }
 }
 let disposed=false;
 function render(time=0){if(disposed)return;group.rotation.y=-.2+Math.sin(time*.35)*.15;renderer.render(scene,camera)}
 render(0);
 return{scene,camera,group,renderer,
  render,
  setLight({x=key.position.x,y=key.position.y,z=key.position.z,color}={}){key.position.set(x,y,z);if(color!==undefined)key.color.set(color)},
  setMaterial(options){group.traverse(object=>{const list=object.material?(Array.isArray(object.material)?object.material:[object.material]):[];list.forEach(material=>material.setValues(options))})},
  resize(w,h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()},
  dispose(){if(disposed)return;disposed=true;const geometries=new Set(),materials=new Set();group.traverse(object=>{if(object.geometry)geometries.add(object.geometry);if(object.material)(Array.isArray(object.material)?object.material:[object.material]).forEach(m=>materials.add(m))});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());renderer.dispose()}
 };
}
