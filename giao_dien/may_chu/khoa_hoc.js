// Cổng khóa nguyên tử theo bo3_key cho WF-Hoc_Tu_Dong (B6):
// Dùng SQLite (node:sqlite) với BEGIN IMMEDIATE + busy_timeout để đảm bảo
// độc quyền giữa nhiều lượt n8n đồng thời và bền vững khi khởi động lại.
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const { loi } = require('./tai_khoan');

const TTL_MAC_DINH = 900; // 15 phút
const TTL_MIN = 30;
const TTL_MAX = 3600;

module.exports = function taoKhoaHoc(file, gio) {
  const now = typeof gio === 'function' ? gio : () => Date.now();
  const db = new DatabaseSync(file);
  db.exec(`PRAGMA busy_timeout=5000;
    CREATE TABLE IF NOT EXISTS khoa_hoc(
      bo3_key TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      lock_token TEXT NOT NULL,
      trang_thai TEXT NOT NULL,
      expires_ms INTEGER NOT NULL,
      cap_nhat_ms INTEGER NOT NULL
    );`);

  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try { const r = fn(); db.exec('COMMIT'); return r; }
    catch (e) { db.exec('ROLLBACK'); throw e; }
  }

  function kiemKey(v, ten) {
    if (typeof v !== 'string' || !v.trim() || v.length > 400) throw loi(400, 'Thiếu hoặc sai ' + ten);
    return v.trim();
  }

  function chuanTtl(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || n <= 0) return TTL_MAC_DINH;
    return Math.min(TTL_MAX, Math.max(TTL_MIN, Math.round(n)));
  }

  function claim({ bo3_key, owner_id, ttl_giay }) {
    const key = kiemKey(bo3_key, 'bo3_key');
    const owner = kiemKey(owner_id, 'owner_id');
    const ttl = chuanTtl(ttl_giay);
    const t = now();
    return tx(() => {
      const cur = db.prepare('SELECT * FROM khoa_hoc WHERE bo3_key=?').get(key);
      if (cur) {
        if (cur.trang_thai === 'da_hoc') {
          return { claimed: false, da_hoc: true, bo3_key: key, owner_id: cur.owner_id, trang_thai: 'da_hoc' };
        }
        if (cur.trang_thai === 'dang_hoc' && cur.expires_ms > t && cur.owner_id !== owner) {
          return {
            claimed: false,
            da_hoc: false,
            bo3_key: key,
            owner_id: cur.owner_id,
            trang_thai: 'dang_hoc',
            expires_at: new Date(cur.expires_ms).toISOString(),
          };
        }
      }
      const token = crypto.randomBytes(16).toString('hex');
      const exp = t + ttl * 1000;
      db.prepare(`INSERT INTO khoa_hoc(bo3_key, owner_id, lock_token, trang_thai, expires_ms, cap_nhat_ms)
        VALUES(?, ?, ?, 'dang_hoc', ?, ?)
        ON CONFLICT(bo3_key) DO UPDATE SET
          owner_id=excluded.owner_id,
          lock_token=excluded.lock_token,
          trang_thai='dang_hoc',
          expires_ms=excluded.expires_ms,
          cap_nhat_ms=excluded.cap_nhat_ms`).run(key, owner, token, exp, t);
      return {
        claimed: true,
        da_hoc: false,
        bo3_key: key,
        owner_id: owner,
        lock_token: token,
        trang_thai: 'dang_hoc',
        expires_at: new Date(exp).toISOString(),
        het_han_sau_giay: ttl,
      };
    });
  }

  function giaHan({ bo3_key, owner_id, lock_token, ttl_giay }) {
    const key = kiemKey(bo3_key, 'bo3_key');
    const owner = kiemKey(owner_id, 'owner_id');
    const token = kiemKey(lock_token, 'lock_token');
    const ttl = chuanTtl(ttl_giay);
    const t = now();
    return tx(() => {
      const cur = db.prepare('SELECT * FROM khoa_hoc WHERE bo3_key=?').get(key);
      if (!cur || cur.trang_thai !== 'dang_hoc' || cur.owner_id !== owner || cur.lock_token !== token) {
        throw loi(409, 'Không còn quyền sở hữu khóa xử lý cho bộ 3 này.');
      }
      if (cur.expires_ms <= t) {
        throw loi(409, 'Khóa xử lý đã hết hạn, không được gia hạn hoặc ghi kết quả.');
      }
      const exp = t + ttl * 1000;
      db.prepare('UPDATE khoa_hoc SET expires_ms=?, cap_nhat_ms=? WHERE bo3_key=?').run(exp, t, key);
      return { ok: true, bo3_key: key, owner_id: owner, expires_at: new Date(exp).toISOString() };
    });
  }

  function xong({ bo3_key, owner_id, lock_token, trang_thai }) {
    const key = kiemKey(bo3_key, 'bo3_key');
    const owner = kiemKey(owner_id, 'owner_id');
    const token = kiemKey(lock_token, 'lock_token');
    const st = String(trang_thai || '').trim();
    if (!['da_hoc', 'loi_hoc', 'cho_hoc'].includes(st)) throw loi(400, 'Trạng thái kết thúc khóa không hợp lệ.');
    const t = now();
    return tx(() => {
      const cur = db.prepare('SELECT * FROM khoa_hoc WHERE bo3_key=?').get(key);
      if (!cur || cur.owner_id !== owner || cur.lock_token !== token) {
        throw loi(409, 'Không đúng chủ sở hữu khóa khi kết thúc.');
      }
      if (st === 'da_hoc' && cur.trang_thai === 'dang_hoc' && cur.expires_ms > 0 && cur.expires_ms <= t) {
        throw loi(409, 'Khóa xử lý đã hết hạn, không được chốt trạng thái đã học.');
      }
      if (st === 'da_hoc') {
        db.prepare("UPDATE khoa_hoc SET trang_thai='da_hoc', expires_ms=0, cap_nhat_ms=? WHERE bo3_key=?").run(t, key);
      } else {
        // Giải phóng khóa ngay khi lỗi hoặc chờ quét lại để lần retry hợp lệ giành quyền không cần chờ TTL
        db.prepare('UPDATE khoa_hoc SET trang_thai=?, expires_ms=0, cap_nhat_ms=? WHERE bo3_key=?').run(st, t, key);
      }
      return { ok: true, bo3_key: key, owner_id: owner, trang_thai: st };
    });
  }

  function xem(bo3_key) {
    const key = kiemKey(bo3_key, 'bo3_key');
    return db.prepare('SELECT bo3_key, owner_id, trang_thai, expires_ms, cap_nhat_ms FROM khoa_hoc WHERE bo3_key=?').get(key) || null;
  }

  return { claim, giaHan, xong, xem, close: () => db.close() };
};
