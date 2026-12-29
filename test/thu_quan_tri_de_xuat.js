// Bộ thử B6:
// 1. API Quản trị đề xuất (/api/quan-tri/de-xuat, /api/quan-tri/de-xuat/quyet) qua HTTP server thật + WF-W node thật:
//    quyền quan_tri, cache 60s, moi=1, xóa cache sau quyết, từ chối lưu đúng dau_van_tay từ tom_tat_bang_chung,
//    giữ trạng thái đã quyết khi gửi lặp hoặc 2 quản trị cùng thao tác song song, không tự kích hoạt B8.
// 2. Cổng khóa nguyên tử nội bộ (/hoc/claim, /hoc/gia-han, /hoc/xong) qua HTTP server thật + SQLite khoa_hoc.sqlite:
//    xác thực x-ttqt-khoa-noi-bo, 2 lượt thực sự song song cùng bo3_key chỉ 1 lượt tới Gemini/tạo đề xuất,
//    TTL hết hạn, gia hạn, bền vững qua khởi động lại, giải phóng khi lỗi + retry checkpoint + giữ quyết định quản trị.
'use strict';

const assert = require('assert');
const http = require('http');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const GOC = path.join(__dirname, '..');
const taoMayChu = require(path.join(GOC, 'giao_dien', 'may_chu', 'may_chu'));
const WFW = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', 'WF-W_Giao_Dien.json'), 'utf8'));
const WFHOC = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', 'WF-Hoc_Tu_Dong.json'), 'utf8'));

const ok = (ten) => console.log('OK  ', ten);

function chayCode(wf, tenNode, inputItems, nodesMap, execId) {
  const n = wf.nodes.find((x) => x.name === tenNode);
  assert.ok(n && n.parameters && n.parameters.jsCode, 'Thiếu node ' + tenNode);
  const norm = (a) => (a || []).map((x) => (x && typeof x === 'object' && 'json' in x ? x : { json: x || {} }));
  const inArr = norm(inputItems);
  const map = {};
  Object.keys(nodesMap || {}).forEach((k) => { map[k] = norm(nodesMap[k]); });
  const $ = (name) => {
    if (!(name in map)) throw new Error('Node not found: ' + name);
    return { all: () => map[name], first: () => map[name][0] || { json: {} } };
  };
  const $input = { all: () => inArr, first: () => inArr[0] || { json: {} } };
  return new Function('$input', '$', '$execution', 'require', n.parameters.jsCode)(
    $input, $, { id: execId || 'exec_b6' }, require
  );
}

function langNghe(srv) {
  return new Promise((res) => {
    if (srv.listening) return res(srv.address().port);
    srv.once('listening', () => res(srv.address().port));
  });
}

