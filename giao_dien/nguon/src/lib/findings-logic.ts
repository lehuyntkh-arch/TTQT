import { danhMucTep } from './api';
import type { Finding, HoSoChiTiet, NhapLieu, QuyetDinh, RawRow } from './schemas';
import { fmtVnd, parseVndDigits, trimStr, vietHoaDau } from './utils';

export type NhomKey = 'so' | 'hs' | 'chu';

export interface PhepTinhRow {
  label: string;
  value: number;
}

export interface MoTaKetQua {
  c: string;
  p?: PhepTinhRow[];
  nguyen?: boolean;
}

export interface LoaiRule {
  re: RegExp;
  nh: NhomKey;
  ten: string;
  moTaFn?: (msg: string) => MoTaKetQua | null;
  rutGonFn?: (msg: string) => string;
}

export interface FindingGroup {
  g: string;
  ids: string[];
  dong: Finding[];
  ruleDef: LoaiRule;
  ten: string;
  nh: NhomKey;
  rule: string;
  muc: string;
  khoa: string;
  moiSinh?: boolean;
}

export interface LuaChonItem {
  v: string;
  ten: string;
  mo: string;
}

export const NHOM: readonly [NhomKey, string][] = [
  ['so', 'Về số tiền'],
  ['hs', 'Về hồ sơ, văn bản'],
  ['chu', 'Về nội dung báo cáo'],
];

const numFromMatch = (m: RegExpMatchArray, i: number): number => parseVndDigits(m[i] ?? '0');

function baPhan(quyet: string, tacDong: string) {
  return (lyDo: string) => ({
    c: `Cần quyết gì? ${quyet}\nLý do: ${lyDo}\nNếu chấp nhận: ${tacDong}`,
  });
}

