import { useEffect } from 'react';
import TopBar from '@/layouts/TopBar';
import WebPortalAuthPage from '@/pages/auth/LoginPage';
import { AppProvider, useApp } from '@/app/context';
import { hasPermission } from '@/app/permissions';
import { getStoredToken } from '@/lib/api';
import AdminApp from '@/app/AdminApp';
import DispatcherApp from '@/app/DispatcherApp';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldAlert } from 'lucide-react';

const portalRequirements = {
  'admin-client': 'platform.overview.read',
  dispatch: ['dispatch.manage.own', 'dispatch.read.own'],
};

function Workspace() {
  const { appSurface, workspace, currentUser, webPortalAuthenticated, strictAuthMode, loading } = useApp();
  const views = {
    'admin-client': <AdminApp />,
    dispatch: <DispatcherApp />,
  };

  const roleOrPortal = strictAuthMode && currentUser?.role ? currentUser.role : workspace;
  const requiredPerm = portalRequirements[workspace];
  const hasPortalAccess = Array.isArray(requiredPerm)
    ? requiredPerm.some(p => hasPermission(roleOrPortal, p))
    : hasPermission(roleOrPortal, requiredPerm);
  const permitted = Boolean(views[workspace]) && hasPortalAccess;

  useEffect(() => {
    if (!webPortalAuthenticated) {
      document.title = 'Sign In · BUKTRAMCO EV Taxi';
    } else if (workspace === 'dispatch') {
      document.title = 'Dispatch Console · BUKTRAMCO EV Taxi';
    } else {
      document.title = 'Admin Portal · BUKTRAMCO EV Taxi';
    }
  }, [webPortalAuthenticated, workspace]);

  if (loading) {
    if (!getStoredToken()) {
      return (
        <main key="auth" className="smooth-page-enter min-h-dvh bg-background">
          <WebPortalAuthPage surface={appSurface} />
        </main>
      );
    }
    return <div className="min-h-dvh bg-background" aria-busy="true" />;
  }

  if (!webPortalAuthenticated) {
    return (
      <main key="auth" className="smooth-page-enter min-h-dvh bg-background">
        <WebPortalAuthPage surface={appSurface} />
      </main>
    );
  }

  if (!permitted) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        <TopBar showBrand />
        <div className="mx-auto mt-10 max-w-xl px-4">
          <Alert variant="destructive">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <div>
              <AlertTitle>Portal Access Restricted</AlertTitle>
              <AlertDescription>
                Account <strong>{currentUser?.fullName}</strong> ({currentUser?.role}) cannot open <strong>{workspace}</strong> on this web portal. Passengers and Drivers should use the BUKTRAMCO Mobile App.
              </AlertDescription>
            </div>
          </Alert>
        </div>
      </div>
    );
  }

  // Authenticated AdminApp (via PortalShell) and DispatcherApp render their own integrated TopBar
  return (
    <div key={workspace} className="smooth-page-enter">
      {views[workspace]}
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
