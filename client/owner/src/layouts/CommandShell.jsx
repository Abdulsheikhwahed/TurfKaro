import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import CommandSidebar from "../components/layout/CommandSidebar";
import CommandHeader from "../components/layout/CommandHeader";
import loadCommandFonts from "../utils/commandFonts";
import "./command-theme.css";

// Shared command-center shell used by both the owner and admin areas so the
// two sides of the product are visually identical.
const CommandShell = ({ groups, brandHref, brandSubtitle }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    loadCommandFonts();
  }, []);

  // Close the mobile drawer whenever the page changes.
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <div className="tk-shell flex min-h-screen text-base-content">
      <CommandSidebar
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        groups={groups}
        brandHref={brandHref}
        brandSubtitle={brandSubtitle}
      />

      {isOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setIsOpen(false)}
          className="cc-scrim fixed inset-0 z-40 lg:hidden"
        />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <CommandHeader onMenu={() => setIsOpen(true)} />
        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 pb-24 lg:p-6 lg:pb-24">
          <div className="tk-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default CommandShell;
