// Bộ thử B8 (Q5A): kiểm tra đường ống tạo PR khung từ đề xuất đã duyệt:
// - Dry-run TEST-DX-01 (Thay thế / Cập nhật mới), cập nhật mục 1 MD + sinh JSON bằng checker B1
// - Từ chối payload rác, path/ref/shell injection, khóa bí mật rò rỉ; che email/số tiền
// - Giữ nguyên quy tắc nghiệp vụ với nhom_de_xuat = loi_thuc_thi
// - Idempotent khi duyệt lặp & phục hồi sau lỗi nửa chừng (lỗi sau push)
// - Kiểm bảo mật workflow YAML (.github/workflows/tu_dong_pr_de_xuat.yml)
// - Kiểm WF-W giữ trạng thái da_duyet khi dispatch lỗi và chỉ da_mo_pr khi xác minh PR tồn tại
// - Kiểm đồng bộ lệnh /trien-khai-de-xuat ở 4 nơi
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const GOC = path.join(__dirname, '..');
const { kiemVaChuanHoaPayload, apDungDeXuat } = require(path.join(GOC, 'scripts', 'ap_dung_de_xuat_pr'));
const { kiemTra } = require(path.join(GOC, 'scripts', 'kiem_quy_tac'));
const WFW = JSON.parse(fs.readFileSync(path.join(GOC, 'workflows', 'WF-W_Giao_Dien.json'), 'utf8'));

const ok = (ten) => console.log('OK  ', ten);

function chayWfwNode(tenNode, inputItems, nodesMap) {
  const n = WFW.nodes.find((x) => x.name === tenNode);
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
  return new Function('$input', '$', 'require', n.parameters.jsCode)($input, $, require);
}

