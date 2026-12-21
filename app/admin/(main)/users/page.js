import dbConnect from '@/lib/db';
import User from '@/models/User';
import { redirect } from 'next/navigation';
import { requireAdminUser } from '@/lib/session';
import AddUserModal from './AddUserModal';
import UserActions from './UserActions';

export const dynamic = 'force-dynamic';

const SUPER_ADMIN_EMAIL = 'admin@auralinaa.com';

export default async function AdminUsersPage() {
  const currentUser = await requireAdminUser();
  if (!currentUser) redirect('/login');
  const currentUserEmail = currentUser.email;
  const isSuperAdmin = currentUserEmail === SUPER_ADMIN_EMAIL;

  await dbConnect();
  const users = await User.find({}).sort({ createdAt: -1 }).lean();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-medium text-ink-900">User management</h1>
          <p className="text-ink-600 text-sm mt-1">
            {isSuperAdmin ? 'Super admin: full control over admins and users' : 'Admin: manage customer accounts'}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <AddUserModal isSuperAdmin={isSuperAdmin} />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-ink-900/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-ink-50 border-b border-ink-900/10 text-sm font-medium text-ink-600">
                <th className="px-6 py-3">User</th>
                <th className="px-6 py-3">Email</th>
                <th className="px-6 py-3">Role</th>
                <th className="px-6 py-3">Joined Date</th>
                <th className="px-6 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-900/10 text-sm">
              {users.map((user) => (
                <tr key={user._id.toString()} className="hover:bg-ink-50/60 transition-colors">
                  <td className="px-6 py-3">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-ink-100 text-ink-600 font-medium flex items-center justify-center shrink-0">
                        {user.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                      <span className="font-medium text-ink-900">{user.name || 'Unnamed user'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-ink-600">{user.email}</td>
                  <td className="px-6 py-3">
                    <span className="flex items-center gap-2 text-sm text-ink-600">
                      <span className={`h-2 w-2 rounded-full shrink-0 ${user.role === 'admin' ? 'bg-amber-500' : 'bg-ink-400'}`} />
                      {user.role || 'user'}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-ink-400 tabular-nums">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-3 text-right">
                    <UserActions 
                      userId={user._id.toString()} 
                      currentRole={user.role || 'user'} 
                      targetEmail={user.email}
                      currentUserEmail={currentUserEmail}
                      isSuperAdmin={isSuperAdmin}
                    />
                  </td>
                </tr>
              ))}

              {users.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-8 text-center text-ink-400">
                    No users found in the database.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
