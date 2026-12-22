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
// Real stock may already be loaded: checks below compare with these.
const base1=(await c.query('select on_hand from public.product_stock() where product_id=$1',[p1])).rows[0].on_hand, baseJ=(await c.query('select on_hand from public.product_stock() where product_id=$1',[jc])).rows[0].on_hand;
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
  check('A does NOT see online orders nobody passed to them', !orders.includes(oOnline));
  check('A sees only own payments', (await c.query('select count(*)::int n from public.payments')).rows[0].n===1);
  check('A sees no cost prices', (await c.query('select count(*)::int n from public.product_costs')).rows[0].n===0);
  check('A sees only self in staff', (await c.query('select count(*)::int n from public.staff')).rows[0].n===1);
  check('A sees only own stock movements', (await c.query('select count(*)::int n from public.stock_movements')).rows[0].n===1);
  const st=(await c.query('select * from public.product_stock() where product_id=$1',[p1])).rows[0];
  check('stock: 20 in − 5 sold = 15 on hand, 4 set aside, 11 available', st.on_hand===base1+15&&st.reserved===4&&st.available===base1+11, JSON.stringify(st));
  const so=(await c.query('select * from public.product_stock() where product_id=$1',[own])).rows[0];
  check('25L own-keg sells from jerrycan stock (9)', so.on_hand===baseJ+9, JSON.stringify(so));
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
  check('sale: stock goes down by 2 (15 → 13)', st.on_hand===base1+13, JSON.stringify(st));
  check('sale: A sees the new sale in their own till', Number((await c.query('select total_kobo from public.staff_sales_today()')).rows[0].total_kobo)===1200000);
  const ref='11111111-1111-1111-1111-111111111111';
  const first=(await sell([{kind:'product',id:p1,quantity:1}],'pos_card',ref)).rows[0];
  const again=(await sell([{kind:'product',id:p1,quantity:1}],'pos_card',ref)).rows[0];
  check('sale: the same sale sent twice is saved once', first.order_id===again.order_id && (await c.query('select * from public.product_stock() where product_id=$1',[p1])).rows[0].on_hand===base1+12);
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

