// the same numbers per building as in the game's wall material (front80.js), so ground floors and upper floors belong together
const q81=(seed,k)=>((Math.round(seed)%1000+1000)%1000*k)%1;
function kind81(f,cls,seed){const q1=q81(seed,.61803),q2=q81(seed,.75488),q3=q81(seed,.56984),era=f>8,stu=f===9||f===10,ash=f===11||f===16,stk=f===12,red=f===13||f===14,dw=!era&&cls%32<=2;
 return{q1,q2,q3,era,stu,ash,stk,red,dw,A:stk&&q1<=.72||red&&q1>=.5&&q1<=.86||dw&&q1<=.6,B:red&&q1<=.5||dw&&q1>=.6,C:stu&&q1<=.7||ash&&q1<=.35||stk&&q1>=.72,D:ash&&q1>=.35,iron:red&&q2>=.7,six:era&&q2<=.4,two:era&&q2>=.4&&q2<=.7}}
