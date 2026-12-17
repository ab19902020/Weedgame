    if(!this.caseDetails){
      const positions=[],colors=[];
      function part(x,y,z,w,h,d,color){
        const geo=new THREE.BoxGeometry(w,h,d).toNonIndexed(),p=geo.attributes.position;
        const tint=new THREE.Color(color);
        for(let j=0;j<p.count;j++){
          positions.push(x+p.getX(j),y+p.getY(j),z+p.getZ(j));
          colors.push(tint.r,tint.g,tint.b);
        }
        geo.dispose();
      }
      part(0,.463,0,.81,.034,.51,0x242c26);
      part(0,.398,0,.81,.018,.51,0x0e1315);
      for(const side of [-1,1]){
        part(side*.255,.4,.268,.068,.105,.025,0x9ca69d);
        part(side*.255,.407,.284,.04,.046,.012,0x313535);
        part(side*.405,.25,0,.022,.085,.25,0x181e1d);
        for(const back of [-1,1])part(side*.38,.052,back*.23,.065,.1,.065,0x141915);
      }
      for(let i=-2;i<=2;i++)part(.11*i,.485,-.06,.028,.017,.2,0x515f49);
      part(0,.26,.258,.206,.08,.013,0xe0d9bd);
      for(let i=-6;i<=6;i++)part(.012*i,.26,.267,i%3?.005:.009,.053,.005,0x242828);
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.computeVertexNormals();
      this.caseDetails=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.36}));
    }
    g.add(this.caseDetails.clone());

