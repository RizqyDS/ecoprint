import { Link } from "react-router-dom";
import { FiSun, FiHeart, FiFeather } from "react-icons/fi";
import { motion } from "framer-motion";

import StoryHero from "../../assets/story/story-hero.png";
import StoryProcess from "../../assets/story/story-process.png";
import StoryTable from "../../assets/story/story-table.png";

import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";

// Animation variants
const fadeUp = {
  hidden: {
    opacity: 0,
    y: 35,
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.7,
      ease: "easeOut",
    },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.2,
    },
  },
};

const imageReveal = {
  hidden: {
    opacity: 0,
    scale: 1.05,
  },
  visible: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 1,
      ease: "easeOut",
    },
  },
};

export default function Story() {
  const principles = [
    {
      icon: <FiSun size={22} />,
      title: "Nature, not a pattern.",
      description:
        "Real leaves leave their own impressions. We celebrate the little variations that make a piece entirely its own.",
    },
    {
      icon: <FiHeart size={22} />,
      title: "Craft, not a production line.",
      description:
        "From arranging leaves to finishing an edge, every piece passes through caring hands in our studio.",
    },
    {
      icon: <FiFeather size={22} />,
      title: "Less, but more meaningful.",
      description:
        "Natural fibres, small batches and plastic-free packaging. Considered choices, made at every step.",
    },
  ];

  return (
    <main className="bg-[#f7f5ef] text-[#294637]">
      <Topbar />
      <Navbar />

      {/* HERO SECTION */}
      <section className="container mx-auto px-4 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 items-center">
          {/* HERO CONTENT */}
          <motion.div
            className="py-16 lg:py-24 lg:pr-16"
            initial="hidden"
            animate="visible"
            variants={staggerContainer}
          >
            {/* BREADCRUMB */}
            <motion.p
              variants={fadeUp}
              className="text-[11px] tracking-wider text-[#85877b] mb-7"
            >
              <Link
                to="/"
                className="hover:text-[#294637] hover:underline transition-colors"
              >
                Home
              </Link>
              <span className="mx-2">/</span>
              <span className="text-[#294637]">Our Story</span>
            </motion.p>

            <motion.h1
              variants={fadeUp}
              className="font-primary text-5xl md:text-6xl lg:text-7xl leading-[1.05] max-w-xl"
            >
              A handful of leaves. A world of possibility.
            </motion.h1>

            <motion.p
              variants={fadeUp}
              className="text-sm text-[#85877b] leading-7 max-w-md mt-7"
            >
              We're a small botanical studio in Bandung, Indonesia, making
              everyday pieces with a little more meaning. Slowly, thoughtfully,
              and always in conversation with nature.
            </motion.p>

            <motion.p
              variants={fadeUp}
              className="text-[10px] uppercase tracking-wide mt-7"
            >
              Made by hand. Guided by nature.
            </motion.p>
          </motion.div>

          {/* HERO IMAGE */}
          <motion.div
            className="h-[350px] md:h-[480px] lg:h-[560px] overflow-hidden"
            variants={imageReveal}
            initial="hidden"
            animate="visible"
          >
            <motion.img
              src={StoryHero}
              alt="Ecoprint artisan working in the studio"
              className="w-full h-full object-cover"
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            />
          </motion.div>
        </div>
      </section>

      {/* OUR BEGINNING */}
      <section className="container mx-auto px-4 lg:px-8 py-20 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-20">
          <motion.div
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
          >
            <p className="text-[10px] uppercase tracking-wider text-[#85877b] mb-4">
              A small, natural beginning
            </p>

            <h2 className="font-primary text-3xl md:text-4xl leading-tight max-w-sm">
              It started with noticing.
            </h2>
          </motion.div>

          <motion.div
            className="space-y-5 text-sm text-[#85877b] leading-7"
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
          >
            <motion.p variants={fadeUp}>
              A fallen leaf. The shape of a fern. The colour left behind on a
              piece of cloth. Ecoprint began with a simple curiosity: what if
              the things we live with could hold onto these small moments?
            </motion.p>

            <motion.p variants={fadeUp}>
              In our Bandung studio, that curiosity became a practice. We gather
              leaves from what grows around us, arrange them on natural fibres,
              and let their own pigments tell the story. No printed pattern, no
              two pieces the same.
            </motion.p>

            <motion.p variants={fadeUp} className="text-[#294637]">
              Today, we still work in small batches. Because making less, with
              more care, feels like the most natural way forward.
            </motion.p>
          </motion.div>
        </div>
      </section>

      {/* QUOTE SECTION */}
      <section className="bg-[#ebe6d9]">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-center">
            {/* PROCESS IMAGE */}
            <motion.div
              className="h-[320px] md:h-[430px] lg:h-[470px] overflow-hidden"
              variants={imageReveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
            >
              <motion.img
                src={StoryProcess}
                alt="Hands arranging botanical leaves on fabric"
                className="w-full h-full object-cover"
                whileHover={{ scale: 1.04 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              />
            </motion.div>

            {/* QUOTE CONTENT */}
            <motion.div
              className="py-16 px-4 md:px-12 lg:px-16"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >
              <motion.p
                variants={fadeUp}
                className="text-[10px] uppercase tracking-wider text-[#85877b] mb-6"
              >
                From our hands to yours
              </motion.p>

              <motion.h2
                variants={fadeUp}
                className="font-primary text-3xl md:text-4xl leading-tight max-w-lg"
              >
                “The leaf is never just a material. It's our collaborator.”
              </motion.h2>

              <motion.p
                variants={fadeUp}
                className="text-sm text-[#85877b] leading-7 mt-6 max-w-lg"
              >
                Some days, the colour is softer. Other days, a tiny vein appears
                where we least expect it. We've learned to leave room for
                surprise. It's what makes every piece worth keeping.
              </motion.p>

              <motion.p variants={fadeUp} className="text-xs mt-5">
                Nadia Sari · Studio owner
              </motion.p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* OUR PRINCIPLES */}
      <section className="container mx-auto px-4 lg:px-8 py-20 lg:py-24">
        <motion.div
          className="mb-10"
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
        >
          <p className="text-[10px] uppercase tracking-wider text-[#85877b] mb-4">
            Rooted in care
          </p>

          <h2 className="font-primary text-3xl md:text-4xl">
            A quieter way of making.
          </h2>
        </motion.div>

        <motion.div
          className="grid grid-cols-1 md:grid-cols-3 gap-10 lg:gap-16"
          variants={staggerContainer}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          {principles.map((item) => (
            <motion.div
              key={item.title}
              variants={fadeUp}
              className="border-t border-[#e5e1d7] pt-6"
              whileHover={{ y: -6 }}
              transition={{ duration: 0.3 }}
            >
              <div className="text-[#526d59] mb-6">{item.icon}</div>

              <h3 className="font-primary text-xl md:text-2xl mb-4">
                {item.title}
              </h3>

              <p className="text-sm text-[#85877b] leading-7">
                {item.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* STORY CTA */}
      <section className="bg-[#e9eddf]">
        <div className="container mx-auto px-4 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 items-center">
            {/* CTA CONTENT */}
            <motion.div
              className="py-16 lg:py-20 lg:pr-16"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >
              <motion.p
                variants={fadeUp}
                className="text-[10px] uppercase tracking-wider text-[#85877b] mb-6"
              >
                Made to become part of your story
              </motion.p>

              <motion.h2
                variants={fadeUp}
                className="font-primary text-3xl md:text-4xl leading-tight max-w-md"
              >
                Small things. Lasting connections.
              </motion.h2>

              <motion.p
                variants={fadeUp}
                className="text-sm text-[#85877b] leading-7 max-w-md mt-5"
              >
                A scarf worn on a favourite walk. A table set for people you
                love. A notebook filled with things you don't want to forget.
                Our pieces are made for the moments that make life feel
                meaningful.
              </motion.p>

              <motion.div variants={fadeUp}>
                <Link
                  to="/process"
                  className="inline-flex items-center gap-5 bg-white text-[#294637] px-5 py-3 text-xs mt-7 hover:bg-[#294637] hover:text-white transition"
                >
                  Discover how we make
                  <span className="text-lg">↗</span>
                </Link>
              </motion.div>
            </motion.div>

            {/* CTA IMAGE */}
            <motion.div
              className="h-[320px] md:h-[430px] lg:h-[470px] overflow-hidden"
              variants={imageReveal}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2 }}
            >
              <motion.img
                src={StoryTable}
                alt="Botanical ecoprint table runner and natural products"
                className="w-full h-full object-cover"
                whileHover={{ scale: 1.04 }}
                transition={{ duration: 0.7, ease: "easeOut" }}
              />
            </motion.div>
          </div>

          {/* BOTTOM CTA */}
          <motion.div
            className="py-12 flex flex-col md:flex-row md:items-center justify-between gap-7"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
          >
            <div>
              <h2 className="font-primary text-2xl md:text-3xl">
                A little of our story, in your everyday.
              </h2>

              <p className="text-sm text-[#85877b] mt-3">
                Discover botanical pieces for your wardrobe, your home, your
                everyday.
              </p>
            </div>

            <Link
              to="/products"
              className="inline-flex items-center justify-center gap-5 bg-[#294637] text-white px-5 py-3 text-xs hover:bg-[#3b5b49] transition w-fit"
            >
              Explore the collection
              <span className="text-lg">↗</span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* NEWSLETTER */}
      <section className="bg-[#ebe6d9]">
        <div className="container mx-auto px-4 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >
              <p className="text-[10px] uppercase tracking-wider text-[#85877b] mb-4">
                Good things grow slowly
              </p>

              <h2 className="font-primary text-3xl md:text-4xl">
                A little nature in your inbox.
              </h2>

              <p className="text-sm text-[#85877b] mt-4">
                New collections, studio stories and thoughtful things. Not too
                often.
              </p>
            </motion.div>

            <motion.form
              onSubmit={(event) => event.preventDefault()}
              className="flex items-center border-b border-[#aaa99d] pb-3 gap-4"
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >
              <input
                type="email"
                placeholder="Your email address"
                aria-label="Your email address"
                className="w-full bg-transparent outline-none text-sm text-[#294637] placeholder:text-[#85877b]"
              />

              <button
                type="submit"
                className="text-xs whitespace-nowrap hover:opacity-60 transition"
              >
                Subscribe ↗
              </button>
            </motion.form>
          </div>

          <motion.p
            className="text-[10px] text-[#85877b] mt-5"
            variants={fadeUp}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.3 }}
          >
            By subscribing, you agree to our privacy policy. Unsubscribe
            anytime.
          </motion.p>
        </div>
      </section>

      <Footer />
    </main>
  );
}