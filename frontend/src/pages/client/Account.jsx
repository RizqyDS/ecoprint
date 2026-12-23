import { useNavigate, Link } from "react-router-dom";
import { FiUser, FiMail, FiPackage, FiLogOut, FiArrowRight } from "react-icons/fi";

import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";
import Topbar from "../../components/client/Topbar";

import { useAuth } from "../../context/useAuth";

export default function Account() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-background min-h-[70vh] py-16 md:py-24">
        <div className="container mx-auto px-4 lg:px-8 max-w-5xl">

          {/* PAGE HEADING */}
          <div className="mb-12">
            <p className="text-xs tracking-widest text-secondary mb-4">
              YOUR PERSONAL SPACE
            </p>

            <h1 className="text-4xl md:text-5xl font-primary text-secondary">
              My Account
            </h1>

            <p className="text-sm text-secondary/70 mt-4 leading-7">
              Welcome back, {user?.name || "Customer"}.
              Manage your account and keep track of your orders.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

            {/* ACCOUNT INFORMATION */}
            <section className="md:col-span-2 border border-secondary/20 p-6 md:p-8">
              <div className="flex items-center gap-3 mb-8">
                <FiUser size={22} className="text-secondary" />

                <h2 className="text-2xl font-primary text-secondary">
                  Account Information
                </h2>
              </div>

              <div className="space-y-6">

                <div>
                  <p className="text-xs text-secondary/60 mb-2">
                    FULL NAME
                  </p>

                  <div className="flex items-center gap-3 text-secondary">
                    <FiUser size={17} />
                    <p className="text-sm">
                      {user?.name || "-"}
                    </p>
                  </div>
                </div>

                <div className="border-t border-secondary/10" />

                <div>
                  <p className="text-xs text-secondary/60 mb-2">
                    EMAIL ADDRESS
                  </p>

                  <div className="flex items-center gap-3 text-secondary">
                    <FiMail size={17} />
                    <p className="text-sm break-all">
                      {user?.email || "-"}
                    </p>
                  </div>
                </div>

                <div className="border-t border-secondary/10" />

                <div>
                  <p className="text-xs text-secondary/60 mb-2">
                    ACCOUNT TYPE
                  </p>

                  <p className="text-sm text-secondary capitalize">
                    Customer
                  </p>
                </div>

              </div>
            </section>

            {/* ACCOUNT MENU */}
            <aside className="flex flex-col gap-4">

              <Link
                to="/account/orders"
                className="group border border-secondary/20 p-6 hover:bg-secondary hover:text-background transition"
              >
                <div className="flex items-center justify-between mb-5">
                  <FiPackage size={23} />

                  <FiArrowRight
                    size={18}
                    className="group-hover:translate-x-1 transition"
                  />
                </div>

                <h3 className="text-xl font-primary">
                  My Orders
                </h3>

                <p className="text-xs mt-2 opacity-70 leading-5">
                  View your order history and order status.
                </p>
              </Link>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center justify-between border border-secondary/20 p-6 text-secondary hover:bg-secondary hover:text-background transition text-left"
              >
                <div>
                  <h3 className="text-xl font-primary">
                    Sign Out
                  </h3>

                  <p className="text-xs mt-2 opacity-70">
                    Log out from your account.
                  </p>
                </div>

                <FiLogOut size={20} />
              </button>

            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
