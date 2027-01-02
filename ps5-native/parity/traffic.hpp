// Lane identity survives changes to the streamed tile order.
static int laneKey[24];
static Actor lanePose[24];
struct Wreck11 {int id;Actor pose;float dents[4];};
static Wreck11 wreck[24];
static JSValue lane11(JSContext*c,JSValueConst,int,JSValueConst*){
 JSValue rows=JS_NewArray(c);
 for(int i=0;i<nc;i++){
  auto&a=lanePose[i];
  JSValue row=JS_NewArray(c);
  double data[]={double(laneKey[i]),a.p.x,a.p.z,a.angle-1.57079632679,double(a.type),a.spin>0?0.:8.};
  for(int j=0;j<6;j++)JS_SetPropertyUint32(c,row,j,JS_NewFloat64(c,data[j]));
  JS_SetPropertyUint32(c,rows,i,row);
 }
 return rows;
}
static JSValue move11(JSContext*c,JSValueConst,int n,JSValueConst*args){
 double v[8];
 if(n!=8)return JS_UNDEFINED;
 for(int i=0;i<8;i++)if(JS_ToFloat64(c,&v[i],args[i])<0||!isfinite(v[i]))return JS_UNDEFINED;
 for(int i=0;i<nc;i++)if(laneKey[i]==int(v[0])){
  traffic[i]={{float(v[1]),float(v[2])},float(v[3])+1.5707963f,0,lanePose[i].type};
  wreck[i]={laneKey[i],traffic[i],{float(v[4]),float(v[5]),float(v[6]),float(v[7])}};break;
 }
 return JS_UNDEFINED;
}
