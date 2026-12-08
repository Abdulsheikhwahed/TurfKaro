import CommandShell from "./CommandShell";
import { ADMIN_GROUPS } from "../components/layout/CommandSidebar";

const AdminLayout = () => (
  <CommandShell
    groups={ADMIN_GROUPS}
    brandHref="/admin"
    brandSubtitle="ADMIN CONSOLE"
  />
);

export { AdminLayout };
export default AdminLayout;
