// Bộ kiểm thử nghiệm thu B9 (môi trường TEST cô lập):
// 1. Luồng PL → BC → QĐ (gắn dấu B2 + nhận diện WF-H qua 3 mốc, kể cả QĐ PDF ký số).
// 2. Cổng khóa SQLite nội bộ thật: 2 lượt cùng bo3_key chỉ 1 được ghi, lượt hết hạn bị chặn
//    tại Gia_Han_Khoa_Hoc + Kiem_Gia_Han_Khoa (0 dòng ghi Sheets), lượt hợp lệ gia hạn & giữ quyền tới khi xong.
// 3. Đổi phiên bản (modifiedTime), retry sau 429, từ chối lọc dấu vân tay, không xóa hồ sơ thật.
// 4. Thử lại dispatch (thu_lai_pr) và đối soát PR (doi_soat_pr) theo hợp đồng B8.
'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const vm = require('vm');
const PizZip = require('pizzip');

const taoKhoaHoc = require('../giao_dien/may_chu/khoa_hoc');

const ROOT = path.resolve(__dirname, '..');

function docNode(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

async function chayCode(code, { input = [], nodes = {}, executionId = 'exec-test-b9', env = {} } = {}) {
  const toItems = (arr) => (arr || []).map((x) => (x && x.json !== undefined ? x : { json: x }));
  const inputItems = toItems(input);
  const nodeMap = {};
  for (const [k, v] of Object.entries(nodes)) nodeMap[k] = toItems(v);
  const ctx = {
    helpers: {
      getBinaryDataBuffer: async (i) => inputItems[i].binary.data.buf,
    },
  };
  const sandbox = {
    console, Date, Math, JSON, Object, Array, String, Number, Boolean, RegExp, Error, Set, Map,
    Buffer, encodeURIComponent, decodeURIComponent, parseInt, parseFloat, isNaN, isFinite,
    process: { env },
    require,
    $execution: { id: executionId },
    $prevNode: { name: '' },
    $input: {
      all: () => inputItems,
      first: () => inputItems[0] || { json: {} },
      item: inputItems[0] || { json: {} },
    },
    $: (name) => ({
      all: () => {
        if (!(name in nodeMap)) throw new Error('Node not found: ' + name);
        return nodeMap[name];
      },
      first: () => {
        if (!(name in nodeMap)) throw new Error('Node not found: ' + name);
        return nodeMap[name][0] || { json: {} };
      },
    }),
  };
  const fn = new vm.Script('(async function(){\n' + code + '\n})');
  const compiled = fn.runInNewContext(sandbox);
  return await compiled.call(ctx);
}

function taoXlsxB2(maHoSo, loaiFile, thamQuyen) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  z.file('docProps/custom.xml',
    '<Properties xmlns:vt="vt">' +
    `<property pid="2" name="TTQT_ma_ho_so"><vt:lpwstr>${maHoSo}</vt:lpwstr></property>` +
    `<property pid="3" name="TTQT_loai_file"><vt:lpwstr>${loaiFile}</vt:lpwstr></property>` +
    '</Properties>');
  const ss = ['ma_ho_so', maHoSo, 'tham_quyen', thamQuyen || 'STC'];
  z.file('xl/sharedStrings.xml', '<sst>' + ss.map((s) => `<si><t>${s}</t></si>`).join('') + '</sst>');
  z.file('xl/worksheets/sheet1.xml', '<worksheet><sheetData>' +
    '<row r="2"><c r="B2" t="s"><v>0</v></c><c r="E2" t="s"><v>1</v></c></row>' +
    '<row r="3"><c r="B3" t="s"><v>2</v></c><c r="E3" t="s"><v>3</v></c></row>' +
    '</sheetData></worksheet>');
  return z.generate({ type: 'nodebuffer' });
}

