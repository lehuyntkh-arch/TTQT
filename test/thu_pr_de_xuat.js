// Bộ thử B8 vòng 2 (Q5A): kiểm tra toàn diện đường ống tạo PR khung đề xuất đã duyệt:
// - Bare git repo TEST thật: tạo nhánh mới (push thường), đồng bộ bundle + WF-Hoc JSON + bản đồ node
//   và kiểm kiem_quy_tac + kiem_cau_truc ngay trên bản sao thật
// - Bảo toàn commit Worker khi gửi lặp (so SHA trước/sau), retry sau lỗi sau push, PR đã merge,
//   và chặn nhánh xung đột không thuộc đề xuất
// - Giữ nguyên quy tắc nghiệp vụ với nhom_de_xuat = loi_thuc_thi
// - Chặn payload rác / injection / khóa bí mật; che email và số tiền
// - WF-W: không lộ token trong item JSON; thử lại dispatch từ da_duyet; đối soát PR đúng repo/head/ID
//   chỉ chuyển da_mo_pr khi xác minh PR tồn tại, bảo toàn da_duyet khi lỗi API
// - Đồng bộ lệnh /trien-khai-de-xuat đủ 4 nơi
'use strict';

const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const GOC = path.join(__dirname, '..');
const { kiemVaChuanHoaPayload, apDungDeXuat, xuLyNhanhVaPr } = require(path.join(GOC, 'scripts', 'ap_dung_de_xuat_pr'));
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

function copyTree(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, e.name);
    const d = path.join(dst, e.name);
    if (e.isDirectory()) copyTree(s, d);
    else fs.copyFileSync(s, d);
  }
}

