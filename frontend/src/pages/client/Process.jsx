
import { Link } from "react-router-dom";
import { motion } from "framer-motion";

import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";

import ProcessHero from "../../assets/process/process-hero.png";
import ProcessGather from "../../assets/process/process-gather.png";
import ProcessArrange from "../../assets/process/process-arrange.png";
import ProcessSteam from "../../assets/process/process-steam.png";
import ProcessReveal from "../../assets/process/process-reveal.png";
import ProcessDifference from "../../assets/process/process-difference.png";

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
      staggerChildren: 0.18,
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
      duration: 0.9,
      ease: "easeOut",
    },
  },
};

export default function Process() {
  const steps = [
    {
      number: "01",
      label: "IT BEGINS OUTSIDE",
      title: "Gather mindfully",
      description:
        "Eucalyptus, fern, and the plants growing around us. We gather locally and choose each leaf for its shape, texture and natural pigments. The season becomes part of the palette.",
      note: "A leaf's age, the weather and the soil all leave their mark.",
      image: ProcessGather,
      alt: "Fresh eucalyptus and fern leaves arranged on natural fabric",
      imagePosition: "left",
    },
    {
      number: "02",
      label: "A COMPOSITION, NEVER A COPY",
      title: "Arrange with care",
      description:
        "We prepare thoughtfully sourced silk, linen and organic cotton, then place every leaf by hand. Some arrangements feel wild; others leave a little more room to breathe.",
      note: "No ink. No digital patterns. Just real plants in contact with cloth.",
      image: ProcessArrange,
      alt: "Artisan arranging leaves on fabric by hand",
      imagePosition: "right",
    },
    {
      number: "03",
      label: "TIME IS PART OF THE CRAFT",
      title: "Let nature work",
      description:
        "The cloth is rolled into a snug bundle and gently steamed. Warmth, moisture and time help the leaves release their own pigments into the fibres. There are no shortcuts to this quiet transformation.",
      note: "We work in small batches, giving each bundle the time it needs.",
      image: ProcessSteam,
      alt: "Fabric bundles being steamed in a large pot",
      imagePosition: "left",
    },
    {
      number: "04",
      label: "THE MOMENT OF DISCOVERY",
      title: "Reveal, rinse, finish",
      description:
        "We open the bundle slowly, lift away the leaves, and discover what nature has left behind. Each piece is rinsed, dried and finished by hand before it is wrapped with care.",
      note: "The print you receive is yours alone. Never two alike.",
      image: ProcessReveal,
      alt: "Finished botanical ecoprint fabric hanging to dry",
      imagePosition: "right",
    },
  ];

  const faqs = [
    {
      question: "Will my piece look exactly like the photograph?",
      answer:
        "Every print has its own natural variations. The material, size and botanical palette stay the same; the arrangement and shades are unique.",
    },
    {
      question: "What gives the fabric its colour?",
      answer:
        "The leaves release their own pigments through contact with prepared natural fibres, warmth and moisture. We do not print with ink.",
    },
    {
      question: "Can I request a custom piece?",
      answer:
        "We welcome custom colours, considered gifts and small-batch orders. Write to hello@ecoprint.studio to start a conversation.",
    },
  ];

  const captions = [
    "Real leaves",
    "Natural fibres",
    "Small batches",
    "Never two alike",
  ];

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-[#f7f5ef] text-[#294637]">

        {/* HERO SECTION */}
        <section className="container mx-auto px-4 lg:px-8 pt-12 lg:pt-16">

          {/* HERO HEADING */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-end mb-8">

            {/* HERO TITLE */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              {/* BREADCRUMB */}
              <motion.p
                variants={fadeUp}
                className="text-[11px] tracking-wider text-[#85877b] mb-6"
              >
                <Link
                  to="/"
                  className="hover:text-[#294637] hover:underline transition-colors"
                >
                  Home
                </Link>

                <span className="mx-2">/</span>

                <span className="text-[#294637]">
                  The Process
                </span>
              </motion.p>

              <motion.h1
                variants={fadeUp}
                className="font-primary text-4xl sm:text-5xl md:text-6xl lg:text-7xl leading-[1.05] max-w-2xl"
              >
                From leaf to lasting impression.
              </motion.h1>
            </motion.div>

            {/* HERO DESCRIPTION */}
            <motion.div
              className="lg:pl-12 lg:pb-2"
              variants={staggerContainer}
              initial="hidden"
              animate="visible"
            >
              <motion.p
                variants={fadeUp}
                className="text-sm text-[#85877b] leading-6 max-w-md"
              >
                Ecoprinting is a slow conversation between plant and cloth.
                No ink. No shortcuts. Just nature, a little patience, and
                a pair of caring hands.
              </motion.p>

              <motion.a
                variants={fadeUp}
                href="#process-steps"
                className="inline-flex items-center gap-2 text-[11px] mt-4 hover:opacity-60 transition"
              >
                Follow the journey
                <span>↓</span>
              </motion.a>
            </motion.div>

          </div>

          {/* HERO IMAGE */}
          <motion.div
            className="h-[280px] sm:h-[380px] lg:h-[520px] overflow-hidden"
            variants={imageReveal}
            initial="hidden"
            animate="visible"
          >
            <motion.img
              src={ProcessHero}
              alt="Artisan creating botanical ecoprint on natural fabric"
              className="w-full h-full object-cover"
              whileHover={{ scale: 1.04 }}
              transition={{ duration: 0.7, ease: "easeOut" }}
            />
          </motion.div>

          {/* HERO IMAGE CAPTIONS */}
          <motion.div
            className="grid grid-cols-2 md:grid-cols-4 gap-4 py-5"
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
          >
            {captions.map((item) => (
              <motion.p
                key={item}
                variants={fadeUp}
                className="text-[9px] uppercase tracking-wider text-[#526d59]"
              >
                {item}
              </motion.p>
            ))}
          </motion.div>

        </section>

        {/* PROCESS STEPS */}
        <section
          id="process-steps"
          className="container mx-auto px-4 lg:px-8 py-10 lg:py-12"
        >
          <div className="space-y-12 lg:space-y-14">

            {steps.map((step) => (
              <div
                key={step.number}
                className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center"
              >

                {/* STEP IMAGE */}
                <motion.div
                  className={`h-[260px] sm:h-[340px] lg:h-[300px] xl:h-[340px] overflow-hidden ${
                    step.imagePosition === "right"
                      ? "lg:order-2"
                      : "lg:order-1"
                  }`}
                  variants={imageReveal}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.25 }}
                >
                  <motion.img
                    src={step.image}
                    alt={step.alt}
                    className="w-full h-full object-cover"
                    whileHover={{ scale: 1.04 }}
                    transition={{ duration: 0.7, ease: "easeOut" }}
                  />
                </motion.div>

                {/* STEP CONTENT */}
                <motion.div
                  className={`py-2 lg:px-3 ${
                    step.imagePosition === "right"
                      ? "lg:order-1"
                      : "lg:order-2"
                  }`}
                  variants={staggerContainer}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.3 }}
                >

                  <motion.div
                    variants={fadeUp}
                    className="flex items-center gap-4 mb-5"
                  >
                    <span className="font-primary text-2xl text-[#b66d4c]">
                      {step.number}
                    </span>

                    <span className="text-[9px] uppercase tracking-wider text-[#85877b]">
                      {step.label}
                    </span>
                  </motion.div>

                  <motion.h2
                    variants={fadeUp}
                    className="font-primary text-3xl md:text-4xl leading-tight mb-5"
                  >
                    {step.title}
                  </motion.h2>

                  <motion.p
                    variants={fadeUp}
                    className="text-sm text-[#85877b] leading-7 max-w-xl"
                  >
                    {step.description}
                  </motion.p>

                  <motion.div
                    variants={fadeUp}
                    className="border-t border-[#e5e1d7] mt-6 pt-4"
                  >
                    <p className="text-[11px] text-[#526d59] leading-5">
                      {step.note}
                    </p>
                  </motion.div>

                </motion.div>

              </div>
            ))}

          </div>
        </section>

        {/* DIFFERENCE SECTION */}
        <section className="bg-[#ebe6d9] mt-8">

          <div className="container mx-auto px-4 lg:px-8 py-16 lg:py-20">

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">

              {/* CONTENT */}
              <motion.div
                variants={staggerContainer}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.3 }}
              >
                <motion.p
                  variants={fadeUp}
                  className="text-[10px] uppercase tracking-wider text-[#85877b] mb-5"
                >
                  Nature doesn't repeat itself
                </motion.p>

                <motion.h2
                  variants={fadeUp}
                  className="font-primary text-3xl md:text-4xl lg:text-5xl leading-tight max-w-md"
                >
                  A little different. Entirely yours.
                </motion.h2>

                <motion.p
                  variants={fadeUp}
                  className="text-sm text-[#85877b] leading-7 max-w-md mt-6"
                >
                  A softer edge, an unexpected shade, the delicate line of a
                  leaf vein. These aren't imperfections. They're the
                  signatures of a print made by nature, not a machine.
                </motion.p>
              </motion.div>

              {/* IMAGE */}
              <motion.div
                className="h-[260px] sm:h-[340px] lg:h-[350px] overflow-hidden"
                variants={imageReveal}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.25 }}
              >
                <motion.img
                  src={ProcessDifference}
                  alt="Different botanical leaf prints on natural fabric"
                  className="w-full h-full object-cover"
                  whileHover={{ scale: 1.04 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                />
              </motion.div>

            </div>

          </div>

        </section>

        {/* CARE GUIDE & FAQ */}
        <section className="container mx-auto px-4 lg:px-8 py-20 lg:py-24">

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">

            {/* CARE GUIDE */}
            <motion.div
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >
              <motion.p
                variants={fadeUp}
                className="text-[10px] uppercase tracking-wider text-[#85877b] mb-5"
              >
                Made to be loved for years
              </motion.p>

              <motion.h2
                variants={fadeUp}
                className="font-primary text-3xl md:text-4xl leading-tight max-w-md"
              >
                A little care goes a long way.
              </motion.h2>

              <motion.p
                variants={fadeUp}
                className="text-sm text-[#85877b] leading-7 max-w-md mt-5"
              >
                Gently hand wash cold with pH-neutral soap. Dry in the shade.
                Avoid bleach and prolonged direct sunlight.
              </motion.p>

              <motion.div variants={fadeUp}>
                <Link
                  to="/process"
                  className="inline-flex items-center gap-5 border border-[#d9d5ca] bg-white px-5 py-3 text-xs mt-7 hover:bg-[#294637] hover:text-white transition"
                >
                  Read the care guide
                  <span className="text-lg">↗</span>
                </Link>
              </motion.div>
            </motion.div>

            {/* FAQ */}
            <motion.div
              className="divide-y divide-[#dedbd1] border-y border-[#dedbd1]"
              variants={staggerContainer}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >
              {faqs.map((faq) => (
                <motion.div
                  key={faq.question}
                  variants={fadeUp}
                  className="py-5"
                >
                  <h3 className="text-sm text-[#294637] mb-3">
                    {faq.question}
                  </h3>

                  <p className="text-xs text-[#85877b] leading-6">
                    {faq.answer}
                  </p>
                </motion.div>
              ))}
            </motion.div>

          </div>

        </section>

        {/* BOTTOM CTA */}
        <section className="bg-[#e9eddf]">

          <div className="container mx-auto px-4 lg:px-8 py-12">

            <motion.div
              className="flex flex-col md:flex-row md:items-center justify-between gap-7"
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.3 }}
            >

              <div>
                <h2 className="font-primary text-2xl md:text-3xl lg:text-4xl">
                  A little of our story, in your everyday.
                </h2>

                <p className="text-sm text-[#85877b] mt-3">
                  Discover botanical pieces for your wardrobe, your home,
                  your everyday.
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

      </main>

      <Footer />
    </>
  );
}