import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { apiGet, setUnauthorizedListener } from '@/lib/api';
import {
  ThuongHieuSchema,
  ToiRespSchema,
  type NguoiToi,
  type ThuongHieu,
} from '@/lib/schemas';
import { tinhMauPhu } from '@/lib/utils';

export type ThemeMode = '' | 'light' | 'dark';

interface AuthBrandContextValue {
  loading: boolean;
  toi: NguoiToi | null;
  chuaCai: boolean;
  baoTruoc: string;
  thuongHieu: ThuongHieu;
  theme: ThemeMode;
  setTheme: (mode: ThemeMode) => void;
  setToi: (nguoi: NguoiToi | null, bao?: string) => void;
  refreshToi: () => Promise<void>;
  refreshThuongHieu: () => Promise<void>;
}

const DEFAULT_BRAND: ThuongHieu = {
  ten_so: '',
  ten_phong: '',
  mau: '#0b4a58',
  ban: '',
  n8n_url: '',
};

const AuthBrandContext = createContext<AuthBrandContextValue>({
  loading: true,
  toi: null,
  chuaCai: false,
  baoTruoc: '',
  thuongHieu: DEFAULT_BRAND,
  theme: '',
  setTheme: () => undefined,
  setToi: () => undefined,
  refreshToi: async () => undefined,
  refreshThuongHieu: async () => undefined,
});

function readStoredTheme(): ThemeMode {
  try {
    const v = localStorage.getItem('ttqt-nen') ?? '';
    return v === 'light' || v === 'dark' ? v : '';
  } catch {
    return '';
  }
}

function applyTheme(mode: ThemeMode): void {
  if (mode) {
    document.documentElement.dataset.theme = mode;
  } else {
    delete document.documentElement.dataset.theme;
  }
}

function applyBrandColor(hex: string): void {
  const valid = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex : '#0b4a58';
  document.documentElement.style.setProperty('--brand', valid);
  document.documentElement.style.setProperty('--brand-hover', tinhMauPhu(valid));
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', valid);
}

export function AuthBrandProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [toi, setToiState] = useState<NguoiToi | null>(null);
  const [chuaCai, setChuaCai] = useState(false);
  const [baoTruoc, setBaoTruoc] = useState('');
  const [thuongHieu, setThuongHieu] = useState<ThuongHieu>(DEFAULT_BRAND);
  const [theme, setThemeState] = useState<ThemeMode>(() => readStoredTheme());

  const refreshThuongHieu = useCallback(async () => {
    try {
      const th = await apiGet('thuong-hieu', ThuongHieuSchema);
      setThuongHieu(th);
      applyBrandColor(th.mau);
    } catch {
      applyBrandColor('#0b4a58');
    }
  }, []);

  const refreshToi = useCallback(async () => {
    const r = await apiGet('toi', ToiRespSchema);
    setToiState(r.nguoi);
    setChuaCai(Boolean(r.chua_cai));
  }, []);

  const setToi = useCallback(
    (nguoi: NguoiToi | null, bao = '') => {
      setToiState(nguoi);
      setChuaCai(false);
      setBaoTruoc(bao);
      void refreshThuongHieu();
    },
    [refreshThuongHieu]
  );

  const setTheme = useCallback((mode: ThemeMode) => {
    setThemeState(mode);
    try {
      localStorage.setItem('ttqt-nen', mode);
    } catch {
      // bộ nhớ trình duyệt bị chặn
    }
    applyTheme(mode);
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    setUnauthorizedListener((msg) => {
      setToiState(null);
      setBaoTruoc(msg);
    });
    return () => setUnauthorizedListener(null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await Promise.all([refreshToi(), refreshThuongHieu()]);
      } catch (e) {
        if (active) {
          setBaoTruoc(e instanceof Error ? e.message : 'Không kết nối được máy chủ.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshToi, refreshThuongHieu]);

  return (
    <AuthBrandContext.Provider
      value={{
        loading,
        toi,
        chuaCai,
        baoTruoc,
        thuongHieu,
        theme,
        setTheme,
        setToi,
        refreshToi,
        refreshThuongHieu,
      }}
    >
      {children}
    </AuthBrandContext.Provider>
  );
}

export function useAuthBrand(): AuthBrandContextValue {
  return useContext(AuthBrandContext);
}
