import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:960,height:540},deviceScaleFactor:1});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://localhost:8080/kiln-crown.html');
  await page.waitForSelector('#loading[hidden]',{state:'attached',timeout:90000});
  await page.screenshot({path:'/tmp/kiln-hall.png'});
  await page.keyboard.down('w');
  try{await page.waitForFunction(()=>!document.querySelector('#use').hidden && document.querySelector('#use').textContent.includes('play'),null,{timeout:30000});}
  finally{await page.keyboard.up('w');}
  await page.click('#use');await page.getByRole('button',{name:/Deal|Spin/}).click();
  const stand=page.getByRole('button',{name:'Stand',exact:true});if(await stand.count())await stand.click();
  await page.waitForSelector('.result',{timeout:15000});
  await page.screenshot({path:'/tmp/kiln-table.png',animations:'disabled'});
  await page.getByRole('button',{name:'Stand up',exact:true}).click();
  assert.equal(await page.locator('dialog[open]').count(),0);
  assert.deepEqual(errors,[]);fs.writeFileSync('/tmp/kiln-browser-ok','ok');
}finally{await browser.close();}

