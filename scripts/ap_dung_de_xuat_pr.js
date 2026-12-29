#!/usr/bin/env node
// B8 (Q5A): Xác thực payload đã duyệt, áp dụng cập nhật quy tắc mục 1 (nhom_de_xuat=quy_tac)
// hoặc tạo biên bản khắc phục (nhom_de_xuat=loi_thuc_thi), sinh lại docs/quy_tac_goc.json,
// đồng bộ bundle hai node WF-Hoc + workflows/WF-Hoc_Tu_Dong.json + bản đồ node,
// và cung cấp bộ hàm xử lý git/PR an toàn (không force-push, bảo toàn commit Worker).
'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { kiemTra, sinhJson, MD_MAC_DINH, JSON_MAC_DINH } = require('./kiem_quy_tac');

const GOC = path.join(__dirname, '..');
const RE_ID = /^(?:DX|TEST-DX)-[A-Z0-9-]{2,40}$/;
const RE_QT = /^QT-\d{2,3}$/;
const RE_NT = /^NT-\d{2}$/;
const RE_BI_MAT = /(?:AIza[0-9A-Za-z_-]{20,}|ya29\.[0-9A-Za-z._-]+|sk-[0-9A-Za-z_-]{16,}|ghp_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,}|-----BEGIN [A-Z ]+PRIVATE KEY-----)/;
const RE_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const RE_URL = /https?:\/\/\S+/g;
const RE_DIEU_KHIEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function gon(s) {
  return String(s == null ? '' : s).replace(/\r\n/g, '\n').replace(/\s+/g, ' ').trim();
}

function lamSachText(s, maxLen) {
  const t = gon(s)
    .replace(RE_EMAIL, '[AN_EMAIL]')
    .replace(RE_URL, '[AN_LINK]')
    .replace(/\b\d{1,3}(?:[.,]\d{3}){2,}(?:[.,]\d+)?\b/g, '[SO_TIEN]')
    .replace(/\|/g, '·');
  return t.slice(0, maxLen || 600);
}