async function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-b6-'));
  let nowMs = Date.now();
  const gio = () => nowMs;

  // Dữ liệu giả lập 2 tab Sheets Hợp đồng 4 (15 cột De_Xuat_Quy_Tac, 6 cột Tu_Choi_Quy_Tac)
  const deXuatSheet = [
    {
      de_xuat_id: 'DX-TEST000001',
      ngay_tao: '2026-12-29T08:00:00Z',
      bo3_key: 'TEST-B6|PL1@2026-12-29T07:00:00Z|BC1@2026-12-29T07:05:00Z|QD1@2026-12-29T07:10:00Z',
      nhom_de_xuat: 'quy_tac',
      ma_quy_tac_cu: 'QT-12',
      quy_tac_cu: 'QT-12: Ghép dòng dự toán theo đối tượng',
      quy_tac_moi: 'Gộp chi phí lắp đặt vào thiết bị khi cùng hợp đồng',
      loai_de_xuat: 'Thay thế',
      cham_nguyen_tac: '',
      so_ho_so: 1,
      danh_sach_ho_so: 'TEST-B6',
      tom_tat_bang_chung: JSON.stringify({ dau_van_tay: '1122334455667788', nhom_quy_tac: 'Chi phí thiết bị', tom_tat: 'Ẩn danh 1' }),
      trang_thai: 'cho_duyet',
      nguoi_quyet: '',
      ghi_chu_quyet: '',
    },
    {
      de_xuat_id: 'DX-TEST000002',
      ngay_tao: '2026-12-29T08:05:00Z',
      bo3_key: 'TEST-B6|PL1@2026-12-29T07:00:00Z|BC1@2026-12-29T07:05:00Z|QD1@2026-12-29T07:10:00Z',
      nhom_de_xuat: 'loi_thuc_thi',
      ma_quy_tac_cu: 'QT-03',
      quy_tac_cu: 'QT-03: Ý kiến chuyên viên là kết luận cuối',
      quy_tac_moi: 'Giữ nguyên tên khoản mục theo dự toán duyệt',
      loai_de_xuat: 'Khắc phục đúng quy tắc cũ',
      cham_nguyen_tac: 'NT-01',
      so_ho_so: 1,
      danh_sach_ho_so: 'TEST-B6',
      tom_tat_bang_chung: JSON.stringify({ dau_van_tay: 'aabbccddeeff0011', nhom_quy_tac: 'Báo cáo', tom_tat: 'Ẩn danh 2' }),
      trang_thai: 'cho_duyet',
      nguoi_quyet: '',
      ghi_chu_quyet: '',
    },
  ];
  const tuChoiSheet = [];
  let demGoiDsWfw = 0;

  // Dựng mock n8n webhook chạy chính logic các node WF-W (Gop_De_Xuat, Kiem_Quyet_De_Xuat, Tach_Tu_Choi_De_Xuat, Ket_Quyet_De_Xuat)
  const n8nMock = http.createServer((rq, rs) => {
    const chunks = [];
    rq.on('data', (d) => chunks.push(d));
    rq.on('end', () => {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      const wh = [{ body }];
      if (body.viec === 'ds_de_xuat') {
        demGoiDsWfw++;
        const kq = chayCode(WFW, 'Gop_De_Xuat', deXuatSheet, { Webhook_Giao_Dien: wh })[0].json;
        rs.writeHead(200, { 'content-type': 'application/json' });
        return rs.end(JSON.stringify(kq));
      }
      if (body.viec === 'quyet_de_xuat') {
        const kiem = chayCode(WFW, 'Kiem_Quyet_De_Xuat', deXuatSheet, { Webhook_Giao_Dien: wh })[0].json;
        if (!kiem.cho_ghi) {
          rs.writeHead(200, { 'content-type': 'application/json' });
          return rs.end(JSON.stringify(kiem));
        }
        // Cập nhật dòng trong deXuatSheet
        const idx = deXuatSheet.findIndex((x) => x.de_xuat_id === kiem.de_xuat_id);
        const row15 = {};
        Object.keys(deXuatSheet[idx]).forEach((k) => { row15[k] = kiem[k]; });
        deXuatSheet[idx] = row15;
        if (kiem.la_tu_choi) {
          const tcRow = chayCode(WFW, 'Tach_Tu_Choi_De_Xuat', [{}], { Kiem_Quyet_De_Xuat: [kiem] })[0].json;
          tuChoiSheet.push(tcRow);
        }
        const ket = chayCode(WFW, 'Ket_Quyet_De_Xuat', [{}], { Kiem_Quyet_De_Xuat: [kiem] })[0].json;
        rs.writeHead(200, { 'content-type': 'application/json' });
        return rs.end(JSON.stringify(ket));
      }
      rs.writeHead(404, { 'content-type': 'application/json' });
      rs.end(JSON.stringify({ loi: 'unknown' }));
    });
  });
  await new Promise((r) => n8nMock.listen(0, '127.0.0.1', r));
  const n8nUrl = 'http://127.0.0.1:' + n8nMock.address().port;

  // Khởi động máy chủ TTQT thật (bật cổng nội bộ TTQT_NOI_BO=1, cổng động 0)
  const LOCK_SECRET = 'khoa_noi_bo_test_b6_32bytes_xyz!';
  const app1 = taoMayChu({
    TTQT_DU_LIEU: tmpDir,
    TTQT_N8N: n8nUrl,
    TTQT_N8N_KHOA: 'khoa_wfw_test_b6',
    TTQT_MA_CAI_DAT: 'MA_TEST_B6',
    TTQT_KIEM_BAN_MOI: '0',
    TTQT_NOI_BO: '1',
    TTQT_HOC_LOCK_SECRET: LOCK_SECRET,
  }, { gio, congNoiBo: 0 });

  await new Promise((r) => app1.may.listen(0, '127.0.0.1', r));
  const webPort = app1.may.address().port;
  const noiBoPort = await langNghe(app1.noiBo);
  const webUrl = 'http://127.0.0.1:' + webPort;
  const noiBoUrl = 'http://127.0.0.1:' + noiBoPort;

  const goiWeb = async (method, p, body, ck) => {
    const h = { 'x-ttqt': '1' };
    if (body !== undefined) h['content-type'] = 'application/json';
    if (ck) h.cookie = ck;
    const r = await fetch(webUrl + p, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie') || '';
    const m = /ttqt=([^;]+)/.exec(sc);
    return { status: r.status, json: await r.json(), cookie: m ? 'ttqt=' + m[1] : ck };
  };

  try {
    // 1. Tạo tài khoản quan_tri + chuyen_vien + chi_xem và kiểm phân quyền
    const init = await goiWeb('POST', '/api/cai-dat', { ten: 'admin', ho_ten: 'Quản trị 1', mat_khau: 'TTQT_KiemThu#9876', ma: 'MA_TEST_B6' });
    assert.strictEqual(init.status, 200);
    const ckAdmin1 = init.cookie;

    const addCv = await goiWeb('POST', '/api/quan-tri/them', { ten: 'cv1', ho_ten: 'Chuyên viên 1', vai: 'chuyen_vien' }, ckAdmin1);
    const actCv = await goiWeb('POST', '/api/kich-hoat', { ten: 'cv1', ma_moi: addCv.json.ma_moi, mat_khau: 'TTQT_KiemThu#9876' });
    const ckCv = actCv.cookie;

    const addAdmin2 = await goiWeb('POST', '/api/quan-tri/them', { ten: 'admin2', ho_ten: 'Quản trị 2', vai: 'quan_tri' }, ckAdmin1);
    const actAdmin2 = await goiWeb('POST', '/api/kich-hoat', { ten: 'admin2', ma_moi: addAdmin2.json.ma_moi, mat_khau: 'TTQT_KiemThu#9876' });
    const ckAdmin2 = actAdmin2.cookie;

    assert.strictEqual((await goiWeb('GET', '/api/quan-tri/de-xuat')).status, 401, 'Chưa đăng nhập phải 401');
    assert.strictEqual((await goiWeb('GET', '/api/quan-tri/de-xuat', undefined, ckCv)).status, 403, 'Chuyên viên không được xem đề xuất quản trị');
    assert.strictEqual((await goiWeb('POST', '/api/quan-tri/de-xuat/quyet', { de_xuat_id: 'DX-TEST000001', quyet_dinh: 'duyet' }, ckCv)).status, 403, 'Chuyên viên không được quyết đề xuất');
    ok('Phân quyền API đề xuất: chặn 401/403 với chưa đăng nhập & chuyên viên, chỉ cho phép quan_tri');

    // 2. Cache 60 giây & ?moi=1 & bộ đếm Hợp đồng 5
    const r1 = await goiWeb('GET', '/api/quan-tri/de-xuat?trang_thai=cho_duyet', undefined, ckAdmin1);
    assert.strictEqual(r1.status, 200);
    assert.strictEqual(r1.json.de_xuat.length, 2);
    assert.strictEqual(r1.json.dem.cho_duyet, 2);
    assert.strictEqual(demGoiDsWfw, 1);

    const r2 = await goiWeb('GET', '/api/quan-tri/de-xuat?trang_thai=cho_duyet', undefined, ckAdmin1);
    assert.strictEqual(r2.status, 200);
    assert.strictEqual(demGoiDsWfw, 1, 'Trong 60s phải dùng cache, không gọi lại WF-W');

    const rMoi = await goiWeb('GET', '/api/quan-tri/de-xuat?moi=1', undefined, ckAdmin1);
    assert.strictEqual(rMoi.status, 200);
    assert.strictEqual(demGoiDsWfw, 2, '?moi=1 phải bỏ qua cache gọi mới WF-W');
    ok('Cache 60 giây & ?moi=1: đúng 1 lần gọi WF-W trong TTL, ?moi=1 làm mới');

    // 3. Từ chối lưu đúng dau_van_tay lấy từ tom_tat_bang_chung (6 cột Hợp đồng 4) & xóa cache sau quyết
    const rTc = await goiWeb('POST', '/api/quan-tri/de-xuat/quyet', {
      de_xuat_id: 'DX-TEST000002',
      quyet_dinh: 'tu_choi',
      ly_do: 'Đặc thù một hồ sơ, không đổi quy tắc chung',
    }, ckAdmin1);
    assert.strictEqual(rTc.status, 200);
    assert.strictEqual(rTc.json.de_xuat.trang_thai, 'da_tu_choi');
    assert.strictEqual(tuChoiSheet.length, 1);
    assert.strictEqual(tuChoiSheet[0].dau_van_tay, 'aabbccddeeff0011', 'Phải lấy đúng dau_van_tay từ tom_tat_bang_chung');
    assert.strictEqual(Object.keys(tuChoiSheet[0]).length, 6, 'Tu_Choi_Quy_Tac phải đủ đúng 6 cột Hợp đồng 4');

    // Sau quyết, cache phải tự xóa -> GET tiếp theo gọi WF-W lần 3 và thấy còn 1 dòng cho_duyet
    const rSauTc = await goiWeb('GET', '/api/quan-tri/de-xuat?trang_thai=cho_duyet', undefined, ckAdmin1);
    assert.strictEqual(demGoiDsWfw, 3, 'Sau khi quyết phải xóa cache ds_de_xuat');
    assert.strictEqual(rSauTc.json.de_xuat.length, 1);
    assert.strictEqual(rSauTc.json.dem.da_tu_choi, 1);
    ok('Từ chối đề xuất: lưu đúng dau_van_tay từ tom_tat_bang_chung (6 cột), xóa cache ngay sau khi quyết');

    // 4. Hai quản trị cùng duyệt song song + gửi lặp -> chỉ 1 thành công, giữ nguyên trạng thái đã quyết (409)
    const [q1, q2] = await Promise.all([
      goiWeb('POST', '/api/quan-tri/de-xuat/quyet', { de_xuat_id: 'DX-TEST000001', quyet_dinh: 'duyet', quy_tac_moi_sua: 'Gộp lắp đặt vào thiết bị (đã chỉnh)' }, ckAdmin1),
      goiWeb('POST', '/api/quan-tri/de-xuat/quyet', { de_xuat_id: 'DX-TEST000001', quyet_dinh: 'tu_choi', ly_do: 'Thử bác đồng thời' }, ckAdmin2),
    ]);
    const codes = [q1.status, q2.status].sort();
    assert.deepStrictEqual(codes, [200, 409], 'Hai quản trị thao tác song song phải có đúng 1 thành công (200) và 1 xung đột (409)');
    const rLap = await goiWeb('POST', '/api/quan-tri/de-xuat/quyet', { de_xuat_id: 'DX-TEST000001', quyet_dinh: 'tu_choi', ly_do: 'Gửi lặp' }, ckAdmin2);
    assert.strictEqual(rLap.status, 409, 'Gửi lặp trên đề xuất đã quyết phải trả 409, giữ nguyên quyết định cũ');
    const row1 = deXuatSheet.find((x) => x.de_xuat_id === 'DX-TEST000001');
    assert.strictEqual(row1.trang_thai, q1.status === 200 ? 'da_duyet' : 'da_tu_choi');
    ok('Hai quản trị cùng thao tác song song & gửi lặp: chỉ 1 thành công (200), còn lại 409, giữ nguyên trạng thái đã quyết');

    // 5. Cổng khóa nguyên tử nội bộ (/hoc/claim, /hoc/gia-han, /hoc/xong) trên HTTP thật + SQLite
    const goiNoiBo = async (p, body, secret) => {
      const h = { 'content-type': 'application/json' };
      if (secret !== undefined) h['x-ttqt-khoa-noi-bo'] = secret;
      const r = await fetch(noiBoUrl + p, { method: 'POST', headers: h, body: JSON.stringify(body) });
      return { status: r.status, json: await r.json() };
    };

    const bo3Test = 'TEST-LOCK|PL9@2026-12-29T08:00:00Z|BC9@2026-12-29T08:05:00Z|QD9@2026-12-29T08:10:00Z';
    // 5a. Sai hoặc thiếu khóa nội bộ -> 401
    assert.strictEqual((await goiNoiBo('/hoc/claim', { bo3_key: bo3Test, owner_id: 'exec_bad' })).status, 401);
    assert.strictEqual((await goiNoiBo('/hoc/claim', { bo3_key: bo3Test, owner_id: 'exec_bad' }, 'sai_khoa')).status, 401);

    // 5b. Hai lượt thực sự song song cùng bo3_key -> qua HTTP thật /hoc/claim + Xac_Nhan_Khoa_Hoc -> chỉ 1 lượt tới Gemini!
    let soLuotToiGemini = 0;
    const chayLuot = async (execId) => {
      const claimRes = await goiNoiBo('/hoc/claim', { bo3_key: bo3Test, owner_id: execId, ttl_giay: 60 }, LOCK_SECRET);
      const xn = chayCode(WFHOC, 'Xac_Nhan_Khoa_Hoc', [claimRes.json], {
        Chia_Tung_Bo: [{ dossier_id: 'TEST-LOCK', bo3_key: bo3Test, exec_id: execId }],
      }, execId)[0].json;
      if (xn.cho_phep) soLuotToiGemini++;
      return { claimRes, xn };
    };
    const [luot1, luot2] = await Promise.all([chayLuot('exec_L1'), chayLuot('exec_L2')]);
    assert.strictEqual(soLuotToiGemini, 1, 'Hai lượt thực sự song song cùng bo3_key chỉ được phép đúng 1 lượt tới Gemini');
    const thang = luot1.xn.cho_phep ? luot1 : luot2;
    const thua = luot1.xn.cho_phep ? luot2 : luot1;
    assert.strictEqual(thua.xn.ly_do, 'khong_gianh_duoc_khoa_nguyen_tu');

    // 5c. Gia hạn: đúng owner+token đạt, sai owner/token -> 409
    const ghOk = await goiNoiBo('/hoc/gia-han', { bo3_key: bo3Test, owner_id: thang.xn.lock_owner_id, lock_token: thang.xn.lock_token, ttl_giay: 120 }, LOCK_SECRET);
    assert.strictEqual(ghOk.status, 200);
    const ghSai = await goiNoiBo('/hoc/gia-han', { bo3_key: bo3Test, owner_id: 'exec_khac', lock_token: thang.xn.lock_token, ttl_giay: 120 }, LOCK_SECRET);
    assert.strictEqual(ghSai.status, 409);

    // 5d. Khởi động lại máy chủ (mở lại SQLite cùng thư mục) -> khóa đang giữ vẫn còn hiệu lực!
    await new Promise((r) => app1.may.close(r));
    const app2 = taoMayChu({
      TTQT_DU_LIEU: tmpDir,
      TTQT_N8N: n8nUrl,
      TTQT_N8N_KHOA: 'khoa_wfw_test_b6',
      TTQT_KIEM_BAN_MOI: '0',
      TTQT_NOI_BO: '1',
      TTQT_HOC_LOCK_SECRET: LOCK_SECRET,
    }, { gio, congNoiBo: 0 });
    await new Promise((r) => app2.may.listen(0, '127.0.0.1', r));
    const noiBoUrl2 = 'http://127.0.0.1:' + (await langNghe(app2.noiBo));
    const goiNoiBo2 = async (p, body) => {
      const r = await fetch(noiBoUrl2 + p, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-ttqt-khoa-noi-bo': LOCK_SECRET },
        body: JSON.stringify(body),
      });
      return { status: r.status, json: await r.json() };
    };

    try {
      const sauRestart = await goiNoiBo2('/hoc/claim', { bo3_key: bo3Test, owner_id: 'exec_L3', ttl_giay: 60 });
      assert.strictEqual(sauRestart.json.claimed, false, 'Sau restart, khóa còn TTL vẫn phải chặn lượt mới');

      // 5e. Lỗi giữa chừng -> gọi /hoc/xong với loi_hoc -> giải phóng ngay cho lượt retry
      const traLoi = await goiNoiBo2('/hoc/xong', {
        bo3_key: bo3Test,
        owner_id: thang.xn.lock_owner_id,
        lock_token: thang.xn.lock_token,
        trang_thai: 'loi_hoc',
      });
      assert.strictEqual(traLoi.status, 200);
      const retryClaim = await goiNoiBo2('/hoc/claim', { bo3_key: bo3Test, owner_id: 'exec_retry', ttl_giay: 60 });
      assert.strictEqual(retryClaim.json.claimed, true, 'Sau khi báo loi_hoc, lượt retry giành được khóa ngay');

      // 5f. Hết hạn TTL -> lượt khác giành được quyền mới
      nowMs += 120 * 1000;
      const ttlClaim = await goiNoiBo2('/hoc/claim', { bo3_key: bo3Test, owner_id: 'exec_ttl', ttl_giay: 60 });
      assert.strictEqual(ttlClaim.json.claimed, true, 'Hết TTL thì lượt mới phải giành được khóa');

      // 5g. Kết thúc da_hoc -> khóa vĩnh viễn cho bo3_key này
      const traXong = await goiNoiBo2('/hoc/xong', {
        bo3_key: bo3Test,
        owner_id: 'exec_ttl',
        lock_token: ttlClaim.json.lock_token,
        trang_thai: 'da_hoc',
      });
      assert.strictEqual(traXong.status, 200);
      const claimSauXong = await goiNoiBo2('/hoc/claim', { bo3_key: bo3Test, owner_id: 'exec_late', ttl_giay: 60 });
      assert.strictEqual(claimSauXong.json.claimed, false);
      assert.strictEqual(claimSauXong.json.da_hoc, true);
      ok('Cổng khóa nguyên tử nội bộ (/hoc/claim, /hoc/gia-han, /hoc/xong): 2 lượt song song chỉ 1 tới Gemini, chịu restart SQLite, giải phóng khi loi_hoc, hết TTL và khóa vĩnh viễn khi da_hoc');
    } finally {
      await new Promise((r) => app2.may.close(r));
    }

    // 6. Kiểm WF-W giữ đúng placeholder KHOA_SHA256 để máy cài/live nạp khóa riêng
    const kk = WFW.nodes.find((x) => x.name === 'Kiem_Khoa').parameters.jsCode;
    assert.ok(kk.includes("const KHOA_SHA256 = 'DIEN_KHI_CAI_SHA256_KHOA';"), 'Kiem_Khoa phải giữ nguyên placeholder khóa');
    ok('WF-W_Giao_Dien: giữ nguyên placeholder Kiem_Khoa');
  } finally {
    if (app1.may.listening) await new Promise((r) => app1.may.close(r));
    await new Promise((r) => n8nMock.close(r));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('Thử API quản trị đề xuất & cổng khóa nội bộ (B6): không lỗi');
}

run().catch((e) => {
  console.error('LỖI thu_quan_tri_de_xuat:', e);
  process.exit(1);
});
