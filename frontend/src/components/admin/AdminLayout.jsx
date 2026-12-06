import { useState, useEffect } from "react";

import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export default function AdminLayout({ children }) {
  // Ambil status sidebar yang tersimpan
  const [isCollapsed, setIsCollapsed] = useState(() => {
    return localStorage.getItem("adminSidebarCollapsed") === "true";
  });

  const [isMobileOpen, setIsMobileOpen] = useState(false);

  // Simpan status sidebar setiap kali berubah
  useEffect(() => {
    localStorage.setItem(
      "adminSidebarCollapsed",
      String(isCollapsed)
    );
  }, [isCollapsed]);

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

      <AdminSidebar
        isCollapsed={isCollapsed}
        isMobileOpen={isMobileOpen}
        onToggle={toggleSidebar}
        onClose={closeMobileSidebar}
      />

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