function kiemVaChuanHoaPayload(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Payload phải là JSON object hợp lệ.');
  }
  const chuoiTho = JSON.stringify(raw);
  if (RE_BI_MAT.test(chuoiTho)) {
    throw new Error('Payload chứa chuỗi giống khóa bí mật/token — từ chối đưa lên GitHub.');
  }
  if (RE_DIEU_KHIEN.test(chuoiTho)) {
    throw new Error('Payload chứa ký tự điều khiển không hợp lệ.');
  }

  const id = gon(raw.de_xuat_id).toUpperCase();
  if (!RE_ID.test(id)) {
    throw new Error('de_xuat_id không hợp lệ (chỉ nhận DX-... hoặc TEST-DX-..., chữ hoa/số/gạch ngang): ' + id.slice(0, 40));
  }

  const nhom = gon(raw.nhom_de_xuat).toLowerCase();
  if (nhom !== 'quy_tac' && nhom !== 'loi_thuc_thi') {
    throw new Error('nhom_de_xuat chỉ nhận quy_tac hoặc loi_thuc_thi.');
  }

  const loai = gon(raw.loai_de_xuat);
  if (!['Thay thế', 'Cập nhật mới', 'Khắc phục đúng quy tắc cũ'].includes(loai)) {
    throw new Error('loai_de_xuat không hợp lệ: ' + loai);
  }
  if (nhom === 'loi_thuc_thi' && loai !== 'Khắc phục đúng quy tắc cũ') {
    throw new Error('nhom_de_xuat=loi_thuc_thi bắt buộc đi kèm loai_de_xuat="Khắc phục đúng quy tắc cũ".');
  }

  const maCu = gon(raw.ma_quy_tac_cu).toUpperCase();
  if (maCu && !RE_QT.test(maCu) && !RE_NT.test(maCu)) {
    throw new Error('ma_quy_tac_cu không đúng định dạng QT-xx/NT-xx: ' + maCu);
  }
  if (loai === 'Thay thế' && !RE_QT.test(maCu)) {
    throw new Error('Đề xuất Thay thế phải chỉ rõ ma_quy_tac_cu dạng QT-xx.');
  }

  const chamNt = gon(raw.cham_nguyen_tac).toUpperCase();
  if (chamNt && !RE_NT.test(chamNt)) {
    throw new Error('cham_nguyen_tac không đúng định dạng NT-xx: ' + chamNt);
  }

  const quyTacMoi = lamSachText(raw.quy_tac_moi, 800);
  if (quyTacMoi.length < 10) {
    throw new Error('quy_tac_moi quá ngắn (< 10 ký tự) hoặc rỗng.');
  }

  const quyTacCu = lamSachText(raw.quy_tac_cu || 'Chưa có quy tắc', 600);
  const chuDe = lamSachText(raw.nhom_quy_tac || raw.chu_de || 'Quy tắc bổ sung', 100) || 'Quy tắc bổ sung';
  const nguoiQuyet = lamSachText(raw.nguoi_quyet || 'Quản trị', 80);
  const ngayRaw = gon(raw.ngay_duyet);
  const ngayDuyet = /^\d{2}\/\d{2}\/\d{4}$/.test(ngayRaw)
    ? ngayRaw
    : (function () {
      const d = new Date();
      return String(d.getUTCDate()).padStart(2, '0') + '/' +
        String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
    })();
  const tomTatBangChung = lamSachText(raw.tom_tat_bang_chung || 'Đối chiếu ẩn danh bộ 3 hoàn chỉnh', 500);
  const branch = 'de-xuat/' + id.toLowerCase();
  if (!/^de-xuat\/[a-z0-9-]+$/.test(branch)) {
    throw new Error('Tên nhánh sinh ra không an toàn: ' + branch);
  }

  return {
    de_xuat_id: id,
    nhom_de_xuat: nhom,
    loai_de_xuat: loai,
    ma_quy_tac_cu: maCu,
    quy_tac_cu: quyTacCu,
    quy_tac_moi: quyTacMoi,
    cham_nguyen_tac: chamNt,
    chu_de: chuDe,
    nguoi_quyet: nguoiQuyet,
    ngay_duyet: ngayDuyet,
    tom_tat_bang_chung: tomTatBangChung,
    branch,
  };
}

function capNhatMarkdownQuyTac(mdText, p) {
  const lines = mdText.replace(/\r\n/g, '\n').split('\n');
  let startIdx = -1;
  let endIdx = -1;
  let maxQt = 0;

  for (let i = 0; i < lines.length; i++) {
    if (/^\|\s*Mã\s*\|\s*Chủ đề\s*\|\s*Quy tắc hiện hành\s*\|\s*Ngày chốt\s*\|/.test(lines[i])) {
      startIdx = i + 2;
      continue;
    }
    if (startIdx >= 0 && endIdx < 0) {
      if (!lines[i].startsWith('|')) {
        endIdx = i;
        break;
      }
      const m = /^\|\s*QT-(\d+)\s*\|/.exec(lines[i]);
      if (m) maxQt = Math.max(maxQt, Number(m[1]));
    }
  }
  if (startIdx < 0) throw new Error('Không tìm thấy bảng Quy tắc nghiệp vụ ở mục 1 docs/thiet_ke_quy_trinh.md.');
  if (endIdx < 0) endIdx = lines.length;

  const dauId = '(' + p.de_xuat_id + ')';
  for (let i = startIdx; i < endIdx; i++) {
    if (lines[i].includes(dauId)) {
      const m = /^\|\s*(QT-\d+)\s*\|/.exec(lines[i]);
      return { mdMoi: lines.join('\n'), maApDung: m ? m[1] : p.ma_quy_tac_cu, daCoSan: true };
    }
  }

  if (p.loai_de_xuat === 'Thay thế') {
    let found = -1;
    for (let i = startIdx; i < endIdx; i++) {
      if (new RegExp('^\\|\\s*' + p.ma_quy_tac_cu + '\\s*\\|').test(lines[i])) {
        found = i;
        break;
      }
    }
    if (found < 0) throw new Error('Không tìm thấy mã ' + p.ma_quy_tac_cu + ' trong bảng mục 1.');
    const parts = lines[found].split('|').map((x) => x.trim());
    const chuDeCu = parts[2] || p.chu_de;
    const ngayCu = parts[4] || '';
    const noiDungMoi = p.quy_tac_moi + ' (thay quy tắc ngày ' + (ngayCu || 'trước') + ', ' + dauId + ')';
    const ngayMoi = ngayCu && !ngayCu.includes(p.ngay_duyet) ? (ngayCu + ', ' + p.ngay_duyet) : p.ngay_duyet;
    lines[found] = '| ' + p.ma_quy_tac_cu + ' | ' + chuDeCu + ' | ' + noiDungMoi + ' | ' + ngayMoi + ' |';
    return { mdMoi: lines.join('\n'), maApDung: p.ma_quy_tac_cu, daCoSan: false };
  }

  const maMoi = 'QT-' + String(maxQt + 1).padStart(2, '0');
  const dongMoi = '| ' + maMoi + ' | ' + p.chu_de + ' | ' + p.quy_tac_moi + ' ' + dauId + ' | ' + p.ngay_duyet + ' |';
  lines.splice(endIdx, 0, dongMoi);
  return { mdMoi: lines.join('\n'), maApDung: maMoi, daCoSan: false };
}

