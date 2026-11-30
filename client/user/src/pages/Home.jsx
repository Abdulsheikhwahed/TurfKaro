import { Link } from "react-router-dom";
import { motion } from "motion/react";
import Carousel from "../components/common/Carousel";
import Footer from "../components/layout/Footer";
import useTurfData from "../hooks/useTurfData";
import TurfCard from "../components/turf/TurfCard";
import TurfCardSkeleton from "../components/ui/TurfCardSkeleton";
import ScrollBackground from "../components/common/ScrollBackground";
import { useSelector } from "react-redux";

import banner1 from "/banner-1.png";
import banner2 from "/banner-2.jpeg";
import banner3 from "/banner-3.jpeg";

const Home = () => {
  const isLoggedIn = useSelector((state) => state.auth.isLoggedIn);
  const { turfs, loading } = useTurfData();

  const slides = [banner1, banner2, banner3];

  return (
    <div className="min-h-screen bg-base-100 text-base-content">

      {/* Full Width Hero Banner */}
      <Carousel slides={slides}>
        <div className="container mx-auto px-8 md:px-16 lg:px-24">
          <div className="max-w-2xl">

            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="text-4xl md:text-6xl font-bold text-white leading-tight"
            >
              Welcome to TurfKaro
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="text-lg md:text-xl text-gray-200 py-6 max-w-xl"
            >
              Find your perfect turf. Book your next match.
              Play with your team.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5 }}
            >
              <Link
                to={isLoggedIn ? "/auth/turfs" : "/signup"}
                className="btn bg-lime text-green border-lime hover:brightness-95"
              >
                Get Started
              </Link>
            </motion.div>

          </div>
        </div>
      </Carousel>

      {/* Featured Turfs, with the sports icons drifting behind as you scroll */}
      <section className="relative overflow-hidden py-8">
      <ScrollBackground />
      <div className="relative z-10 container mx-auto p-4 animate-slide-in-left">

        <h2 className="text-3xl font-bold mb-6">
          Featured Turfs
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => (
                <TurfCardSkeleton key={`skeleton-${index}`} />
              ))
            : turfs
                .slice(0, 3)
                .map((turf) => (
                  <TurfCard key={turf._id} turf={turf} />
                ))}
        </div>

        <div className="text-center mt-8">
          <Link
            to={isLoggedIn ? "/auth/turfs" : "/turfs"}
            className="btn btn-primary"
          >
            View More Turfs
          </Link>
        </div>

      </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
