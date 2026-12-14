import { useState } from 'react';
import { Building2, LayoutDashboard, Radio, Wallet } from 'lucide-react';
import { useApp } from '@/app/context.jsx';
import { hasPermission } from '@/app/permissions.js';
import { Alert, AlertDescription } from '@/components/ui/alert.jsx';
import AdminDashboard from '@/features/admin/AdminDashboard.jsx';
import FinanceWorkspace from '@/features/admin/FinanceWorkspace.jsx';
import DispatchConsole from '@/features/dispatch/DispatchConsole.jsx';

const sections = [
  { id: 'overview', label: 'Operations & Fleet', permission: 'operations.read.own', icon: LayoutDashboard },
  { id: 'dispatch', label: 'Dispatch', permission: 'dispatch.manage.own', icon: Radio },
  { id: 'finance', label: 'Finance', permission: 'payments.read.own', icon: Wallet },
];

export default function AdminClientPortal() {
  const { currentUser, strictAuthMode, adminProfile, setAdminProfile } = useApp();
  const [section, setSection] = useState('overview');

  const role = strictAuthMode && currentUser?.role ? currentUser.role : adminProfile;
  const availableSections = sections.filter(item => hasPermission(role, item.permission));
  const activeSection = availableSections.find(item => item.id === section) || availableSections[0];

  if (!activeSection) {
    return (
      <div className="mx-auto mt-10 max-w-xl px-4">
        <Alert variant="destructive">
          <AlertDescription>This account does not have access to the Admin/Client cooperative portal.</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div>
      <div className="border-b border-[#dbe8e1] bg-white">
        <div className="mx-auto max-w-[1600px] px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#739182]">Workspace 04 · Administration Portal</div>
              <h1 className="mt-1 text-xl font-bold tracking-tight text-[#183a35]">Cooperative operations</h1>
            </div>
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#d9e8e2] bg-[#f6faf7] px-3 py-2 text-xs font-semibold text-[#547466]">
              <Building2 size={15} className="text-[#39805a]" /> BUKTRAMCO · ORG-001
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <label htmlFor="admin-profile-preview" className="text-xs font-semibold text-[#547466]">Staff role</label>
            <select
              id="admin-profile-preview"
              disabled={strictAuthMode}
              value={adminProfile}
              onChange={event => {
                const nextProfile = event.target.value;
                setAdminProfile(nextProfile);
                setSection(nextProfile === 'dispatch' ? 'dispatch' : nextProfile === 'finance' ? 'finance' : 'overview');
              }}
              className="rounded-lg border border-[#d9e8e2] bg-white px-3 py-1.5 text-xs font-semibold text-[#315d47] disabled:opacity-60"
            >
              <option value="management">Management</option>
              <option value="dispatch">Dispatch</option>
              <option value="finance">Finance</option>
            </select>
            <span className="text-[10px] text-[#82968e]">
              {strictAuthMode ? 'Strict RBAC session locked to signed-in role.' : 'Each staff role updates the signed JWT token from the Node.js REST API.'}
            </span>
          </div>

          <nav aria-label="Admin portal sections" className="mt-3 flex flex-wrap gap-2">
            {availableSections.map(item => {
              const Icon = item.icon;
              const active = activeSection.id === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition cursor-pointer ${active ? 'bg-[#184a3a] text-white shadow-sm' : 'text-[#5d7b6d] hover:bg-[#f0f7f3]'}`}
                >
                  <Icon size={15} /> {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {activeSection.id === 'overview' ? <AdminDashboard /> : activeSection.id === 'dispatch' ? <DispatchConsole /> : <FinanceWorkspace />}
    </div>
  );
}
