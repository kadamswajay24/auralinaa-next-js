import { auth } from '@/auth';
import dbConnect from '@/lib/db';
import User from '@/models/User';

// The JWT role can be stale until the token expires, so privileged checks
// must re-read the user's current name/email/role from the database
// rather than trusting the session payload.
export async function getCurrentUser() {
  const session = await auth();
  const id = session?.user?.id;
  if (!id) return null;

  await dbConnect();
  const user = await User.findById(id).select('name email role').lean();
  if (!user) return null;

  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

export async function requireAdminUser() {
  const user = await getCurrentUser();
  return user?.role === 'admin' ? user : null;
}
