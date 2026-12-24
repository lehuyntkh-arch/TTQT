const assert=require('node:assert/strict'), fs=require('node:fs'), os=require('node:os'), path=require('node:path');
const open=require('../giao_dien/may_chu/han_muc');
const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'ttqt-budget-')),'test.sqlite');
let db=open(file);
const did='TEST-A', t={did,lan:1,tac_vu:'a'};
assert.equal(db.cap(t).paid,false);
assert.throws(()=>db.dat({...t,tran:-1}));
db.dat({...t,tran:2});
assert.equal(db.cap({did,tac_vu:'a'}).paid,true);
assert.equal(db.cap(t).paid,false);
db.close(); db=open(file);
assert.equal(db.xem(did).dung,1);
db.dat({...t,tran:2});
assert.equal(db.cap({...t,did:'TEST-B'}).paid,false);
assert.equal(db.cap({...t,tac_vu:'b'}).paid,true);
assert.equal(db.cap({...t,tac_vu:'c'}).paid,false);
db.dong(did,1);
assert.equal(db.xem(did).tran,0);
db.dat({did,lan:2,tran:1});
assert.equal(db.cap(t).paid,false);
assert.throws(()=>db.dat({...t,tran:5}));
db.close();
console.log('Trần trả phí theo hồ sơ, chống trùng, khởi động lại và đóng lần xử lý đạt');
const {Worker}=require('node:worker_threads');
const entry=require.resolve('../giao_dien/may_chu/han_muc');
Promise.all([1,2,3,4].map(i=>new Promise((resolve,reject)=>{
  const w=new Worker(`
    const {parentPort,workerData:d}=require('node:worker_threads');
    const b=require(d.entry)(d.file);
    const r=b.cap({did:d.did,lan:2,tac_vu:'race-'+d.i});
    b.close(); parentPort.postMessage(r.paid);
  `,{eval:true,workerData:{entry,file,did,i}});
  w.once('message',resolve);w.once('error',reject);
}))).then(result=>{
  assert.equal(result.filter(Boolean).length,1);
  console.log('Bốn yêu cầu cùng tranh lượt cuối, chỉ một được cấp');
}).catch(e=>{console.error(e);process.exitCode=1;});