// ── Online orders (place_online_order and handling) ──
async function act(uid, fn){ await c.query(`select set_config('request.jwt.claims', $1, true)`,[JSON.stringify(uid?{sub:uid,role:'authenticated'}:{role:'anon'})]); await c.query(`set local role ${uid?'authenticated':'anon'}`); try{ const r=await fn(); await c.query('reset role'); return r; } catch(e){ console.log('ERROR', e.message); throw e; } }
const order=(lines,o={})=>c.query(`select * from public.place_online_order($1::jsonb,$2,$3,$4::public.fulfilment_method,$5::uuid,$6,'',$7::uuid)`,[JSON.stringify(lines),o.name??'Ada Obi',o.phone??'2348099990001',o.how??'pickup',o.area??null,o.address??'',o.ref??null]);
const stock1=async()=>(await c.query('select * from public.product_stock() where product_id=$1',[p1])).rows[0];
await c.query(`update public.site_settings set bank_account_number=''`);
await act(null, async()=>{ await expectError('online: refused until the bank account is set', `select * from public.place_online_order($1::jsonb,'Ada','2348099990001','pickup')`,[JSON.stringify([{kind:'product',id:p1,quantity:1}])]); });
await c.query(`update public.site_settings set bank_name='Test Bank', bank_account_name='Nest Food', bank_account_number='0123456789'`);
const area=(await c.query(`insert into public.delivery_areas(name,fee_kobo) values('Test area',150000) returning id`)).rows[0].id;
const before=await stock1();
let o1;
await act(null, async()=>{
  o1=(await order([{kind:'product',id:p1,quantity:2}],{ref:'33333333-3333-3333-3333-333333333333'})).rows[0];
  check('online: a guest can order 2 × 1L for pickup (₦6,000)', Number(o1.total_kobo)===600000, o1.order_number);
  const again=(await order([{kind:'product',id:p1,quantity:2}],{ref:'33333333-3333-3333-3333-333333333333'})).rows[0];
  check('online: the same order sent twice is saved once', again.order_number===o1.order_number);
  const d=(await order([{kind:'product',id:p1,quantity:1}],{how:'delivery',area,address:'12 Test Street, Karshi',phone:'2348099990002'})).rows[0];
  check('online: delivery adds the area fee from the database (₦3,000 + ₦1,500)', Number(d.total_kobo)===450000);
  await expectError('online: a delivery needs a real area', `select * from public.place_online_order($1::jsonb,'Ada','2348099990003','delivery','44444444-4444-4444-4444-444444444444','12 Test Street')`,[JSON.stringify([{kind:'product',id:p1,quantity:1}])]);
  await expectError('online: wholesale minimum is enforced', `select * from public.place_online_order($1::jsonb,'Ada','2348099990003','pickup')`,[JSON.stringify([{kind:'package',id:pk1,quantity:1}])]);
  await expectError('online: cannot order more than is in stock', `select * from public.place_online_order($1::jsonb,'Ada','2348099990003','pickup')`,[JSON.stringify([{kind:'product',id:p1,quantity:500}])]);
  await expectError('online: a bad phone number is refused', `select * from public.place_online_order($1::jsonb,'Ada','0809','pickup')`,[JSON.stringify([{kind:'product',id:p1,quantity:1}])]);
  await expectError('online: the public cannot read orders', 'select count(*) from public.orders');
  await expectError('online: the public cannot confirm payments', `select public.confirm_order_payment(gen_random_uuid())`);
});
const afterPlace=await stock1();
check('online: ordered stock is set aside, not taken (3 more reserved)', afterPlace.on_hand===before.on_hand && afterPlace.reserved===before.reserved+3, JSON.stringify(afterPlace));
const o1id=(await c.query('select id from public.orders where number=$1',[o1.order_number])).rows[0].id;
await act(A, async()=>{
  check('online: a sales person does not see a new online order', (await c.query('select count(*)::int n from public.orders where id=$1',[o1id])).rows[0].n===0);
  await expectError('online: a sales person cannot confirm a payment', `select public.confirm_order_payment($1)`,[o1id]);
  await expectError('online: a sales person cannot move an order not passed to them', `select public.update_order_status($1,'packed')`,[o1id]);
});
await act(S, async()=>{
  await expectError('online: cannot pack before the payment is confirmed', `select public.update_order_status($1,'packed')`,[o1id]);
  await c.query('select public.confirm_order_payment($1)',[o1id]);
  const pay=(await c.query(`select method, amount_kobo from public.payments where order_id=$1`,[o1id])).rows;
  check('online: owner confirms the payment (₦6,000 transfer recorded)', pay.length===1 && Number(pay[0].amount_kobo)===600000 && pay[0].method==='transfer_with_proof');
  await expectError('online: the same payment cannot be confirmed twice', `select public.confirm_order_payment($1)`,[o1id]);
  await c.query('select public.assign_order($1,$2)',[o1id,A]);
});
await act(A, async()=>{
  check('online: once passed on, the sales person sees it', (await c.query('select count(*)::int n from public.orders where id=$1',[o1id])).rows[0].n===1);
  await c.query(`select public.update_order_status($1,'packed')`,[o1id]);
  await expectError('online: steps cannot go backwards', `select public.update_order_status($1,'confirmed')`,[o1id]);
  await expectError('online: a delivery step does not fit a pickup order', `select public.update_order_status($1,'out_for_delivery')`,[o1id]);
  await expectError('online: a sales person cannot cancel', `select public.update_order_status($1,'cancelled','x')`,[o1id]);
  await c.query(`select public.update_order_status($1,'ready_for_pickup')`,[o1id]);
  check('online: ready for pickup still only sets stock aside', (await stock1()).on_hand===before.on_hand);
  await c.query(`select public.update_order_status($1,'completed')`,[o1id]);
});
const done=await stock1();
check('online: collected → 2 taken off the shelf, no longer set aside', done.on_hand===before.on_hand-2 && done.reserved===before.reserved+1, JSON.stringify(done));
await act(S, async()=>{
  const d=(await c.query(`select id from public.orders where customer_phone='2348099990002' and channel='online'`)).rows[0].id;
  await expectError('online: cancelling needs a reason', `select public.update_order_status($1,'cancelled','')`,[d]);
  await c.query(`select public.update_order_status($1,'cancelled','Customer changed their mind')`,[d]);
  await expectError('online: a completed order cannot be cancelled', `select public.update_order_status($1,'cancelled','x')`,[o1id]);
});
check('online: cancelling frees the stock it set aside', (await stock1()).reserved===before.reserved);
await act(null, async()=>{
  for (const r of ['55555555-5555-5555-5555-555555555551','55555555-5555-5555-5555-555555555552','55555555-5555-5555-5555-555555555553']) await order([{kind:'product',id:p1,quantity:1}],{phone:'2348099990009',ref:r});
  await expectError('online: one phone cannot hold more than 3 unpaid orders', `select * from public.place_online_order($1::jsonb,'Ada','2348099990009','pickup')`,[JSON.stringify([{kind:'product',id:p1,quantity:1}])]);
});
await expectError('stock ledger rows cannot be edited (even by the database owner)', `update public.stock_movements set quantity=99 where order_id=$1`,[oA]);
await expectError('payments cannot be edited', `update public.payments set amount_kobo=1 where order_id=$1`,[oA]);
await expectError('order totals must add up', `insert into public.orders(channel,subtotal_kobo,total_kobo) values('shop',100,50)`);
await expectError('order line totals must add up', `insert into public.order_items(order_id,kind,product_id,name,quantity,unit_price_kobo,line_total_kobo) values($1,'product',$2,'x',2,100,150)`,[oA,p1]);
await expectError('adjustments need a reason', `insert into public.stock_movements(item_kind,product_id,quantity,type,created_by) values('product',$1,-1,'adjustment',$2)`,[p1,S]);
} finally { await c.query('rollback'); await c.end(); }
console.log(`\n${pass} passed, ${fail} failed (all test data rolled back)`);
if (fail) process.exit(1);
