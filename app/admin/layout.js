// Pass-through layout: the sidebar shell lives in the (main) route group
// (app/admin/(main)/layout.js) so that /admin/login renders standalone
// without the dashboard sidebar.
export default function AdminLayout({ children }) {
  return children;
}
