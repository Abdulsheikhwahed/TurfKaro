
import { useState, useEffect } from "react";

const Carousel = ({ slides, children }) => {
  const [currentSlide, setCurrentSlide] = useState(0);

  // Automatically change slides every 4 seconds
  useEffect(() => {
    if (!slides || slides.length <= 1) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 4000);

    return () => clearInterval(interval);
  }, [slides.length]);

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setCurrentSlide(
      (prev) => (prev - 1 + slides.length) % slides.length
    );
  };

  return (
    <div className="relative w-full h-[550px] md:h-[650px] overflow-hidden">

      {/* Background Images */}
      {slides.map((slide, index) => (
        <div
          key={index}
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            index === currentSlide ? "opacity-100" : "opacity-0"
          }`}
        >
          <img
            src={slide}
            className="w-full h-full object-cover"
            alt={`Turf ${index + 1}`}
          />
        </div>
      ))}

      {/* Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#001a13] via-[#001a13]/85 to-transparent" />

      {/* Hero Content */}
      <div className="relative z-10 h-full flex items-center">
        {children}
      </div>

      {/* Navigation Buttons */}
      <div className="absolute z-20 flex justify-between left-4 right-4 md:left-8 md:right-8 top-1/2 -translate-y-1/2">
        <button
          onClick={prevSlide}
          className="btn btn-circle bg-black/50 border-none text-white hover:bg-black/80"
        >
          ❮
        </button>

        <button
          onClick={nextSlide}
          className="btn btn-circle bg-black/50 border-none text-white hover:bg-black/80"
        >
          ❯
        </button>
      </div>

    </div>
  );
};

export default Carousel;
