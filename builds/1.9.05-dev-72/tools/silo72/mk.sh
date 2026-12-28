#!/bin/bash
# joins the silo's parts and puts them in the test page as window.S7
cd "$(dirname "$0")"; (echo "(()=>{const ae=__ev('ae'),Zt=ae.BufferGeometry,ee=ae.BufferAttribute,we=ae.InstancedMesh,at=ae.Mesh,Qt=ae.MeshBasicNodeMaterial,Bo=ae.FrontSide,ve=ae.DynamicDrawUsage;"; cat core.js rooms.js plan.js mat.js shaft.js; echo "return window.S7={Look7,Deep72,Kit,bakery,Lit7,MT,SILO,levelY,landingAngle,landingPoint,roomType,TYPE_NAMES,shaftLamps,THREE,buildRoom,buildTopFloor,buildBazaar,MATS7,Grid7}})();return 'loaded'") > ../s7.js
curl -s --max-time 60 --data-binary @../s7.js localhost:${1:-9341}/eval; echo
