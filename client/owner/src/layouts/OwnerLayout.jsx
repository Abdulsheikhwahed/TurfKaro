import CommandShell from "./CommandShell";
import { OWNER_GROUPS } from "../components/layout/CommandSidebar";

const OwnerLayout = () => (
  <CommandShell
    groups={OWNER_GROUPS}
    brandHref="/owner"
    brandSubtitle="COMMAND CENTER"
  />
);

export { OwnerLayout };
export default OwnerLayout;
