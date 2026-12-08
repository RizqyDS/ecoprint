import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { FiArrowUpRight, FiPlus } from "react-icons/fi";

import Topbar from "../../components/client/Topbar";
import Navbar from "../../components/client/Navbar";
import Footer from "../../components/client/Footer";

import JournalHero from "../../assets/journal/journal-hero.png";
import JournalCare from "../../assets/journal/journal-care.png";
import JournalTable from "../../assets/journal/journal-table.png";
import JournalStudio from "../../assets/journal/journal-studio.png";
import JournalLeaves from "../../assets/journal/journal-leaves.png";
import JournalNotes from "../../assets/journal/journal-notes.png";
import JournalScarf from "../../assets/journal/journal-scarf.png";

// Animation variants
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: "easeOut" },
  },
};

const imageReveal = {
  hidden: { opacity: 0, scale: 1.04 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.9, ease: "easeOut" },
  },
};

const staggerContainer = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.15 },
  },
};

// Journal categories
const categories = [
  "All stories",
  "In the studio",
  "Care & keeping",
  "Slow living",
  "Material notes",
];

// Featured article
const featuredStory = {
  category: "In the studio",
  readTime: "6 min read",
  title: "The leaves that tell our story",
  description:
    "Eucalyptus, fern, and a few familiar faces from our neighbourhood. Meet the plants that leave their mark on everything we make.",
  date: "October 16, 2026",
  author: "By Ecoprint Studio",
  image: JournalHero,
};

// Journal articles
const journalStories = [
  {
    id: 1,
    category: "Care & keeping",
    readTime: "4 min read",
    title: "Caring for your botanical pieces",
    description:
      "A few gentle rituals to keep your natural colours and fibres beautiful for years.",
    date: "October 12, 2026",
    image: JournalCare,
  },
  {
    id: 2,
    category: "Slow living",
    readTime: "5 min read",
    title: "A table inspired by the seasons",
    description:
      "Gathered greenery, favourite ceramics, and a little room for the unexpected.",
    date: "October 8, 2026",
    image: JournalTable,
  },
  {
    id: 3,
    category: "In the studio",
    readTime: "7 min read",
    title: "An ordinary day, made slowly",
    description:
      "Come behind the studio door for a day of gathering, bundling and quiet discovery.",
    date: "October 3, 2026",
    image: JournalStudio,
  },
  {
    id: 4,
    category: "Material notes",
    readTime: "5 min read",
    title: "The quiet beauty of natural fibres",
    description:
      "Why silk, linen and organic cotton feel so at home with a botanical print.",
    date: "September 26, 2026",
    image: JournalLeaves,
  },
  {
    id: 5,
    category: "Slow living",
    readTime: "3 min read",
    title: "Little things worth writing down",
    description:
      "A notebook, a fallen leaf, a few unhurried minutes. Making space to notice.",
    date: "September 19, 2026",
    image: JournalNotes,
  },
  {
    id: 6,
    category: "Care & keeping",
    readTime: "4 min read",
    title: "One scarf, a few everyday stories",
    description:
      "Around your shoulders, in your hair, or tied to a favourite bag. Make it your own.",
    date: "September 12, 2026",
    image: JournalScarf,
  },
  {
    id: 7,
    category: "In the studio",
    readTime: "5 min read",
    title: "Finding inspiration in the garden",
    description:
      "A closer look at the leaves, flowers and little details that inspire our work.",
    date: "September 5, 2026",
    image: JournalLeaves,
  },
  {
    id: 8,
    category: "Material notes",
    readTime: "4 min read",
    title: "A closer look at botanical colours",
    description:
      "Every leaf has its own character. Discover the beauty of naturally made impressions.",
    date: "August 28, 2026",
    image: JournalHero,
  },
  {
    id: 9,
    category: "Slow living",
    readTime: "3 min read",
    title: "Making room for little moments",
    description:
      "Simple ways to slow down, reconnect with nature and appreciate everyday things.",
    date: "August 20, 2026",
    image: JournalTable,
  },
];

