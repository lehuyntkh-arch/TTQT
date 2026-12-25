import { useEffect, useRef, useState, type FormEvent, type InputHTMLAttributes, type Ref } from 'react';
import { ShieldCheck, KeyRound, LogIn, Eye, EyeOff } from 'lucide-react';
import { apiPost } from '@/lib/api';
import {
  CaiDatFormSchema,
  DangNhapFormSchema,
  KichHoatFormSchema,
  ToiRespSchema,
} from '@/lib/schemas';
import { useAuthBrand } from '@/context/AuthBrandContext';

interface PasswordFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  inputRef?: Ref<HTMLInputElement>;
}

export function PasswordField({ label, inputRef, ...props }: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const action = visible ? 'Ẩn' : 'Hiện';
  const Icon = visible ? EyeOff : Eye;
  const id = `mk-${props.name}`;

  return (
    <div className="o">
      <label htmlFor={id}>{label}</label>
      <div className="relative">
        <input {...props} ref={inputRef} id={id} type={visible ? 'text' : 'password'}
          style={{ paddingRight: '3rem' }} />
        <button type="button" aria-controls={id} aria-label={`${action} ${label.toLowerCase().split(',')[0]}`}
          title={`${action} mật khẩu`}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-lg text-ink-muted hover:text-ink"
          onClick={() => setVisible(v => !v)}>
          <Icon aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}

export type AuthMode = 'dang_nhap' | 'kich_hoat' | 'cai_dat';

interface AuthScreenProps {
  initialMode: AuthMode;
  initialMessage?: string;
  onSuccess: () => void;
}

export function AuthScreen({ initialMode, initialMessage = '', onSuccess }: AuthScreenProps) {
  const { thuongHieu, setToi } = useAuthBrand();
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [error, setError] = useState(initialMessage);
  const [submitting, setSubmitting] = useState(false);

  const [ma, setMa] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [ten, setTen] = useState('');
  const [maMoi, setMaMoi] = useState('');
  const [matKhau, setMatKhau] = useState('');
  const [lai, setLai] = useState('');

  const firstInputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setError(initialMessage);
  }, [initialMessage]);

  useEffect(() => {
    document.title = 'Thẩm tra quyết toán';
    if (window.innerWidth >= 900) {
      firstInputRef.current?.focus();
    }
  }, [mode]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setMatKhau('');
    setLai('');
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (mode === 'dang_nhap') {
      const parsed = DangNhapFormSchema.safeParse({ ten, mat_khau: matKhau });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await apiPost('dang-nhap', parsed.data, ToiRespSchema);
        setToi(res.nguoi);
        onSuccess();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
        setMatKhau('');
        passwordInputRef.current?.focus();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'kich_hoat') {
      const parsed = KichHoatFormSchema.safeParse({
        ten,
        ma_moi: maMoi,
        mat_khau: matKhau,
        lai,
      });
      if (!parsed.success) {
        setError(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ.');
        return;
      }
      setSubmitting(true);
      try {
        const res = await apiPost(
          'kich-hoat',
          { ten: parsed.data.ten, ma_moi: parsed.data.ma_moi, mat_khau: parsed.data.mat_khau },
          ToiRespSchema
        );
        setToi(res.nguoi);
        onSuccess();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Kích hoạt thất bại.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const parsed = CaiDatFormSchema.safeParse({
      ma,
      ho_ten: hoTen,
      ten,
      mat_khau: matKhau,
      lai,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Thông tin chưa hợp lệ.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost(
        'cai-dat',
        {
          ma: parsed.data.ma,
          ho_ten: parsed.data.ho_ten,
          ten: parsed.data.ten,
          mat_khau: parsed.data.mat_khau,
        },
        ToiRespSchema
      );
      setToi(res.nguoi);
      onSuccess();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setError(message.startsWith('Mã cài đặt chưa đúng')
        ? 'Mã cài đặt chưa đúng. Hãy nhờ người cài đặt kiểm tra lại mã trên máy chủ.'
        : message || 'Cài đặt lần đầu thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const titles: Record<AuthMode, { h2: string; sub: string; btn: string }> = {
    dang_nhap: {
      h2: 'Đăng nhập',
      sub: 'Sử dụng tài khoản cá nhân để thẩm tra và lưu dấu quyết định.',
      btn: 'Đăng nhập',
    },
    kich_hoat: {
      h2: 'Đặt mật khẩu của bạn',
      sub: 'Mã mời do quản trị gửi, dùng một lần trong 72 giờ.',
      btn: 'Đặt mật khẩu và vào',
    },
    cai_dat: {
      h2: 'Tạo tài khoản quản trị',
      sub: 'Chỉ thực hiện lần đầu. Dùng mã do bộ cài hiển thị trên máy chủ khi cài đặt xong. Nếu chưa có mã, hãy liên hệ người cài đặt hệ thống.',
      btn: 'Tạo và vào',
    },
  };

  const info = titles[mode];
  const donVi = [thuongHieu.ten_so, thuongHieu.ten_phong].filter(Boolean).join(' · ');

  return (
    <div id="vao">
      <div className="grid content-center gap-4 overflow-hidden px-[max(24px,6vw)] py-8 text-white">
        <div className="flex flex-wrap items-center gap-3">
          <span className="dauhieu">TTQT</span>
          {donVi ? (
            <span className="rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium text-white/95">
              {donVi}
            </span>
          ) : null}
        </div>
        <h1 className="max-w-[12em] text-balance text-[clamp(28px,4.2vw,48px)] font-bold leading-[1.08] tracking-tight">
          Quyết từng phát hiện, thấy ngay phụ lục đổi ở đâu
        </h1>
        <p className="max-w-[34em] text-base text-[#d5e8ec]">
          Hệ thống thẩm tra quyết toán vốn đầu tư theo NĐ 193/2026 &amp; TT 73/2026. Mỗi quyết định
          đều ghi nhận người thực hiện và thời gian.
        </p>

        <div className="giay-mau" aria-hidden="true">
          <b className="t">Bảng tổng hợp kết quả thẩm tra chi tiết</b>
          <table>
            <tbody>
              <tr>
                <td>Chi phí xây dựng</td>
                <td className="d">
                  <del>4.858.717.000</del>4.720.661.000
                </td>
              </tr>
              <tr>
                <td>Chi phí thiết bị</td>
                <td className="d">
                  <del>0</del>138.056.000
                </td>
              </tr>
              <tr>
                <td>Chi phí quản lý dự án</td>
                <td>153.304.000</td>
              </tr>
            </tbody>
          </table>
          <div className="dauson">
            <b>Chấp nhận</b>
            Chuyên viên thẩm tra
          </div>
        </div>
      </div>

      <form
        id="fvao"
        onSubmit={(e) => {
          void handleSubmit(e);
        }}
        className="grid content-center gap-4 bg-surface px-[max(24px,5vw)] py-8 text-ink"
      >
        <div className="w-full max-w-[440px]">
          <div className="mb-1 flex items-center gap-2 text-brand">
            {mode === 'dang_nhap' ? (
              <LogIn className="h-5 w-5" />
            ) : mode === 'kich_hoat' ? (
              <KeyRound className="h-5 w-5" />
            ) : (
              <ShieldCheck className="h-5 w-5" />
            )}
            <h2 className="text-2xl font-bold">{info.h2}</h2>
          </div>
          {info.sub ? <p className="mo">{info.sub}</p> : null}
        </div>

        <div className="grid w-full max-w-[440px] gap-3.5">
          {mode === 'cai_dat' ? (
            <>
              <label className="o">
                Mã cài đặt
                <input
                  ref={firstInputRef}
                  name="ma"
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  value={ma}
                  onChange={(e) => setMa(e.target.value)}
                  required
                />
              </label>
              <label className="o">
                Họ tên
                <input
                  name="ho_ten"
                  autoComplete="name"
                  maxLength={60}
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                  required
                />
              </label>
            </>
          ) : null}

          <label className="o">
            {mode === 'cai_dat' ? 'Tên đăng nhập, chữ thường không dấu' : 'Tên đăng nhập'}
            <input
              ref={mode === 'cai_dat' ? undefined : firstInputRef}
              name="ten"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={31}
              value={ten}
              onChange={(e) => setTen(e.target.value)}
              required
            />
          </label>

          {mode === 'kich_hoat' ? (
            <label className="o">
              Mã mời
              <input
                name="ma_moi"
                autoComplete="one-time-code"
                autoCapitalize="none"
                spellCheck={false}
                value={maMoi}
                onChange={(e) => setMaMoi(e.target.value)}
                required
              />
            </label>
          ) : null}

          <PasswordField
            key={mode}
            label={mode === 'dang_nhap' ? 'Mật khẩu' : mode === 'kich_hoat'
              ? 'Mật khẩu mới, ít nhất 10 ký tự' : 'Mật khẩu, ít nhất 10 ký tự'}
            inputRef={passwordInputRef}
            name="mat_khau"
            minLength={mode === 'dang_nhap' ? undefined : 10}
            maxLength={200}
            autoComplete={mode === 'dang_nhap' ? 'current-password' : 'new-password'}
            value={matKhau}
            onChange={e => setMatKhau(e.target.value)}
            required
          />

          {mode !== 'dang_nhap' && (
            <PasswordField
              label="Nhập lại mật khẩu"
              name="lai"
              minLength={10}
              maxLength={200}
              autoComplete="new-password"
              value={lai}
              onChange={e => setLai(e.target.value)}
              required
            />
          )}

          <button className="chinh w-full" type="submit" disabled={submitting}>
            {submitting ? 'Đang gửi…' : info.btn}
          </button>

          {error && <p className="loi" role="alert">{error}</p>}

          {mode === 'dang_nhap' && (
            <details className="text-sm">
              <summary className="cursor-pointer font-medium">Quên mật khẩu?</summary>
              <p className="mt-2">
                Gửi tên đăng nhập cho quản trị viên để được cấp lại mã mời. Nếu bạn là quản trị viên
                duy nhất, hãy liên hệ người quản lý máy chủ.
              </p>
              <p className="mt-2">
                Chọn “Tôi có mã mời” bên dưới, nhập tên đăng nhập và mã mới rồi đặt lại mật khẩu.
                Mã chỉ dùng một lần trong 72 giờ.
              </p>
            </details>
          )}

          {mode === 'dang_nhap' ? (
            <button
              type="button"
              className="link justify-self-start"
              data-sang="kich_hoat"
              onClick={() => switchMode('kich_hoat')}
            >
              Tôi có mã mời, đặt hoặc khôi phục mật khẩu
            </button>
          ) : null}

          {mode === 'kich_hoat' ? (
            <button
              type="button"
              className="link justify-self-start"
              data-sang="dang_nhap"
              onClick={() => switchMode('dang_nhap')}
            >
              Quay lại đăng nhập
            </button>
          ) : null}
        </div>
      </form>
    </div>
  );
}
