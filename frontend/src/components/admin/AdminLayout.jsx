
import { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export default function AdminLayout({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const toggleSidebar = () => {
    setIsCollapsed((prev) => !prev);
  };

  const openMobileSidebar = () => {
    setIsMobileOpen(true);
  };

  const closeMobileSidebar = () => {
    setIsMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex bg-[#f2f3ec]">

      {/* SIDEBAR */}
      <AdminSidebar
        isCollapsed={isCollapsed}
        isMobileOpen={isMobileOpen}
        onToggle={toggleSidebar}
        onClose={closeMobileSidebar}
      />

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0">

        <AdminTopbar
          onMenuClick={openMobileSidebar}
        />

        <main className="p-5 lg:p-7">
          {children}
        </main>

      </div>
    </div>
  );
}