export default function Journal() {
  const [activeCategory, setActiveCategory] = useState("All stories");
  const [sortOption, setSortOption] = useState("newest");
  const [visibleCount, setVisibleCount] = useState(6);

  // Filter and sort articles
  const filteredStories = useMemo(() => {
    let result = [...journalStories];

    if (activeCategory !== "All stories") {
      result = result.filter((story) => story.category === activeCategory);
    }

    result.sort((a, b) => {
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);

      return sortOption === "newest" ? dateB - dateA : dateA - dateB;
    });

    return result;
  }, [activeCategory, sortOption]);

  const visibleStories = filteredStories.slice(0, visibleCount);

  const handleCategoryChange = (category) => {
    setActiveCategory(category);
    setVisibleCount(6);
  };

  const handleSortChange = (event) => {
    setSortOption(event.target.value);
    setVisibleCount(6);
  };

  const handleLoadMore = () => {
    setVisibleCount((previous) => previous + 3);
  };

  return (
    <>
      <Topbar />
      <Navbar />

      <main className="bg-primary text-secondary overflow-hidden">
        {/* =========================
            JOURNAL INTRO
        ========================= */}
        <section className="container mx-auto px-5 lg:px-10 pt-10 pb-10 lg:pt-12 lg:pb-14">
          {/* Breadcrumb */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="text-[10px] tracking-wide uppercase text-secondary/60 mb-8"
          >
            <Link to="/" className="hover:text-secondary transition">
              Home
            </Link>
            <span className="mx-2">/</span>
            <span>Journal</span>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-end">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              className="lg:col-span-8"
            >
              <p className="text-[10px] tracking-widest uppercase text-secondary/60 mb-4">
                The Ecoprint Journal
              </p>

              <h1 className="font-primary text-4xl sm:text-5xl lg:text-6xl xl:text-7xl leading-[1.1]">
                Notes from a slower life.
              </h1>
            </motion.div>

            <motion.p
              variants={fadeUp}
              initial="hidden"
              animate="visible"
              transition={{ delay: 0.15 }}
              className="lg:col-span-4 text-sm leading-7 text-secondary/65 max-w-md lg:pb-1"
            >
              Stories from the studio, things we've learned along the way, and
              small invitations to live a little closer to nature.
            </motion.p>
          </div>
        </section>

        {/* =========================
    FEATURED STORY
========================= */}
        <section className="w-full bg-secondary/10">
          <div className="container mx-auto px-5 lg:px-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              {/* Featured Image */}
              <motion.div
                variants={imageReveal}
                initial="hidden"
                animate="visible"
                className="lg:col-span-7 h-75 sm:h-105 lg:h-120 overflow-hidden"
              >
                <img
                  src={featuredStory.image}
                  alt={featuredStory.title}
                  className="w-full h-full object-cover hover:scale-105 transition-transform duration-1000"
                />
              </motion.div>

              {/* Featured Content */}
              <motion.div
                variants={fadeUp}
                initial="hidden"
                animate="visible"
                className="lg:col-span-5 flex flex-col justify-center px-7 py-10 sm:px-12 lg:px-14 lg:py-16"
              >
                <p className="text-[10px] uppercase tracking-wider text-secondary/60 mb-5">
                  {featuredStory.category} · {featuredStory.readTime}
                </p>

                <h2 className="font-primary text-3xl sm:text-4xl lg:text-5xl leading-tight mb-5">
                  {featuredStory.title}
                </h2>

                <p className="text-sm leading-7 text-secondary/65 mb-5 max-w-lg">
                  {featuredStory.description}
                </p>

                <p className="text-[10px] text-secondary/55 mb-7">
                  {featuredStory.date} · {featuredStory.author}
                </p>

                <a
                  href="#journal-stories"
                  className="inline-flex items-center justify-center gap-5 bg-white text-[#294b3b] px-5 py-3 text-xs font-medium w-fit hover:bg-[#294b3b] hover:text-white transition duration-300"
                >
                  Read the story
                  <FiArrowUpRight size={17} />
                </a>
              </motion.div>
            </div>
          </div>
        </section>

        {/* =========================
            JOURNAL ARTICLES
        ========================= */}
        <section
          id="journal-stories"
          className="container mx-auto px-5 lg:px-10 pt-12 lg:pt-16 pb-16 lg:pb-20"
        >
          {/* Category filter and sorting */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 border-b border-secondary/10 pb-5 mb-8">
            <div className="flex items-center gap-6 overflow-x-auto pb-2 lg:pb-0">
              {categories.map((category) => (
                <button
                  key={category}
                  onClick={() => handleCategoryChange(category)}
                  className={`whitespace-nowrap text-xs pb-2 border-b transition duration-300 ${
                    activeCategory === category
                      ? "border-[#294b3b] text-[#294b3b] font-semibold"
                      : "border-transparent text-secondary/55 hover:text-secondary"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2 text-xs text-secondary/60 shrink-0">
              <label htmlFor="journal-sort">Sort:</label>

              <select
                id="journal-sort"
                value={sortOption}
                onChange={handleSortChange}
                className="bg-transparent outline-none cursor-pointer text-secondary"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </div>
          </div>

          {/* Article grid */}
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.1 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-10 lg:gap-y-12"
          >
            {visibleStories.map((story) => (
              <motion.article
                key={story.id}
                variants={fadeUp}
                className="group"
              >
                {/* Article image */}
                <div className="overflow-hidden aspect-4/3 mb-4">
                  <img
                    src={story.image}
                    alt={story.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  />
                </div>

                {/* Category */}
                <p className="text-[9px] uppercase tracking-wide text-secondary/55 mb-3">
                  {story.category} · {story.readTime}
                </p>

                {/* Title */}
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h3 className="font-primary text-xl sm:text-2xl leading-tight group-hover:text-[#557b62] transition-colors">
                    {story.title}
                  </h3>

                  <FiArrowUpRight
                    size={17}
                    className="shrink-0 mt-1 text-[#294b3b] group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform"
                  />
                </div>

                {/* Description */}
                <p className="text-xs leading-6 text-secondary/60 mb-3">
                  {story.description}
                </p>

                {/* Date */}
                <p className="text-[10px] text-secondary/55">{story.date}</p>
              </motion.article>
            ))}
          </motion.div>

          {/* Empty state */}
          {visibleStories.length === 0 && (
            <p className="text-center text-sm text-secondary/60 py-16">
              No stories found in this category.
            </p>
          )}

          {/* Load more */}
          <div className="flex flex-col items-start sm:flex-row sm:items-center sm:justify-between gap-5 mt-12">
            <p className="text-[10px] text-secondary/55">
              Showing{" "}
              {Math.min(visibleStories.length + 1, filteredStories.length + 1)}{" "}
              stories from our studio and beyond.
            </p>

            {visibleCount < filteredStories.length && (
              <button
                onClick={handleLoadMore}
                className="mx-auto sm:mx-0 inline-flex items-center gap-5 border border-secondary/20 px-6 py-3 text-xs hover:bg-[#294b3b] hover:text-white hover:border-[#294b3b] transition duration-300"
              >
                Load more stories
                <FiPlus size={15} />
              </button>
            )}
          </div>
        </section>

        {/* =========================
            QUOTE SECTION
        ========================= */}
        <motion.section
          variants={fadeUp}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.3 }}
          className="bg-background text-[#294b3b] py-16 lg:py-20"
        >
          <div className="container mx-auto px-5 lg:px-10 flex flex-col sm:flex-row items-center justify-center gap-6 lg:gap-10">
            <span className="font-primary text-5xl text-[#9aaa8a] leading-none">
              “
            </span>

            <div>
              <h2 className="font-primary text-2xl sm:text-3xl lg:text-4xl leading-snug text-center sm:text-left">
                The more we slow down, the more there is to notice.
              </h2>

              <p className="text-[9px] uppercase tracking-wide mt-4 text-[#294b3b]/70 text-center sm:text-left">
                A note from our Tangerang studio
              </p>
            </div>
          </div>
        </motion.section>

        {/* =========================
            NEWSLETTER
        ========================= */}
        <section className="bg-secondary/10 py-16 lg:py-20">
          <div className="container mx-auto px-5 lg:px-10 grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              <p className="text-[9px] uppercase tracking-widest text-secondary/55 mb-4">
                Good things grow slowly
              </p>

              <h2 className="font-primary text-3xl sm:text-4xl mb-4">
                A little nature in your inbox.
              </h2>

              <p className="text-xs leading-6 text-secondary/60">
                New collections, studio stories and thoughtful things. Not too
                often.
              </p>
            </motion.div>

            <motion.form
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              onSubmit={(event) => event.preventDefault()}
              className="w-full"
            >
              <div className="flex items-center border-b border-secondary/50 pb-3 gap-4">
                <input
                  type="email"
                  required
                  placeholder="Your email address"
                  className="w-full bg-transparent outline-none text-xs placeholder:text-secondary/50"
                />

                <button
                  type="submit"
                  className="flex items-center gap-2 text-xs whitespace-nowrap hover:text-[#78916e] transition"
                >
                  Subscribe
                  <FiArrowUpRight size={15} />
                </button>
              </div>

              <p className="text-[9px] text-secondary/50 mt-4">
                By subscribing, you agree to our privacy policy. Unsubscribe
                anytime.
              </p>
            </motion.form>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