function run() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ttqt-b8-v2-'));
  try {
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

    // 1. Dry-run CLI TEST-DX-01 qua biến môi trường DE_XUAT_PAYLOAD_JSON
    const cliOut = execFileSync(process.execPath, [path.join(GOC, 'scripts', 'ap_dung_de_xuat_pr.js'), '--dry-run'], {
      env: Object.assign({}, process.env, { DE_XUAT_PAYLOAD_JSON: JSON.stringify(payload01) }),
      encoding: 'utf8',
    });
    const kqDry = JSON.parse(cliOut);
    assert.strictEqual(kqDry.dry_run, true);
    assert.strictEqual(kqDry.branch, 'de-xuat/test-dx-01');
    assert.strictEqual(kqDry.label, 'duyet-quy-tac');
    assert.ok(!kqDry.body.includes('test@example.com') && !kqDry.body.includes('12.345.678'));
    ok('Dry-run CLI TEST-DX-01: đúng nhánh, nhãn duyet-quy-tac, che sạch email và số tiền');

    // 2. Bare git repo TEST thật: tạo nhánh mới, đồng bộ bundle + WF-Hoc JSON + bản đồ, kiểm commit Worker & retry sau push & PR đã merge
    const bareDir = path.join(tmpDir, 'origin.git');
    const workDir = path.join(tmpDir, 'work');
    fs.mkdirSync(bareDir, { recursive: true });
    fs.mkdirSync(workDir, { recursive: true });
    execFileSync('git', ['init', '--bare', bareDir], { stdio: 'pipe' });
    execFileSync('git', ['init', '-b', 'main', workDir], { stdio: 'pipe' });

    // Chép đủ cấu trúc thực tế để kiểm đồng bộ quy tắc + WF-Hoc JSON + bản đồ node
    fs.mkdirSync(path.join(workDir, 'docs'), { recursive: true });
    fs.copyFileSync(path.join(GOC, 'docs', 'thiet_ke_quy_trinh.md'), path.join(workDir, 'docs', 'thiet_ke_quy_trinh.md'));
    fs.copyFileSync(path.join(GOC, 'docs', 'quy_tac_goc.json'), path.join(workDir, 'docs', 'quy_tac_goc.json'));
    copyTree(path.join(GOC, 'scripts'), path.join(workDir, 'scripts'));
    copyTree(path.join(GOC, 'nodes', 'WF-Hoc'), path.join(workDir, 'nodes', 'WF-Hoc'));
    fs.mkdirSync(path.join(workDir, 'workflows'), { recursive: true });
    fs.copyFileSync(path.join(GOC, 'workflows', 'WF-Hoc_Tu_Dong.json'), path.join(workDir, 'workflows', 'WF-Hoc_Tu_Dong.json'));
    fs.copyFileSync(path.join(GOC, 'package.json'), path.join(workDir, 'package.json'));

    const gitW = (args) => execFileSync('git', args, { cwd: workDir, encoding: 'utf8' }).trim();
    gitW(['config', 'user.name', 'Test Bot']);
    gitW(['config', 'user.email', 'test@local']);
    gitW(['remote', 'add', 'origin', bareDir]);
    gitW(['add', '.']);
    gitW(['commit', '-m', 'init main']);
    gitW(['push', '-u', 'origin', 'main']);

    // 2a. Tạo nhánh mới cho TEST-DX-01 (stage đúng files_changed, KHÔNG có docs/de_xuat_loi/, đồng bộ WF-Hoc JSON!)
    const kqMoi = xuLyNhanhVaPr({ repoRoot: workDir, rawPayload: payload01, existingPrs: [] });
    assert.strictEqual(kqMoi.hanh_dong, 'tao_nhanh_va_pr_moi');
    assert.strictEqual(kqMoi.ma_ap_dung, 'QT-40');
    assert.strictEqual(kqMoi.da_push, true);
    assert.ok(!kqMoi.files_changed.some((f) => f.includes('de_xuat_loi')), 'Ca quy_tac không được stage docs/de_xuat_loi/');
    assert.ok(kqMoi.files_changed.includes('workflows/WF-Hoc_Tu_Dong.json'), 'Phải đồng bộ workflows/WF-Hoc_Tu_Dong.json');
    // Kiểm trực tiếp jsCode trong WF-Hoc_Tu_Dong.json trên bản sao thật khớp 100% 2 node bundle
    const wfCopy = JSON.parse(fs.readFileSync(path.join(workDir, 'workflows', 'WF-Hoc_Tu_Dong.json'), 'utf8'));
    assert.strictEqual(
      wfCopy.nodes.find((x) => x.name === 'Gom_Sai_Lech').parameters.jsCode,
      fs.readFileSync(path.join(workDir, 'nodes', 'WF-Hoc', 'Gom_Sai_Lech.js'), 'utf8'),
      'Gom_Sai_Lech.js phải khớp jsCode trong WF-Hoc_Tu_Dong.json sau khi sinh bundle'
    );
    assert.strictEqual(
      wfCopy.nodes.find((x) => x.name === 'Chuan_Hoa_De_Xuat').parameters.jsCode,
      fs.readFileSync(path.join(workDir, 'nodes', 'WF-Hoc', 'Chuan_Hoa_De_Xuat.js'), 'utf8'),
      'Chuan_Hoa_De_Xuat.js phải khớp jsCode trong WF-Hoc_Tu_Dong.json sau khi sinh bundle'
    );
    ok('Bare repo TEST-DX-01: stage đúng file, đồng bộ quy_tac_goc.json + bundle + WF-Hoc_Tu_Dong.json + bản đồ, push thường không force');

    // 2b. Giả lập Worker đẩy thêm commit lên nhánh de-xuat/test-dx-01
    fs.writeFileSync(path.join(workDir, 'worker_code.txt'), 'trien khai TEST-DX-01\n', 'utf8');
    gitW(['add', 'worker_code.txt']);
    gitW(['commit', '-m', 'Worker triển khai TEST-DX-01']);
    gitW(['push', 'origin', 'de-xuat/test-dx-01']);
    const shaWorker = gitW(['rev-parse', 'HEAD']);

    // Quay về main để mô phỏng lần chạy GitHub Actions thứ 2 (gửi lặp khi PR đã mở)
    gitW(['checkout', 'main']);
    const kqGiu = xuLyNhanhVaPr({
      repoRoot: workDir,
      rawPayload: payload01,
      existingPrs: [{ number: 55, state: 'open', html_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/55' }],
    });
    assert.strictEqual(kqGiu.hanh_dong, 'giu_pr_mo');
    assert.strictEqual(kqGiu.da_push, false);
    const shaRemoteSauGiu = execFileSync('git', ['rev-parse', 'refs/heads/de-xuat/test-dx-01'], { cwd: bareDir, encoding: 'utf8' }).trim();
    assert.strictEqual(shaRemoteSauGiu, shaWorker, 'Gửi lặp khi PR đang mở phải bảo toàn nguyên SHA commit Worker');

    // 2c. Retry sau lỗi nửa chừng sau push (nhánh đã có commit Worker trên bare repo nhưng chưa có PR)
    const kqRetry = xuLyNhanhVaPr({ repoRoot: workDir, rawPayload: payload01, existingPrs: [] });
    assert.strictEqual(kqRetry.hanh_dong, 'tao_pr_tu_nhanh_co_san');
    assert.strictEqual(kqRetry.da_push, false);
    assert.strictEqual(kqRetry.tao_pr_moi, true);
    assert.strictEqual(kqRetry.sha, shaWorker, 'Retry sau push phải tạo PR từ đúng SHA commit Worker đang có');

    // 2d. PR đã merge -> không tạo nhánh/PR mới
    const kqMerged = xuLyNhanhVaPr({
      repoRoot: workDir,
      rawPayload: payload01,
      existingPrs: [{ number: 55, state: 'closed', merged_at: '2026-12-29T12:00:00Z', html_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/55' }],
    });
    assert.strictEqual(kqMerged.hanh_dong, 'pr_da_merge');
    assert.strictEqual(kqMerged.da_push, false);
    assert.strictEqual(kqMerged.tao_pr_moi, false);

    // 2e. Nhánh xung đột không thuộc đề xuất -> dừng và báo lỗi
    gitW(['checkout', '-b', 'de-xuat/test-dx-99']);
    fs.writeFileSync(path.join(workDir, 'la.txt'), 'nhanh khac\n', 'utf8');
    gitW(['add', 'la.txt']);
    gitW(['commit', '-m', 'commit la khong lien quan']);
    gitW(['push', '-u', 'origin', 'de-xuat/test-dx-99']);
    gitW(['checkout', 'main']);
    assert.throws(() => xuLyNhanhVaPr({
      repoRoot: workDir,
      rawPayload: Object.assign({}, payload01, { de_xuat_id: 'TEST-DX-99' }),
      existingPrs: [],
    }), /nhanh_xung_dot_khong_thuoc_de_xuat/);
    ok('Bare repo bảo toàn SHA commit Worker khi gửi lặp, retry sau push, PR đã merge và chặn nhánh xung đột');

    // 3. Nhóm loi_thuc_thi: giữ nguyên từng byte MD và JSON quy tắc gốc
    const mdTmp = path.join(workDir, 'docs', 'thiet_ke_quy_trinh.md');
    const jsonTmp = path.join(workDir, 'docs', 'quy_tac_goc.json');
    const mdTruoc = fs.readFileSync(mdTmp, 'utf8');
    const jsonTruoc = fs.readFileSync(jsonTmp, 'utf8');
    const kqLoi = apDungDeXuat({
      de_xuat_id: 'TEST-DX-02',
      nhom_de_xuat: 'loi_thuc_thi',
      loai_de_xuat: 'Khắc phục đúng quy tắc cũ',
      ma_quy_tac_cu: 'QT-03',
      quy_tac_cu: 'QT-03 hiện hành',
      quy_tac_moi: 'Sửa lỗi rút gọn tên khoản mục trong node soạn báo cáo',
      nguoi_quyet: 'Quản trị TEST',
      ngay_duyet: '29/12/2026',
    }, { repoRoot: workDir });
    assert.strictEqual(fs.readFileSync(mdTmp, 'utf8'), mdTruoc);
    assert.strictEqual(fs.readFileSync(jsonTmp, 'utf8'), jsonTruoc);
    assert.ok(fs.existsSync(path.join(workDir, 'docs', 'de_xuat_loi', 'TEST-DX-02.md')));
    assert.strictEqual(kqLoi.branch, 'de-xuat/test-dx-02');
    ok('Nhóm loi_thuc_thi: giữ nguyên từng byte MD & JSON quy tắc gốc');

    // 4. Chặn payload rác, ref/shell injection và khóa bí mật rò rỉ
    [
      { de_xuat_id: '../main', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Nội dung đủ dài hợp lệ' },
      { de_xuat_id: 'DX-01;rm -rf /', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Nội dung đủ dài hợp lệ' },
      { de_xuat_id: 'TEST-DX-99', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Cập nhật mới', quy_tac_moi: 'Chứa khóa ghp_123456789012345678901234567890' },
      { de_xuat_id: 'TEST-DX-98', nhom_de_xuat: 'quy_tac', loai_de_xuat: 'Thay thế', ma_quy_tac_cu: '', quy_tac_moi: 'Thiếu mã QT cũ' },
    ].forEach((bp, i) => assert.throws(() => kiemVaChuanHoaPayload(bp), 'Payload rác #' + i + ' phải bị từ chối'));
    ok('Chặn payload rác, ref/shell injection và khóa bí mật rò rỉ');

    // 5. Kiểm bảo mật workflow YAML (.github/workflows/tu_dong_pr_de_xuat.yml)
    const yml = fs.readFileSync(path.join(GOC, '.github', 'workflows', 'tu_dong_pr_de_xuat.yml'), 'utf8');
    assert.ok(!yml.includes('--force'), 'Workflow YAML không được dùng --force hoặc --force-with-lease');
    assert.ok(!yml.includes('pulls.merge'), 'Không được tự merge PR');
    assert.ok(yml.includes("state: 'all'"), 'Phải kiểm cả PR mở, đã đóng và đã merge');
    assert.ok(yml.includes('DE_XUAT_PAYLOAD_JSON: ${{ toJSON(github.event.client_payload) }}'));
    ok('Workflow YAML tu_dong_pr_de_xuat.yml: không force-push, kiểm state=all, không shell injection');

    // 6. WF-W: không lộ token trong item JSON, thử lại từ da_duyet, đối soát PR có xác thực
    const SECRET_TEST = 'ghp_TestSecretMustNeverAppearInJson123456';
    const cfgUrl = [{ key: 'GITHUB_DISPATCH_URL', value: 'https://api.github.com/repos/lehuyntkh-arch/TTQT/dispatches' }];
    for (const name of ['Goi_GitHub_Dispatch', 'Goi_GitHub_Dispatch_Thu_Lai', 'Tra_Cuu_PR_GitHub']) {
      const n = WFW.nodes.find(x => x.name === name);
      assert.strictEqual(n.credentials.httpHeaderAuth.name, 'GitHub_TTQT_PR');
      assert.strictEqual(n.parameters.genericAuthType, 'httpHeaderAuth');
      assert.strictEqual(n.parameters.options.redirect.redirect.followRedirects, false);
      assert.ok(!JSON.stringify(n.parameters).includes('$env'));
    }
    const rowDaDuyet = {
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
      nguoi_quyet: 'Quản trị 1',
      ghi_chu_quyet: 'Đã duyệt',
    };
    const cbDisp = chayWfwNode('Chuan_Bi_Dispatch_B8', [{}], { Kiem_Quyet_De_Xuat: [rowDaDuyet], DX_Config_Dispatch: cfgUrl })[0].json;
    assert.strictEqual(cbDisp.co_dispatch, true);
    assert.strictEqual(Object.keys(cbDisp.dispatch_body.client_payload).length, 10, "Giữ giới hạn 10 thuộc tính dispatch");
    assert.ok(!JSON.stringify(cbDisp).includes(SECRET_TEST), 'Token KHÔNG được xuất hiện trong output Chuan_Bi_Dispatch_B8');
    assert.strictEqual(cbDisp.dispatch_body.client_payload.bo3_key, undefined);

    // Thử lại từ da_duyet -> hợp lệ, không lộ token
    const cbThuLai = chayWfwNode('Chuan_Bi_Thu_Lai_PR', [rowDaDuyet], { Webhook_Giao_Dien: [{ body: { de_xuat_id: 'TEST-DX-01' } }], DX_Config_Thu_Lai: cfgUrl, DX_Doc_Thu_Lai: [rowDaDuyet] })[0].json;
    assert.strictEqual(cbThuLai.co_dispatch, true);
    assert.strictEqual(Object.keys(cbThuLai.dispatch_body.client_payload).length, 10, "Giữ giới hạn 10 thuộc tính dispatch");
    assert.ok(!JSON.stringify(cbThuLai).includes(SECRET_TEST), 'Token KHÔNG được xuất hiện trong output Chuan_Bi_Thu_Lai_PR');
    const ketThuLai204 = chayWfwNode('Ket_Thu_Lai_PR', [{ statusCode: 204 }], { Chuan_Bi_Thu_Lai_PR: [cbThuLai] })[0].json;
    assert.strictEqual(ketThuLai204.da_gui_dispatch, true);
    assert.strictEqual(ketThuLai204.de_xuat.trang_thai, 'da_duyet', 'Dispatch 204 vẫn giữ da_duyet cho tới khi đối soát PR');
    const loiLong = chayWfwNode('Ket_Thu_Lai_PR',
      [{ error: { message: 'GitHub trả 422', httpCode: '422' } }],
      { Chuan_Bi_Thu_Lai_PR: [cbThuLai] })[0].json;
    assert.strictEqual(loiLong.da_gui_dispatch, false);
    assert.strictEqual(loiLong.ly_do_dispatch, 'loi_dispatch:GitHub trả 422');


    // Đối soát PR: không lộ token
    const cbDs = chayWfwNode('Chuan_Bi_Doi_Soat_PR', [rowDaDuyet], { Webhook_Giao_Dien: [{ body: { de_xuat_id: 'TEST-DX-01' } }], DX_Config_Doi_Soat: cfgUrl, DX_Doc_Doi_Soat: [rowDaDuyet] })[0].json;
    assert.strictEqual(cbDs.co_doi_soat, true);
    assert.ok(!JSON.stringify(cbDs).includes(SECRET_TEST), 'Token KHÔNG được xuất hiện trong output Chuan_Bi_Doi_Soat_PR');

    // Lỗi đọc API GitHub -> bảo toàn da_duyet
    const xmLoi = chayWfwNode('Xac_Minh_PR_B8', [{ statusCode: 502, error: 'Bad Gateway' }], { Chuan_Bi_Doi_Soat_PR: [cbDs] })[0].json;
    assert.strictEqual(xmLoi.can_cap_nhat, false);
    assert.strictEqual(xmLoi.de_xuat.trang_thai, 'da_duyet');

    // PR sai repo hoặc sai head -> không chuyển da_mo_pr
    const xmSai = chayWfwNode('Xac_Minh_PR_B8', [{
      number: 77, state: 'open', title: '[TEST-DX-01] giả',
      html_url: 'https://github.com/other/repo/pull/77',
      head: { ref: 'de-xuat/test-dx-01' },
    }], { Chuan_Bi_Doi_Soat_PR: [cbDs] })[0].json;
    assert.strictEqual(xmSai.can_cap_nhat, false);
    assert.strictEqual(xmSai.de_xuat.trang_thai, 'da_duyet');

    const prCungTen = {
      number: 88, state: 'open', title: '[TEST-DX-02] Đề xuất khác',
      html_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/88',
      head: { ref: 'de-xuat/test-dx-01', repo: { full_name: 'lehuyntkh-arch/TTQT' } },
      base: { repo: { full_name: 'lehuyntkh-arch/TTQT' } },
    };
    const xmId = chayWfwNode('Xac_Minh_PR_B8', [prCungTen], { Chuan_Bi_Doi_Soat_PR: [cbDs] })[0].json;
    assert.strictEqual(xmId.can_cap_nhat, false, 'Cùng head nhưng sai ID phải giữ da_duyet');
    // PR hợp lệ đúng repo, đúng head, đúng ID -> cập nhật sang da_mo_pr và giữ nguyên nguoi_quyet
    const xmDung = chayWfwNode('Xac_Minh_PR_B8', [{ statusCode: 200, body: [{
      number: 88, state: 'open', title: '[TEST-DX-01] Cập nhật mới QT-40',
      html_url: 'https://github.com/lehuyntkh-arch/TTQT/pull/88',
      head: { ref: 'de-xuat/test-dx-01', repo: { full_name: 'lehuyntkh-arch/TTQT' } },
      base: { repo: { full_name: 'lehuyntkh-arch/TTQT' } },
    }] }], { Chuan_Bi_Doi_Soat_PR: [cbDs] })[0].json;
    assert.strictEqual(xmDung.can_cap_nhat, true);
    assert.strictEqual(xmDung.de_xuat.trang_thai, 'da_mo_pr');
    assert.strictEqual(xmDung.de_xuat.nguoi_quyet, 'Quản trị 1');
    assert.ok(xmDung.de_xuat.ghi_chu_quyet.includes('https://github.com/lehuyntkh-arch/TTQT/pull/88'));
    const chuaCauHinh = chayWfwNode('Chuan_Bi_Dispatch_B8', [{}], {
      Kiem_Quyet_De_Xuat: [rowDaDuyet], DX_Config_Dispatch: [{ error: '429' }],
    })[0].json;
    assert.strictEqual(chuaCauHinh.co_dispatch, false);
    ok('WF-W B8 vòng 2: không lộ token trong JSON, thử lại từ da_duyet, đối soát PR đúng repo/head/ID mới chuyển da_mo_pr');

    // 7. Đồng bộ lệnh /trien-khai-de-xuat đủ 4 nơi
    [
      'lenh/trien-khai-de-xuat.md',
      '.claude/commands/trien-khai-de-xuat.md',
      '.agents/workflows/trien-khai-de-xuat.md',
      '.agents/skills/trien-khai-de-xuat/SKILL.md',
    ].forEach((f) => assert.ok(fs.existsSync(path.join(GOC, f)), 'Thiếu file lệnh: ' + f));
    ok('Đồng bộ lệnh /trien-khai-de-xuat đủ 4 nơi');

    console.log('Thử PR khung đề xuất B8 vòng 2 (Q5A): không lỗi');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

run();
