import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import AdminDashboard from '@/features/admin/AdminDashboard.jsx';
import FinanceWorkspace from '@/features/admin/FinanceWorkspace.jsx';

export default function AdminClientPortal() {
  const { currentUser, strictAuthMode, adminProfile } = useApp();
  const role = strictAuthMode && currentUser?.role ? currentUser.role : adminProfile;

  if (hasPermission(role, 'operations.read.own')) {
    return <AdminDashboard />;
  }

  if (hasPermission(role, 'payments.read.own')) {
    return (
      <div className="mx-auto max-w-[1600px] px-4 py-5">
        <FinanceWorkspace />
      </div>
    );
  }

  return (
    <div className="mx-auto mt-10 max-w-xl px-4">
      <Alert variant="destructive">
        <AlertDescription>This account does not have access to the Admin/Client cooperative portal.</AlertDescription>
      </Alert>
    </div>
  );
}
