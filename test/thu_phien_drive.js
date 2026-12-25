// Mô phỏng metadata Drive, không truy cập Drive hay Gemini.
const assert = require('node:assert/strict');
const w = require('../workflows/SW-KT_Kiem_Tra_AI.json');
const node = n => w.nodes.find(x=>x.name===n);
const next = (n,i=0) => w.connections[n].main[i][0].node;
const id = 'TEST-Drive-123';
const wrap = json=>({json});
const runs = {Chuan_Bi:[wrap({file_id:id,loai:'PL',dossier_id:'TEST-KT'})]};
const lookup = name=>({
  first:(_,i=0)=>runs[name][i],
  last:()=>runs[name].at(-1),
  all:(_,i)=>runs[name]?.[i]?[runs[name][i]]:[]
});
function run(name,json,i=0) {
  const f = new Function('$','$input','$runIndex',node(name).parameters.jsCode);
  return f(lookup,{first:()=>wrap(json)},i)[0];
}
const file = v=>({id,version:String(v),etag:'"rev'+v+'"',labels:{trashed:false}});
assert.throws(()=>run('Ban_Dau',{...file(1),etag:''}),/Drive/);
assert.throws(()=>run('Ban_Dau',{...file(1),labels:{trashed:true}}),/Drive/);
assert.throws(()=>run('Ban_Dau',{...file(1),id:'TEST-khac'}),/Drive/);
runs.Ban_Dau=[]; runs.Ket_Thuc=[]; runs.Doc_AI1=[]; runs.Ap_Sua=[];
for(let i=0;i<4;i++) {
  const src=file(i+1);
  const ban=run('Ban_Dau',src,i);
  runs.Ban_Dau.push(ban);
  for (const role of ['AI1','AI2']) {
    const after=node('Doi_Sau_Cho_'+role).parameters.conditions.conditions[0].leftValue;
    const changedAfterWait=new Function('$','$json','return '+after.slice(3,-2));
    assert.equal(changedAfterWait(lookup,{...src,version:'999'}),false);
    assert.equal(changedAfterWait(lookup,{...src,etag:'"other"'}),true);
    assert.equal(changedAfterWait(lookup,{...src,id:'TEST-other'}),true);
    assert.equal(changedAfterWait(lookup,{...src,labels:{trashed:true}}),true);
    const gate='Chi_Free_'+role;
    assert.equal(next('Can_Cho_Free_'+role),gate);
    assert.equal(next('Free_Loi_'+role),gate);
    const expr=node(gate).parameters.conditions.conditions[0].leftValue.slice(3,-2);
    const free=new Function('$','return '+expr)(lookup);
    assert.equal(next(gate,free?0:1),(i?'Cho_Free_':'Xin_Luot_')+role);
    assert.equal(next('Cho_Free_'+role),'Phien_Sau_Cho_'+role);
    assert.equal(next('Doi_Sau_Cho_'+role),'Ket_Thuc');
    assert.equal(next('Doi_Sau_Cho_'+role,1),'Gemini_'+role+'_Free');
  }
  runs.Doc_AI1.push(wrap({vong:1,dat:true,tk:{vao:i+1}}));
  runs.Ap_Sua.push(wrap({da_ghi:i===0,so_da_sua:i===0?4:0}));
  const k=run('Ket_Thuc',{},i);
  assert.equal(k.json.so_vong,1);
  assert.equal(k.json.token_vao,i+1);
  assert.equal(k.json.co_doi,i===0);
  k.binary={data:'TEST-'+i};
  runs.Ket_Thuc.push(k);
  const changed=run('Kiem_Phien_Drive',file(i+2),i);
  assert.equal(changed.json.ra_lai,true);
  assert.equal(changed.binary,undefined);
  assert.equal(run('Kiem_Phien_Drive',{...src,etag:'"other"'},i).json.ra_lai,true);
  assert.throws(()=>run('Kiem_Phien_Drive',{...src,etag:''},i),/Drive/);
  assert.equal(run('Kiem_Phien_Drive',{...src,version:undefined},i).json.ra_lai,false);
  const same=run('Kiem_Phien_Drive',{...src,version:'999'},i);
  assert.equal(same.json.etag,src.etag);
  assert.equal(same.binary.data,'TEST-'+i);
}
assert.equal(next('Da_Doi_Phien'),'Doc_Phien_Drive');
assert.equal(next('Xung_Dot_Ghi'),'Doc_Phien_Drive');
assert.equal(next('Ban_Dau'),'Tai_File');
const update=node('Cap_Nhat_File');
assert.equal(update.parameters.method,'PUT');
assert.equal(update.retryOnFail,false);
assert.deepEqual(update.parameters.headerParameters.parameters,[{name:'If-Match',value:'={{ $json.etag }}'}]);
assert.equal(run('Kiem_Ghi_Drive',{statusCode:412}).json.ra_lai,true);
assert.throws(()=>run('Kiem_Ghi_Drive',{statusCode:403}),/403/);
assert.equal(run('Kiem_Ghi_Drive',{statusCode:200,data:JSON.stringify({id})}).json.ra_lai,false);
assert.throws(()=>run('Ban_Dau',{...file(4),version:'999'},4),/phiên bản không đổi/);
assert.throws(()=>run('Kiem_Ghi_Drive',{statusCode:200,data:'{"id":"TEST-other"}'}),/chưa xác nhận/);
assert.throws(()=>run('Kiem_Ghi_Drive',{statusCode:200}),/chưa xác nhận/);
const logs=new Function('$',node('Tao_Run_Log').parameters.jsCode)(lookup);
assert.equal(logs.filter(r=>r.json.trang_thai==='ra_lai').length,3);
assert.equal(run('Ket_Qua',{}).json.so_da_sua,0);
console.log('Drive đổi phiên bản, 412, 403, rà lại miễn phí và tách nhật ký đạt');
