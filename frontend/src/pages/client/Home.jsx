import Footer from "../../components/client/Footer";
import Navbar from "../../components/client/Navbar";
import Topbar from "../../components/client/Topbar";

import { Link } from "react-router-dom";

const products = [
  {
    id: 1,
    image: "./src/assets/products/product-1.png",
    name: "Eucalyptus Silk Scarf",
    description: "Silk · Eucalyptus / rust",
    price: 68,
  },
  {
    id: 2,
    image: "./src/assets/products/product-2.png",
    name: "Fern Everyday Tote",
    description: "Organic cotton · Forest green",
    price: 42,
  },
  {
    id: 3,
    image: "./src/assets/products/product-3.png",
    name: "Botanical Table Runner",
    description: "Linen · Earth / olive",
    price: 54,
  },
  {
    id: 4,
    image: "./src/assets/products/product-4.png",
    name: "Leaf Impression Journal",
    description: "Handmade paper · Terracotta",
    price: 24,
  },
];

const journal = [
  {
    id: 1,
    image: "./src/assets/journal/journal-1.png",
    name: "The leaves that tell our story",
    description: "IN THE STUDIO · 6 MIN READ",
  },
  {
    id: 2,
    image: "./src/assets/journal/journal-2.png",
    name: "Caring for your botanical pieces",
    description: "CARE & KEEPING · 4 MIN READ",
  },
  {
    id: 3,
    image: "./src/assets/journal/journal-3.png",
    name: "A table inspired by the seasons",
    description: "SLOW LIVING · 5 MIN READ",
  },
];

