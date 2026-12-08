import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import CommandSidebar from "../components/layout/CommandSidebar";
import CommandHeader from "../components/layout/CommandHeader";
import "./command-theme.css";

const FONT_LINK_ID = "tk-command-fonts";
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&family=Space+Grotesk:wght@500;600;700&display=swap";

const OwnerLayout = () => {
  const [isOpen, setIsOpen] = useState(false);
  const { pathname } = useLocation();

  // Load the command-center fonts once (system fonts are the fallback).
  useEffect(() => {
    if (document.getElementById(FONT_LINK_ID)) return;
    const link = document.createElement("link");
    link.id = FONT_LINK_ID;
    link.rel = "stylesheet";
    link.href = FONT_HREF;
    document.head.appendChild(link);
  }, []);

  // Close the mobile drawer whenever the page changes.
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  return (
    <div className="tk-shell flex min-h-screen bg-base-100 text-base-content">
      <CommandSidebar isOpen={isOpen} onClose={() => setIsOpen(false)} />

      {isOpen && (
        <button
          type="button"
          aria-label="Close menu"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-40 bg-base-300/70 lg:hidden"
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

export { OwnerLayout };
export default OwnerLayout;