function dongBoWorkflowVaBanDo(repoRoot) {
  const root = repoRoot || GOC;
  const wfHocPath = path.join(root, 'workflows', 'WF-Hoc_Tu_Dong.json');
  const nodeFiles = [
    ['Gom_Sai_Lech', path.join(root, 'nodes', 'WF-Hoc', 'Gom_Sai_Lech.js')],
    ['Chuan_Hoa_De_Xuat', path.join(root, 'nodes', 'WF-Hoc', 'Chuan_Hoa_De_Xuat.js')],
  ];
  const daSua = [];
  if (fs.existsSync(wfHocPath)) {
    const wf = JSON.parse(fs.readFileSync(wfHocPath, 'utf8'));
    let thayDoi = false;
    for (const [ten, fPath] of nodeFiles) {
      if (!fs.existsSync(fPath)) continue;
      const n = (wf.nodes || []).find((x) => x.name === ten);
      const code = fs.readFileSync(fPath, 'utf8');
      if (n && n.parameters && n.parameters.jsCode !== code) {
        n.parameters.jsCode = code;
        thayDoi = true;
      }
    }
    if (thayDoi) {
      fs.writeFileSync(wfHocPath, JSON.stringify(wf, null, 2) + '\n', 'utf8');
      daSua.push('workflows/WF-Hoc_Tu_Dong.json');
    }
  }
  const banDoScript = path.join(root, 'scripts', 'ban_do.js');
  if (fs.existsSync(banDoScript)) {
    execFileSync(process.execPath, [banDoScript], { cwd: root, stdio: 'pipe' });
    ['docs/ban_do_node.md', 'docs/muc_luc_ham.md'].forEach((rel) => {
      if (fs.existsSync(path.join(root, rel))) daSua.push(rel);
    });
  }
  return daSua;
}

function taoNoiDungPr(p, maApDung) {
  const title = '[' + p.de_xuat_id + '] ' + p.loai_de_xuat + (maApDung ? ' ' + maApDung : ': ' + p.chu_de);
  const canhBaoNt = p.cham_nguyen_tac
    ? '\n> [!WARNING]\n> Đề xuất này chạm nguyên tắc bất biến **' + p.cham_nguyen_tac + '**. Cần rà soát kỹ trước khi triển khai và hợp nhất.\n'
    : '';
  const body = [
    '## PR khung từ đề xuất đã duyệt (`' + p.de_xuat_id + '`)',
    canhBaoNt,
    '| Quy tắc cũ | Quy tắc mới | Đề xuất |',
    '| --- | --- | --- |',
    '| ' + (p.ma_quy_tac_cu ? '`' + p.ma_quy_tac_cu + '` ' : '') + p.quy_tac_cu + ' | ' + p.quy_tac_moi + ' | **' + p.loai_de_xuat + '** (`' + p.nhom_de_xuat + '`) |',
    '',
    '- **Mã quy tắc áp dụng:** `' + (maApDung || p.ma_quy_tac_cu || 'không đổi quy tắc gốc') + '`',
    '- **Người duyệt:** ' + p.nguoi_quyet + ' (' + p.ngay_duyet + ')',
    '- **Tóm tắt bằng chứng (đã ẩn danh):** ' + p.tom_tat_bang_chung,
    '',
    '### Bước tiếp theo',
    'Chạy lệnh `/trien-khai-de-xuat ' + p.de_xuat_id + '` trên Codex hoặc Antigravity để viết code + ca thử hồi quy và đẩy tiếp vào chính nhánh `' + p.branch + '` này. PR khung **không tự merge** và **không tự publish workflow**.',
  ].join('\n');
  return { title, body };
}

