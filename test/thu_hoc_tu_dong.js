// Bộ thử B4 (WF-Hoc_Tu_Dong): chạy sát thứ tự node của workflows/WF-Hoc_Tu_Dong.json
// bằng sandbox n8n với fixture TEST ẩn danh (không đụng n8n live / dữ liệu hồ sơ thật).
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const PizZip = require('pizzip');
const XLSX = require('xlsx');

const GOC = path.join(__dirname, '..');
const WF = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', 'WF-Hoc_Tu_Dong.json'), 'utf8'));
const QT_GOC = JSON.parse(fs.readFileSync(path.join(GOC, 'docs', 'quy_tac_goc.json'), 'utf8'));

const nodeByName = (ten) => {
  const n = WF.nodes.find((x) => x.name === ten);
  assert.ok(n, 'Không thấy node ' + ten + ' trong WF-Hoc_Tu_Dong.json');
  return n;
};

async function chayNode(ten, inputItems, nodesMap, execId) {
  const n = nodeByName(ten);
  const code = n.parameters.jsCode;
  assert.ok(typeof code === 'string' && code.length > 0, 'Node ' + ten + ' không có jsCode');
  const norm = (arr) => (arr || []).map((x) => (x && typeof x === 'object' && ('json' in x || 'binary' in x) ? x : { json: x || {} }));
  const inArr = norm(inputItems);
  const map = {};
  Object.keys(nodesMap || {}).forEach((k) => {
    const rows = nodesMap[k];
    map[k] = Array.isArray(rows[0]) ? rows.map(norm) : [norm(rows)];
  });

  const $ = (name) => {
    if (!(name in map)) throw new Error('Node not found: ' + name);
    const runs = map[name];
    const arr = runs[runs.length - 1];
    return {
      all: (_branch, run) => run === undefined ? arr : (runs[run] || []),
      first: () => arr[0] || { json: {} },
      item: arr[0] || { json: {} },
    };
  };
  const $input = {
    all: () => inArr,
    first: () => inArr[0] || { json: {} },
    item: inArr[0] || { json: {} },
  };
  const ctxThis = {
    helpers: {
      getBinaryDataBuffer: async (idx, key) => {
        const b = inArr[idx] && inArr[idx].binary && inArr[idx].binary[key || 'data'];
        if (!b || !b.data) throw new Error('missing binary');
        return Buffer.isBuffer(b.data) ? b.data : Buffer.from(b.data, 'base64');
      },
      prepareBinaryData: async (buf, fileName, mimeType) => ({
        data: Buffer.from(buf).toString('base64'),
        fileName,
        mimeType,
      }),
    },
  };
  const fn = new Function('$input', '$', '$execution', 'require', 'return (async () => {\n' + code + '\n})();');
  return await fn.call(ctxThis, $input, $, { id: execId || 'exec_test_1' }, require);
}

// Mô phỏng cổng khóa nguyên tử (ownership + TTL expiry + retry)
class AtomicLockMock {
  constructor() { this.locks = new Map(); }
  claim(bo3Key, ownerId, ttlMs, nowMs) {
    const cur = this.locks.get(bo3Key);
    if (cur && cur.expiresMs > nowMs && cur.ownerId !== ownerId) {
      return { claimed: false, owner_id: cur.ownerId, expires_at: new Date(cur.expiresMs).toISOString() };
    }
    const exp = nowMs + ttlMs;
    this.locks.set(bo3Key, { ownerId, expiresMs: exp });
    return { claimed: true, owner_id: ownerId, expires_at: new Date(exp).toISOString() };
  }
}

function taoXlsx(rows) {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), 'TongHop');
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
}

