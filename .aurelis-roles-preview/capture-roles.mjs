import {spawn,execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {randomBytes} from 'node:crypto';
import {existsSync,mkdtempSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';

const root=process.cwd(),output=process.argv[2],base='http://127.0.0.1:4219';
const backend=join(root,'backend'),frontend=join(root,'frontend');
const host='127.0.0.1',dbPort=43319,apiPort=43191,dbDir=join(root,'demo-mariadb');
const mysql='C:/xampp/mysql/bin/mysql.exe';
const dbArgs=['--no-defaults','--protocol=tcp','--host='+host,'--port='+dbPort,'--user=root','--default-character-set=utf8mb4','--connect-timeout=1'];
const children=[];
function start(bin,args,options={}){
 const child=spawn(bin,args,{windowsHide:true,stdio:'ignore',...options});
 children.push(child);
 return child;
}
async function until(fn,label,count=45){
 for(let i=0;i<count;i++){
  try{const x=await fn();if(x)return x;}catch{}
  await sleep(300);
 }
 throw Error('Timed out: '+label);
}
try{
 if(!existsSync(join(dbDir,'mysql')))execFileSync('C:/xampp/mysql/bin/mariadb-install-db.exe',['--datadir='+dbDir,'--port='+dbPort,'--silent'],{stdio:'pipe',windowsHide:true});
 const mariadb=start('C:/xampp/mysql/bin/mariadbd.exe',['--no-defaults','--basedir=C:/xampp/mysql','--datadir='+dbDir,'--bind-address='+host,'--port='+dbPort,'--pid-file='+join(dbDir,'preview.pid'),'--log-error='+join(dbDir,'preview.err'),'--local-infile=0','--skip-log-bin']);
 const datadir=await until(()=>execFileSync(mysql,[...dbArgs,'-N','-B','-e','SELECT @@datadir'],{windowsHide:true,stdio:['ignore','pipe','ignore'],encoding:'utf8'}).trim(),'isolated MariaDB');
 if(resolve(datadir).toLowerCase()!==resolve(dbDir).toLowerCase()||mariadb.exitCode!==null)throw Error('Stopped before import: unexpected database directory.');
 const sql=readFileSync(join(root,'database','aurelis_coffee.sql'),'utf8');
 const args={input:Buffer.from(sql,'utf8'),windowsHide:true,stdio:['pipe','pipe','pipe']};
 execFileSync(mysql,dbArgs,args);

 const require=createRequire(join(backend,'package.json')), bcrypt=require('bcrypt');
 const demoPass=randomBytes(18).toString('hex')+'Aa!';
 const hash=await bcrypt.hash(demoPass,10);
 const seed=`
 USE aurelis_coffee;
 UPDATE users u INNER JOIN roles r ON r.id=u.role_id
 SET u.email=CONCAT(LOWER(r.name),'@example.test'), u.password_hash='${hash}'
 WHERE u.email IN ('manager@aureliscoffee.com','cashier@aureliscoffee.com','barista@aureliscoffee.com','customer@gmail.com')
 AND r.name IN ('MANAGER','CASHIER','BARISTA','CUSTOMER');
 UPDATE customers SET full_name=CONCAT('Khách mẫu ',id), phone=NULL, email=NULL;
 INSERT INTO orders (order_code,branch_id,customer_id,employee_id,table_id,order_type,status,subtotal,discount_amount,total_amount,created_at)
 SELECT 'DEMO-201',branch_id,customer_id,employee_id,table_id,order_type,'CONFIRMED',subtotal,discount_amount,total_amount,NOW() FROM orders WHERE order_code='ORD-1024';
 INSERT INTO orders (order_code,branch_id,customer_id,employee_id,table_id,order_type,status,subtotal,discount_amount,total_amount,created_at)
 SELECT 'DEMO-202',branch_id,customer_id,employee_id,table_id,order_type,'READY',subtotal,discount_amount,total_amount,NOW() FROM orders WHERE order_code='ORD-1024';
 INSERT INTO order_items (order_id,product_id,size_id,quantity,unit_price,total_price,sugar_level,ice_level,note)
 SELECT demo.id,i.product_id,i.size_id,i.quantity,i.unit_price,i.total_price,i.sugar_level,i.ice_level,i.note
 FROM order_items i INNER JOIN orders orig ON orig.id=i.order_id CROSS JOIN orders demo
 WHERE orig.order_code='ORD-1024' AND demo.order_code IN ('DEMO-201','DEMO-202');
 `;
 execFileSync(mysql,dbArgs,{...args,input:Buffer.from(seed,'utf8')});
 console.log('Demo Aurelis data loaded into isolated MariaDB');
 start(process.execPath,['-e',`require('./src/app').listen(${apiPort},'127.0.0.1')`],{cwd:backend,env:{...process.env,NODE_ENV:'development',PORT:String(apiPort),DB_HOST:host,DB_PORT:String(dbPort),DB_NAME:'aurelis_coffee',DB_USER:'root',DB_PASSWORD:'',JWT_SECRET:randomBytes(36).toString('hex'),FRONTEND_URL:base}});
 start(process.execPath,['node_modules/vite/bin/vite.js','--config','vite.roles.config.mjs','--host',host,'--port','4219','--strictPort'],{cwd:frontend,env:{...process.env,VITE_API_URL:'/api/v1',VITE_ASSET_URL:base},stdio:'inherit'});
 start('C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=9253','--user-data-dir='+mkdtempSync(join(tmpdir(),'aurelis-roles-')),'about:blank']);
 await until(async()=> (await fetch(base+'/api/v1/products?limit=1')).ok,'Aurelis API');
 const tabs=await until(()=>fetch('http://127.0.0.1:9253/json/list').then(r=>r.json()),'Chrome');
 const ws=new WebSocket(tabs.find(t=>t.type==='page').webSocketDebuggerUrl);
 await new Promise((yes,no)=>{ws.onopen=yes;ws.onerror=no});
 let seq=0;
 const cdp=(method,params={})=>new Promise((yes,no)=>{
  const id=++seq,timer=setTimeout(()=>no(Error(method)),15000);
  const cb=e=>{const m=JSON.parse(e.data);if(m.id!==id)return;clearTimeout(timer);ws.removeEventListener('message',cb);m.error?no(m.error):yes(m.result)};
  ws.addEventListener('message',cb);ws.send(JSON.stringify({id,method,params}));
 });
 const run=async(expression)=>(await cdp('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
 async function navigate(path,selector){
  await cdp('Page.navigate',{url:base+path});
  await until(()=>run(`location.pathname===${JSON.stringify(path)}&&!!document.querySelector(${JSON.stringify(selector)})`),path+' '+selector);
 }
 async function login(role){
  const r=await fetch(base+'/api/v1/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:role.toLowerCase()+'@example.test',password:demoPass})});
  if(!r.ok)throw Error('Demo login failed for '+role+' ('+r.status+')');
  const {data}=await r.json();
  if(data.user.role!==role)throw Error('Unexpected role for '+role);
  await run(`(()=>{sessionStorage.removeItem('aurelis_token');sessionStorage.removeItem('aurelis_user');localStorage.setItem('aurelis_token',${JSON.stringify(data.token)});localStorage.setItem('aurelis_user',JSON.stringify(${JSON.stringify(data.user)}));return true})()`);
 }
 async function capture(file,step){
  await run('Promise.race([document.fonts.ready,new Promise(r=>setTimeout(r,2400))])');
  await run("window.scrollTo({top:0,behavior:'instant'})");
  await sleep(900);
  const snap=await cdp('Page.captureScreenshot',{format:'png',fromSurface:true});
  writeFileSync(join(output,file+'.png'),Buffer.from(snap.data,'base64'));
  console.log(step,file);
 }
 try{
  await cdp('Page.enable');
  await cdp('Emulation.setDeviceMetricsOverride',{width:1600,height:1000,deviceScaleFactor:1,mobile:false});
  await navigate('/login','#login-email');
  await login('CUSTOMER');
  await navigate('/orders','.orders-list .order-card');
  await capture('aurelis-role-01-khach-hang','CUSTOMER');
  await login('CASHIER');
  await navigate('/pos','.cashier-product-grid .cashier-product-card');
  await run("document.querySelector('.cashier-product-grid .cashier-product-card').click()");
  await until(()=>run("[...document.querySelectorAll('.ant-modal-footer button')].some(b=>b.innerText.includes('Thêm vào đơn')&&!b.disabled)"),'POS product selection');
  await run("[...document.querySelectorAll('.ant-modal-footer button')].find(b=>b.innerText.includes('Thêm vào đơn')).click()");
  await sleep(700);
  await capture('aurelis-role-02-thu-ngan','CASHIER');
  await login('BARISTA');
  await navigate('/barista','.barista-lanes .barista-ticket');
  await capture('aurelis-role-03-pha-che','BARISTA');
  await login('MANAGER');
  await navigate('/admin/dashboard','.admin-recent-orders .admin-data-table tbody tr');
  await capture('aurelis-role-04-quan-ly-tong-quan','MANAGER');
  await navigate('/admin/reports','main canvas,main .recharts-wrapper,.recharts-wrapper');
  await until(()=>run("document.querySelector('h1')?.innerText.includes('Báo cáo')"),'manager reports');
  await capture('aurelis-role-05-quan-ly-bao-cao','MANAGER');
 }finally{ws.close();}
}finally{for(const child of children.reverse())child.kill();}
