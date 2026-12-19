import TopBar from '@/layouts/TopBar.jsx';
import WebPortalAuthPage from '@/pages/auth/LoginPage.jsx';
import { AppProvider, useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import AdminApp from '@/app/AdminApp.jsx';
import DispatcherApp from '@/app/DispatcherApp.jsx';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert.jsx';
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

  if (loading) {
    return (
      <div className="flex min-h-dvh flex-col bg-white">
        <TopBar showBrand />
        <div className="mx-auto mt-16 max-w-md rounded-xl border border-zinc-200 bg-white p-6 text-center text-sm text-zinc-500">
          Connecting to BUKTRAMCO Mobility OS API...
        </div>
      </div>
    );
  }

  if (!webPortalAuthenticated) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#fafafa]">
        <TopBar showBrand />
        <main className="flex-1">
          <WebPortalAuthPage surface={appSurface} />
        </main>
      </div>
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
  return views[workspace];
}

export default function App() {
  return (
    <AppProvider>
      <Workspace />
    </AppProvider>
  );
}
