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
          <h1 className="text-2xl font-bold text-slate-800">User Management</h1>
          <p className="text-slate-500 text-sm">
            {isSuperAdmin ? 'Super Admin Portal: Full control over admins and users' : 'Admin Portal: Manage customer user accounts'}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <AddUserModal isSuperAdmin={isSuperAdmin} />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider">
                <th className="px-6 py-4">User</th>
                <th className="px-6 py-4">Email</th>
                <th className="px-6 py-4">Role</th>
                <th className="px-6 py-4">Joined Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {users.map((user) => (
                <tr key={user._id.toString()} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-navy/10 text-navy font-bold flex items-center justify-center">
                        {user.name ? user.name[0].toUpperCase() : 'U'}
                      </div>
                      <span className="font-semibold text-slate-800">{user.name || 'Unnamed User'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-slate-600">{user.email}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                      user.role === 'admin' 
                        ? 'bg-amber-100 text-amber-800 border border-amber-200' 
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {user.role || 'user'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-500">
                    {user.createdAt ? new Date(user.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 text-right">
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
                  <td colSpan="5" className="px-6 py-8 text-center text-slate-400">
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