function taoDocx(paras) {
  const z = new PizZip();
  z.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/></Types>');
  const body = paras.map((t) => '<w:p><w:r><w:t>' + t + '</w:t></w:r></w:p>').join('');
  z.file('word/document.xml', '<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body + '</w:body></w:document>');
  return z.generate({ type: 'nodebuffer' });
}

function taoDauVanTay(nhom, maCu, quyTacMoi) {
  const gon = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  const mau = gon(quyTacMoi)
    .replace(/AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}/g, '[AN_KHOA]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[AN_EMAIL]')
    .replace(/https?:\/\/\S+/g, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}(?:[.,]\d+)?\b/g, '[SO_TIEN]')
    .replace(/\b\d{7,}\b/g, '[SO_LON]')
    .toLowerCase()
    .replace(/[^a-z0-9àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return crypto.createHash('sha256').update(gon(nhom).toLowerCase() + '|' + gon(maCu).toUpperCase() + '|' + mau).digest('hex').slice(0, 16);
}

const ok = (ten) => console.log('OK  ', ten);

async function run() {
  const nowMs = Date.now();
  const lockSvc = new AtomicLockMock();

  const makePayload = (did, suffix, lockClaim) => ({
    dossier_id: did,
    pl_file_id: 'PL_' + suffix,
    pl_modified_time: '2026-12-29T08:00:00Z',
    bc_file_id: 'BC_' + suffix,
    bc_modified_time: '2026-12-29T08:05:00Z',
    qd_file_id: 'QD_' + suffix,
    qd_modified_time: '2026-12-29T08:10:00Z',
    loai_qd: 'pdf',
    bo3_key: `${did}|PL_${suffix}@2026-12-29T08:00:00Z|BC_${suffix}@2026-12-29T08:05:00Z|QD_${suffix}@2026-12-29T08:10:00Z`,
    ghi_de: false,
    _khoa_nguyen_tu: lockClaim || null,
  });

  // 1. Kiểm biểu thức Co_Thu_Muc_Hoc_Tam không còn Boolean(.id) và test cả 2 nhánh tái dùng/tạo mới _Hoc_Tam
  {
    const nIf = nodeByName('Co_Thu_Muc_Hoc_Tam');
    const expr = nIf.parameters.conditions.conditions[0].leftValue;
    assert.strictEqual(expr, '={{ Boolean($json.id) }}', 'Co_Thu_Muc_Hoc_Tam phải dùng Boolean($json.id)');
    assert.ok(!JSON.stringify(WF).includes('Boolean(.id)'), 'Không được còn Boolean(.id) trong WF-Hoc_Tu_Dong.json');

    // Nhánh tái dùng _Hoc_Tam đã tồn tại
    const ctx = { dossier_id: 'TEST-TM1', bo3_key: 'K1', luu_tru_folder_id: 'FLD_LUU_TRU' };
    const rTaiDung = await chayNode('Tao_File_Tam', [{ id: 'FLD_HOC_TAM_CU', name: '_Hoc_Tam' }], {
      Chia_Tung_Bo: [ctx],
      Doi_Chieu: [{ loai: 'PL', vi_tri: 'A1', ban_he_thong: 'a@b.com', ban_chuyen_vien: 'ok', kieu: 'sửa chữ' }],
    });
    assert.strictEqual(rTaiDung[0].json.folder_id, 'FLD_HOC_TAM_CU');

    // Nhánh tạo mới _Hoc_Tam (từ Tao_Thu_Muc_Hoc_Tam trả id mới)
    const rTaoMoi = await chayNode('Tao_File_Tam', [{ id: 'FLD_HOC_TAM_MOI', name: '_Hoc_Tam' }], {
      Chia_Tung_Bo: [ctx],
      Doi_Chieu: [{ loai: 'PL', vi_tri: 'A1', ban_he_thong: 'x', ban_chuyen_vien: 'y', kieu: 'sửa chữ' }],
    });
    assert.strictEqual(rTaoMoi[0].json.folder_id, 'FLD_HOC_TAM_MOI');
    ok('Co_Thu_Muc_Hoc_Tam: đúng Boolean($json.id), kiểm cả 2 nhánh tái dùng và tạo mới _Hoc_Tam');
  }

  // 2. Luồng nhận payload qua Sheets (2 bộ 3): $input của Chot_Quyen_Hoc là hàng Doc_Tu_Choi nhưng KHÔNG mất payload và KHÔNG rơi bộ thứ 2
  {
    const p1 = makePayload('TEST-B4-1', '1', null);
    const p2 = makePayload('TEST-B4-2', '2', null);

    const nhan = await chayNode('Nhan_Payload', [p1, p2], { Tu_WF_H: [p1, p2] });
    assert.strictEqual(nhan.length, 2, 'Nhan_Payload phải giữ đủ 2 bộ');

    // Giả lập đúng biên runtime: Doc_Tu_Choi nằm ngay trước Chot_Quyen_Hoc nên $input là hàng Sheets Tu_Choi_Quy_Tac!
    const hangTuChoi = [{ dau_van_tay: 'abcdef1234567890', nhom_quy_tac: 'Chi phí' }];
    const chot = await chayNode('Chot_Quyen_Hoc', hangTuChoi, {
      Nhan_Payload: nhan,
      Doc_Config: [
        { key: 'MODEL_RE', value: 'models/gemini-2.5-flash' },
        { key: 'HOC_LOCK_URL', value: 'http://web:8091' },
        { key: 'HOC_LOCK_SECRET', value: 'thu_khoa_cu_khong_duoc_truyen' },
      ],
      Doc_Run_Log: [{}], // sheet rỗng hợp lệ (alwaysOutputData)
      Doc_De_Xuat: [{}], // sheet rỗng hợp lệ
      Doc_Tu_Choi: hangTuChoi,
    }, 'exec_1');

    assert.strictEqual(chot.length, 2, 'Chot_Quyen_Hoc phải xuất đủ 2 bộ, không rơi bộ thứ 2');
    assert.strictEqual(chot[0].json.dossier_id, 'TEST-B4-1');
    assert.strictEqual(chot[0].json.can_claim_khoa, true);
    assert.strictEqual(chot[1].json.dossier_id, 'TEST-B4-2');
    assert.strictEqual(chot[1].json.can_claim_khoa, true);
    assert.ok(!JSON.stringify(chot).includes('thu_khoa_cu_khong_duoc_truyen'));
    ok('Luồng payload qua Sheets: bảo toàn đủ 2 bộ dù $input sau Doc_Tu_Choi là hàng Sheets, sheet rỗng vẫn chạy tiếp');
  }

  // 3. Lỗi đọc Sheets (Doc_Run_Log / Doc_De_Xuat / Doc_Tu_Choi lỗi quyền) -> dừng an toàn loi_hoc
  {
    const p1 = makePayload('TEST-ERR-SH', 'E1', null);
    const nhan = await chayNode('Nhan_Payload', [p1], { Tu_WF_H: [p1] });
    const chot = await chayNode('Chot_Quyen_Hoc', [{ error: '403 Forbidden' }], {
      Nhan_Payload: nhan,
      Doc_Config: [{ key: 'MODEL_RE', value: 'models/gemini-2.5-flash' }],
      Doc_Run_Log: [{ error: '403 Permission denied', statusCode: 403 }],
      Doc_De_Xuat: [{}],
      Doc_Tu_Choi: [{}],
    }, 'exec_e');
    assert.strictEqual(chot[0].json.cho_phep, false);
    assert.strictEqual(chot[0].json.trang_thai, 'loi_hoc');
    assert.ok(chot[0].json.ly_do.includes('loi_doc_sheets:Doc_Run_Log'));
    ok('Lỗi đọc Sheets (403 Doc_Run_Log): dừng an toàn loi_hoc, phân biệt rõ với sheet rỗng');
  }

  // 4. Cổng khóa nguyên tử bo3_key: không tin _khoa_nguyen_tu tự khai; chặn Chay_Tay khi thiếu cổng khóa; Xac_Nhan_Khoa_Hoc chứng minh ownership + TTL
  {
    // 4a. Chay_Tay tự nhét _khoa_nguyen_tu giả khi thiếu cấu hình cổng khóa -> vẫn bị chặn cứng
    const pTay = makePayload('TEST-TAY', 'T1', { claimed: true, owner_id: 'exec_tay', expires_at: new Date(nowMs + 60000).toISOString() });
    const nhanTay = await chayNode('Nhan_Payload', [pTay], { Chay_Tay: [pTay] });
    assert.strictEqual(nhanTay[0].json._khoa_nguyen_tu, undefined, 'Nhan_Payload không được giữ _khoa_nguyen_tu tự khai');
    for (const url of ['', 'https://example.invalid', 'http://web:8091@outside.invalid']) {
      const chotTay = await chayNode('Chot_Quyen_Hoc', [{}], {
        Nhan_Payload: nhanTay,
        Doc_Config: [{ key: 'HOC_LOCK_URL', value: url }], Doc_Run_Log: [{}], Doc_De_Xuat: [{}], Doc_Tu_Choi: [{}],
      }, 'exec_tay');
      assert.strictEqual(chotTay[0].json.cho_phep, false);
      assert.strictEqual(chotTay[0].json.can_claim_khoa, false);
      assert.strictEqual(chotTay[0].json.trang_thai, 'cho_hoc');
      assert.strictEqual(chotTay[0].json.ly_do, 'thieu_cong_khoa_nguyen_tu');
    }

    for (const ten of ['Yeu_Cau_Khoa_Hoc', 'Gia_Han_Khoa_Hoc', 'Tra_Khoa_Hoc']) {
      const n = nodeByName(ten);
      assert.strictEqual(n.parameters.authentication, 'genericCredentialType');
      assert.strictEqual(n.parameters.genericAuthType, 'httpHeaderAuth');
      assert.strictEqual(n.credentials.httpHeaderAuth.name, 'TTQT_HOC_LOCK');
      assert.strictEqual(n.parameters.options.redirect.redirect.followRedirects, false);
      assert.deepStrictEqual(n.parameters.headerParameters.parameters, [
        { name: 'content-type', value: 'application/json' },
      ]);
    }

    // 4b. Hai lượt đồng thời cùng bo3_key qua Yeu_Cau_Khoa_Hoc -> Xac_Nhan_Khoa_Hoc: chỉ 1 lượt thắng quyền sở hữu
    const lock2 = new AtomicLockMock();
    const pA = makePayload('TEST-RACE', 'R1', null);
    const cfgKhoa = [
      { key: 'HOC_LOCK_URL', value: 'http://web-test:8091/' },
    ];
    const cA0 = await chayNode('Chot_Quyen_Hoc', [{}], {
      Nhan_Payload: await chayNode('Nhan_Payload', [pA], { Tu_WF_H: [pA] }),
      Doc_Config: cfgKhoa, Doc_Run_Log: [{}], Doc_De_Xuat: [{}], Doc_Tu_Choi: [{}],
    }, 'exec_A');
    assert.strictEqual(cA0[0].json.hoc_lock_url, 'http://web-test:8091');
    assert.strictEqual(cA0[0].json.can_claim_khoa, true);
    const cB0 = await chayNode('Chot_Quyen_Hoc', [{}], {
      Nhan_Payload: await chayNode('Nhan_Payload', [pA], { Tu_WF_H: [pA] }),
      Doc_Config: cfgKhoa, Doc_Run_Log: [{}], Doc_De_Xuat: [{}], Doc_Tu_Choi: [{}],
    }, 'exec_B');

    const claimA = Object.assign({ lock_token: 'tok_A' }, lock2.claim(pA.bo3_key, 'exec_A', 60000, nowMs));
    const claimB = lock2.claim(pA.bo3_key, 'exec_B', 60000, nowMs + 100);
    const tuChoiKhoa = await chayNode('Xac_Nhan_Khoa_Hoc', [{ statusCode: 401 }], { Chia_Tung_Bo: cA0 });
    assert.strictEqual(tuChoiKhoa[0].json.cho_phep, false);
    assert.strictEqual(tuChoiKhoa[0].json.trang_thai, 'cho_hoc');
    const xnA = await chayNode('Xac_Nhan_Khoa_Hoc', [claimA], { Chia_Tung_Bo: cA0 });
    const xnB = await chayNode('Xac_Nhan_Khoa_Hoc', [claimB], { Chia_Tung_Bo: cB0 });
    assert.strictEqual(xnA[0].json.cho_phep, true);
    assert.strictEqual(xnA[0].json.lock_owner_id, 'exec_A');
    assert.strictEqual(xnA[0].json.lock_token, 'tok_A');
    assert.strictEqual(xnB[0].json.cho_phep, false);
    assert.strictEqual(xnB[0].json.ly_do, 'khong_gianh_duoc_khoa_nguyen_tu');

    // 4c. Hết hạn TTL -> lượt C giành được quyền mới
    const claimC = lock2.claim(pA.bo3_key, 'exec_C', 60000, nowMs + 70000);
    assert.strictEqual(claimC.claimed, true);
    assert.strictEqual(claimC.owner_id, 'exec_C');
    ok('Cổng khóa nguyên tử bo3_key: bỏ qua _khoa_nguyen_tu tự khai; chặn Chay_Tay khi thiếu cổng khóa; 2 lượt đồng thời chỉ 1 thắng; hết hạn TTL cho lượt mới giành quyền');
  }

  // 5. Tải thiếu binary -> Doi_Chieu trả sentinel _loi_tai_file -> Ket_Thuc_Hoc trả loi_hoc
  {
    const ctx = { dossier_id: 'TEST-BIN', bo3_key: 'K_BIN', exec_id: 'exec_bin' };
    const dc = await chayNode('Doi_Chieu', [
      { json: { dossier_id: 'TEST-BIN', loai: 'PL', nhom: 'he_thong', name: 'PL_HT.xlsx' } }, // thiếu binary!
      { json: { dossier_id: 'TEST-BIN', loai: 'QD', nhom: 'hoan_chinh', name: 'QD.pdf', pdf_tin_hieu: true } },
    ], { Chia_Tung_Bo: [ctx] });
    assert.strictEqual(dc[0].json._loi_tai_file, true);
    assert.strictEqual(dc[0].json.trang_thai, 'loi_hoc');

    const kt = await chayNode('Ket_Thuc_Hoc', dc, { Chia_Tung_Bo: [ctx] });
    assert.strictEqual(kt[0].json.trang_thai, 'loi_hoc');
    assert.ok(kt[0].json.ly_do.includes('loi_tai_file'));
    ok('Tải thiếu binary: Doi_Chieu phát sentinel _loi_tai_file -> Ket_Thuc_Hoc ghi loi_hoc, không mất tín hiệu');
  }

  // 6. Nạp quy_tac_goc thực tế ở runtime từ bundle B1 (7 NT + 39 QT) & báo lỗi rõ khi bản nạp hỏng
  {
    const ctx = { dossier_id: 'TEST-QT', bo3_key: 'K_QT', loai_qd: 'pdf', exec_id: 'exec_qt' };
    const plHt = taoXlsx([['STT', 'Nội dung', 'Giá trị'], ['1', 'Chi phí thiết bị', 100000000]]);
    const plHc = taoXlsx([['STT', 'Nội dung', 'Giá trị'], ['1', 'Chi phí thiết bị (điều chỉnh)', 95000000]]);
    const bcHt = taoDocx(['Báo cáo thẩm tra quyết toán dự án thử nghiệm']);
    const bcHc = taoDocx(['Báo cáo thẩm tra quyết toán dự án thử nghiệm, liên hệ test@example.com']);

    const dc = await chayNode('Doi_Chieu', [
      { json: { dossier_id: 'TEST-QT', loai: 'PL', nhom: 'he_thong', name: 'PL_HT.xlsx' }, binary: { data: { data: plHt.toString('base64') } } },
      { json: { dossier_id: 'TEST-QT', loai: 'PL', nhom: 'hoan_chinh', name: 'PL_HC.xlsx' }, binary: { data: { data: plHc.toString('base64') } } },
      { json: { dossier_id: 'TEST-QT', loai: 'BC', nhom: 'he_thong', name: 'BC_HT.docx' }, binary: { data: { data: bcHt.toString('base64') } } },
      { json: { dossier_id: 'TEST-QT', loai: 'BC', nhom: 'hoan_chinh', name: 'BC_HC.docx' }, binary: { data: { data: bcHc.toString('base64') } } },
      { json: { dossier_id: 'TEST-QT', loai: 'QD', nhom: 'hoan_chinh', name: 'QD.pdf', pdf_tin_hieu: true } },
    ], { Chia_Tung_Bo: [ctx] });
    assert.ok(!dc[0].json._loi_tai_file);

    const gom = await chayNode('Gom_Sai_Lech', dc, { Chia_Tung_Bo: [ctx], Doc_Config: [{}], Doc_Tu_Choi: [{}] });
    assert.strictEqual(gom[0].json.co_sai_lech, true);
    assert.ok(gom[0].json.quy_tac_goc_rut_gon.includes('NT-01') && gom[0].json.quy_tac_goc_rut_gon.includes('NT-07'));
    assert.ok(gom[0].json.quy_tac_goc_rut_gon.includes('QT-01') && gom[0].json.quy_tac_goc_rut_gon.includes('QT-39'));
    assert.strictEqual(gom[0].json.phien_ban_quy_tac, QT_GOC.phien_ban);
    assert.ok(!gom[0].json.tom_tat_sai_lech.includes('test@example.com'), 'Phải che email');

    // Bản override QUY_TAC_GOC_JSON bị hỏng -> báo lỗi rõ loi_nap_quy_tac_goc
    const gomLoi = await chayNode('Gom_Sai_Lech', dc, {
      Chia_Tung_Bo: [ctx],
      Doc_Config: [{ key: 'QUY_TAC_GOC_JSON', value: '{hỏng json' }],
      Doc_Tu_Choi: [{}],
    });
    assert.strictEqual(gomLoi[0].json._loi_quy_tac, true);
    assert.strictEqual(gomLoi[0].json.trang_thai, 'loi_hoc');
    assert.ok(gomLoi[0].json.ly_do.includes('loi_nap_quy_tac_goc'));
    ok('Nguồn nạp quy_tac_goc runtime: tự nạp đủ 7 NT + 39 QT từ bundle B1; bản nạp lỗi báo rõ loi_nap_quy_tac_goc');
  }

  // 7. AI trả JSON sai -> Kiem_Ket_Qua_AI trả loi_hoc -> Ket_Thuc_Hoc ghi loi_hoc
  {
    const ctx = { dossier_id: 'TEST-AI-BAD', bo3_key: 'K_AI', exec_id: 'exec_ai' };
    const aiBad = await chayNode('Kiem_Ket_Qua_AI', [{ text: 'Xin lỗi, tôi không thể phân tích đoạn này.' }], { Chia_Tung_Bo: [ctx] });
    assert.strictEqual(aiBad[0].json.ket_qua, 'loi_hoc');
    assert.ok(aiBad[0].json.ly_do.includes('loi_ai_json'));

    const kt = await chayNode('Ket_Thuc_Hoc', aiBad, { Chia_Tung_Bo: [ctx] });
    assert.strictEqual(kt[0].json.trang_thai, 'loi_hoc');
    ok('AI trả JSON sai: Kiem_Ket_Qua_AI và Ket_Thuc_Hoc báo loi_hoc (loi_ai_json), không ghi da_hoc giả');
  }

  // 8. Mọi đề xuất bị lọc (Tu_Choi_Quy_Tac) -> không trả 0 item, đi vào Ket_Thuc_Hoc ghi da_hoc hợp lệ
  {
    const ctx = { dossier_id: 'TEST-LOC-HET', bo3_key: 'K_LH', exec_id: 'exec_lh' };
    const mau = 'Luôn giữ nguyên định dạng ngày tháng theo mẫu biểu chuẩn';
    const dvt = taoDauVanTay('Phụ lục', 'QT-05', mau);
    const chuan = await chayNode('Chuan_Hoa_De_Xuat', [{
      ai_items: [{ loai_de_xuat: 'quy_tac', nhom_quy_tac: 'Phụ lục', ma_quy_tac_cu: 'QT-05', quy_tac_moi: mau, de_xuat: 'Thay thế' }],
    }], {
      Chia_Tung_Bo: [ctx],
      Doc_Config: [{}],
      Doc_Tu_Choi: [{ dau_van_tay: dvt }],
      Doc_De_Xuat: [{}],
    });
    assert.strictEqual(chuan.length, 1, 'Không được trả 0 item khi tất cả bị lọc');
    assert.strictEqual(chuan[0].json._can_ghi, false);
    assert.strictEqual(chuan[0].json.trang_thai, 'da_hoc');

    const kt = await chayNode('Ket_Thuc_Hoc', chuan, { Chia_Tung_Bo: [ctx] });
    assert.strictEqual(kt[0].json.trang_thai, 'da_hoc');
    assert.strictEqual(kt[0].json.ly_do, 'tat_ca_da_loc_hoac_giu_nguyen');
    ok('Mọi đề xuất bị lọc bởi Tu_Choi_Quy_Tac: không mất tín hiệu 0 item, kết thúc da_hoc hợp lệ');
  }

  // 9. Ghi một phần bị lỗi 429 (1 dòng OK + 1 dòng 429) -> Ket_Thuc_Hoc BẮT BUỘC trả loi_hoc
  {
    const ctx = { dossier_id: 'TEST-PARTIAL', bo3_key: 'K_PARTIAL', exec_id: 'exec_p1' };
    const aiItems = [
      { loai_de_xuat: 'quy_tac', nhom_quy_tac: 'Chi phí thiết bị', ma_quy_tac_cu: 'QT-12', quy_tac_moi: 'Gộp chi phí lắp đặt vào thiết bị khi cùng hợp đồng', de_xuat: 'Thay thế', bang_chung_an_danh: 'Ẩn danh 1' },
      { loai_de_xuat: 'loi_thuc_thi', nhom_quy_tac: 'Báo cáo', ma_quy_tac_cu: 'QT-03', quy_tac_moi: 'Giữ nguyên tên khoản mục theo dự toán duyệt', de_xuat: 'Khắc phục đúng quy tắc cũ', bang_chung_an_danh: 'Ẩn danh 2' },
    ];
    const chuan = await chayNode('Chuan_Hoa_De_Xuat', [{ ai_items: aiItems }], {
      Chia_Tung_Bo: [ctx], Doc_Config: [{}], Doc_Tu_Choi: [{}], Doc_De_Xuat: [{}],
    });
    assert.strictEqual(chuan.length, 2);
    assert.strictEqual(chuan[0].json._tong_can_ghi, 2);

    // Chuan_Bi_Ghi_De_Xuat chỉ xuất đúng 15 cột Hợp đồng 4
    const dongGhi = await chayNode('Chuan_Bi_Ghi_De_Xuat', [{ trang_thai: 'cho_ghi_de_xuat' }], { Chuan_Hoa_De_Xuat: chuan });
    assert.strictEqual(dongGhi.length, 2);
    assert.deepStrictEqual(Object.keys(dongGhi[0].json), [
      'de_xuat_id', 'ngay_tao', 'bo3_key', 'nhom_de_xuat', 'ma_quy_tac_cu',
      'quy_tac_cu', 'quy_tac_moi', 'loai_de_xuat', 'cham_nguyen_tac',
      'so_ho_so', 'danh_sach_ho_so', 'tom_tat_bang_chung', 'trang_thai',
      'nguoi_quyet', 'ghi_chu_quyet',
    ]);
    assert.strictEqual(dongGhi[1].json.nhom_de_xuat, 'loi_thuc_thi');
    assert.strictEqual(dongGhi[1].json.loai_de_xuat, 'Khắc phục đúng quy tắc cũ');
    assert.strictEqual(dongGhi[0].json.danh_sach_ho_so, 'TEST-PARTIAL');
    await assert.rejects(chayNode('Chuan_Bi_Ghi_De_Xuat', [{ error: '429' }], {
      Chuan_Hoa_De_Xuat: chuan,
    }), /checkpoint/);

    // Giả lập Ghi_De_Xuat: dòng 1 thành công, dòng 2 lỗi 429!
    const kqGhiMotPhan = [
      { json: dongGhi[0].json },
      { json: { error: '429 Too Many Requests: Quota exceeded', statusCode: 429 } },
    ];
    const ktLoi = await chayNode('Ket_Thuc_Hoc', kqGhiMotPhan, {
      Chia_Tung_Bo: [ctx],
      Chuan_Hoa_De_Xuat: chuan,
    });
    assert.strictEqual(ktLoi[0].json.trang_thai, 'loi_hoc', 'Ghi một phần lỗi 429 KHÔNG được trả da_hoc');
    assert.ok(ktLoi[0].json.ly_do.includes('loi_ghi_de_xuat_mot_phan:ok=1/2'));
    ok('Lỗi 429 ghi một phần (1/2 dòng): Ket_Thuc_Hoc bắt buộc trả loi_hoc, không trả da_hoc giả');

    // 10a. Retry từ checkpoint batch_json (không cần gọi lại AI)
    const pRetry = makePayload('TEST-PARTIAL', 'P1', null);
    pRetry.bo3_key = 'K_PARTIAL';
    const runLogRetry = [
      { thoi_diem: new Date(nowMs - 5000).toISOString(), trang_thai: 'cho_ghi_de_xuat', ghi_chu: 'bo3 K_PARTIAL | batch_json=' + chuan[0].json._batch_checkpoint_json },
      { thoi_diem: new Date(nowMs - 2000).toISOString(), trang_thai: 'loi_hoc', ghi_chu: 'bo3 K_PARTIAL | exec=exec_p1 | ly_do=loi_ghi_de_xuat_mot_phan:ok=1/2' },
    ];
    const chotRetry = await chayNode('Chot_Quyen_Hoc', [{}], {
      Nhan_Payload: await chayNode('Nhan_Payload', [pRetry], { Tu_WF_H: [pRetry] }),
      Doc_Config: [
        { key: 'HOC_LOCK_URL', value: 'http://web:8091' },
      ],
      Doc_Run_Log: runLogRetry,
      Doc_De_Xuat: [dongGhi[0].json], // dòng 1 đã ghi từ trước
      Doc_Tu_Choi: [{}],
    }, 'exec_p2');
    assert.strictEqual(chotRetry[0].json.can_claim_khoa, true);
    assert.ok(chotRetry[0].json.batch_retry_json.length > 10, 'Phải nạp lại được checkpoint batch_retry_json');

    const chuanRetry = await chayNode('Chuan_Hoa_De_Xuat', [{}], {
      Chia_Tung_Bo: [chotRetry[0].json],
      Doc_Config: [{}],
      Doc_Tu_Choi: [{}],
      Doc_De_Xuat: [dongGhi[0].json],
    });
    assert.strictEqual(chuanRetry[0].json.de_xuat_id, dongGhi[0].json.de_xuat_id, 'Giữ nguyên de_xuat_id dòng 1');
    assert.strictEqual(chuanRetry[1].json.de_xuat_id, dongGhi[1].json.de_xuat_id, 'Giữ nguyên de_xuat_id dòng 2');
    assert.strictEqual(chuanRetry[0].json.so_ho_so, 1, 'Không cộng dồn so_ho_so');
    ok('Retry sau ghi một phần (từ checkpoint batch_json): tái dùng nguyên batch không gọi lại AI, giữ nguyên ID và so_ho_so');

    // 10b. Retry khi không có checkpoint và AI diễn đạt khác câu chữ cho cùng QT-12 -> khớp khóa ngữ nghĩa, tái dùng de_xuat_id cũ
    const ctxRetryNoCp = Object.assign({}, chotRetry[0].json, { batch_retry_json: '', la_thu_lai_ghi_1_phan: true });
    const chuanKhacCau = await chayNode('Chuan_Hoa_De_Xuat', [{
      ai_items: [
        { loai_de_xuat: 'quy_tac', nhom_quy_tac: 'Chi phí thiết bị', ma_quy_tac_cu: 'QT-12', quy_tac_moi: 'Hợp nhất phần lắp đặt vào mục thiết bị nếu nằm trong cùng một hợp đồng', de_xuat: 'Thay thế' },
      ],
    }], {
      Chia_Tung_Bo: [ctxRetryNoCp],
      Doc_Config: [{}],
      Doc_Tu_Choi: [{}],
      Doc_De_Xuat: [dongGhi[0].json],
    });
    assert.strictEqual(chuanKhacCau[0].json.de_xuat_id, dongGhi[0].json.de_xuat_id, 'AI diễn đạt khác khi retry vẫn phải tái dùng de_xuat_id cũ');
    ok('Retry sau ghi một phần (AI diễn đạt khác): khớp khóa ngữ nghĩa, tái dùng de_xuat_id cũ, không tạo dòng trùng');

    // 11. Giữ nguyên quyết định quản trị khi retry (da_duyet + nguoi_quyet & tu_choi)
    const dongDaDuyet = Object.assign({}, dongGhi[0].json, {
      trang_thai: 'da_duyet',
      nguoi_quyet: 'quan_tri_test',
      ngay_quyet: '2026-12-29T09:00:00Z',
    });
    const dongDaTuChoi = Object.assign({}, dongGhi[1].json, {
      trang_thai: 'da_tu_choi',
      nguoi_quyet: 'quan_tri_test',
      ngay_quyet: '2026-12-29T09:01:00Z',
    });
    const chuanGiuQuyet = await chayNode('Chuan_Hoa_De_Xuat', [{}], {
      Chia_Tung_Bo: [chotRetry[0].json],
      Doc_Config: [{}],
      Doc_Tu_Choi: [{}],
      Doc_De_Xuat: [dongDaDuyet, dongDaTuChoi],
    });
    assert.strictEqual(chuanGiuQuyet[0].json._can_ghi, false, 'Không ghi đè dòng da_duyet thành cho_duyet và không hồi sinh dòng tu_choi');
    assert.strictEqual(chuanGiuQuyet[0].json.so_giu_quyet_dinh, 1);
    assert.strictEqual(chuanGiuQuyet[0].json.so_bi_loc, 1);
    ok('Retry giữ nguyên quyết định quản trị: không đặt lại da_duyet thành cho_duyet, không xóa nguoi_quyet, không hồi sinh tu_choi');
  }

  // 12. Kiem_Phien_Ban: đổi modifiedTime -> cho_hoc; QĐ PDF chỉ gắn pdf_tin_hieu=true
  {
    const ctx = makePayload('TEST-VER', 'V1', { claimed: true, owner_id: 'exec_v', expires_at: new Date(nowMs + 60000).toISOString() });
    const rDoi = await chayNode('Kiem_Phien_Ban', [{}], {
      Chia_Tung_Bo: [ctx],
      Doc_Meta_Hoan_Chinh: [
        { id: 'PL_V1', name: 'PL.xlsx', modifiedTime: '2026-12-29T09:99:00Z' },
        { id: 'BC_V1', name: 'BC.docx', modifiedTime: ctx.bc_modified_time },
        { id: 'QD_V1', name: 'QD.pdf', mimeType: 'application/pdf', modifiedTime: ctx.qd_modified_time },
      ],
      Tim_Ban_He_Thong: [],
    });
    assert.strictEqual(rDoi[0].json.hop_le, false);
    assert.strictEqual(rDoi[0].json.trang_thai, 'cho_hoc');

    const rPdf = await chayNode('Kiem_Phien_Ban', [{}], {
      Chia_Tung_Bo: [ctx],
      Doc_Meta_Hoan_Chinh: [
        { id: 'PL_V1', name: 'PL.xlsx', modifiedTime: ctx.pl_modified_time },
        { id: 'BC_V1', name: 'BC.docx', modifiedTime: ctx.bc_modified_time },
        { id: 'QD_V1', name: 'QD.pdf', mimeType: 'application/pdf', modifiedTime: ctx.qd_modified_time },
      ],
      Tim_Ban_He_Thong: [
        { id: 'HT_PL', name: 'TEST-VER_PhuLuc.xlsx', modifiedTime: '2026-12-29T07:00:00Z' },
        { id: 'HT_BC', name: 'TEST-VER_Bao_Cao.docx', modifiedTime: '2026-12-29T07:05:00Z' },
      ],
    });
    const qdItem = rPdf.find((x) => x.json.loai === 'QD');
    assert.ok(qdItem && qdItem.json.pdf_tin_hieu === true);
    ok('Kiem_Phien_Ban: đổi modifiedTime trả cho_hoc; QĐ PDF chỉ gắn pdf_tin_hieu=true');
  }

  // 13. Kiem_Ket_Qua_AI: 429 lần 1 -> cho_429; 429 lần 2 -> loi_hoc; 403 -> loi_cau_hinh_ai
  {
    const ctx = { dossier_id: 'TEST-429', bo3_key: 'K_429', exec_id: 'exec_429' };
    const r1 = await chayNode('Kiem_Ket_Qua_AI', [{ statusCode: 429, error: 'RESOURCE_EXHAUSTED' }], { Chia_Tung_Bo: [ctx], Gom_Sai_Lech: [{ so_lan_429: 0 }] });
    assert.strictEqual(r1[0].json.ket_qua, 'cho_429');
    const r2 = await chayNode('Kiem_Ket_Qua_AI', [{ statusCode: 429, error: 'RESOURCE_EXHAUSTED', so_lan_429: 1 }], { Chia_Tung_Bo: [ctx], Gom_Sai_Lech: [{ so_lan_429: 1 }] });
    assert.strictEqual(r2[0].json.ket_qua, 'loi_hoc');
    const r403 = await chayNode('Kiem_Ket_Qua_AI', [{ statusCode: 403, error: 'API key invalid' }], { Chia_Tung_Bo: [ctx], Gom_Sai_Lech: [{ so_lan_429: 0 }] });
    assert.strictEqual(r403[0].json.ket_qua, 'loi_hoc');
    assert.ok(r403[0].json.ly_do.includes('loi_cau_hinh_ai'));
    ok('Kiem_Ket_Qua_AI: 429 lần 1 chờ 90s, lần 2 loi_hoc, 403 báo lỗi cấu hình ngay');
  }

  // 14. Hậu kiểm bản nối B9: Gom_Ket_Qua_Hoc giữ đúng thứ tự & đủ trường dù Tra_Khoa_Hoc/Ghi_Run_Log trả lỗi;
  //     Bộ mất khóa quay lại vòng lặp và không qua Ghi_Run_Log của WF-Hoc.
  {
    assert.strictEqual(WF.connections.Chia_Tung_Bo.main[0][0].node, 'Gom_Ket_Qua_Hoc');
    assert.deepStrictEqual(WF.connections.Co_Quyen_Ghi_Hoc.main[1].map((n) => n.node), ['Chia_Tung_Bo']);

    const matKhoa = {
      dossier_id: 'TEST-HK-3', bo3_key: 'K3', exec_id: 'exec_3',
      _mat_quyen_khoa: true, trang_thai: 'mat_quyen_khoa_hoc', ly_do: 'khoa_hoc_het_han',
    };
    const gomOut = await chayNode('Gom_Ket_Qua_Hoc', [{ error: '429 Too Many Requests' }, matKhoa], {
      Chot_Quyen_Hoc: [
        { dossier_id: 'TEST-HK-1', bo3_key: 'K1', trang_thai: 'dang_hoc' },
        { dossier_id: 'TEST-HK-2', bo3_key: 'K2', trang_thai: 'cho_hoc', ly_do: 'dang_hoc_tu_luot_khac' },
        { dossier_id: 'TEST-HK-3', bo3_key: 'K3', trang_thai: 'dang_hoc', can_claim_khoa: true },
      ],
      Ket_Thuc_Hoc: [
        [{ dossier_id: 'TEST-HK-2', bo3_key: 'K2', trang_thai: 'cho_hoc', ly_do: 'khong_gianh_duoc_khoa_nguyen_tu', ghi_chu: 'bo3 K2 | ly_do=cho' }],
        [{ dossier_id: 'TEST-HK-1', bo3_key: 'K1', trang_thai: 'da_hoc', ly_do: 'ghi_1_de_xuat', ghi_chu: 'bo3 K1 | ly_do=ok', so_de_xuat: 1 }],
      ],
    });
    assert.strictEqual(gomOut.length, 3);
    assert.strictEqual(gomOut[0].json.bo3_key, 'K1');
    assert.strictEqual(gomOut[0].json.dossier_id, 'TEST-HK-1');
    assert.strictEqual(gomOut[0].json.trang_thai, 'da_hoc');
    assert.strictEqual(gomOut[1].json.bo3_key, 'K2');
    assert.strictEqual(gomOut[1].json.dossier_id, 'TEST-HK-2');
    assert.strictEqual(gomOut[1].json.trang_thai, 'cho_hoc');
    assert.strictEqual(gomOut[2].json.bo3_key, 'K3');
    assert.strictEqual(gomOut[2].json.dossier_id, 'TEST-HK-3');
    assert.strictEqual(gomOut[2].json.trang_thai, 'mat_quyen_khoa_hoc');
    assert.strictEqual(gomOut[2].json.so_de_xuat, 0);

    const axErr = { error: { message: '401 - sai_khoa_noi_bo', name: 'AxiosError', status: 401 } };
    const ctx = { dossier_id: 'TEST-AX', bo3_key: 'K_AX', exec_id: 'exec_ax' };
    const xn = await chayNode('Xac_Nhan_Khoa_Hoc', [axErr], { Chia_Tung_Bo: [ctx] });
    assert.ok(!xn[0].json.ly_do.includes('[object Object]'));
    assert.ok(xn[0].json.ly_do.includes('401 - sai_khoa_noi_bo'));
    const kgh = await chayNode('Kiem_Gia_Han_Khoa', [axErr], { Chia_Tung_Bo: [ctx] });
    assert.ok(!kgh[0].json.ly_do.includes('[object Object]'));
    assert.ok(kgh[0].json.ly_do.includes('401 - sai_khoa_noi_bo'));
    const ktMat = await chayNode('Ket_Thuc_Hoc', kgh, { Chia_Tung_Bo: [ctx] });
    assert.strictEqual(ktMat[0].json.trang_thai, 'mat_quyen_khoa_hoc');
    assert.strictEqual(ktMat[0].json.so_de_xuat, 0);
    const rawErr = { error: { config: { headers: { Authorization: 'FIXTURE-KHONG-GHI' } } } };
    const anToan = await chayNode('Kiem_Gia_Han_Khoa', [rawErr], { Chia_Tung_Bo: [ctx] });
    assert.ok(!anToan[0].json.ly_do.includes('FIXTURE-KHONG-GHI'));

    const nCp = WF.nodes.find((n) => n.name === 'Ghi_Checkpoint_Batch');
    const cpCols = nCp && nCp.parameters && nCp.parameters.columns;
    assert.ok(cpCols && Array.isArray(cpCols.schema) && cpCols.schema.length === Object.keys(cpCols.value || {}).length,
      'Ghi_Checkpoint_Batch (defineBelow) phải khai báo đủ columns.schema trên n8n 3.7.4');
    const nLog = WF.nodes.find((n) => n.name === 'Ghi_Run_Log');
    assert.ok(nLog && nLog.parameters && nLog.parameters.columns && Array.isArray(nLog.parameters.columns.schema),
      'Ghi_Run_Log phải có columns.schema dạng mảng');
    ok('Hậu kiểm bản nối B9: gom đúng từng run, trả trạng thái mất khóa, đủ columns.schema và giữ lỗi an toàn');
  }

  console.log('Thử WF-Hoc_Tu_Dong (B4 vòng 2): không lỗi');
}

run().catch((e) => {
  console.error('LỖI thu_hoc_tu_dong:', e);
  process.exit(1);
});
