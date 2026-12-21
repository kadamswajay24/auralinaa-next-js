'use client';

import { useState, useTransition } from 'react';
import { Loader2, ShieldCheck, Trash2, TriangleAlert } from 'lucide-react';
import { toggleUserRole, deleteUser } from '@/app/lib/actions';

const SUPER_ADMIN_EMAIL = 'admin@auralinaa.com';

export default function UserActions({ userId, currentRole, targetEmail, currentUserEmail, isSuperAdmin }) {
  const [isPending, startTransition] = useTransition();
  const [activeModal, setActiveModal] = useState(null); // 'role' | 'delete' | null
  const [errorMsg, setErrorMsg] = useState('');

  const isSelf = targetEmail === currentUserEmail;
  const isSuperAdminAccount = targetEmail === SUPER_ADMIN_EMAIL;

  const handleRoleAction = () => {
    setErrorMsg('');
    startTransition(async () => {
      const res = await toggleUserRole(userId, currentRole);
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setActiveModal(null);
      }
    });
  };

  const handleDeleteAction = () => {
    setErrorMsg('');
    startTransition(async () => {
      const res = await deleteUser(userId);
      if (res?.error) {
        setErrorMsg(res.error);
      } else {
        setActiveModal(null);
      }
    });
  };


  if (isSelf) {
    return <span className="text-xs text-ink-400">Current user</span>;
  }

  if (isSuperAdminAccount) {
    return <span className="text-xs font-medium text-amber-700">Super admin</span>;
  }

  const nextRole = currentRole === 'admin' ? 'user' : 'admin';

  return (
    <>
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={() => { setErrorMsg(''); setActiveModal('role'); }}
          disabled={isPending || !isSuperAdmin}
          title={!isSuperAdmin ? 'Only the super admin can change user roles' : (currentRole === 'admin' ? 'Demote to user' : 'Promote to admin')}
          className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
            currentRole === 'admin'
              ? 'bg-ink-100 hover:bg-ink-100/70 text-ink-600'
              : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
          }`}
        >
          {currentRole === 'admin' ? 'Demote' : 'Make admin'}
        </button>

        <button
          onClick={() => { setErrorMsg(''); setActiveModal('delete'); }}
          disabled={isPending}
          title="Delete user"
          className="p-1 text-ink-400 hover:text-red-600 transition-colors disabled:opacity-40"
        >
          <Trash2 size={16} />
        </button>
      </div>

      {/* Modal for role change */}
      {activeModal === 'role' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4 text-left">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 border border-ink-900/10 relative">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldCheck size={18} />
              </div>
              <div>
                <h3 className="text-lg font-medium text-ink-900">Change user role</h3>
                <p className="text-xs text-ink-400">{targetEmail}</p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <p className="text-sm text-ink-600 leading-relaxed">
              Are you sure you want to change this user&apos;s role from <strong className="font-medium text-ink-900">{currentRole}</strong> to <strong className="font-medium text-ink-900">{nextRole}</strong>?
            </p>

            <div className="flex justify-end gap-3 pt-3 border-t border-ink-900/10">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                disabled={isPending}
                className="px-4 py-2 border border-ink-900/15 text-ink-600 text-sm font-medium rounded-lg hover:bg-ink-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleRoleAction}
                disabled={isPending}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isPending && <Loader2 size={16} className="animate-spin" />}
                <span>{isPending ? 'Updating' : `Confirm change to ${nextRole}`}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal for user deletion */}
      {activeModal === 'delete' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-950/50 p-4 text-left">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-5 border border-ink-900/10 relative">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <TriangleAlert size={18} />
              </div>
              <div>
                <h3 className="text-lg font-medium text-ink-900">Delete account</h3>
                <p className="text-xs text-ink-400">{targetEmail}</p>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-600 text-xs font-medium">
                {errorMsg}
              </div>
            )}

            <p className="text-sm text-ink-600 leading-relaxed">
              Are you sure you want to permanently delete the account for <strong className="font-medium text-ink-900">{targetEmail}</strong>? This action cannot be undone.
            </p>

            <div className="flex justify-end gap-3 pt-3 border-t border-ink-900/10">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                disabled={isPending}
                className="px-4 py-2 border border-ink-900/15 text-ink-600 text-sm font-medium rounded-lg hover:bg-ink-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteAction}
                disabled={isPending}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
              >
                {isPending && <Loader2 size={16} className="animate-spin" />}
                <span>{isPending ? 'Deleting' : 'Delete user'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
