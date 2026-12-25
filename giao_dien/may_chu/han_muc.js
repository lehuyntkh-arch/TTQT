// Chỉ lưu số lượt đã cấp, không lưu tài liệu, prompt hoặc khóa Gemini.
const { DatabaseSync } = require('node:sqlite');
const { loi } = require('./tai_khoan');
module.exports = function hanMuc(file) {
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS muc(
      did TEXT PRIMARY KEY, lan INTEGER NOT NULL DEFAULT 1,
      tran INTEGER NOT NULL DEFAULT 0, dung INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS lan_dong(did TEXT PRIMARY KEY, execution INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS cap(
      tac_vu TEXT PRIMARY KEY, did TEXT NOT NULL, lan INTEGER NOT NULL);`);
  function id(did) {
    if (typeof did !== 'string' || !did.trim() || did.length > 200) throw loi(400,'Thiếu hoặc sai mã hồ sơ');
    return did.trim();
  }
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const result=fn(); db.exec('COMMIT'); return result; }
    catch(e) { db.exec('ROLLBACK'); throw e; }
  }
  function xem(did) {
    did=id(did);
    return db.prepare('SELECT * FROM muc WHERE did=?').get(did) || {did,lan:1,tran:0,dung:0};
  }
  function dat({did,lan,tran}) {
    did=id(did);
    if (!Number.isSafeInteger(tran) || tran<0) throw loi(400,'Trần phải là số nguyên không âm.');
    return tx(()=>{
      const cur=xem(did);
      if (cur.lan!==lan) throw loi(409,'Lần xử lý đã thay đổi, vui lòng tải lại.');
      if (tran && tran<cur.dung) throw loi(400,'Trần thấp hơn số đã cấp. Nhập 0 để dừng.');
      db.prepare('INSERT INTO muc(did,tran) VALUES(?,?) ON CONFLICT(did) DO UPDATE SET tran=excluded.tran').run(did,tran);
      return xem(did);
    });
  }
  function cap({did,tac_vu,lan}) {
    did=id(did);
    if (typeof tac_vu!=='string' || !tac_vu || tac_vu.length>250) throw loi(400,'Thiếu mã tác vụ');
    return tx(()=>{
      const cur=xem(did);
      const closed=db.prepare('SELECT execution FROM lan_dong WHERE did=?').get(did);
      if (closed && lan===undefined) {
        const run=Number(tac_vu.split(':')[0]);
        if (!Number.isSafeInteger(run) || run<=closed.execution) return {paid:false};
      }
      if ((lan!==undefined && lan!==cur.lan) || cur.dung>=cur.tran) return {paid:false};
      if (!db.prepare('INSERT OR IGNORE INTO cap VALUES(?,?,?)').run(tac_vu,did,cur.lan).changes) return {paid:false};
      db.prepare('UPDATE muc SET dung=dung+1 WHERE did=?').run(did);
      return {paid:true,tac_vu};
    });
  }
  function dong(did,lan,execution) {
    did=id(did);
    return tx(()=>{
      if (execution!==undefined) {
        const run=Number(execution);
        if (!Number.isSafeInteger(run) || run<=0) throw loi(400,'Thiếu số lần chạy n8n');
        const last=db.prepare('SELECT execution FROM lan_dong WHERE did=?').get(did);
        if (last && last.execution===run) return xem(did);
        if (last && last.execution>run) throw loi(409,'Lượt dọn cũ');
        db.prepare('INSERT OR REPLACE INTO lan_dong VALUES(?,?)').run(did,run);
      }
      if(xem(did).lan!==lan) throw loi(409,'Sai lần xử lý');
      db.prepare('INSERT INTO muc(did,lan) VALUES(?,2) ON CONFLICT(did) DO UPDATE SET lan=lan+1,tran=0,dung=0').run(did);
      db.prepare('DELETE FROM cap WHERE did=?').run(did);
      return xem(did);
    });
  }
  return {xem,dat,cap,dong,close:()=>db.close()};
};