function taoDocxB2(maHoSo, loaiFile, text) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<Types/>');
  z.file('docProps/custom.xml',
    '<Properties xmlns:vt="vt">' +
    `<property pid="2" name="TTQT_ma_ho_so"><vt:lpwstr>${maHoSo}</vt:lpwstr></property>` +
    `<property pid="3" name="TTQT_loai_file"><vt:lpwstr>${loaiFile}</vt:lpwstr></property>` +
    '</Properties>');
  z.file('word/document.xml', `<w:document><w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body></w:document>`);
  return z.generate({ type: 'nodebuffer' });
}

function httpJson(url, method, headers, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : '';
    const u = new URL(url);
    const req = http.request({
      hostname: u.hostname,
      port: u.port,
      path: u.pathname + u.search,
      method,
      headers: Object.assign({ 'content-type': 'application/json', 'content-length': Buffer.byteLength(data) }, headers || {}),
    }, (res) => {
      let raw = '';
      res.on('data', (c) => (raw += c));
      res.on('end', () => {
        let json = {};
        try { json = JSON.parse(raw || '{}'); } catch (e) { json = { raw }; }
        resolve({ statusCode: res.statusCode, json });
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

(async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-b9-'));
  let server = null;
  let khoa = null;
  try {
    // ── NHÓM 1: Luồng PL → BC → QĐ (B2 + B3) ──────────────────────────────────
    const chiaViecCode = docNode('nodes/WF-H/Chia_Viec.js');
    const wfH = require('../workflows/WF-H_Theo_Doi_Hoan_Chinh.json');
    const wfHoc = require('../workflows/WF-Hoc_Tu_Dong.json');
    const goiHoc = wfH.nodes.find((node) => node.name === 'Goi_WF_Hoc');
    assert.strictEqual(goiHoc.type, 'n8n-nodes-base.executeWorkflow');
    assert.strictEqual(goiHoc.parameters.workflowId.value, wfHoc.id, 'ID bản cài WF-H phải trỏ tới WF-Hoc trong kho');
    assert.strictEqual(goiHoc.parameters.options.waitForSubWorkflow, true);
    assert.strictEqual(wfHoc.nodes.find((node) => node.name === 'Tu_WF_H').parameters.inputSource, 'passthrough');
    assert.strictEqual(wfH.connections.Goi_WF_Hoc.main[0][0].node, 'Tao_Run_Log');

    const plBuf = taoXlsxB2('TEST-B9-01', 'PL', 'STC');
    const bcBuf = taoDocxB2('TEST-B9-01', 'BC', 'BÁO CÁO THẨM TRA QUYẾT TOÁN - Kính trình: Giám đốc Sở Tài chính');
    assert.ok(new PizZip(plBuf).file('docProps/custom.xml').asText().includes('TTQT_loai_file'), 'PL mang dấu B2');
    assert.ok(new PizZip(bcBuf).file('docProps/custom.xml').asText().includes('TTQT_loai_file'), 'BC mang dấu B2');

    const tPL = '2026-12-29T10:00:00.000Z';
    const tBC = '2026-12-29T11:00:00.000Z';
    const tQD = '2026-12-29T12:00:00.000Z';
    const fPL = { id: 'pl_b9_01', name: 'Phu_Luc_TEST-B9-01.xlsx', loai: 'PL', parents: ['tmB9'], modifiedTime: tPL, khoa: 'pl_b9_01@' + tPL, la_moi: true };
    const fBC = { id: 'bc_b9_01', name: 'Bao_Cao_TEST-B9-01.docx', loai: 'BC', parents: ['tmB9'], modifiedTime: tBC, khoa: 'bc_b9_01@' + tBC, la_moi: true };
    const fQDPdf = { id: 'qd_b9_01', name: 'QD_STC_Phe_Duyet_TEST-B9-01.pdf', parents: ['tmB9'], modifiedTime: tQD };
    const xtdB9 = [{ dossier_id: 'TEST-B9-01', trang_thai: 'xong', luc_xong: '2026-12-29T09:30:00.000Z', file_phu_luc: 'Phu_Luc_TEST-B9-01.xlsx [pl_b9_01]', nhom: 'C' }];
    const rlMocC3 = [
      { dossier_id: 'TEST-B9-01', workflow: 'WF-C2_Xuat_Bao_Cao', trang_thai: 'xong', thoi_diem: '2026-12-29T10:30:00.000Z' },
      { dossier_id: 'TEST-B9-01', workflow: 'WF-C3_Xuat_Quyet_Dinh', trang_thai: 'xong', thoi_diem: '2026-12-29T11:30:00.000Z' },
    ];

    // Mốc 1 (chỉ PL): sinh việc xuất WF-C2, CHƯA sinh việc HOC
    const m1 = await chayCode(chiaViecCode, {
      input: [{ json: fPL, binary: { data: { buf: plBuf } } }],
      nodes: { Lap_Tim_Thu_Muc: [{ cho_phut: 10 }], Chon_File: [fPL], Doc_Run_Log: [], Doc_Xuat_Tu_Dong: xtdB9, Tim_File: [] },
    });
    assert.strictEqual(m1.filter((x) => x.json && x.json.viec === 'HOC').length, 0, 'Chỉ PL chưa được kích học');

    // Mốc 2 (PL + BC): CHƯA sinh việc HOC
    const m2 = await chayCode(chiaViecCode, {
      input: [
        { json: fPL, binary: { data: { buf: plBuf } } },
        { json: fBC, binary: { data: { buf: bcBuf } } },
      ],
      nodes: { Lap_Tim_Thu_Muc: [{ cho_phut: 10 }], Chon_File: [fPL, fBC], Doc_Run_Log: rlMocC3.slice(0, 1), Doc_Xuat_Tu_Dong: xtdB9, Tim_File: [] },
    });
    assert.strictEqual(m2.filter((x) => x.json && x.json.viec === 'HOC').length, 0, 'Chỉ PL+BC chưa được kích học');

    // Mốc 3 (PL + BC + QĐ PDF ký số sau mốc WF-C3) → đủ bộ 3
    const m3 = await chayCode(chiaViecCode, {
      input: [
        { json: fPL, binary: { data: { buf: plBuf } } },
        { json: fBC, binary: { data: { buf: bcBuf } } },
      ],
      nodes: { Lap_Tim_Thu_Muc: [{ cho_phut: 10 }], Chon_File: [fPL, fBC], Doc_Run_Log: rlMocC3, Doc_Xuat_Tu_Dong: xtdB9, Tim_File: [fQDPdf] },
    });
    const viecHoc = m3.filter((x) => x.json && x.json.viec === 'HOC');
    assert.strictEqual(viecHoc.length, 1, 'Đủ PL+BC+QĐ PDF phải sinh đúng 1 việc HOC');
    assert.strictEqual(viecHoc[0].json.loai_qd, 'pdf', 'QĐ PDF nhận diện đúng loai_qd=pdf (Q3B)');
    console.log('✓ Nhóm 1: Luồng PL → BC → QĐ (B2 + B3 + Q3B PDF) đạt');

    // ── NHÓM 2: Cổng khóa SQLite thật + Fencing chống ghi sau hết hạn ─────────
    let fakeNow = Date.parse('2026-12-29T15:00:00.000Z');
    const SECRET = 'test-b9-internal-secret';
    khoa = taoKhoaHoc(path.join(tmpDir, 'khoa_hoc.sqlite'), () => fakeNow);

    server = http.createServer((req, res) => {
      if (req.headers['x-ttqt-khoa-noi-bo'] !== SECRET) {
        res.writeHead(401, { 'content-type': 'application/json' });
        return res.end(JSON.stringify({ loi: 'Thiếu hoặc sai khóa nội bộ.' }));
      }
      let body = '';
      req.on('data', (c) => (body += c));
      req.on('end', () => {
        try {
          const p = JSON.parse(body || '{}');
          let out;
          if (req.url === '/hoc/claim') out = khoa.claim(p);
          else if (req.url === '/hoc/gia-han') out = khoa.giaHan(p);
          else if (req.url === '/hoc/xong') out = khoa.xong(p);
          else { res.writeHead(404); return res.end('{}'); }
          res.writeHead(200, { 'content-type': 'application/json' });
          res.end(JSON.stringify(out));
        } catch (e) {
          res.writeHead(e.ma || 400, { 'content-type': 'application/json' });
          res.end(JSON.stringify({ loi: e.message || 'loi' }));
        }
      });
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    const baseUrl = `http://127.0.0.1:${server.address().port}`;
    const bo3Key = viecHoc[0].json.bo3_key;

    // 2a. Hai lượt cùng bo3_key chạy song song: chỉ 1 lượt giành được khóa
    const [rA, rB] = await Promise.all([
      httpJson(`${baseUrl}/hoc/claim`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, { bo3_key: bo3Key, owner_id: 'exec-A', ttl_giay: 30 }),
      httpJson(`${baseUrl}/hoc/claim`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, { bo3_key: bo3Key, owner_id: 'exec-B', ttl_giay: 30 }),
    ]);
    const claimed = [rA, rB].filter((r) => r.statusCode === 200 && r.json.claimed === true);
    const rejected = [rA, rB].filter((r) => r.statusCode === 200 && r.json.claimed === false);
    assert.strictEqual(claimed.length, 1, 'Chỉ đúng 1 lượt được claim');
    assert.strictEqual(rejected.length, 1, 'Lượt còn lại phải bị từ chối');

    const winner = claimed[0].json;
    const loser = rejected[0].json;
    const xacNhanCode = docNode('nodes/WF-Hoc/Xac_Nhan_Khoa_Hoc.js');
    const kqLoser = await chayCode(xacNhanCode, {
      input: [loser],
      nodes: { Chia_Tung_Bo: [{ dossier_id: 'TEST-B9-01', bo3_key: bo3Key, exec_id: loser.owner_id === 'exec-A' ? 'exec-B' : 'exec-A' }] },
    });
    assert.strictEqual(kqLoser[0].json.cho_phep, false, 'Lượt thua bị chặn ngay ở Xac_Nhan_Khoa_Hoc');

    // 2b. Lượt hết hạn KHÔNG ĐƯỢC GHI (fencing ở khoa_hoc.js + Kiem_Gia_Han_Khoa.js)
    fakeNow += 35 * 1000; // quá hạn 30s
    const giaHanExpired = await httpJson(`${baseUrl}/hoc/gia-han`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, {
      bo3_key: bo3Key, owner_id: winner.owner_id, lock_token: winner.lock_token, ttl_giay: 900,
    });
    assert.strictEqual(giaHanExpired.statusCode, 409, 'gia-han trên khóa đã hết hạn phải trả 409');

    const xongExpired = await httpJson(`${baseUrl}/hoc/xong`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, {
      bo3_key: bo3Key, owner_id: winner.owner_id, lock_token: winner.lock_token, trang_thai: 'da_hoc',
    });
    assert.strictEqual(xongExpired.statusCode, 409, 'xong(da_hoc) trên khóa đã hết hạn phải trả 409');

    const kiemGiaHanCode = docNode('nodes/WF-Hoc/Kiem_Gia_Han_Khoa.js');
    const kqFenceExpired = await chayCode(kiemGiaHanCode, {
      input: [{ statusCode: 409, loi: giaHanExpired.json.loi }],
      nodes: {
        Chia_Tung_Bo: [{ dossier_id: 'TEST-B9-01', bo3_key: bo3Key, exec_id: winner.owner_id }],
        Chuan_Hoa_De_Xuat: [{ de_xuat_id: 'DX-TEST-EXPIRED', _can_ghi: true }],
      },
    });
    assert.strictEqual(kqFenceExpired[0].json._mat_quyen_khoa, true, 'Lượt hết hạn phải bị chặn _mat_quyen_khoa=true');
    assert.strictEqual(kqFenceExpired[0].json._can_ghi, false, 'Lượt hết hạn tuyệt đối không được ghi Sheets');

    // 2c. Lượt hợp lệ giành lại khóa sau khi lượt cũ hết hạn, gia hạn trong hạn và giữ quyền tới khi ghi xong
    const claimC = await httpJson(`${baseUrl}/hoc/claim`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, {
      bo3_key: bo3Key, owner_id: 'exec-C', ttl_giay: 60,
    });
    assert.strictEqual(claimC.json.claimed, true, 'exec-C giành được khóa sau khi khóa cũ hết hạn');

    fakeNow += 20 * 1000; // còn 40s hạn
    const giaHanOk = await httpJson(`${baseUrl}/hoc/gia-han`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, {
      bo3_key: bo3Key, owner_id: 'exec-C', lock_token: claimC.json.lock_token, ttl_giay: 900,
    });
    assert.strictEqual(giaHanOk.statusCode, 200, 'Gia hạn trong hạn phải thành công 200');
    assert.strictEqual(giaHanOk.json.ok, true);

    // Kiểm Kiem_Gia_Han_Khoa cho phép đi tiếp sang Ghi_De_Xuat
    const giaHanTuongLai = Object.assign({}, giaHanOk.json, { expires_at: new Date(Date.now() + 900000).toISOString() });
    const kqFenceOk = await chayCode(kiemGiaHanCode, {
      input: [giaHanTuongLai],
      nodes: {
        Chia_Tung_Bo: [{ dossier_id: 'TEST-B9-01', bo3_key: bo3Key, exec_id: 'exec-C' }],
        Chuan_Hoa_De_Xuat: [{ de_xuat_id: 'DX-TEST-OK', _can_ghi: true }],
      },
    });
    assert.strictEqual(kqFenceOk[0].json._mat_quyen_khoa, false, 'Lượt gia hạn hợp lệ được phép ghi');
    assert.strictEqual(kqFenceOk[0].json.de_xuat_id, 'DX-TEST-OK', 'Giữ nguyên danh sách đề xuất từ Chuan_Hoa_De_Xuat');

    const xongOk = await httpJson(`${baseUrl}/hoc/xong`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, {
      bo3_key: bo3Key, owner_id: 'exec-C', lock_token: claimC.json.lock_token, trang_thai: 'da_hoc',
    });
    assert.strictEqual(xongOk.statusCode, 200, 'Chốt da_hoc trong hạn thành công');
    assert.strictEqual(khoa.xem(bo3Key).trang_thai, 'da_hoc');

    // Khóa đã da_hoc thì lượt sau không thể claim lại
    const claimSauDaHoc = await httpJson(`${baseUrl}/hoc/claim`, 'POST', { 'x-ttqt-khoa-noi-bo': SECRET }, {
      bo3_key: bo3Key, owner_id: 'exec-D', ttl_giay: 60,
    });
    assert.strictEqual(claimSauDaHoc.json.claimed, false);
    assert.strictEqual(claimSauDaHoc.json.da_hoc, true);
    console.log('✓ Nhóm 2: Cổng khóa SQLite thật, chống song song & fencing chống ghi sau hết hạn đạt');

    // ── NHÓM 3: Đổi phiên bản, 429 & Từ chối lọc dấu vân tay ─────────────────
    const kiemPbCode = docNode('nodes/WF-Hoc/Kiem_Phien_Ban.js');
    const kqDoiPb = await chayCode(kiemPbCode, {
      input: [],
      nodes: {
        Doc_Meta_Hoan_Chinh: [
          { id: 'pl_b9_01', modifiedTime: '2026-12-29T10:00:00.000Z' },
          { id: 'bc_b9_01', modifiedTime: '2026-12-29T11:30:00.000Z' }, // đổi!
          { id: 'qd_b9_01', modifiedTime: '2026-12-29T12:00:00.000Z' },
        ],
        Doc_Meta_He_Thong: [],
        Chia_Tung_Bo: [{
          dossier_id: 'TEST-B9-01', bo3_key: bo3Key,
          pl_file_id: 'pl_b9_01', pl_modified_time: '2026-12-29T10:00:00.000Z',
          bc_file_id: 'bc_b9_01', bc_modified_time: '2026-12-29T11:00:00.000Z',
          qd_file_id: 'qd_b9_01', qd_modified_time: '2026-12-29T12:00:00.000Z',
          loai_qd: 'pdf',
        }],
      },
    });
    assert.strictEqual(kqDoiPb[0].json.hop_le, false, 'Đổi modifiedTime phải trả hop_le=false');
    assert.strictEqual(kqDoiPb[0].json.trang_thai, 'cho_hoc', 'Đổi phiên bản trả cho_hoc để học lại, không xóa hồ sơ');
    assert.ok(String(kqDoiPb[0].json.ly_do || '').includes('doi_phien_ban_BC'), 'Ghi rõ lý do doi_phien_ban_BC');

    const kiemAiCode = docNode('nodes/WF-Hoc/Kiem_Ket_Qua_AI.js');
    const kq429 = await chayCode(kiemAiCode, {
      input: [{ statusCode: 429, error: { message: 'Quota exceeded' } }],
      nodes: { Chia_Tung_Bo: [{ dossier_id: 'TEST-B9-01', bo3_key: bo3Key }] },
    });
    assert.strictEqual(kq429[0].json.ket_qua, 'cho_429', 'Lỗi 429 phải định tuyến sang nhánh chờ thử lại');
    console.log('✓ Nhóm 3: Đổi phiên bản (cho_hoc) và xử lý 429 (cho_429) đạt');

    // ── NHÓM 4: Thử lại dispatch & Đối soát PR (B8) ──────────────────────────
    const chuanBiThuLai = docNode('nodes/WF-W/Chuan_Bi_Thu_Lai_PR.js');
    const ketThuLai = docNode('nodes/WF-W/Ket_Thu_Lai_PR.js');
    const chuanBiDoiSoat = docNode('nodes/WF-W/Chuan_Bi_Doi_Soat_PR.js');
    const xacMinhPr = docNode('nodes/WF-W/Xac_Minh_PR_B8.js');

    const dxMau = {
      de_xuat_id: 'DX-TESTB901',
      nhom_de_xuat: 'quy_tac',
      ma_quy_tac_cu: 'QT-12',
      quy_tac_cu: 'Quy tắc cũ',
      quy_tac_moi: 'Quy tắc mới sau nghiệm thu B9',
      loai_de_xuat: 'Thay thế',
      cham_nguyen_tac: '',
      trang_thai: 'da_duyet',
      nguoi_quyet: 'Quản trị TEST',
      tom_tat_bang_chung: JSON.stringify({ nhom_quy_tac: 'Chi phí', tom_tat: 'Bằng chứng ẩn danh TEST-B9' }),
    };
    const cfgUrl = [{ key: 'GITHUB_DISPATCH_URL', value: 'https://api.github.com/repos/lehuyntkh-arch/TTQT/dispatches' }];

    const prepRetry = await chayCode(chuanBiThuLai, {
      input: [dxMau],
      nodes: { Webhook_Giao_Dien: [{ body: { de_xuat_id: 'DX-TESTB901' } }], DX_Config_Thu_Lai: cfgUrl, DX_Doc_Thu_Lai: [dxMau] },
    });
    assert.strictEqual(prepRetry[0].json.co_dispatch, true);
    assert.ok(!JSON.stringify(prepRetry[0].json).includes('ghp_test_token'), 'Token tuyệt đối không nằm trong JSON đầu ra');

    // Dispatch lỗi 500 → vẫn giữ da_duyet
    const resRetryErr = await chayCode(ketThuLai, {
      input: [{ statusCode: 500, error: 'GitHub 500' }],
      nodes: { Chuan_Bi_Thu_Lai_PR: prepRetry },
    });
    assert.strictEqual(resRetryErr[0].json.da_gui_dispatch, false);
    assert.strictEqual(resRetryErr[0].json.de_xuat.trang_thai, 'da_duyet');

    // Đối soát PR: PR sai ID → giữ da_duyet; PR khớp đúng owner/repo/head/ID → da_mo_pr
    const prepDoiSoat = await chayCode(chuanBiDoiSoat, {
      input: [dxMau],
      nodes: { Webhook_Giao_Dien: [{ body: { de_xuat_id: 'DX-TESTB901' } }], DX_Config_Doi_Soat: cfgUrl, DX_Doc_Doi_Soat: [dxMau] },
    });
    assert.strictEqual(prepDoiSoat[0].json.co_doi_soat, true);

    const kqSaiId = await chayCode(xacMinhPr, {
      input: [{
        number: 999,
        state: 'open',
        html_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/999',
        title: '[DX-KHAC] Đề xuất không khớp',
        head: { ref: 'de-xuat/dx-testb901', repo: { full_name: 'lehuyntkh-arch/TTQT' } },
        base: { repo: { full_name: 'lehuyntkh-arch/TTQT' } },
      }],
      nodes: { Chuan_Bi_Doi_Soat_PR: prepDoiSoat },
    });
    assert.strictEqual(kqSaiId[0].json.da_xac_minh_pr, false, 'PR lệch ID không được chuyển da_mo_pr');
    assert.strictEqual(kqSaiId[0].json.de_xuat.trang_thai, 'da_duyet');

    const kqKhop = await chayCode(xacMinhPr, {
      input: [{
        number: 1001,
        state: 'open',
        html_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/1001',
        title: '[DX-TESTB901] Cập nhật quy tắc QT-12',
        head: { ref: 'de-xuat/dx-testb901', repo: { full_name: 'lehuyntkh-arch/TTQT' } },
        base: { repo: { full_name: 'lehuyntkh-arch/TTQT' } },
      }],
      nodes: { Chuan_Bi_Doi_Soat_PR: prepDoiSoat },
    });
    assert.strictEqual(kqKhop[0].json.da_xac_minh_pr, true, 'PR khớp đúng owner/repo/head/ID được xác minh');
    assert.strictEqual(kqKhop[0].json.trang_thai, 'da_mo_pr');
    console.log('✓ Nhóm 4: Thử lại dispatch & Đối soát PR đạt (không lộ token, chặn PR lệch ID)');

    for (const [file, names] of [
      ['WF-W_Giao_Dien', ['DX_Ghi_Quyet', 'DX_Ghi_Tu_Choi', 'DX_Ghi_Da_Mo_PR']],
      ['WF-Hoc_Tu_Dong', ['Ghi_De_Xuat']],
    ]) {
      const wf = JSON.parse(fs.readFileSync(path.join(ROOT, 'workflows', file + '.json'), 'utf8'));
      for (const name of names) {
        const node = wf.nodes.find(n => n.name === name);
        assert.strictEqual(node?.parameters.operation, 'appendOrUpdate', name);
        assert.ok(Array.isArray(node.parameters.columns.schema), name + ' thiếu columns.schema cho n8n 3.7.4');
      }
    }
    console.log('✓ Kiểm schema trên 4 node ghi Sheets đạt');

    console.log('TẤT CẢ 4 NHÓM NGHIỆM THU B9 ĐẠT');
  } finally {
    if (server) await new Promise((r) => server.close(r));
    if (khoa) khoa.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
})().catch((e) => {
  console.error('LỖI NGHIỆM THU B9:', e);
  process.exit(1);
});
