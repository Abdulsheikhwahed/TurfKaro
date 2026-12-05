import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { Footer } from "@components/common";

import banner1 from "/banner-1.png";
import banner2 from "/banner-2.jpeg";
import banner3 from "/banner-3.jpeg";

const slides = [banner1, banner2, banner3];

const Home = () => {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setCurrent((i) => (i + 1) % slides.length),
      5000
    );
    return () => clearInterval(id);
  }, []);

  return (
    <div className="bg-base-100 text-base-content">
      <section className="relative min-h-screen w-full overflow-hidden">
        {/* Background banners, crossfading automatically */}
        {slides.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            aria-hidden="true"
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
              i === current ? "opacity-100" : "opacity-0"
            }`}
          />
        ))}

        {/* Dark on the left (behind the text), fading out to the right */}
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-transparent" />
        {/* Soft dark band at the bottom so the dots stay readable */}
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/60 to-transparent" />

        {/* Text on top of the banner */}
        <div className="relative z-10 flex min-h-screen items-center px-6 pt-20 lg:px-16">
          <div className="max-w-xl text-white">
            <h1 className="text-5xl font-bold leading-tight lg:text-6xl">
              Welcome to TurfKaro
            </h1>
            <p className="py-6 text-lg text-white/90">
              Discover and book the best turf fields in your area. Whether
              you&#39;re planning a casual game or a tournament, TurfKaro has
              got you covered.
            </p>
            <Link to="/login" className="btn btn-primary btn-lg">
              Login
            </Link>
          </div>
        </div>

        {/* Slide dots */}
        <div className="absolute bottom-6 left-0 right-0 z-10 flex justify-center gap-2">
          {slides.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              aria-label={`Show banner ${i + 1}`}
              className={`h-2.5 rounded-full transition-all ${
                i === current ? "w-8 bg-tk-accent" : "w-2.5 bg-tk-accent opacity-40"
              }`}
            />
          ))}
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
