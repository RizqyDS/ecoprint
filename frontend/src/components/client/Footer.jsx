import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="bg-secondary text-primary pt-16 pb-7">
      <div className="container mx-auto px-4 lg:px-8">
        {/* FOOTER MAIN */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-16 pb-12">
          {/* BRAND */}
          <div className="flex flex-col gap-5">
            <Link to="/" className="w-fit">
              <h1 className="text-4xl font-primary text-primary">ecoprint</h1>
            </Link>

            <p className="text-support text-base leading-7 max-w-sm">
              A little closer to nature. Thoughtfully made botanical pieces for
              everyday living.
            </p>

            <p className="text-support text-sm">
              Handcrafted in Bandung, Indonesia.
            </p>
          </div>

          {/* EXPLORE */}
          <div className="flex flex-col gap-4">
            <h3 className="text-primary text-xs font-medium mb-1">EXPLORE</h3>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              All products
            </Link>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Wear & carry
            </Link>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Home & living
            </Link>

            <Link
              to="/products"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Gift cards
            </Link>
          </div>

          {/* OUR WORLD */}
          <div className="flex flex-col gap-4">
            <h3 className="text-primary text-xs font-medium mb-1">OUR WORLD</h3>

            <Link
              to="/story"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Our story
            </Link>

            <Link
              to="/process"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              The process
            </Link>

            <Link
              to="/journal"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Journal
            </Link>

            <Link
              to="/process"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Care guide
            </Link>
          </div>

          {/* HERE TO HELP */}
          <div className="flex flex-col gap-4">
            <h3 className="text-primary text-xs font-medium mb-1">
              HERE TO HELP
            </h3>

            <Link
              to="/shipping"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Shipping & returns
            </Link>

            <Link
              to="/checkout"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Track your order
            </Link>

            <Link
              to="/contact"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              Contact us
            </Link>

            <a
              href="mailto:hello@ecoprint.studio"
              className="text-primary text-sm hover:opacity-70 transition"
            >
              hello@ecoprint.studio
            </a>
          </div>
        </div>

        {/* DIVIDER */}
        <div className="border-t border-white/20" />

        {/* FOOTER BOTTOM */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-5 pt-10">
          <p className="text-support text-xs">
            © 2026 Ecoprint Studio. Made slowly, with care.
          </p>

          <div className="flex flex-wrap items-center gap-5">
            <a
              href="#"
              className="text-support text-xs hover:text-primary transition"
            >
              Instagram
            </a>

            <a
              href="#"
              className="text-support text-xs hover:text-primary transition"
            >
              Pinterest
            </a>

            <Link
              to="/privacy"
              className="text-support text-xs hover:text-primary transition"
            >
              Privacy policy
            </Link>

            <Link
              to="/terms"
              className="text-support text-xs hover:text-primary transition"
            >
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
