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
  { re: /\|R02\|/, nh: 'so', ten: 'Vượt dự toán hoặc tổng mức đầu tư' },
  { re: /\|R03\|/, nh: 'so', ten: 'Nhóm chi phí vượt dự toán' },
  { re: /\|R06\|/, nh: 'so', ten: 'Khác giá trúng thầu' },
  { re: /\|R_CHK\|/, nh: 'so', ten: 'Tổng không khớp các dòng chi tiết' },
  { re: /\|R13\|/, nh: 'so', ten: 'Lệch khối lượng nghiệm thu' },
  { re: /\|R14\|/, nh: 'so', ten: 'Dự toán Mẫu 04 khác quyết định' },
  { re: /\|R16\|/, nh: 'so', ten: 'Khác báo cáo kiểm toán' },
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
      const k = m.match(/ten don vi \((.+?)\)/);
      const h = m.match(/thanh toan: (.+?) \(/);
      if (!k) return null;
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
      const k = m.match(/^(\S+) \(.*? va (\S+)/);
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
  return m.replace(
    /^(Danh mục văn bản|Hồ sơ đầu vào|Phân bổ giá trúng thầu\/thanh toán): (?:([A-ZĐ0-9 ]{8,}): )?/,
    ''
  );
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
    ten: trimStr(f.message).split(/[:.(]/)[0]?.slice(0, 70) || f.rule_id || 'Phát hiện',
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
  const desc = moTaNhom(x).c;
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

export function luaChonCua(x: FindingGroup): LuaChonItem[] {
  const q = x.dong[0]?.can_quyet ?? '';
  const a =
    (q.match(
      /▼ Chấp nhận:?\s*([\s\S]*?)(?=\s*(?:Bỏ qua:|Không đồng ý:|Ý kiến khác:|Số đã thanh toán khác:|Dùng Nghị định|Quyết định đọc sai|$))/
    ) ?? [])[1] ?? '';
  const b =
    (q.match(/Bỏ qua:\s*([\s\S]*?)(?=\s*(?:Ý kiến khác:|Số khác:|$))/) ?? [])[1] ?? '';
  const clean = (t: string): string =>
    vietHoaDau(t.replace(/\s*\((?:chuyển theo|sẽ điền tay trên file xuất)\)/g, '').trim());

  if (x.rule === 'R15') {
    return [
      { v: 'cn', ten: 'Nghị định 254/2025', mo: 'Giữ như mẫu báo cáo của Phòng.' },
      { v: '193', ten: 'Nghị định 193/2026', mo: 'Đổi câu dẫn trong báo cáo.' },
    ];
  }
  if (laNguon(x)) {
    return x.dong.map((f) => ({
      v: f.finding_id,
      ten: f.finding_id.split('|').pop() || 'Nguồn chưa xác định',
      mo: sachMsg(f.message),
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
