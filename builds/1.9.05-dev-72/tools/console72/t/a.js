await p.evaluate(()=>{boot()});await wait(1500);await shot('tv_boot1');await wait(1400);await shot('tv_boot2');await wait(1500);await shot('tv_home');
await p.evaluate(()=>S.launch({...S.now,...{}, id:'lms',n:'Last Man Standing',s:'x',c:'#ff9d3c',make:o=>new (S.__lms||Object)(o)}));