function apDungDeXuat(rawPayload, opts) {
  const o = opts || {};
  const dryRun = Boolean(o.dryRun);
  const root = o.repoRoot || GOC;
  const mdPath = o.mdPath || (o.repoRoot ? path.join(root, 'docs', 'thiet_ke_quy_trinh.md') : MD_MAC_DINH);
  const jsonPath = o.jsonPath || (o.repoRoot ? path.join(root, 'docs', 'quy_tac_goc.json') : JSON_MAC_DINH);
  const loiDir = o.loiDir || path.join(root, 'docs', 'de_xuat_loi');

  const p = kiemVaChuanHoaPayload(rawPayload);
  const filesChanged = [];
  let maApDung = p.ma_quy_tac_cu;
  let daCoSan = false;

  if (p.nhom_de_xuat === 'quy_tac') {
    const mdCu = fs.readFileSync(mdPath, 'utf8');
    const kqMd = capNhatMarkdownQuyTac(mdCu, p);
    maApDung = kqMd.maApDung;
    daCoSan = kqMd.daCoSan;

    filesChanged.push(path.relative(root, mdPath), path.relative(root, jsonPath));
    if (!dryRun) {
      fs.writeFileSync(mdPath, kqMd.mdMoi, 'utf8');
      if (root === GOC && mdPath === MD_MAC_DINH && jsonPath === JSON_MAC_DINH) {
        sinhJson(mdPath, jsonPath);
        const check = kiemTra(mdPath, jsonPath);
        if (!check.dat) throw new Error('Kiểm đồng bộ quy tắc gốc thất bại: ' + check.loi.join('; '));
        filesChanged.push('nodes/WF-Hoc/Gom_Sai_Lech.js', 'nodes/WF-Hoc/Chuan_Hoa_De_Xuat.js');
        const extraSynced = dongBoWorkflowVaBanDo(root);
        extraSynced.forEach((f) => { if (!filesChanged.includes(f)) filesChanged.push(f); });
      } else if (o.repoRoot && fs.existsSync(path.join(root, 'scripts', 'kiem_quy_tac.js'))) {
        // Chạy chính scripts/kiem_quy_tac.js của repoRoot (dành cho test trên bản sao git repo thật)
        execFileSync(process.execPath, [path.join(root, 'scripts', 'kiem_quy_tac.js'), '--sinh'], { cwd: root, stdio: 'pipe' });
        execFileSync(process.execPath, [path.join(root, 'scripts', 'kiem_quy_tac.js')], { cwd: root, stdio: 'pipe' });
        ['nodes/WF-Hoc/Gom_Sai_Lech.js', 'nodes/WF-Hoc/Chuan_Hoa_De_Xuat.js'].forEach((rel) => {
          if (fs.existsSync(path.join(root, rel))) filesChanged.push(rel);
        });
        const extraSynced = dongBoWorkflowVaBanDo(root);
        extraSynced.forEach((f) => { if (!filesChanged.includes(f)) filesChanged.push(f); });
      } else {
        sinhJson(mdPath, jsonPath);
        const check = kiemTra(mdPath, jsonPath);
        if (!check.dat) throw new Error('Kiểm đồng bộ quy tắc gốc thất bại: ' + check.loi.join('; '));
      }
    }
  } else {
    // loi_thuc_thi: GIỮ NGUYÊN 100% quy tắc nghiệp vụ ở mục 1 & docs/quy_tac_goc.json
    const fileLoi = path.join(loiDir, p.de_xuat_id + '.md');
    const noiDungLoi = [
      '# Đề xuất khắc phục lỗi thực thi: ' + p.de_xuat_id,
      '',
      '- **Nhóm:** `loi_thuc_thi` (giữ nguyên quy tắc nghiệp vụ hiện hành)',
      '- **Quy tắc liên quan:** `' + (p.ma_quy_tac_cu || 'chưa gắn mã') + '`',
      '- **Yêu cầu khắc phục:** ' + p.quy_tac_moi,
      '- **Người duyệt:** ' + p.nguoi_quyet + ' (' + p.ngay_duyet + ')',
      '- **Tóm tắt bằng chứng (ẩn danh):** ' + p.tom_tat_bang_chung,
      '',
      'Triển khai bằng lệnh `/trien-khai-de-xuat ' + p.de_xuat_id + '`.',
      '',
    ].join('\n');
    if (!dryRun) {
      fs.mkdirSync(loiDir, { recursive: true });
      fs.writeFileSync(fileLoi, noiDungLoi, 'utf8');
    }
    filesChanged.push(path.relative(root, fileLoi));
  }

  const pr = taoNoiDungPr(p, maApDung);
  return {
    ok: true,
    dry_run: dryRun,
    da_co_san: daCoSan,
    de_xuat_id: p.de_xuat_id,
    nhom_de_xuat: p.nhom_de_xuat,
    ma_ap_dung: maApDung,
    branch: p.branch,
    label: 'duyet-quy-tac',
    title: pr.title,
    body: pr.body,
    files_changed: filesChanged,
  };
}

