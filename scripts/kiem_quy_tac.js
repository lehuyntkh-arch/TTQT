// Sinh và kiểm đồng bộ 1-1 giữa mục 1 docs/thiet_ke_quy_trinh.md và docs/quy_tac_goc.json (Hợp đồng 3, kế hoạch tu_hoc_tu_dong B1).
// Chạy kiểm tra: node scripts/kiem_quy_tac.js [--md <file>] [--json <file>]
// Chạy sinh lại:  node scripts/kiem_quy_tac.js --sinh [--md <file>] [--json <file>]
const fs = require('fs');
const path = require('path');
const { GOC } = require('./chung');

const MD_MAC_DINH = path.join(GOC, 'docs', 'thiet_ke_quy_trinh.md');
const JSON_MAC_DINH = path.join(GOC, 'docs', 'quy_tac_goc.json');

function lamSach(s) {
  return String(s == null ? '' : s)
    .replace(/\\([_*[\]|])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function tachMuc1(md) {
  const m1 = /^## 1\.[^\n]*\n/m.exec(md);
  if (!m1) return '';
  const sau = md.slice(m1.index + m1[0].length);
  const m2 = /^## 2\./m.exec(sau);
  return m2 ? sau.slice(0, m2.index) : sau;
}

function tachCotBang(dong) {
  const s = dong.trim().replace(/^\|/, '').replace(/\|$/, '');
  const o = [];
  let cur = '';
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '\\' && s[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (s[i] === '|') {
      o.push(cur.trim());
      cur = '';
    } else {
      cur += s[i];
    }
  }
  o.push(cur.trim());
  return o;
}

function ngayLonNhat(vanBan) {
  let max = '';
  const re = /\b(\d{2})\/(\d{2})\/(\d{4})\b/g;
  let m;
  while ((m = re.exec(vanBan))) {
    const iso = m[3] + '-' + m[2] + '-' + m[1];
    if (iso > max) max = iso;
  }
  return max;
}

function phanTichMd(md) {
  const muc1 = tachMuc1(md);
  const loi = [];
  if (!muc1) {
    return { du_lieu: null, loi: ['MD: không tìm thấy mục "## 1."'] };
  }

  const dong = muc1.split(/\r?\n/);
  const nt = [];
  const qt = [];
  const thayNT = new Set();
  const thayQT = new Set();

  // 1) Nguyên tắc bất biến: các dòng gạch đầu dòng "- **[NT-XX] ...**"
  for (let i = 0; i < dong.length; i++) {
    const l = dong[i].trim();
    if (!l.startsWith('- ')) continue;
    const m = /^-\s+\*\*\[(NT-\d{2})\]\s+(.+?)\*\*\s*(.*)$/.exec(l);
    if (!m) {
      loi.push('MD dòng mục 1 #' + (i + 1) + ': nguyên tắc bắt buộc thiếu mã [NT-XX] đúng định dạng');
      continue;
    }
    const ma = m[1];
    if (thayNT.has(ma)) loi.push('MD mã lặp: ' + ma);
    thayNT.add(ma);
    const tenGoc = lamSach(m[2]);
    const ten = tenGoc.replace(/[.:]+$/, '').trim();
    const sauDau = lamSach(m[3]);
    const noiDung = sauDau ? (tenGoc + ' ' + sauDau).trim() : tenGoc;
    if (!ten || !noiDung) loi.push('MD ' + ma + ': thiếu tên hoặc nội dung');
    nt.push({ ma, ten, noi_dung: noiDung });
  }

  for (let n = 1; n <= 7; n++) {
    const ma = 'NT-0' + n;
    if (!thayNT.has(ma)) loi.push('MD thiếu nguyên tắc bắt buộc: ' + ma);
  }

  // 2) Bảng quy tắc nghiệp vụ: | Mã | Chủ đề | Quy tắc hiện hành | Ngày chốt |
  const dongBang = dong.filter(function (x) { return /^\|.*\|\s*$/.test(x.trim()); });
  if (dongBang.length < 3) {
    loi.push('MD: không tìm thấy bảng quy tắc nghiệp vụ ở mục 1');
  } else {
    const header = tachCotBang(dongBang[0]).map(lamSach);
    const idxMa = header.indexOf('Mã');
    const idxChuDe = header.indexOf('Chủ đề');
    const idxNoiDung = header.indexOf('Quy tắc hiện hành');
    const idxNgay = header.indexOf('Ngày chốt');
    if (idxMa < 0 || idxChuDe < 0 || idxNoiDung < 0 || idxNgay < 0) {
      loi.push('MD: bảng mục 1 phải đủ 4 cột "Mã | Chủ đề | Quy tắc hiện hành | Ngày chốt"');
    } else {
      for (let r = 2; r < dongBang.length; r++) {
        const o = tachCotBang(dongBang[r]);
        const ma = lamSach(o[idxMa]);
        const chu_de = lamSach(o[idxChuDe]);
        const noi_dung = lamSach(o[idxNoiDung]);
        const ngay_chot = lamSach(o[idxNgay]);
        if (!/^QT-\d{2,}$/.test(ma)) {
          loi.push('MD dòng bảng #' + (r - 1) + ': mã "' + ma + '" không đúng dạng QT-XX');
          continue;
        }
        if (thayQT.has(ma)) loi.push('MD mã lặp: ' + ma);
        thayQT.add(ma);
        if (!chu_de || !noi_dung || !ngay_chot) {
          loi.push('MD ' + ma + ': thiếu chủ đề, nội dung hoặc ngày chốt');
        }
        qt.push({ ma, chu_de, noi_dung, ngay_chot });
      }
    }
  }

  const phien_ban = ngayLonNhat(muc1) || '2026-12-29';
  return {
    du_lieu: {
      phien_ban,
      nguyen_tac_bat_bien: nt,
      quy_tac_nghiep_vu: qt,
    },
    loi,
  };
}

function soDanhSach(nhom, dsMd, dsJson, truong, loi) {
  if (!Array.isArray(dsJson)) {
    loi.push('JSON: thiếu mảng ' + nhom);
    return;
  }
  const mapMd = new Map();
  dsMd.forEach(function (x) { if (!mapMd.has(x.ma)) mapMd.set(x.ma, x); });
  const mapJson = new Map();
  dsJson.forEach(function (x, i) {
    if (!x || typeof x !== 'object' || !x.ma) {
      loi.push('JSON ' + nhom + '[' + i + ']: thiếu trường ma');
      return;
    }
    if (mapJson.has(x.ma)) loi.push('JSON mã lặp: ' + x.ma);
    else mapJson.set(x.ma, x);
  });

  mapMd.forEach(function (mdItem, ma) {
    const jItem = mapJson.get(ma);
    if (!jItem) {
      loi.push('Thiếu trong JSON: ' + ma);
      return;
    }
    truong.forEach(function (k) {
      if (String(mdItem[k] || '') !== String(jItem[k] || '')) {
        loi.push('Lệch trường "' + k + '" ở ' + ma);
      }
    });
  });

  mapJson.forEach(function (_jItem, ma) {
    if (!mapMd.has(ma)) loi.push('Thừa trong JSON (không có ở MD): ' + ma);
  });

  if (dsMd.length === dsJson.length && mapMd.size === mapJson.size) {
    for (let i = 0; i < dsMd.length; i++) {
      if (dsMd[i].ma !== dsJson[i].ma) {
        loi.push('Lệch thứ tự ở ' + nhom + '[' + i + ']: MD=' + dsMd[i].ma + ', JSON=' + dsJson[i].ma);
        break;
      }
    }
  }
}

const NODE_BUNDLE_QT = [
  path.join(GOC, 'nodes', 'WF-Hoc', 'Gom_Sai_Lech.js'),
  path.join(GOC, 'nodes', 'WF-Hoc', 'Chuan_Hoa_De_Xuat.js'),
];

function taoBundleRuntime(duLieu) {
  return {
    phien_ban: duLieu.phien_ban,
    nguyen_tac_bat_bien: (duLieu.nguyen_tac_bat_bien || []).map(function (x) {
      return { ma: x.ma, ten: x.ten, tom_tat: String(x.noi_dung || '').slice(0, 220) };
    }),
    quy_tac_nghiep_vu: (duLieu.quy_tac_nghiep_vu || []).map(function (x) {
      return { ma: x.ma, chu_de: x.chu_de, tom_tat: String(x.noi_dung || '').slice(0, 220) };
    }),
  };
}

function dongBoBundleNode(duLieu) {
  const bundleStr = JSON.stringify(taoBundleRuntime(duLieu));
  const khoi = '// <quy_tac_goc_bundle>\nconst QUY_TAC_GOC_BUNDLE = ' + bundleStr + ';\n// </quy_tac_goc_bundle>';
  const re = /\/\/ <quy_tac_goc_bundle>[\s\S]*?\/\/ <\/quy_tac_goc_bundle>/;
  NODE_BUNDLE_QT.forEach(function (f) {
    if (!fs.existsSync(f)) return;
    const nd = fs.readFileSync(f, 'utf8');
    if (!re.test(nd)) return;
    fs.writeFileSync(f, nd.replace(re, khoi), 'utf8');
  });
}

function kiemBundleNode(duLieu, loi) {
  const kyVong = JSON.stringify(taoBundleRuntime(duLieu));
  const re = /\/\/ <quy_tac_goc_bundle>\nconst QUY_TAC_GOC_BUNDLE = ([\s\S]*?);\n\/\/ <\/quy_tac_goc_bundle>/;
  NODE_BUNDLE_QT.forEach(function (f) {
    if (!fs.existsSync(f)) return;
    const nd = fs.readFileSync(f, 'utf8');
    const m = nd.match(re);
    if (!m) {
      loi.push('Thiếu khối quy_tac_goc_bundle trong ' + path.relative(GOC, f));
      return;
    }
    if (m[1].trim() !== kyVong) {
      loi.push('Lệch quy_tac_goc_bundle trong ' + path.relative(GOC, f) + ' (chạy: node scripts/kiem_quy_tac.js --sinh)');
    }
  });
}

function kiemTra(mdPath, jsonPath) {
  const pMd = mdPath || MD_MAC_DINH;
  const pJson = jsonPath || JSON_MAC_DINH;
  const loi = [];
  if (!fs.existsSync(pMd)) return { dat: false, loi: ['Không thấy file MD: ' + pMd], du_lieu: null };
  const kqMd = phanTichMd(fs.readFileSync(pMd, 'utf8'));
  loi.push.apply(loi, kqMd.loi);
  if (!kqMd.du_lieu) return { dat: false, loi, du_lieu: null };

  if (!fs.existsSync(pJson)) {
    loi.push('Không thấy file JSON: ' + pJson + ' (chạy: node scripts/kiem_quy_tac.js --sinh)');
    return { dat: false, loi, du_lieu: kqMd.du_lieu };
  }
  let j;
  try {
    j = JSON.parse(fs.readFileSync(pJson, 'utf8'));
  } catch (e) {
    loi.push('JSON lỗi cú pháp: ' + e.message);
    return { dat: false, loi, du_lieu: kqMd.du_lieu };
  }

  if (String(j.phien_ban || '') !== String(kqMd.du_lieu.phien_ban || '')) {
    loi.push('Lệch phien_ban: MD=' + kqMd.du_lieu.phien_ban + ', JSON=' + (j.phien_ban || '(trống)'));
  }
  soDanhSach('nguyen_tac_bat_bien', kqMd.du_lieu.nguyen_tac_bat_bien, j.nguyen_tac_bat_bien, ['ten', 'noi_dung'], loi);
  soDanhSach('quy_tac_nghiep_vu', kqMd.du_lieu.quy_tac_nghiep_vu, j.quy_tac_nghiep_vu, ['chu_de', 'noi_dung', 'ngay_chot'], loi);
  if (pMd === MD_MAC_DINH && pJson === JSON_MAC_DINH) {
    kiemBundleNode(kqMd.du_lieu, loi);
  }

  return { dat: loi.length === 0, loi, du_lieu: kqMd.du_lieu };
}

function sinhJson(mdPath, jsonPath) {
  const pMd = mdPath || MD_MAC_DINH;
  const pJson = jsonPath || JSON_MAC_DINH;
  const kqMd = phanTichMd(fs.readFileSync(pMd, 'utf8'));
  if (kqMd.loi.length) {
    throw new Error('Không thể sinh JSON vì MD có lỗi:\n- ' + kqMd.loi.join('\n- '));
  }
  const chuoi = JSON.stringify(kqMd.du_lieu, null, 2) + '\n';
  fs.writeFileSync(pJson, chuoi, 'utf8');
  if (pMd === MD_MAC_DINH && pJson === JSON_MAC_DINH) {
    dongBoBundleNode(kqMd.du_lieu);
  }
  return { du_lieu: kqMd.du_lieu, chuoi };
}

function docThamSo(argv) {
  const r = { sinh: false, md: MD_MAC_DINH, json: JSON_MAC_DINH };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--sinh') r.sinh = true;
    else if (argv[i] === '--md' && argv[i + 1]) r.md = path.resolve(argv[++i]);
    else if (argv[i] === '--json' && argv[i + 1]) r.json = path.resolve(argv[++i]);
    else throw new Error('Tham số không hợp lệ: ' + argv[i]);
  }
  return r;
}

if (require.main === module) {
  try {
    const ts = docThamSo(process.argv.slice(2));
    if (ts.sinh) {
      const kq = sinhJson(ts.md, ts.json);
      console.log(
        'Đã sinh ' + path.relative(GOC, ts.json) + ': ' +
        kq.du_lieu.nguyen_tac_bat_bien.length + ' NT, ' +
        kq.du_lieu.quy_tac_nghiep_vu.length + ' QT (phien_ban ' + kq.du_lieu.phien_ban + ')'
      );
    } else {
      const kq = kiemTra(ts.md, ts.json);
      kq.loi.forEach(function (x) { console.log('LỖI ' + x); });
      const ntLen = kq.du_lieu ? kq.du_lieu.nguyen_tac_bat_bien.length : 0;
      const qtLen = kq.du_lieu ? kq.du_lieu.quy_tac_nghiep_vu.length : 0;
      console.log(
        'Kiểm quy tắc gốc (' + ntLen + ' NT, ' + qtLen + ' QT): ' +
        (kq.dat ? 'khớp 1-1' : kq.loi.length + ' lỗi')
      );
      process.exit(kq.dat ? 0 : 1);
    }
  } catch (e) {
    console.error('LỖI ' + e.message);
    process.exit(1);
  }
}

module.exports = {
  MD_MAC_DINH,
  JSON_MAC_DINH,
  lamSach,
  phanTichMd,
  kiemTra,
  sinhJson,
};
