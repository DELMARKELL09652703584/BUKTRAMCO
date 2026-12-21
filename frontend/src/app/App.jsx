import { lazy, Suspense } from 'react';
import TopBar from '@/components/layout/TopBar.jsx';
import WebPortalAuthPage from '@/components/portal/WebPortalAuthPage.jsx';
import { AppProvider, useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
const AdminApp = __APP_SURFACE__ !== 'admin' ? null : lazy(() => import('@/admin/AdminApp.jsx'));
const DispatcherApp = __APP_SURFACE__ === 'mobile' ? null : lazy(() => import('@/dispatcher/DispatcherApp.jsx'));
const DriverApp = __APP_SURFACE__ !== 'mobile' ? null : lazy(() => import('@/driver/DriverApp.jsx'));
const UserApp = __APP_SURFACE__ !== 'mobile' ? null : lazy(() => import('@/user/UserApp.jsx'));
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert.jsx';
import { ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils.js';

const portalRequirements = {
  'admin-client': 'platform.overview.read',
  dispatch: ['dispatch.manage.own', 'dispatch.read.own'],
  user: 'rides.read.own',
  driver: 'trips.read.assigned',
};

function Workspace() {
  const { appSurface, workspace, currentUser, webPortalAuthenticated, strictAuthMode, loading } = useApp();
  const isMobileViewport = appSurface === 'mobile';
  const views = appSurface === 'mobile'
    ? {
      user: <UserApp key={currentUser?.id || 'guest'} />,
      driver: <DriverApp key={currentUser?.id || 'guest'} />,
    }
    : appSurface === 'dispatch'
      ? {
        dispatch: <DispatcherApp />,
      }
      : {
        'admin-client': <AdminApp />,
        dispatch: <DispatcherApp />,
      };
  const surfaceLabel = appSurface === 'mobile'
    ? 'Mobile App :5174'
    : appSurface === 'dispatch'
      ? 'Dispatch :5176'
      : 'Admin Portal :5173';

  const roleOrPortal = strictAuthMode && currentUser?.role ? currentUser.role : workspace;
  const requiredPerm = portalRequirements[workspace];
  const hasPortalAccess = Array.isArray(requiredPerm)
    ? requiredPerm.some(p => hasPermission(roleOrPortal, p))
    : hasPermission(roleOrPortal, requiredPerm);
  const permitted = Boolean(views[workspace]) && hasPortalAccess;

  return (
    <div className={cn(
      'flex flex-col bg-[#f4f7fc]',
      isMobileViewport ? 'min-h-dvh' : 'min-h-dvh',
    )}>
      <TopBar />
      <main className={isMobileViewport ? 'flex flex-1 min-h-0 flex-col' : 'flex-1'}>
        {loading ? (
          <div className="mx-auto mt-14 max-w-md rounded-2xl border border-border bg-white p-6 text-center text-sm text-muted-foreground shadow-sm">
            Opening BUKTRAMCO…
          </div>
        ) : !isMobileViewport && !webPortalAuthenticated ? (
          <WebPortalAuthPage surface={appSurface} />
        ) : permitted ? (
          <Suspense fallback={<div role="status" className="p-8 text-center">Loading…</div>}>{views[workspace]}</Suspense>
        ) : (
          <div className="mx-auto mt-10 max-w-xl px-4">
            <Alert variant="destructive">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <div>
                <AlertTitle>Portal Access Restricted</AlertTitle>
                <AlertDescription>
                  Account <strong>{currentUser?.fullName}</strong> ({currentUser?.role}) cannot open <strong>{workspace}</strong> on this localhost ({surfaceLabel}).
                </AlertDescription>
              </div>
            </Alert>
          </div>
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Workspace />
    </AppProvider>
  );
}