function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-b8-'));
  try {
    const mdTmp = path.join(tmpDir, 'thiet_ke_quy_trinh.md');
    const jsonTmp = path.join(tmpDir, 'quy_tac_goc.json');
    const loiTmp = path.join(tmpDir, 'de_xuat_loi');
    fs.copyFileSync(path.join(GOC, 'docs', 'thiet_ke_quy_trinh.md'), mdTmp);
    fs.copyFileSync(path.join(GOC, 'docs', 'quy_tac_goc.json'), jsonTmp);

    // 1. Dry-run CLI TEST-DX-01 qua biến môi trường DE_XUAT_PAYLOAD_JSON (không sửa file repo thật)
    const payload01 = {
      de_xuat_id: 'TEST-DX-01',
      nhom_de_xuat: 'quy_tac',
      loai_de_xuat: 'Cập nhật mới',
      ma_quy_tac_cu: '',
      quy_tac_cu: 'Chưa có quy tắc',
      quy_tac_moi: 'Gộp chi phí lắp đặt vào khoản mục thiết bị khi nằm trong cùng hợp đồng (liên hệ test@example.com, 12.345.678 đồng)',
      cham_nguyen_tac: '',
      nhom_quy_tac: 'Chi phí thiết bị',
      nguoi_quyet: 'Quản trị TEST',
      ngay_duyet: '29/12/2026',
      tom_tat_bang_chung: 'Bằng chứng ẩn danh TEST-DX-01',
    };
    const cliOut = execFileSync(process.execPath, [path.join(GOC, 'scripts', 'ap_dung_de_xuat_pr.js'), '--dry-run'], {
      env: Object.assign({}, process.env, { DE_XUAT_PAYLOAD_JSON: JSON.stringify(payload01) }),
      encoding: 'utf8',
    });
    const kqDry = JSON.parse(cliOut);
    assert.strictEqual(kqDry.dry_run, true);
    assert.strictEqual(kqDry.branch, 'de-xuat/test-dx-01');
    assert.strictEqual(kqDry.label, 'duyet-quy-tac');
    assert.ok(!kqDry.body.includes('test@example.com'), 'Phải che email trong mô tả PR');
    assert.ok(!kqDry.body.includes('12.345.678'), 'Phải che số tiền thật trong mô tả PR');
    assert.ok(kqDry.body.includes('/trien-khai-de-xuat TEST-DX-01'));
    ok('Dry-run CLI TEST-DX-01: đúng nhánh de-xuat/test-dx-01, nhãn duyet-quy-tac, che sạch email và số tiền');

    // 2. Áp dụng thật trên bản sao tạm + gửi lặp 2 lần (idempotent) + kiểm checker B1
    const r1 = apDungDeXuat(payload01, { mdPath: mdTmp, jsonPath: jsonTmp, loiDir: loiTmp });
    assert.strictEqual(r1.ma_ap_dung, 'QT-40');
    assert.strictEqual(r1.da_co_san, false);
    const chk1 = kiemTra(mdTmp, jsonTmp);
    assert.strictEqual(chk1.dat, true, 'Checker B1 phải khớp 1-1 sau khi thêm QT-40: ' + chk1.loi.join('; '));
    assert.strictEqual(chk1.du_lieu.quy_tac_nghiep_vu.length, 40);

    // Gửi lặp cùng TEST-DX-01 -> da_co_san=true, không tạo thêm QT-41
    const rLap = apDungDeXuat(payload01, { mdPath: mdTmp, jsonPath: jsonTmp, loiDir: loiTmp });
    assert.strictEqual(rLap.da_co_san, true);
    assert.strictEqual(rLap.ma_ap_dung, 'QT-40');
    const chkLap = kiemTra(mdTmp, jsonTmp);
    assert.strictEqual(chkLap.du_lieu.quy_tac_nghiep_vu.length, 40, 'Duyệt lặp không được sinh thêm dòng QT trùng');
    ok('Áp dụng Cập nhật mới TEST-DX-01 + gửi lặp: sinh QT-40 khớp checker B1, lần 2 idempotent không trùng');

    // 3. Áp dụng Thay thế QT-12 trên bản sao tạm
    const payloadThay = {
      de_xuat_id: 'TEST-DX-03',
      nhom_de_xuat: 'quy_tac',
      loai_de_xuat: 'Thay thế',
      ma_quy_tac_cu: 'QT-12',
      quy_tac_cu: 'Quy tắc cũ QT-12',
      quy_tac_moi: 'Quy tắc thay thế tổng quát cho ghép dòng dự toán với dòng chi phí',
      cham_nguyen_tac: 'NT-07',
      nhom_quy_tac: 'Dự toán',
      nguoi_quyet: 'Quản trị TEST',
      ngay_duyet: '29/12/2026',
    };
    const rThay = apDungDeXuat(payloadThay, { mdPath: mdTmp, jsonPath: jsonTmp, loiDir: loiTmp });
    assert.strictEqual(rThay.ma_ap_dung, 'QT-12');
    assert.ok(rThay.body.includes('NT-07'), 'PR phải cảnh báo khi chạm NT-07');
    assert.strictEqual(kiemTra(mdTmp, jsonTmp).dat, true);
    ok('Áp dụng Thay thế QT-12: sửa thẳng câu cũ, giữ checker B1 khớp 1-1, cảnh báo NT-07');

    // 4. Nhóm loi_thuc_thi: GIỮ NGUYÊN 100% quy tắc nghiệp vụ ở MD và JSON
    const mdTruoc = fs.readFileSync(mdTmp, 'utf8');
    const jsonTruoc = fs.readFileSync(jsonTmp, 'utf8');
    const payloadLoi = {
      de_xuat_id: 'TEST-DX-02',
      nhom_de_xuat: 'loi_thuc_thi',
      loai_de_xuat: 'Khắc phục đúng quy tắc cũ',
      ma_quy_tac_cu: 'QT-03',
      quy_tac_cu: 'QT-03 hiện hành',
      quy_tac_moi: 'Sửa lỗi rút gọn tên khoản mục trong node soạn báo cáo',
      nguoi_quyet: 'Quản trị TEST',
      ngay_duyet: '29/12/2026',
    };
    const rLoi = apDungDeXuat(payloadLoi, { mdPath: mdTmp, jsonPath: jsonTmp, loiDir: loiTmp });
    assert.strictEqual(fs.readFileSync(mdTmp, 'utf8'), mdTruoc, 'loi_thuc_thi không được sửa mục 1 MD');
    assert.strictEqual(fs.readFileSync(jsonTmp, 'utf8'), jsonTruoc, 'loi_thuc_thi không được sửa quy_tac_goc.json');
    assert.ok(fs.existsSync(path.join(loiTmp, 'TEST-DX-02.md')), 'loi_thuc_thi phải tạo biên bản trong de_xuat_loi');
    assert.strictEqual(rLoi.branch, 'de-xuat/test-dx-02');
    ok('Nhóm loi_thuc_thi: giữ nguyên từng byte MD & JSON quy tắc gốc, chỉ tạo biên bản khắc phục');

    // 5. Payload rác, injection, rò rỉ bí mật -> từ chối ngay
    const badPayloads = [
      { de_xuat_id: '../main', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Nội dung đủ dài hợp lệ' },
      { de_xuat_id: 'DX-01;rm -rf /', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Nội dung đủ dài hợp lệ' },
      { de_xuat_id: 'TEST-DX-99', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Chứa khóa ghp_123456789012345678901234567890' },
      { de_xuat_id: 'TEST-DX-98', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Thay thế', ma_quy_tac_cu: '', quy_tac_moi: 'Thiếu mã QT cũ khi Thay thế' },
      { de_xuat_id: 'TEST-DX-97', nhom_de_xuat: 'khac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Nhóm lạ không hợp lệ' },
    ];
    badPayloads.forEach((bp, i) => {
      assert.throws(() => kiemVaChuanHoaPayload(bp), 'Payload rác #' + i + ' phải bị từ chối');
    });
    ok('Chặn payload rác, ref/shell injection và khóa bí mật rò rỉ (5/5 ca)');

    // 6. Kiểm bảo mật & idempotency của workflow YAML (.github/workflows/tu_dong_pr_de_xuat.yml)
    const yml = fs.readFileSync(path.join(GOC, '.github', 'workflows', 'tu_dong_pr_de_xuat.yml'), 'utf8');
    assert.ok(yml.includes('repository_dispatch:'), 'Phải dùng trigger repository_dispatch');
    assert.ok(yml.includes('duyet-de-xuat-quy-tac'), 'Phải dùng event_type duyet-de-xuat-quy-tac');
    assert.ok(yml.includes('contents: write') && yml.includes('pull-requests: write') && yml.includes('issues: write'), 'Phải khai báo quyền tối thiểu');
    assert.ok(!yml.includes('pulls.merge'), 'Không được tự merge PR');
    assert.ok(yml.includes('pulls.list') && yml.includes('pulls.update') && yml.includes('--force-with-lease'), 'Phải hỗ trợ gửi lặp & phục hồi sau lỗi push');
    assert.ok(yml.includes('DE_XUAT_PAYLOAD_JSON: ${{ toJSON(github.event.client_payload) }}'), 'Phải truyền payload qua env JSON an toàn');
    assert.ok(!/run:\s*\|[\s\S]*\$\{\{\s*github\.event\.client_payload/.test(yml), 'Không được nội suy client_payload trực tiếp trong lệnh shell run:');
    ok('Workflow YAML tu_dong_pr_de_xuat.yml: quyền tối thiểu, không shell injection, idempotent & không tự merge');

    // 7. Kiểm WF-W (Chuan_Bi_Dispatch_B8 + Ket_Quyet_De_Xuat): giữ da_duyet khi dispatch lỗi, chỉ da_mo_pr khi xác minh PR
    const kQuyet = {
      de_xuat_id: 'TEST-DX-01',
      trang_thai: 'da_duyet',
      la_tu_choi: false,
      san_sang_b8: true,
      nhom_de_xuat: 'quy_tac',
      ma_quy_tac_cu: 'QT-12',
      quy_tac_cu: 'Cũ',
      quy_tac_moi: 'Mới test@example.com',
      loai_de_xuat: 'Thay thế',
      cham_nguyen_tac: '',
      bo3_key: 'SECRET_BO3',
      danh_sach_ho_so: 'HS-THAT-01',
      tom_tat_bang_chung: JSON.stringify({ dau_van_tay: '1122334455667788', nhom_quy_tac: 'Thiết bị', tom_tat: 'Ẩn danh' }),
      nguoi_quyet: 'Quản trị',
      ghi_chu_quyet: '',
    };
    const oldUrl = process.env.TTQT_GITHUB_DISPATCH_URL;
    const oldTok = process.env.TTQT_GITHUB_DISPATCH_TOKEN;
    try {
      delete process.env.TTQT_GITHUB_DISPATCH_URL;
      delete process.env.TTQT_GITHUB_DISPATCH_TOKEN;
      const cbChua = chayWfwNode('Chuan_Bi_Dispatch_B8', [{}], { Kiem_Quyet_De_Xuat: [kQuyet] })[0].json;
      assert.strictEqual(cbChua.co_dispatch, false);
      const ketChua = chayWfwNode('Ket_Quyet_De_Xuat', [cbChua], { Kiem_Quyet_De_Xuat: [kQuyet], Chuan_Bi_Dispatch_B8: [cbChua] })[0].json;
      assert.strictEqual(ketChua.de_xuat.trang_thai, 'da_duyet');

      process.env.TTQT_GITHUB_DISPATCH_URL = 'https://api.github.com/repos/lehuyntkh-arch/TTQT/dispatches';
      process.env.TTQT_GITHUB_DISPATCH_TOKEN = 'test_token_dummy_not_real';
      const cbCo = chayWfwNode('Chuan_Bi_Dispatch_B8', [{}], { Kiem_Quyet_De_Xuat: [kQuyet] })[0].json;
      assert.strictEqual(cbCo.co_dispatch, true);
      const cp = cbCo.dispatch_body.client_payload;
      assert.strictEqual(cp.bo3_key, undefined, 'Không gửi bo3_key lên GitHub');
      assert.strictEqual(cp.danh_sach_ho_so, undefined, 'Không gửi danh_sach_ho_so lên GitHub');
      assert.ok(!cp.quy_tac_moi.includes('test@example.com'), 'Che email trước khi dispatch');

      // Dispatch lỗi 502 -> giữ nguyên da_duyet
      const ketLoi = chayWfwNode('Ket_Quyet_De_Xuat', [{ statusCode: 502, error: 'Bad Gateway' }], { Kiem_Quyet_De_Xuat: [kQuyet], Chuan_Bi_Dispatch_B8: [cbCo] })[0].json;
      assert.strictEqual(ketLoi.de_xuat.trang_thai, 'da_duyet', 'Dispatch lỗi phải giữ nguyên da_duyet');
      assert.strictEqual(ketLoi.da_gui_dispatch, false);

      // Dispatch 204 nhưng chưa xác minh PR -> vẫn giữ da_duyet
      const ket204 = chayWfwNode('Ket_Quyet_De_Xuat', [{ statusCode: 204 }], { Kiem_Quyet_De_Xuat: [kQuyet], Chuan_Bi_Dispatch_B8: [cbCo] })[0].json;
      assert.strictEqual(ket204.de_xuat.trang_thai, 'da_duyet', 'Chưa xác minh PR tồn tại thì chưa được đánh dấu da_mo_pr');
      assert.strictEqual(ket204.da_gui_dispatch, true);

      // Có bằng chứng PR tồn tại -> mới đánh dấu da_mo_pr
      const ketPr = chayWfwNode('Ket_Quyet_De_Xuat', [{ pr_number: 99, pr_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/99' }], { Kiem_Quyet_De_Xuat: [kQuyet], Chuan_Bi_Dispatch_B8: [cbCo] })[0].json;
      assert.strictEqual(ketPr.de_xuat.trang_thai, 'da_mo_pr');
    } finally {
      if (oldUrl !== undefined) process.env.TTQT_GITHUB_DISPATCH_URL = oldUrl; else delete process.env.TTQT_GITHUB_DISPATCH_URL;
      if (oldTok !== undefined) process.env.TTQT_GITHUB_DISPATCH_TOKEN = oldTok; else delete process.env.TTQT_GITHUB_DISPATCH_TOKEN;
    }
    ok('WF-W B8 dispatch: ẩn danh payload, giữ da_duyet khi dispatch lỗi/chưa xác minh PR, chỉ da_mo_pr khi có PR');

    // 8. Đồng bộ lệnh /trien-khai-de-xuat đủ 4 nơi
    [
      'lenh/trien-khai-de-xuat.md',
      '.claude/commands/trien-khai-de-xuat.md',
      '.agents/workflows/trien-khai-de-xuat.md',
      '.agents/skills/trien-khai-de-xuat/SKILL.md',
    ].forEach((f) => {
      assert.ok(fs.existsSync(path.join(GOC, f)), 'Thiếu file lệnh đồng bộ: ' + f);
    });
    ok('Đồng bộ lệnh /trien-khai-de-xuat đủ 4 nơi');

    console.log('Thử PR khung đề xuất B8 (Q5A): không lỗi');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run();
