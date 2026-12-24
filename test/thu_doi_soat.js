const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const did='TEST-A';
function run(name,inputs,data={},index=0){
  const wrap=rows=>({all:()=>rows.map(json=>({json})),first:()=>({json:rows[0]})});
  return new Function('$','$input','$runIndex',fs.readFileSync(path.join(__dirname,'../nodes',name+'.js'),'utf8'))(k=>wrap(data[k]),wrap(inputs),index).map(x=>x.json);
}
for(const k of ['exact','manifest']){
 const err='SW-File/Loi_'+k;
 for(let i=0;i<3;i++)assert.equal(run(err,[{error:'HTTP 429'}],{},i)[0].seconds,60*2**i);
 assert.throws(()=>run(err,[{error:'429'}],{},3),/3 lần/);
 assert.throws(()=>run(err,[{error:'503'}]),/ngoài/);
 const a={_dich:k,dossier_id:did,ref_id:'A',source_file:'M',chunk_no:1,payload_json:'x'};
 const b={...a,ref_id:k==='exact'?'A':'B',chunk_no:2};
 const bu=rs=>run('SW-File/Bu_'+k,rs,{Chuan_Hoa:[a,b]});
 assert.deepEqual(bu([a,b]),[]);
 assert.deepEqual(bu([a,{...b,dossier_id:'TEST-B'}]),[b]);
 assert.throws(()=>bu([a,a]),/trùng/);
 assert.throws(()=>bu([{...a,source_file:'khác'}]),/mâu thuẫn/);
}
const data={Kiem_Luu:[{ok:true,dossier_id:did,folder:'F'}],Lap_File_Luu:[{ten_du_an:'Test'}],Doc_Config:[{key:'DANH_MUC_LUU_TRU_ID',value:'TEST-12345678901234567890'}]};
const [row]=run('WF-LT/Xac_Nhan_Lan',[{lan:2}],data);
assert.equal(row.ma_luu,'TEST-A#2');
const check=rows=>run('WF-LT/Kiem_Danh_Muc',rows,{Xac_Nhan_Lan:[row]});
check([row]);
for(const rs of [[],[row,row],[{...row,thu_muc:'sai'}]])assert.throws(()=>check(rs),/Không xóa/);
const db=require('../giao_dien/may_chu/han_muc')(':memory:');
db.dat({did,lan:1,tran:4});
db.dong(did,1,'100');db.dong(did,1,'100');
assert.deepEqual({...db.xem(did)},{did,lan:2,tran:0,dung:0});
db.dat({did,lan:2,tran:2});
assert.equal(db.cap({did,tac_vu:'99:a'}).paid,false);
assert.equal(db.cap({did,tac_vu:'101:a'}).paid,true);
db.close();
console.log('Đạt ghi bù 429, kiểm danh mục và đóng hạn mức');
const config=[{key:'RUN_LOG_2020_ID',value:'TEST-123456789123456789'}];
const pick=rs=>new Function('$','$input',fs.readFileSync(path.join(__dirname,'../nodes/WF-LT/Chon_Nam_Log.js'),'utf8'))(
  ()=>({params:{documentId:{value:'source'}},all:()=>config.map(json=>({json}))}),{all:()=>rs.map(json=>({json}))});
const r={thoi_diem:'2020-12-31 23:59:00',row_number:2,token_vao:0,ghi_chu:'test'};
const plan=pick([r,{...r,row_number:3},{...r,thoi_diem:'bad'},{...r,thoi_diem:new Date().toISOString()}]);
const src={Chon_Nam_Log:[plan[0].json]};
assert.equal(src.Chon_Nam_Log[0].year,2020);
assert.equal(src.Chon_Nam_Log[0].rows.length,2);
assert.equal(run('WF-LT/Loc_Log_Thieu',[r],src).length,1);
assert.throws(()=>run('WF-LT/Kiem_Log_Nam',[r],src),/Thiếu/);
assert.equal(run('WF-LT/Kiem_Log_Nam',[r,r],src)[0].da_kiem,2);
