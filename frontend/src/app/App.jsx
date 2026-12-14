import TopBar from '@/components/layout/TopBar.jsx';
import { AppProvider, useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import AdminClientPortal from '@/features/admin/AdminClientPortal.jsx';
import DispatchConsole from '@/features/dispatch/DispatchConsole.jsx';
import DriverApp from '@/features/driver/DriverApp.jsx';
import PassengerApp from '@/features/passenger/PassengerApp.jsx';
import SuperAdminDashboard from '@/features/super-admin/SuperAdminDashboard.jsx';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert.jsx';
import { ShieldAlert } from 'lucide-react';

const portalRequirements = {
  'super-admin': 'platform.overview.read',
  'admin-client': 'operations.read.own',
  dispatch: 'dispatch.manage.own',
  user: 'rides.read.own',
  driver: 'trips.read.assigned',
};

function Workspace() {
  const { appSurface, workspace, currentUser, strictAuthMode, loading } = useApp();
  const views = appSurface === 'mobile'
    ? {
      user: <PassengerApp />,
      driver: <DriverApp />,
    }
    : appSurface === 'super-admin'
      ? {
        'super-admin': <SuperAdminDashboard />,
      }
      : appSurface === 'dispatch'
        ? {
          dispatch: <DispatchConsole />,
        }
        : {
          'admin-client': <AdminClientPortal />,
        };
  const surfaceLabel = appSurface === 'mobile'
    ? 'Mobile Apps :5174'
    : appSurface === 'super-admin'
      ? 'Super Admin :5175'
      : appSurface === 'dispatch'
        ? 'Dispatch :5176'
        : 'Admin Web :5173';

  const roleOrPortal = strictAuthMode && currentUser?.role ? currentUser.role : workspace;
  const permitted = Boolean(views[workspace]) && hasPermission(roleOrPortal, portalRequirements[workspace]);

  return (
    <div className="min-h-screen bg-[#f4f7f6]">
      <TopBar />
      <main>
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
