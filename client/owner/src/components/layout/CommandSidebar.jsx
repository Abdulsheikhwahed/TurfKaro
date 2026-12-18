import { useState } from "react";
import { NavLink } from "react-router-dom";
import usePendingReviewCount from "@hooks/owner/usePendingReviewCount";
import {
  Ban,
  Calendar,
  ChevronDown,
  CreditCard,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Star,
  Users,
  UserPlus,
  UserRound,
  Building2,
  X,
} from "lucide-react";

export const OWNER_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    items: [
      { to: "/owner", label: "Command Center", icon: LayoutDashboard, end: true },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    items: [
      { to: "/owner/turfs", label: "My Turfs", icon: MapPin },
      { to: "/owner/add-turf", label: "Add Turf", icon: PlusCircle },
      { to: "/owner/pricing", label: "Pricing & Rates", icon: IndianRupee },
      { to: "/owner/bookings", label: "Bookings", icon: Calendar },
      { to: "/owner/block-slots", label: "Block Time Slots", icon: Ban },
    ],
  },
  {
    id: "management",
    label: "Management",
    items: [
      {
        to: "/owner/reviews",
        label: "Reviews & Feedback",
        icon: Star,
        badgeKey: "pendingReviews",
      },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [{ to: "/owner/profile", label: "Profile", icon: UserRound }],
  },
];

export const ADMIN_GROUPS = [
  {
    id: "overview",
    label: "Overview",
    items: [
      { to: "/admin", label: "Command Center", icon: LayoutDashboard, end: true },
    ],
  },
  {
    id: "operations",
    label: "Operations",
    items: [
      { to: "/admin/owner-requests/new", label: "New Requests", icon: UserPlus },
      { to: "/admin/owner-requests/rejected", label: "Rejected Requests", icon: Ban },
      { to: "/admin/owners", label: "Owners", icon: Building2 },
      { to: "/admin/turfs", label: "Turfs", icon: MapPin },
    ],
  },
  {
    id: "business",
    label: "Business",
    items: [
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/transactions", label: "Revenue & Payments", icon: CreditCard },
    ],
  },
  {
    id: "account",
    label: "Account",
    items: [{ to: "/admin/profile", label: "Profile", icon: UserRound }],
  },
];

const BallIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <polygon points="12,8 15.5,10.6 14.2,14.7 9.8,14.7 8.5,10.6" fill="currentColor" stroke="none" />
    <path d="M12 8V3.2M15.5 10.6l4.4-1.4M14.2 14.7l2.7 3.7M9.8 14.7l-2.7 3.7M8.5 10.6L4.1 9.2" />
  </svg>
);

const CommandSidebar = ({
  isOpen,
  onClose,
  groups = OWNER_GROUPS,
  brandHref = "/owner",
  brandSubtitle = "COMMAND CENTER",
}) => {
  const [collapsed, setCollapsed] = useState({});
  const pendingReviewCount = usePendingReviewCount();
  const badges = { pendingReviews: pendingReviewCount };
  const toggleGroup = (id) =>
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <aside
      aria-label="Sidebar"
      aria-hidden={!isOpen ? undefined : false}
      className={`fixed inset-y-0 left-0 z-50 flex w-[260px] shrink-0 flex-col border-r border-base-content/10 bg-base-200 shadow-2xl transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:z-auto lg:h-screen lg:translate-x-0 lg:shadow-none ${
        isOpen ? "translate-x-0" : "-translate-x-full"
      }`}
    >
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-base-content/10 px-4">
        <NavLink to={brandHref} className="flex items-center gap-2" onClick={onClose}>
          <span className="inline-flex h-8 w-8 items-center justify-center rounded bg-primary text-primary-content">
            <BallIcon />
          </span>
          <div>
            <span className="tk-head block text-base font-semibold leading-none tracking-tight">
              Turf<span className="text-primary">Karo</span>
            </span>
            <span className="tk-mono text-[11px] uppercase tracking-[0.18em] text-base-content/55">
              {brandSubtitle}
            </span>
          </div>
        </NavLink>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded text-base-content/70 hover:bg-base-300 lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-4 overflow-y-auto px-2 py-4">
        {groups.map((group) => (
          <div key={group.id} className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={!collapsed[group.id]}
              className="flex items-center justify-between px-2 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-base-content/50 hover:text-base-content"
            >
              <span>{group.label}</span>
              <ChevronDown
                size={16}
                className={`transition-transform ${collapsed[group.id] ? "-rotate-90" : ""}`}
              />
            </button>
            {!collapsed[group.id] && (
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const badgeValue = item.badgeKey
                    ? badges[item.badgeKey]
                    : 0;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={onClose}
                      className={({ isActive }) =>
                        `flex items-center gap-2 rounded px-2 py-2 text-[13px] font-semibold transition-colors ${
                          isActive
                            ? "bg-primary text-primary-content shadow-sm"
                            : "text-base-content/70 hover:bg-primary/10 hover:text-base-content"
                        }`
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <item.icon size={18} />
                          <span>{item.label}</span>
                          {badgeValue > 0 && (
                            <span
                              className={`tk-mono ml-auto inline-flex min-w-[20px] items-center justify-center rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums ${
                                isActive
                                  ? "bg-primary-content/20 text-primary-content"
                                  : "bg-primary text-primary-content"
                              }`}
                            >
                              {badgeValue > 99 ? "99+" : badgeValue}
                            </span>
                          )}
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className="flex items-center gap-2 border-t border-base-content/10 p-4">
        <span className="h-2 w-2 rounded-full bg-primary" />
        <span className="tk-mono text-xs text-base-content/60">System online</span>
      </div>
    </aside>
  );
};

export { CommandSidebar };
export default CommandSidebar;
