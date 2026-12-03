import AdminSidebar from "./AdminSidebar";
import AdminTopbar from "./AdminTopbar";

export default function AdminLayout({ children }) {
  return (
    <div className="min-h-screen flex bg-[#f2f3ec]">

      <AdminSidebar />

      <div className="flex-1 min-w-0">
        <AdminTopbar />

        <main className="p-5 lg:p-7">
          {children}
        </main>
      </div>

    </div>
  );
}