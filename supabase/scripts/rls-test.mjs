import pg from 'pg'; import fs from 'fs'; import path from 'path';
// Checks the access rules by acting as an owner and two sales people inside a
// transaction that is always rolled back. Usage (from nest-foods/): npm run db:test
const dir=process.cwd();
const env=Object.fromEntries(fs.readFileSync(path.join(dir,'.env.local'),'utf8').split('\n').filter(l=>/^[A-Z_]+=/.test(l)).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1)]));
const ref=new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
const c=new pg.Client({host:env.SUPABASE_DB_POOLER_HOST,port:5432,user:`postgres.${ref}`,password:env.SUPABASE_DB_PASSWORD,database:'postgres',ssl:{rejectUnauthorized:false}});
await c.connect();
const S='00000000-0000-0000-0000-00000000000a', A='00000000-0000-0000-0000-00000000000b', B='00000000-0000-0000-0000-00000000000c';
let pass=0, fail=0;
const check=(name,ok,detail='')=>{ if (ok) pass++; else fail++; console.log(ok?'PASS':'FAIL', name, detail); };
async function as(uid, fn){ await c.query('savepoint s'); await c.query(`select set_config('request.jwt.claims', $1, true)`,[JSON.stringify({sub:uid,role:'authenticated'})]); await c.query('set local role authenticated'); try{ return await fn(); } finally { await c.query('rollback to savepoint s'); } }
async function expectError(name, sql, params=[]){ await c.query('savepoint e'); try{ await c.query(sql,params); check(name,false,'(no error)'); }catch(e){ check(name,true,'→ '+e.message.slice(0,70)); } await c.query('rollback to savepoint e'); }
try{
await c.query('begin');
for (const [id,ph] of [[S,'2348000000001'],[A,'2348000000002'],[B,'2348000000003']]) await c.query(`insert into auth.users(id,aud,role,email) values($1,'authenticated','authenticated',$2)`,[id,`t${ph}@test.invalid`]);
await c.query(`insert into public.staff(id,name,phone,role) values($1,'Test Owner','2348000000001','super_admin'),($2,'Test A','2348000000002','admin'),($3,'Test B','2348000000003','admin')`,[S,A,B]);
const p1=(await c.query(`select id from public.products where slug='palm-oil-1l'`)).rows[0].id;
const jc=(await c.query(`select id from public.products where slug='palm-oil-25l-with-keg'`)).rows[0].id;
const own=(await c.query(`select id from public.products where slug='palm-oil-25l-own-keg'`)).rows[0].id;
await c.query(`insert into public.product_costs(product_id,cost_price_kobo) values($1,200000)`,[p1]);
await c.query(`insert into public.stock_movements(item_kind,product_id,quantity,type,created_by) values('product',$1,20,'stock_in',$2),('product',$3,9,'stock_in',$2)`,[p1,S,jc]);
const mk=async(staff,channel,qty,released)=>{ const o=(await c.query(`insert into public.orders(channel,subtotal_kobo,total_kobo,staff_id,released_at) values($1,$2,$2,$3,$4) returning id`,[channel,qty*300000,staff,released?new Date():null])).rows[0].id; await c.query(`insert into public.order_items(order_id,kind,product_id,name,quantity,unit_price_kobo,line_total_kobo) values($1,'product',$2,'1L',$3,300000,$4)`,[o,p1,qty,qty*300000]); return o; };
const oA=await mk(A,'shop',2,true); await c.query(`insert into public.stock_movements(item_kind,product_id,quantity,type,order_id,created_by) values('product',$1,-2,'sale',$2,$3)`,[p1,oA,A]);
const oB=await mk(B,'shop',3,true); await c.query(`insert into public.stock_movements(item_kind,product_id,quantity,type,order_id,created_by) values('product',$1,-3,'sale',$2,$3)`,[p1,oB,B]);
const oOnline=await mk(null,'online',4,false);  // unreleased: 4 set aside
await c.query(`insert into public.payments(order_id,method,amount_kobo,received_by) values($1,'cash',600000,$2),($3,'cash',900000,$4)`,[oA,A,oB,B]);

await as(A, async()=>{
  const orders=(await c.query('select id from public.orders')).rows.map(r=>r.id);
  check('sales person A sees own order', orders.includes(oA));
  check('A does NOT see B\'s sale', !orders.includes(oB));
  check('A sees unassigned online order', orders.includes(oOnline));
  check('A sees only own payments', (await c.query('select count(*)::int n from public.payments')).rows[0].n===1);
  check('A sees no cost prices', (await c.query('select count(*)::int n from public.product_costs')).rows[0].n===0);
  check('A sees only self in staff', (await c.query('select count(*)::int n from public.staff')).rows[0].n===1);
  check('A sees only own stock movements', (await c.query('select count(*)::int n from public.stock_movements')).rows[0].n===1);
  const st=(await c.query('select * from public.product_stock() where product_id=$1',[p1])).rows[0];
  check('stock: 20 in − 5 sold = 15 on hand, 4 set aside, 11 available', st.on_hand===15&&st.reserved===4&&st.available===11, JSON.stringify(st));
  const so=(await c.query('select * from public.product_stock() where product_id=$1',[own])).rows[0];
  check('25L own-keg sells from jerrycan stock (9)', so.on_hand===9, JSON.stringify(so));
  const up=await c.query(`update public.products set retail_price_kobo=1 where id=$1`,[p1]);
  check('A cannot change prices', up.rowCount===0);
  const cat=(await c.query('select id from public.expense_categories limit 1')).rows[0].id;
  await expectError('A cannot record expenses (switched off)', `insert into public.expenses(category_id,amount_kobo,created_by) values($1,100,$2)`,[cat,A]);
  await expectError('A cannot write stock directly', `insert into public.stock_movements(item_kind,product_id,quantity,type,created_by) values('product',$1,5,'stock_in',$2)`,[p1,A]);
  await expectError('A cannot delete an order', `delete from public.orders where id=$1`,[oA]);
  const vo=await c.query(`update public.orders set voided_at=now(),voided_by=$2,void_reason='x' where id=$1`,[oA,A]);
  check('A cannot void a sale', vo.rowCount===0);
  const till=(await c.query('select * from public.staff_sales_today()')).rows;
  check('A\'s till shows only A (1 sale, ₦6,000 cash)', till.length===1 && till[0].staff_id===A && till[0].sales===1 && Number(till[0].cash_kobo)===600000, JSON.stringify(till.map(r=>[r.sales,r.cash_kobo])));
  const ps=await c.query(`update public.staff set role='super_admin' where id=$1`,[A]);
  check('A cannot promote themself', ps.rowCount===0);
});

// ── Recording a shop sale (record_shop_sale) ──
const pk1=(await c.query(`select id from public.packages where slug='1l-dozen'`)).rows[0].id;
const sell=(lines,pay='cash',ref=null)=>c.query(`select * from public.record_shop_sale($1::jsonb,$2::public.payment_method,'','',$3::uuid)`,[JSON.stringify(lines),pay,ref]);
await as(A, async()=>{
  const r=(await sell([{kind:'product',id:p1,quantity:2}])).rows[0];
  check('sale: 2 × 1L costs ₦6,000 (price from the database)', Number(r.total_kobo)===600000, r.order_number);
  const st=(await c.query('select * from public.product_stock() where product_id=$1',[p1])).rows[0];
  check('sale: stock goes down by 2 (15 → 13)', st.on_hand===13, JSON.stringify(st));
  check('sale: A sees the new sale in their own till', Number((await c.query('select total_kobo from public.staff_sales_today()')).rows[0].total_kobo)===1200000);
  const ref='11111111-1111-1111-1111-111111111111';
  const first=(await sell([{kind:'product',id:p1,quantity:1}],'pos_card',ref)).rows[0];
  const again=(await sell([{kind:'product',id:p1,quantity:1}],'pos_card',ref)).rows[0];
  check('sale: the same sale sent twice is saved once', first.order_id===again.order_id && (await c.query('select * from public.product_stock() where product_id=$1',[p1])).rows[0].on_hand===12);
  await expectError('sale: wholesale minimum is enforced (1 dozen of 1L, min 3)', `select * from public.record_shop_sale($1::jsonb,'cash')`,[JSON.stringify([{kind:'package',id:pk1,quantity:1}])]);
  await expectError('sale: cannot sell more than is in stock', `select * from public.record_shop_sale($1::jsonb,'cash')`,[JSON.stringify([{kind:'product',id:p1,quantity:500}])]);
  await expectError('sale: only shop payment methods', `select * from public.record_shop_sale($1::jsonb,'paystack')`,[JSON.stringify([{kind:'product',id:p1,quantity:1}])]);
  await expectError('sale: made-up item ids are refused', `select * from public.record_shop_sale($1::jsonb,'cash')`,[JSON.stringify([{kind:'product',id:'22222222-2222-2222-2222-222222222222',quantity:1}])]);
  const before=(await c.query('select * from public.product_stock() where product_id=$1',[jc])).rows[0].on_hand;
  await sell([{kind:'product',id:own,quantity:1}]);
  check('sale: 25L into own keg takes a sealed jerrycan', (await c.query('select * from public.product_stock() where product_id=$1',[jc])).rows[0].on_hand===before-1);
});
await c.query('savepoint off'); await c.query(`update public.staff set active=false where id=$1`,[B]);
await as(B, async()=>{
  await expectError('sale: a switched-off login cannot record sales', `select * from public.record_shop_sale($1::jsonb,'cash')`,[JSON.stringify([{kind:'product',id:p1,quantity:1}])]);
});
await c.query('rollback to savepoint off');
await expectError('sale: the public cannot record sales', `set local role anon; select * from public.record_shop_sale('[]'::jsonb,'cash')`);
await c.query(`update public.staff set can_record_expenses=true where id=$1`,[A]);
await as(A, async()=>{
  const cat=(await c.query('select id from public.expense_categories limit 1')).rows[0].id;
  await c.query(`insert into public.expenses(category_id,amount_kobo,created_by,paid_from_shop_money) values($1,150000,$2,true)`,[cat,A]);
  check('A can record expenses once switched on', true);
  await expectError('A cannot record an expense as someone else', `insert into public.expenses(category_id,amount_kobo,created_by) values($1,100,$2)`,[cat,B]);
});
await c.query(`update public.staff set active=false where id=$1`,[B]);
await as(B, async()=>{
  check('deactivated B sees no orders', (await c.query('select count(*)::int n from public.orders')).rows[0].n===0);
});
await as(S, async()=>{
  check('super admin sees all orders', (await c.query('select count(*)::int n from public.orders where id = any($1)',[[oA,oB,oOnline]])).rows[0].n===3);
  check('super admin sees cost prices', (await c.query('select count(*)::int n from public.product_costs where product_id=$1',[p1])).rows[0].n===1);
  const t=(await c.query('select * from public.staff_sales_today() where staff_id = any($1)',[[S,A,B]])).rows;
  check('super admin sees every till', t.length===3 && Number(t.find(r=>r.staff_id===B).total_kobo)===900000);
  check('super admin sees all staff', (await c.query('select count(*)::int n from public.staff where id = any($1)',[[S,A,B]])).rows[0].n===3);
  const vo=await c.query(`update public.orders set voided_at=now(),voided_by=$2,void_reason='Customer returned it' where id=$1`,[oB,S]);
  check('super admin can void a sale', vo.rowCount===1);
  await expectError('even super admin cannot delete an order', `delete from public.orders where id=$1`,[oB]);
});
await expectError('stock ledger rows cannot be edited (even by the database owner)', `update public.stock_movements set quantity=99 where order_id=$1`,[oA]);
await expectError('payments cannot be edited', `update public.payments set amount_kobo=1 where order_id=$1`,[oA]);
await expectError('order totals must add up', `insert into public.orders(channel,subtotal_kobo,total_kobo) values('shop',100,50)`);
await expectError('order line totals must add up', `insert into public.order_items(order_id,kind,product_id,name,quantity,unit_price_kobo,line_total_kobo) values($1,'product',$2,'x',2,100,150)`,[oA,p1]);
await expectError('adjustments need a reason', `insert into public.stock_movements(item_kind,product_id,quantity,type,created_by) values('product',$1,-1,'adjustment',$2)`,[p1,S]);
} finally { await c.query('rollback'); await c.end(); }
console.log(`\n${pass} passed, ${fail} failed (all test data rolled back)`);
if (fail) process.exit(1);
