
import { FiArrowRight } from "react-icons/fi";

export default function Topbar() {
  return (
    <section className="bg-secondary text-white">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-center gap-3 py-2 text-[10px] md:text-xs">
          <p>
            A considered start. Take 20% off your first ecoprint product.
          </p>

          <span className="text-white/60 tracking-wider">
            USE
          </span>

          <span className="font-medium tracking-wider">
            WELCOME20
          </span>

          <FiArrowRight className="ml-1" size={16} />
        </div>
      </div>
    </section>
  );
}