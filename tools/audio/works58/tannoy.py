from voices import *
T=[('t1','Attention. Power failure in the loading hall. All staff, please remain at your stations.'),('t2','Power restored to line one. The night shift may now begin.'),('t4','Quarantine doors opening. Please stand clear. Please, stand clear.'),('t5','Hygiene notice. Staff are reminded, not to feed the growth.'),('t6','The foreman is on the floor. Look busy.'),('t7','Boiler pressure critical. The works will close in eighty seconds. Thank you for your service.')]
with ThreadPoolExecutor(4) as ex:
    for o,ok in ex.map(go,[(n,'[calm, flat public address announcement] '+t,v) for n,t in T for v in ('F3',)]):print(o,ok)