// Chuẩn bị/đẩy nhánh an toàn: KHÔNG force-push, bảo toàn commit Worker, xử lý PR mở/đã đóng/đã merge
// và nhánh đã tồn tại do lỗi nửa chừng sau push.
function xuLyNhanhVaPr({ repoRoot, rawPayload, existingPrs }) {
  const p = kiemVaChuanHoaPayload(rawPayload);
  const branch = p.branch;
  const git = (args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' }).trim();
  const prs = Array.isArray(existingPrs) ? existingPrs : [];

  // 1. Kiểm PR cùng head/ID (kể cả đã đóng / đã merge)
  const prMo = prs.find((x) => x.state === 'open');
  if (prMo) {
    return {
      hanh_dong: 'giu_pr_mo',
      branch,
      de_xuat_id: p.de_xuat_id,
      pr_number: prMo.number,
      pr_url: prMo.html_url || '',
      da_push: false,
      tao_pr_moi: false,
    };
  }
  const prDaDong = prs.find((x) => x.state === 'closed' || Boolean(x.merged_at));
  if (prDaDong) {
    return {
      hanh_dong: prDaDong.merged_at ? 'pr_da_merge' : 'pr_da_dong',
      branch,
      de_xuat_id: p.de_xuat_id,
      pr_number: prDaDong.number,
      pr_url: prDaDong.html_url || '',
      da_push: false,
      tao_pr_moi: false,
    };
  }

  // 2. Kiểm tra nhánh đã có trên origin chưa (trường hợp retry sau lỗi nửa chừng sau push hoặc có commit Worker)
  const lsRemote = git(['ls-remote', '--heads', 'origin', branch]);
  if (lsRemote) {
    git(['fetch', 'origin', branch]);
    const shaCu = git(['rev-parse', 'origin/' + branch]);
    const logMsg = git(['log', '-n', '20', '--format=%s', 'origin/' + branch]);
    const thuocDeXuat = logMsg.toUpperCase().includes(p.de_xuat_id);
    if (!thuocDeXuat) {
      throw new Error('nhanh_xung_dot_khong_thuoc_de_xuat: Nhánh ' + branch + ' đã tồn tại nhưng không thuộc đề xuất ' + p.de_xuat_id);
    }
    const prMeta = taoNoiDungPr(p, p.ma_quy_tac_cu);
    return {
      hanh_dong: 'tao_pr_tu_nhanh_co_san',
      branch,
      de_xuat_id: p.de_xuat_id,
      sha: shaCu,
      title: prMeta.title,
      body: prMeta.body,
      label: 'duyet-quy-tac',
      da_push: false, // Giữ nguyên nhánh & commit Worker, không force-push
      tao_pr_moi: true,
    };
  }

  // 3. Nhánh chưa tồn tại -> tạo nhánh mới, áp dụng, stage đúng files_changed, commit và push thường (không force)
  git(['checkout', '-b', branch]);
  const kq = apDungDeXuat(rawPayload, { repoRoot, dryRun: false });
  const existingFiles = kq.files_changed.filter((rel) => fs.existsSync(path.join(repoRoot, rel)));
  if (!existingFiles.length) throw new Error('Không có file thay đổi hợp lệ để stage.');
  git(['add', '--'].concat(existingFiles));
  const status = git(['status', '--porcelain']);
  if (status) {
    git(['commit', '-m', 'Đề xuất ' + p.de_xuat_id + ': cập nhật khung quy tắc đã duyệt (Q5A)']);
  }
  if (!rawPayload._bo_qua_kiem_repo) {
    ['scripts/kiem_quy_tac.js', 'test/kiem_cau_truc.js', 'test/kiem_cu_phap.js'].forEach((s) => {
      if (fs.existsSync(path.join(repoRoot, s))) {
        execFileSync(process.execPath, [path.join(repoRoot, s)], { cwd: repoRoot, stdio: 'pipe' });
      }
    });
  }
  git(['push', '-u', 'origin', branch]);
  const shaMoi = git(['rev-parse', 'HEAD']);
  return {
    hanh_dong: 'tao_nhanh_va_pr_moi',
    branch,
    de_xuat_id: p.de_xuat_id,
    ma_ap_dung: kq.ma_ap_dung,
    sha: shaMoi,
    title: kq.title,
    body: kq.body,
    label: 'duyet-quy-tac',
    files_changed: existingFiles,
    da_push: true,
    tao_pr_moi: true,
  };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const idxFile = args.indexOf('--payload');
  const idxOutBody = args.indexOf('--out-body');
  const idxOutFiles = args.indexOf('--out-files');
  let rawStr = '';
  if (idxFile >= 0 && args[idxFile + 1]) {
    rawStr = fs.readFileSync(path.resolve(args[idxFile + 1]), 'utf8');
  } else if (process.env.DE_XUAT_PAYLOAD_JSON) {
    rawStr = process.env.DE_XUAT_PAYLOAD_JSON;
  } else {
    console.error('Thiếu payload (--payload <file> hoặc biến môi trường DE_XUAT_PAYLOAD_JSON).');
    process.exit(1);
  }
  let parsed;
  try {
    parsed = JSON.parse(rawStr);
  } catch (e) {
    console.error('DE_XUAT_PAYLOAD_JSON không phải JSON hợp lệ.');
    process.exit(1);
  }
  const kq = apDungDeXuat(parsed, { dryRun });
  if (idxOutBody >= 0 && args[idxOutBody + 1]) {
    fs.writeFileSync(path.resolve(args[idxOutBody + 1]), kq.body, 'utf8');
  }
  if (idxOutFiles >= 0 && args[idxOutFiles + 1]) {
    fs.writeFileSync(path.resolve(args[idxOutFiles + 1]), JSON.stringify(kq.files_changed), 'utf8');
  }
  if (process.env.GITHUB_OUTPUT) {
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'branch=' + kq.branch + '\n');
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'de_xuat_id=' + kq.de_xuat_id + '\n');
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'label=' + kq.label + '\n');
    fs.appendFileSync(process.env.GITHUB_OUTPUT, 'title=' + kq.title.replace(/\r?\n/g, ' ') + '\n');
  }
  console.log(JSON.stringify(kq, null, 2));
}

module.exports = { kiemVaChuanHoaPayload, capNhatMarkdownQuyTac, dongBoWorkflowVaBanDo, taoNoiDungPr, apDungDeXuat, xuLyNhanhVaPr };