export const LOAI: readonly LoaiRule[] = [
  {
    re: /\|R05\|von-theo-nam/,
    nh: 'so',
    ten: 'Hai mẫu của chủ đầu tư lệch số đã giải ngân',
    moTaFn: (m) => {
      const k = m.match(/\(([\d.]+) đồng\)[\s\S]*?\(([\d.]+) đồng\)/);
      if (!k) return null;
      return {
        c: 'Tổng thanh toán từng hợp đồng khác số vốn đã giải ngân. Hệ thống không tự sửa, chỉ cảnh báo.',
        p: [
          { label: 'Theo Mẫu 07', value: numFromMatch(k, 1) },
          { label: 'Theo Mẫu 03', value: -numFromMatch(k, 2) },
          { label: 'Lệch', value: numFromMatch(k, 1) - numFromMatch(k, 2) },
        ],
      };
    },
  },
  {
    re: /\|R05\|/,
    nh: 'so',
    ten: 'Thanh toán vượt giá trị thẩm tra',
    moTaFn: (m) => {
      const k = m.match(/"(.+?)": đã thanh toán ([\d.]+) lớn hơn giá trị thẩm tra ([\d.]+)/);
      if (!k) return null;
      return {
        c: `Khoản "${k[1]}" đã trả nhiều hơn giá trị được thẩm tra.`,
        p: [
          { label: 'Đã thanh toán', value: numFromMatch(k, 2) },
          { label: 'Giá trị thẩm tra', value: -numFromMatch(k, 3) },
          { label: 'Trả thừa', value: numFromMatch(k, 2) - numFromMatch(k, 3) },
        ],
      };
    },
  },
  {
    re: /\|R04\|/,
    nh: 'so',
    ten: 'Phí thẩm tra, phê duyệt quyết toán tính lại',
    moTaFn: (m) => {
      const a = m.match(/đề nghị ([\d.]+) đồng/);
      const b = m.match(/nghìn đồng = ([\d.]+) đồng/);
      const t = m.match(/tỷ lệ ([\d.,]+%)/);
      if (!a || !b) return null;
      return {
        c: `Tính theo Điều 20 Nghị định 193/2026${t ? `, tỷ lệ ${t[1].replace('.', ',')}` : ''}. Bản nháp đang dùng số tính lại.`,
        p: [
          { label: 'Số tính lại', value: numFromMatch(b, 1) },
          { label: 'Chủ đầu tư đề nghị', value: -numFromMatch(a, 1) },
          { label: 'Tăng', value: numFromMatch(b, 1) - numFromMatch(a, 1) },
        ],
      };
    },
  },
  {
    re: /\|R12\|/,
    nh: 'so',
    ten: 'Tách gói gộp xây dựng và thiết bị',
    moTaFn: (m) => {
      const a = m.match(/phần còn lại của ([\d.]+) đồng/);
      const b = m.match(/phần thiết bị ([\d.]+) đồng/);
      if (!a || !b) return null;
      return {
        c: 'Một hợp đồng gồm cả xây dựng và thiết bị, chủ đầu tư ghi hết vào xây dựng. Hợp đồng có ghi riêng phần thiết bị.',
        p: [
          { label: 'Cả gói, chủ đầu tư đề nghị', value: numFromMatch(a, 1) },
          { label: 'Phần thiết bị theo hợp đồng', value: -numFromMatch(b, 1) },
          { label: 'Còn lại là xây dựng', value: numFromMatch(a, 1) - numFromMatch(b, 1) },
        ],
      };
    },
  },
  {
    re: /\|R01\|/,
    nh: 'so',
    ten: 'Đề nghị và thẩm tra khác nhau',
    moTaFn: (m) => {
      const k = m.match(/"(.+?)": chủ đầu tư đề nghị ([\d.]+), thẩm tra ([\d.]+)/);
      if (!k) return null;
      const deNghi = numFromMatch(k, 2);
      const thamTra = numFromMatch(k, 3);
      return {
        c: `Khoản "${k[1]}". Chấp nhận thì báo cáo nêu chênh lệch này.`,
        p: [
          { label: 'Thẩm tra', value: thamTra },
          { label: 'Chủ đầu tư đề nghị', value: -deNghi },
          { label: thamTra < deNghi ? 'Giảm' : 'Tăng', value: thamTra - deNghi },
        ],
      };
    },
  },
  { re: /\|R02\|/, nh: 'so', ten: 'Vượt dự toán hoặc tổng mức đầu tư',
    moTaFn: baPhan('Có nêu khoản vượt mức đã duyệt?', 'Báo cáo nêu khoản vượt và số chênh lệch.') },
  { re: /\|R03\|/, nh: 'so', ten: 'Nhóm chi phí vượt dự toán',
    moTaFn: baPhan('Có nêu nhóm chi phí vượt dự toán?', 'Báo cáo ghi nhận phần vượt của nhóm.') },
  { re: /\|R06\|/, nh: 'so', ten: 'Khác giá trúng thầu',
    moTaFn: baPhan('Có yêu cầu giải trình chênh lệch với giá trúng thầu?', 'Báo cáo nêu khoản chênh và kiến nghị giải trình.') },
  { re: /\|R_CHK\|/, nh: 'so', ten: 'Tổng không khớp các dòng chi tiết',
    moTaFn: baPhan('Có nêu sai lệch khi kiểm tra tổng?', 'Báo cáo ghi nhận vấn đề để đối chiếu, số liệu không tự điều chỉnh.') },
  { re: /\|R13\|/, nh: 'so', ten: 'Lệch khối lượng nghiệm thu',
    moTaFn: baPhan('Có yêu cầu đối chiếu lại khối lượng nghiệm thu?', 'Báo cáo nêu nội dung cần kiểm tra với hợp đồng và biên bản.') },
  { re: /\|R14\|/, nh: 'so', ten: 'Dự toán Mẫu 04 khác quyết định',
    moTaFn: baPhan('Có kiến nghị lập lại Mẫu 04?', 'Phụ lục ghi kiến nghị lập lại theo quyết định dự toán.') },
  { re: /\|R16\|/, nh: 'so', ten: 'Khác báo cáo kiểm toán',
    moTaFn: baPhan('Có nêu vấn đề trong báo cáo kiểm toán?', 'Báo cáo thẩm tra ghi nhận vấn đề để làm rõ.') },
  {
    re: /\|R11\|/,
    nh: 'chu',
    ten: 'Lập hồ sơ quyết toán quá hạn',
    moTaFn: (m) => {
      const k = m.match(/([\d.]+) tháng, quá hạn (\d+) tháng/);
      if (!k) return null;
      return {
        c: 'Tính từ ngày hoàn thành đến ngày nộp, theo Điều 21 Nghị định 193/2026.',
        p: [
          { label: 'Thực tế (tháng)', value: Number(k[1]) },
          { label: 'Thời hạn (tháng)', value: -Number(k[2]) },
          { label: 'Quá hạn (tháng)', value: Math.round((Number(k[1]) - Number(k[2])) * 10) / 10 },
        ],
      };
    },
  },
  {
    re: /\|R15\|/,
    nh: 'chu',
    ten: 'Chọn nghị định dẫn trong báo cáo',
    moTaFn: () => ({
      c: 'Câu về thanh toán qua Kho bạc Nhà nước ở mục III.2.3 cần dẫn một nghị định.',
    }),
  },
  { re: /\|R09\|thieu-mau-/, nh: 'hs', ten: 'Thiếu mẫu quyết toán',
    moTaFn: baPhan('Có kiến nghị bổ sung mẫu?', 'Báo cáo nêu mẫu còn thiếu.') },
  { re: /\|R09\|thieu-nguon-von/, nh: 'hs', ten: 'Thiếu nguồn vốn',
    moTaFn: baPhan('Có yêu cầu bổ sung nguồn vốn?', 'Báo cáo nêu thiếu nguồn vốn, không tự điền số.') },
  { re: /\|R09\|thieu-von-theo-nam/, nh: 'hs', ten: 'Thiếu vốn theo năm',
    moTaFn: baPhan('Có yêu cầu bổ sung số vốn từng năm?', 'Báo cáo nêu thiếu số liệu theo năm.') },
  { re: /\|R09\|vat-tu-ton-dong/, nh: 'hs', ten: 'Vật tư, thiết bị tồn đọng',
    moTaFn: baPhan('Có nêu giá trị tồn đọng?', 'Báo cáo ghi nhận vật tư và thiết bị còn lại.') },
  { re: /\|R09\|chon-nhieu-bang-chi-phi/, nh: 'hs', ten: 'Đã chọn nhiều bảng chi phí',
    moTaFn: baPhan('Cần giữ bảng nào?', 'Ghi nhận cảnh báo. Vẫn phải chọn một bảng chi phí chính để xuất.') },
  { re: /\|R09\|thieu-(?!ho-so)/, nh: 'hs', ten: 'Thiếu thông tin dự án',
    moTaFn: baPhan('Có nêu thông tin cần bổ sung?', 'Báo cáo nêu thông tin còn thiếu để chủ đầu tư bổ sung.') },
  {
    re: /mau-06/,
    nh: 'chu',
    ten: 'Chưa đọc được Mẫu 06',
    moTaFn: () => ({
      c: 'Hồ sơ có Mẫu 06 (vật tư, thiết bị tồn đọng) nhưng chưa đọc được giá trị. Xem bản giấy rồi ghi số vào báo cáo.',
    }),
  },
  {
    re: /phan-bo/,
    nh: 'chu',
    ten: 'Mẫu 07 ghi tên đơn vị vào cột công việc',
    moTaFn: (m) => {
      const k = m.match(/tên đơn vị \((.+?)\)/);
      const h = m.match(/thanh toán: (.+?) \(/);
      if (!k || !h) return null;
      return {
        c: `Dòng của ${k[1]} ghi nhầm cột. Tạm ghép với khoản "${h ? h[1] : ''}".`,
      };
    },
  },
  {
    re: /goi-ngoai-khlcnt/,
    nh: 'hs',
    ten: 'Gói thầu không có trong kế hoạch lựa chọn nhà thầu',
    moTaFn: () => ({
      c: 'Có hợp đồng, có chi phí, nhưng không thấy tên gói trong kế hoạch đã duyệt.',
    }),
    rutGonFn: (m) => m.replace(/ \(theo Mẫu số 02\/QTDA\)/, ''),
  },
  {
    re: /thieu-ho-so-khlcnt/,
    nh: 'hs',
    ten: 'Thiếu file kế hoạch lựa chọn nhà thầu',
    moTaFn: () => ({
      c: 'Các văn bản khác có nhắc tới, nhưng bộ hồ sơ không có file.',
    }),
    rutGonFn: (m) => (m.match(/^\S+ ngày \S+/) ?? [m])[0],
  },
  {
    re: /thieu-ho-so-nhom-2/,
    nh: 'hs',
    ten: 'Thiếu quyết định chủ trương đầu tư',
    moTaFn: () => ({
      c: 'Hồ sơ chỉ nhắc tới văn bản này, chưa có file.',
    }),
  },
  { re: /thieu-ho-so/, nh: 'hs', ten: 'Thiếu nhóm hồ sơ' },
  { re: /thieu-/, nh: 'hs', ten: 'Thiếu thông tin hoặc mẫu biểu' },
  {
    re: /danh-muc/,
    nh: 'hs',
    ten: 'Một văn bản, hai số hiệu',
    moTaFn: (m) => {
      const k = m.match(/^(\S+) \(.*? và (\S+)/);
      if (!k) return null;
      return {
        c: `Mẫu 02 ghi ${k[1]}, văn bản khác lại dẫn ${k[2]}. Cùng loại, cùng ngày.`,
      };
    },
  },
];

export const STATUS_LABEL: Record<string, string> = {
  cn: 'Chấp nhận',
  bq: 'Bỏ qua',
  yk: 'Ý kiến riêng',
  '193': 'Nghị định 193',
};

export function sachMsg(m: string): string {
  const noiDung = m.replace(/^(Danh mục văn bản|Hồ sơ đầu vào|Phân bổ giá trúng thầu\/thanh toán):\s*/, '');
  if (/^DAN CHIEU MAU THUAN/.test(noiDung)) {
    return noiDung.replace(/^DAN CHIEU MAU THUAN:\s*/, '').replace(/Mau 02/g, 'Mẫu 02')
      .replace(/dan chieu trong/g, 'dẫn chiếu trong').replace(/\) va /g, ') và ')
      .replace('cung loai, cung ngay', 'cùng loại, cùng ngày')
      .replace(/nhung khac so.*/, 'nhưng khác số. Kiểm tra và sửa số hiệu ghi sai.');
  }
  if (/^Mau 07: dong/.test(noiDung)) {
    return noiDung.replace('Mau 07: dong', 'Mẫu 07: dòng').replace('ghi ten don vi', 'ghi tên đơn vị')
      .replace('vao cot noi dung cong viec', 'vào cột nội dung công việc')
      .replace('tam ghep voi dong chi phi con lai duy nhat chua co so thanh toan', 'tạm ghép với khoản duy nhất chưa có số thanh toán')
      .replace('tam ghep theo nha thau goi', 'tạm ghép theo nhà thầu gói')
      .replace('chua ghep duoc voi dong chi phi', 'chưa ghép được với khoản chi phí')
      .replace('da giai ngan', 'đã giải ngân').replace('CDT can ghi lai noi dung', 'Chủ đầu tư cần ghi lại nội dung.');
  }
  return noiDung
    .replace(/^THIEU HO SO NHOM 2: QD\/NQ phe duyet \(dieu chinh\) chu truong dau tu hoac bao cao nghien cuu tien kha thi/, 'Thiếu quyết định hoặc nghị quyết về chủ trương đầu tư hoặc báo cáo nghiên cứu tiền khả thi')
    .replace('chi co dan chieu', 'chỉ có dẫn chiếu')
    .replace(/^THIEU FILE KHLCNT:\s*/, '')
    .replace(/^VAN BAN KHAC DU AN: (.*?) ghi dia danh (.*?) \(.*/, 'Văn bản $1 ghi địa danh $2 khác với dự án. Đề nghị nộp đúng văn bản.')
    .replace(/^DON VI NGHIN DONG: (.*?) ghi gia goi thau.*/, '$1 ghi giá gói thầu theo nghìn đồng. Kiểm tra số đã quy đổi sang đồng.')
    .replace(/^NGAY HOAN THANH KHONG DUNG DUOC: (.*?) ghi ngay nghiem thu (\S+).*/, 'Cần kiểm tra ngày nghiệm thu $2 trong $1 trước khi dùng làm ngày hoàn thành.')
    .replace(/^Goi (.*?): goi gom .*chua doc duoc co cau gia hop dong.*/, 'Gói $1 gồm xây dựng và thiết bị. Chưa đọc được giá từng phần trong hợp đồng.')
    .replace(/Thong_Tin_Du_An chua co khoa mau_qtda_co.*/gi, 'Chưa xác định được bộ mẫu quyết toán. Hãy đọc lại hồ sơ để kiểm tra các mẫu bắt buộc.')
    .replace(/GOI KHONG CO TRONG KHLCNT/g, 'Gói thầu không có trong kế hoạch lựa chọn nhà thầu')
    .replace(/\s*\(tab (Nguon_Von|Von_Theo_Nam|Thong_Tin_Du_An)\)/gi, '')
    .replace(/Raw_Chi_Phi_CDT/g, 'bảng chi phí của chủ đầu tư')
    .replace(/Thong_Tin_Du_An/g, 'thông tin dự án')
    .replace(/Nguon_Von/gi, 'nguồn vốn').replace(/Von_Theo_Nam/gi, 'vốn theo năm')
    .replace(/Nghiem_Thu/g, 'biên bản nghiệm thu').replace(/Khoi_Luong/g, 'bảng khối lượng')
    .replace(/chi_ref_id/g, 'nguồn chi phí').replace(/mau_qtda_co/g, 'bộ mẫu quyết toán')
    .replace(/WF-X/g, 'bước dọn hồ sơ').replace(/WF-0/g, 'bước đọc hồ sơ')
    .replace(/WF-B/g, 'bước đối chiếu').replace(/WF-C/g, 'bước lập báo cáo')
    .replace(/y_kien_cv/g, 'ý kiến chuyên viên')
    .replace(/ten_du_an/g, 'tên dự án').replace(/chu_dau_tu/g, 'chủ đầu tư')
    .replace(/nhom_du_an/g, 'nhóm dự án').replace(/qd_phe_duyet_du_an/g, 'quyết định phê duyệt dự án')
    .replace(/dia_diem/g, 'địa điểm').replace(/thoi_gian_thuc_hien/g, 'thời gian thực hiện');
}

export function goc1(f: Finding): string {
  const y = trimStr(f.y_kien_cv);
  const s = trimStr(f.status);
  if (y) return 'yk';
  if (s === 'Chấp nhận') return 'cn';
  if (s === 'Bỏ qua') return 'bq';
  return '';
}

function timLoai(f: Finding): LoaiRule {
  const hit = LOAI.find((t) => t.re.test(f.finding_id));
  if (hit) return hit;
  return {
    re: /./,
    nh: /^R(0[1-6]|1[2346]|_CHK)$/.test(f.rule_id) ? 'so' : 'chu',
    ten: sachMsg(trimStr(f.message)).split(/[:.(]/)[0]?.slice(0, 70) || f.rule_id || 'Phát hiện',
  };
}

export function gonDong(f: Finding): Finding {
  return {
    finding_id: f.finding_id,
    rule_id: f.rule_id,
    severity: f.severity,
    message: f.message,
    can_quyet: f.can_quyet,
    amount_vnd: f.amount_vnd,
    evidence_refs: f.evidence_refs,
    package_id: f.package_id,
    status: f.status ?? '',
    y_kien_cv: f.y_kien_cv ?? '',
    ai_ra_soat: f.ai_ra_soat ?? '',
    ai_noi_dung_bc: f.ai_noi_dung_bc ?? '',
    ai_da_ra: f.ai_da_ra ?? '',
  };
}

export function groupFindings(
  fs: Finding[],
  baseFindings: Finding[],
  tach: Record<string, number>
): FindingGroup[] {
  const out: FindingGroup[] = [];
  const byKey = new Map<string, FindingGroup>();
  const baseMap = new Map<string, Finding>();
  baseFindings.forEach((f) => baseMap.set(f.finding_id, f));

  const le: Record<string, boolean> = {};
  fs.forEach((f) => {
    const rule = timLoai(f);
    const bf = baseMap.get(f.finding_id);
    if (bf && goc1(bf)) le[rule.ten] = true;
  });

  fs.forEach((f) => {
    const id = f.finding_id;
    const rule = timLoai(f);
    const khoa = id.split('|').slice(2).join('|');
    const nguon = f.rule_id === 'R09' && khoa.startsWith('bang-chi-phi|');
    const goi = f.package_id && f.package_id !== 'CHUNG' ? f.package_id
      : f.message.match(/^Gói .+?\(hợp đồng [^)]*\)/)?.[0] || id;
    const chung = nguon ? 'R09|bang-chi-phi' :
      f.rule_id === 'R12'
        ? `R12|${trimStr(goi)}`
        : rule.rutGonFn && !tach[rule.ten] && !le[rule.ten]
          ? `==${rule.ten}`
          : id;
    const cur = byKey.get(chung);
    if (cur) {
      cur.dong.push(f);
      cur.ids.push(id);
      return;
    }
    const created: FindingGroup = {
      g: chung,
      ids: [id],
      dong: [f],
      ruleDef: rule,
      ten: nguon ? 'Chọn bảng chi phí chính' : rule.ten,
      nh: nguon ? 'so' : rule.nh,
      rule: f.rule_id,
      muc: f.severity,
      khoa,
    };
    byKey.set(chung, created);
    out.push(created);
  });

  return NHOM.flatMap(([key]) => out.filter((x) => x.nh === key));
}

export const laNguon = (x: FindingGroup): boolean => x.g === 'R09|bang-chi-phi';

export function dongLienQuan(x: FindingGroup, rows: RawRow[]): RawRow[] {
  if (x.nh !== 'so' || x.rule === 'R12' || x.ids.length !== 1) return [];
  const match = rows.filter((r) => x.khoa === `${r.code || ''}-${String(r.name).slice(0, 30)}`);
  if (match.length === 1) return match;
  const source = match.filter((r) => r.ref_id && r.ref_id === x.dong[0]?.evidence_refs);
  return source.length === 1 ? source : [];
}

// Một nhiệm vụ trên màn hình, vẫn lưu riêng từng khóa cũ trong Findings.
export function quyetNguon(x: FindingGroup, id: string, name: string): QuyetDinh[] {
  return x.dong.map((f) =>
    taoQuyetDinh(
      { ...x, g: f.finding_id, ids: [f.finding_id], dong: [f] },
      f.finding_id === id ? 'cn' : 'bq',
      name,
      []
    )
  );
}

export function docNguon(
  x: FindingGroup,
  h: HoSoChiTiet,
  drafts: Record<string, QuyetDinh>
): QuyetDinh | null {
  const rows = x.ids.map((id) => drafts[id] ?? h.findings.find((f) => f.finding_id === id));
  const pos = rows.findIndex((q) => q?.status === 'Chấp nhận');
  if (pos < 0 || rows.some((q, i) => i !== pos && q?.status !== 'Bỏ qua')) return null;
  const id = x.ids[pos];
  const ref = id.split('|').pop() ?? '';
  if (!h.raw.some((r) => r.ref_id === ref)) return null;
  return { ...quyetNguon(x, id, '')[pos], ...drafts[id], v: id, cu: !x.ids.some((i) => drafts[i]) };
}

export function moTaNhom(x: FindingGroup): MoTaKetQua {
  if (laNguon(x)) return { c: 'Chọn duy nhất một bảng để tính. Các bảng còn lại dùng để đối chiếu.' };
  const s = sachMsg(trimStr(x.dong[0]?.message ?? ''));
  return x.ruleDef.moTaFn?.(s) ?? { c: s, nguyen: true };
}

export function phuNhom(x: FindingGroup): string {
  if (x.dong.length > 1 && x.rule !== 'R12') return `${x.dong.length} mục`;
  if (x.rule === 'R12') return `${x.ids.length} khoản mục, quyết một lần`;
  const moTa = moTaNhom(x).c;
  const desc = moTa.split('\nLý do: ')[1]?.split('\n')[0] ?? moTa;
  const hit = desc.match(/"(.+?)"/);
  return hit?.[1] ?? desc;
}

export function macDinhNhap(x: FindingGroup, rawRows: RawRow[]): NhapLieu {
  const r = dongLienQuan(x, rawRows)[0];
  return {
    dong: r ? String(r.row_number) : '',
    loai: x.rule === 'R05' ? 'paid_amount_vnd' : 'verified_settlement_vnd',
    so: '',
    y: '',
  };
}

export function gocQuyet(
  x: FindingGroup,
  hoSo: HoSoChiTiet,
  rawRows: RawRow[]
): QuyetDinh | null {
  if (laNguon(x)) return docNguon(x, hoSo, {});
  const list = x.ids
    .map((id) => hoSo.findings.find((f) => f.finding_id === id))
    .filter((f): f is Finding => Boolean(f));
  if (list.length !== x.ids.length) return null;
  const v = goc1(list[0]);
  const y = trimStr(list[0].y_kien_cv);
  if (!v || list.some((f) => goc1(f) !== v || trimStr(f.y_kien_cv) !== y)) return null;
  return {
    g: x.g,
    v: v === 'yk' && x.rule === 'R15' && /193/.test(y) ? '193' : v,
    ids: x.ids,
    status: trimStr(list[0].status) || 'Ý kiến riêng',
    y,
    cu: true,
    nhap: v === 'yk' ? { ...macDinhNhap(x, rawRows), y } : null,
    dong: x.dong.map(gonDong),
  };
}

const LOAI_TEP: Record<string, string> = {
  CP: 'Chi phí', CHI_PHI: 'Chi phí', CHI_PHI_GOI: 'Chi phí gói thầu',
  PL: 'Pháp lý', PHAP_LY: 'Pháp lý', HOP_DONG: 'Hợp đồng', KIEM_TOAN: 'Kiểm toán',
};

export function soSanhNguon(x: FindingGroup, h: HoSoChiTiet) {
  const tep = danhMucTep(h);
  return x.dong.map(f => {
    const ref = f.finding_id.split('|').pop() ?? '';
    const doc = tep.find(d => d.ref_id === ref);
    const ten = [doc?.file_name, doc?.doc_no].filter(Boolean).join(' · ') || ref || 'Chưa rõ nguồn';
    const nhom = doc?.doc_group || ref.split('-')[0];
    const loai = LOAI_TEP[nhom] ?? LOAI_TEP[ref.split('-')[0]] ?? 'Tài liệu khác';
    const rows = h.raw.filter(r => r.ref_id === ref);
    const tong = rows.filter(r => r.code === 'TONG' || /^t[ổo]ng/i.test(trimStr(r.name)));
    const goc = tong.length ? tong : rows.filter(r => !trimStr(r.parent_code));
    const so = goc.map(r => Number(String(r.cdt_settlement_vnd ?? '').replace(/,/g, '').trim() || NaN));
    const hopLe = so.filter(Number.isFinite);
    const tien = hopLe.length
      ? (tong.length ? Math.max(...hopLe) : hopLe.reduce((a, b) => a + b, 0))
      : null;
    return { id: f.finding_id, ten, loai, dong: rows.length, tien };
  });
}

export function luaChonCua(x: FindingGroup, h?: HoSoChiTiet | null): LuaChonItem[] {
  const q = x.dong[0]?.can_quyet ?? '';
  const a =
    (q.match(
      /▼ Chấp nhận:?\s*([\s\S]*?)(?=\s*(?:Bỏ qua:|Không đồng ý:|Ý kiến khác:|Số đã thanh toán khác:|Dùng Nghị định|Quyết định đọc sai|$))/
    ) ?? [])[1] ?? '';
  const b =
    (q.match(/Bỏ qua:\s*([\s\S]*?)(?=\s*(?:Ý kiến khác:|Số khác:|$))/) ?? [])[1] ?? '';
  const clean = (t: string): string =>
    vietHoaDau(sachMsg(t).replace(/\s*\((?:chuyển theo|sẽ điền tay trên file xuất)\)/g, '').trim());

  if (x.rule === 'R15') {
    return [
      { v: 'cn', ten: 'Nghị định 254/2025', mo: 'Giữ như mẫu báo cáo của Phòng.' },
      { v: '193', ten: 'Nghị định 193/2026', mo: 'Đổi câu dẫn trong báo cáo.' },
    ];
  }
  if (laNguon(x)) {
    const ds = h ? soSanhNguon(x, h) : [];
    return x.dong.map((f, i) => ({
      v: f.finding_id,
      ten: ds[i]?.ten || f.finding_id.split('|').pop() || 'Nguồn chưa xác định',
      mo: '',
    }));
  }
  return [
    {
      v: 'cn',
      ten: 'Chấp nhận',
      mo: x.rule === 'R04' ? 'Dùng số tính lại.' : clean(a) || 'Đưa vào báo cáo.',
    },
    {
      v: 'bq',
      ten: 'Bỏ qua',
      mo:
        x.rule === 'R04'
          ? 'Không nêu trong báo cáo, số vẫn là số tính lại.'
          : clean(b) || 'Không nêu trong báo cáo.',
    },
    ...(x.dong.length > 1 || x.rule === 'R12'
      ? []
      : [
          {
            v: 'yk',
            ten: 'Ghi số hoặc ý kiến khác',
            mo: 'Theo hồ sơ giấy bạn đã xem. Đây là kết luận cuối cùng.',
          },
        ]),
  ];
}

export function taoQuyetYKien(t: NhapLieu, rawRows: RawRow[]): Pick<QuyetDinh, 'status' | 'y' | 'noi_dung' | 'so' | 'nhap'> {
  const row = rawRows.find((z) => z.row_number === Number(t.dong));
  const rawDigits = t.so === '' || t.so === null || t.so === undefined
    ? null
    : parseVndDigits(String(t.so).replace(/\D/g, ''));
  const numVal = rawDigits !== null && !Number.isNaN(rawDigits) ? rawDigits : null;
  const label = t.loai === 'paid_amount_vnd' ? 'Đã thanh toán' : 'Giá trị thẩm tra';
  const hasNum = numVal !== null && row !== undefined;
  const cau = hasNum ? `${label} khoản mục "${row.name}" là ${fmtVnd(numVal)} đồng.` : '';
  const yText = trimStr(t.y);
  return {
    status: 'Ý kiến riêng',
    y: `${cau} ${yText}`.trim(),
    noi_dung: yText || cau,
    so: hasNum && row ? { row_number: row.row_number, truong: t.loai, gia_tri: numVal } : null,
    nhap: t,
  };
}

export function taoQuyetDinh(
  x: FindingGroup,
  v: string,
  userHoTen: string,
  rawRows: RawRow[],
  nhap?: NhapLieu | null
): QuyetDinh {
  const base = {
    g: x.g,
    v,
    ids: x.ids,
    dong: x.dong.map(gonDong),
    ai: userHoTen,
    luc: Date.now(),
  };
  if (v === 'cn') return { ...base, status: 'Chấp nhận', y: '' };
  if (v === 'bq') return { ...base, status: 'Bỏ qua', y: '' };
  if (v === '193') return { ...base, status: 'Ý kiến riêng', y: '193' };
  const t = nhap ?? macDinhNhap(x, rawRows);
  return { ...base, ...taoQuyetYKien(t, dongLienQuan(x, rawRows)) };
}

export function lamMoiQuyet(x: FindingGroup): QuyetDinh {
  return {
    g: x.g,
    v: 'moi',
    ids: x.ids,
    status: 'Mới',
    y: '',
    dong: x.dong.map(gonDong),
  };
}

export function tenTrangThaiQuyet(x: FindingGroup | undefined, q: QuyetDinh): string {
  if (x && laNguon(x)) return `Dùng ${q.v.split('|').pop() ?? ''}`;
  if (x && x.rule === 'R15' && q.v === 'cn') return 'Nghị định 254';
  return STATUS_LABEL[q.v] ?? q.status;
}

export function traiQuyet(
  serverQuyet: Record<string, QuyetDinh>,
  ds: FindingGroup[] | null
): Record<string, QuyetDinh> {
  const out: Record<string, QuyetDinh> = {};
  const gSet = new Set(ds ? ds.map((x) => x.g) : []);
  Object.values(serverQuyet).forEach((z) => {
    if (gSet.has(z.g) || z.ids.length === 1 || !ds || !z.ids.every((i) => gSet.has(i))) {
      out[z.g] = z;
    } else {
      z.ids.forEach((i) => {
        out[i] = { ...z, g: i, ids: [i] };
      });
    }
  });
  return out;
}
