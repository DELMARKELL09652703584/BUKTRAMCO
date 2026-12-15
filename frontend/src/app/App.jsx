import TopBar from '@/components/layout/TopBar.jsx';
import { AppProvider, useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import AdminApp from '@/admin/AdminApp.jsx';
import DispatcherApp from '@/dispatcher/DispatcherApp.jsx';
import DriverApp from '@/driver/DriverApp.jsx';
import SuperAdminApp from '@/super-admin/SuperAdminApp.jsx';
import UserApp from '@/user/UserApp.jsx';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert.jsx';
import { ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils.js';

const portalRequirements = {
  'super-admin': 'platform.overview.read',
  'admin-client': 'operations.read.own',
  dispatch: 'dispatch.manage.own',
  user: 'rides.read.own',
  driver: 'trips.read.assigned',
};

function Workspace() {
  const { appSurface, workspace, currentUser, strictAuthMode, loading } = useApp();
  const isMobileViewport = appSurface === 'mobile' || appSurface === 'driver';
  const views = appSurface === 'mobile'
    ? {
      user: <UserApp />,
      driver: <DriverApp />,
    }
    : appSurface === 'driver'
      ? {
        driver: <DriverApp />,
      }
      : appSurface === 'super-admin'
        ? {
          'super-admin': <SuperAdminApp />,
        }
        : appSurface === 'dispatch'
          ? {
            dispatch: <DispatcherApp />,
          }
          : {
            'admin-client': <AdminApp />,
          };
  const surfaceLabel = appSurface === 'mobile'
    ? 'Passenger App :5174'
    : appSurface === 'driver'
      ? 'Driver App :5177'
      : appSurface === 'super-admin'
        ? 'Super Admin :5175'
        : appSurface === 'dispatch'
          ? 'Dispatch :5176'
          : 'Admin Web :5173';

  const roleOrPortal = strictAuthMode && currentUser?.role ? currentUser.role : workspace;
  const permitted = Boolean(views[workspace]) && hasPermission(roleOrPortal, portalRequirements[workspace]);

  return (
    <div className={cn(
      'flex flex-col bg-[#f4f7f6]',
      isMobileViewport ? 'h-dvh overflow-hidden sm:h-auto sm:min-h-dvh sm:overflow-visible' : 'min-h-dvh',
    )}>
      <TopBar />
      <main className={isMobileViewport ? 'flex flex-1 min-h-0 flex-col' : 'flex-1'}>
        {loading ? (
          <div className="mx-auto mt-14 max-w-md rounded-2xl border border-border bg-white p-6 text-center text-sm text-muted-foreground shadow-sm">
            Connecting to BUKTRAMCO Mobility OS API...
          </div>
        ) : permitted ? (
          views[workspace]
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