export default function Home() {
  return (
    <>
      <Topbar />
      <Navbar />

      {/* HERO SECTION */}
      <section className="bg-primary py-12">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-12">
            {/* HERO CONTENT */}
            <div className="flex flex-col gap-6 text-secondary order-2 lg:order-1">
              <p className="text-[11px] md:text-[13px] font-secondary font-medium">
                BOTANICAL PRINTS. EVERYDAY POETRY.
              </p>

              <h1 className="text-5xl md:text-6xl xl:text-7xl font-primary leading-tight">
                Nature leaves an impression.
              </h1>

              <p className="text-sm md:text-base max-w-lg font-secondary leading-7">
                One leaf. One moment. One of a kind. Discover naturally dyed
                pieces that bring the quiet beauty of the outdoors into your
                everyday.
              </p>

              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to="/products"
                  className="bg-secondary text-primary py-3 px-5 rounded-md hover:opacity-90 transition"
                >
                  Explore the collection
                  <span className="ml-3">↗</span>
                </Link>

                <Link
                  to="/story"
                  className="text-secondary underline underline-offset-4 text-sm"
                >
                  Meet our craft
                </Link>
              </div>

              <div className="flex items-center gap-3 mt-4">
                <img
                  src="./src/assets/icons/flower.svg"
                  alt="Flower"
                  className="h-8 w-8"
                />

                <p className="text-xs md:text-sm font-secondary">
                  Small batches. Natural fibers. Never two alike.
                </p>
              </div>
            </div>

            {/* HERO IMAGE */}
            <div className="order-1 lg:order-2">
              <img
                src="./src/assets/img/hero.png"
                alt="Botanical ecoprint collection"
                className="w-full h-[350px] md:h-[500px] lg:h-[620px] object-cover"
              />
            </div>
          </div>

          {/* BRAND VALUES */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 py-8 border-b border-secondary/20">
            <div className="flex items-center gap-2">
              <img
                src="./src/assets/icons/vector.svg"
                alt=""
                className="w-5 h-5"
              />
              <p className="text-xs md:text-sm text-secondary">
                Printed with real leaves
              </p>
            </div>

            <div className="flex items-center gap-2">
              <img
                src="./src/assets/icons/hand-heart.svg"
                alt=""
                className="w-5 h-5"
              />
              <p className="text-xs md:text-sm text-secondary">
                Handcrafted in small batches
              </p>
            </div>

            <div className="flex items-center gap-2">
              <img
                src="./src/assets/icons/sprout.svg"
                alt=""
                className="w-5 h-5"
              />
              <p className="text-xs md:text-sm text-secondary">
                Natural dyes & fibers
              </p>
            </div>

            <div className="flex items-center gap-2">
              <img
                src="./src/assets/icons/package.svg"
                alt=""
                className="w-5 h-5"
              />
              <p className="text-xs md:text-sm text-secondary">
                Thoughtfully packaged
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="bg-primary py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col gap-6">
            <p className="text-[11px] text-secondary font-secondary">
              THE PIECES YOU COME BACK TO
            </p>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <h2 className="text-4xl md:text-5xl xl:text-6xl font-medium text-secondary font-primary max-w-3xl">
                Everyday things, extraordinary by nature.
              </h2>

              <Link
                to="/products"
                className="flex items-center justify-center gap-4 bg-transparent border border-secondary text-secondary py-3 px-4 rounded-md hover:bg-secondary hover:text-primary transition text-sm whitespace-nowrap"
              >
                Shop all pieces
                <img
                  src="./src/assets/icons/arrow.svg"
                  alt=""
                  className="w-4"
                />
              </Link>
            </div>

            {/* PRODUCT GRID */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-4">
              {products.map((product) => (
                <Link
                  to={`/products/${product.id}`}
                  key={product.id}
                  className="group flex flex-col"
                >
                  <div className="overflow-hidden">
                    <img
                      src={product.image}
                      alt={product.name}
                      className="w-full aspect-[4/5] object-cover group-hover:scale-105 transition duration-500"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 mt-4">
                    <h3 className="text-lg md:text-xl font-medium text-secondary font-primary">
                      {product.name}
                    </h3>

                    <p className="text-sm text-secondary whitespace-nowrap">
                      $ {product.price}
                    </p>
                  </div>

                  <p className="text-xs text-secondary/70 mt-2">
                    {product.description}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SUPPORT / HOME & LIVING */}
      <section className="bg-support py-16 lg:py-0">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-16">
            <div className="order-2 lg:order-1">
              <img
                src="./src/assets/support.png"
                alt="Botanical table runner"
                className="w-full h-[350px] md:h-[480px] lg:h-[520px] object-cover"
              />
            </div>

            <div className="flex flex-col gap-6 text-secondary order-1 lg:order-2">
              <p className="text-[11px] md:text-[13px]">
                A SOFTER KIND OF EVERYDAY
              </p>

              <h2 className="text-4xl md:text-5xl lg:text-6xl font-primary">
                Bring the outside in.
              </h2>

              <p className="text-sm md:text-base leading-7">
                A table set with stories. A corner made your own. Discover
                botanical textiles for a home that feels a little more alive.
              </p>

              <Link
                to="/products"
                className="mt-2 flex items-center justify-center gap-3 border border-secondary text-secondary w-fit py-3 px-5 rounded-md hover:bg-secondary hover:text-primary transition text-sm"
              >
                Explore home & living
                <img
                  src="./src/assets/icons/arrow.svg"
                  alt=""
                  className="w-4"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PROCESS SECTION */}
      <section className="bg-primary py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-12 mb-10">
            <div className="flex flex-col gap-4">
              <p className="text-xs text-secondary font-secondary">
                NO INK. NO SHORTCUTS. JUST NATURE.
              </p>

              <h2 className="text-4xl md:text-5xl font-primary text-secondary">
                From leaf to lasting impression.
              </h2>
            </div>

            <div className="flex flex-col justify-end gap-4">
              <p className="text-sm text-secondary leading-7">
                Ecoprinting is a slow conversation between plant and cloth.
                Leaves release their own pigments, leaving behind a beautiful
                record of the natural world.
              </p>

              <Link
                to="/process"
                className="flex items-center gap-3 text-secondary text-sm hover:underline w-fit"
              >
                Discover the Process
                <img
                  src="./src/assets/icons/arrow.svg"
                  alt=""
                  className="w-4"
                />
              </Link>
            </div>
          </div>

          <img
            src="./src/assets/process.png"
            alt="Ecoprinting process"
            className="w-full h-[300px] md:h-[450px] object-cover"
          />

          {/* PROCESS STEPS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mt-10">
            <div className="flex gap-5">
              <p className="text-[#A8694C] font-primary text-3xl md:text-4xl">
                01
              </p>

              <div className="flex flex-col gap-2">
                <h3 className="text-secondary font-primary text-xl md:text-2xl">
                  Gather mindfully
                </h3>

                <p className="text-secondary font-secondary text-sm leading-6">
                  Locally gathered leaves, chosen for their unique shapes and
                  natural pigments.
                </p>
              </div>
            </div>

            <div className="flex gap-5">
              <p className="text-[#A8694C] font-primary text-3xl md:text-4xl">
                02
              </p>

              <div className="flex flex-col gap-2">
                <h3 className="text-secondary font-primary text-xl md:text-2xl">
                  Arrange with care
                </h3>

                <p className="text-secondary font-secondary text-sm leading-6">
                  Each leaf placed by hand onto thoughtfully sourced natural
                  fibers.
                </p>
              </div>
            </div>

            <div className="flex gap-5">
              <p className="text-[#A8694C] font-primary text-3xl md:text-4xl">
                03
              </p>

              <div className="flex flex-col gap-2">
                <h3 className="text-secondary font-primary text-xl md:text-2xl">
                  Let nature work
                </h3>

                <p className="text-secondary font-secondary text-sm leading-6">
                  Bundled, steamed and slowly revealed. A print that can never
                  be repeated.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* OUR STORY */}
      <section className="bg-background py-16 lg:py-0">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-center gap-10 lg:gap-16">
            <div className="flex flex-col gap-6 text-secondary">
              <p className="text-[11px] md:text-[13px]">ROOTED IN CARE</p>

              <h2 className="text-4xl md:text-5xl lg:text-6xl font-primary">
                Made by hands. Guided by nature.
              </h2>

              <p className="text-sm md:text-base leading-7">
                We’re a small botanical studio in Bandung, Indonesia, finding
                beauty in what grows around us. What began with a handful of
                leaves is now a practice of making less, more meaningfully.
              </p>

              <p className="text-sm md:text-base leading-7">
                Every piece supports local craft, celebrates natural materials,
                and carries a little of our story into yours.
              </p>

              <Link
                to="/story"
                className="mt-2 flex items-center justify-center gap-3 border border-secondary text-secondary w-fit py-3 px-5 rounded-md hover:bg-secondary hover:text-primary transition text-sm"
              >
                Our story
                <img
                  src="./src/assets/icons/arrow.svg"
                  alt=""
                  className="w-4"
                />
              </Link>
            </div>

            <div>
              <img
                src="./src/assets/story.png"
                alt="Ecoprint studio"
                className="w-full h-[350px] md:h-[480px] lg:h-[520px] object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* TESTIMONIAL */}
      <section className="bg-primary py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="max-w-4xl mx-auto flex flex-col items-center text-center gap-6">
            <p className="text-[11px] text-secondary">
              A LITTLE LOVE, NATURALLY
            </p>

            <img
              src="./src/assets/icons/rating.svg"
              alt="Five star rating"
              className="w-28"
            />

            <h2 className="text-2xl md:text-3xl lg:text-4xl font-primary text-secondary leading-relaxed">
              “It feels like wearing a small piece of the forest. The detail in
              every leaf is even more beautiful in person.”
            </h2>

            <p className="text-xs text-secondary">
              Maya R. · Eucalyptus Silk Scarf · Verified purchase
            </p>

            <p className="text-xs text-secondary/70">
              4.9 / 5 from 128 thoughtful reviews
            </p>
          </div>
        </div>
      </section>

      {/* JOURNAL */}
      <section className="bg-primary py-20">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="flex flex-col gap-6">
            <p className="text-[11px] text-secondary font-secondary">
              THE ECOPRINT JOURNAL
            </p>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <h2 className="text-4xl md:text-5xl xl:text-6xl font-medium text-secondary font-primary">
                Notes from a slower life.
              </h2>

              <Link
                to="/journal"
                className="flex items-center justify-center gap-4 bg-transparent border border-secondary text-secondary py-3 px-4 rounded-md hover:bg-secondary hover:text-primary transition text-sm whitespace-nowrap"
              >
                Read the Journal
                <img
                  src="./src/assets/icons/arrow.svg"
                  alt=""
                  className="w-4"
                />
              </Link>
            </div>

            {/* JOURNAL GRID */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
              {journal.map((item) => (
                <Link
                  to="/journal"
                  key={item.id}
                  className="group flex flex-col"
                >
                  <div className="overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition duration-500"
                    />
                  </div>

                  <p className="text-[10px] text-secondary mt-4">
                    {item.description}
                  </p>

                  <div className="flex items-center justify-between gap-3 mt-3">
                    <h3 className="text-xl md:text-2xl font-medium text-secondary font-primary">
                      {item.name}
                    </h3>

                    <img
                      src="./src/assets/icons/arrow.svg"
                      alt=""
                      className="w-4 shrink-0"
                    />
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="bg-support py-16">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-16">
            <div className="flex flex-col gap-5">
              <p className="text-[11px] md:text-[13px] text-secondary">
                GOOD THINGS GROW SLOWLY
              </p>

              <h2 className="text-4xl md:text-5xl lg:text-6xl font-primary text-secondary">
                A little nature in your inbox.
              </h2>

              <p className="text-sm text-secondary leading-7">
                New collections, studio stories and thoughtful things. Not too
                often.
              </p>
            </div>

            <div className="flex flex-col justify-center gap-5">
              <label
                htmlFor="newsletter-email"
                className="text-sm text-secondary"
              >
                Your email address
              </label>

              <form
                onSubmit={(e) => e.preventDefault()}
                className="flex items-center gap-3 border-b border-secondary"
              >
                <input
                  id="newsletter-email"
                  type="email"
                  placeholder="Enter your email"
                  required
                  className="w-full bg-transparent py-3 outline-none text-sm text-secondary placeholder:text-secondary/50"
                />

                <button
                  type="submit"
                  className="text-sm text-secondary whitespace-nowrap hover:underline cursor-pointer"
                >
                  Subscribe ↗
                </button>
              </form>

              <p className="text-[11px] text-secondary/70 leading-5">
                By subscribing, you agree to our privacy policy. Unsubscribe
                anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </>
  );
}
