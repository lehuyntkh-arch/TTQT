import { useEffect, useState } from 'react';
import { AuthBrandProvider, useAuthBrand } from '@/context/AuthBrandContext';
import { ToastProvider } from '@/components/ui/toast';
import { AppShell } from '@/components/AppShell';
import { AuthScreen } from '@/features/auth/AuthScreen';
import { AccountPage } from '@/features/auth/AccountPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { WorkspacePage } from '@/features/workspace/WorkspacePage';
import { UsersPage } from '@/features/admin/UsersPage';
import { SystemPage } from '@/features/admin/SystemPage';

type RouteState =
  | { view: 'ho-so' }
  | { view: 'ban'; did: string }
  | { view: 'nguoi-dung' }
  | { view: 'he-thong' }
  | { view: 'tai-khoan' };

function parseHash(): RouteState {
  const raw = location.hash.replace(/^#\/?/, '');
  const parts = raw.split('/');
  const head = parts[0] || 'ho-so';
  if (head === 'ho-so' && parts[1]) {
    return { view: 'ban', did: decodeURIComponent(parts.slice(1).join('/')) };
  }
  if (head === 'nguoi-dung') return { view: 'nguoi-dung' };
  if (head === 'he-thong' || head === 'ket-noi') return { view: 'he-thong' };
  if (head === 'tai-khoan') return { view: 'tai-khoan' };
  return { view: 'ho-so' };
}

function RouterView() {
  const { loading, toi, chuaCai, baoTruoc } = useAuthBrand();
  const [route, setRoute] = useState<RouteState>(() => parseHash());

  useEffect(() => {
    const onHash = () => {
      const next = parseHash();
      setRoute(next);
      if (next.view !== 'ban') window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center bg-surface-canvas text-ink-muted">
        Đang tải…
      </div>
    );
  }

  if (!toi) {
    return (
      <AuthScreen
        initialMode={chuaCai ? 'cai_dat' : 'dang_nhap'}
        initialMessage={baoTruoc}
        onSuccess={() => {
          setRoute(parseHash());
        }}
      />
    );
  }

  if (route.view === 'ban') {
    return <WorkspacePage key={route.did} dossierId={route.did} />;
  }

  const isAdmin = toi.vai === 'quan_tri';

  if (route.view === 'nguoi-dung' && isAdmin) {
    return (
      <AppShell active="nguoi-dung">
        <UsersPage />
      </AppShell>
    );
  }

  if (route.view === 'he-thong' && isAdmin) {
    return (
      <AppShell active="he-thong">
        <SystemPage />
      </AppShell>
    );
  }

  if (route.view === 'tai-khoan') {
    return (
      <AppShell active="tai-khoan">
        <AccountPage onLogout={() => setRoute({ view: 'ho-so' })} />
      </AppShell>
    );
  }

  return (
    <AppShell active="ho-so">
      <DashboardPage />
    </AppShell>
  );
}

export function App() {
  return (
    <AuthBrandProvider>
      <ToastProvider>
        <RouterView />
      </ToastProvider>
    </AuthBrandProvider>
  );
}
