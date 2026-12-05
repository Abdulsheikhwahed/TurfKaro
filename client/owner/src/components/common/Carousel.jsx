import { useEffect, useState } from "react";

const Carousel = ({ slides = [], interval = 4000 }) => {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;

  useEffect(() => {
    if (paused || count < 2) return;
    const id = setInterval(() => setCurrent((i) => (i + 1) % count), interval);
    return () => clearInterval(id);
  }, [paused, count, interval]);

  if (count === 0) return null;

  const go = (i) => setCurrent((i + count) % count);

  return (
    <div
      className="relative w-full aspect-video overflow-hidden rounded-box shadow-xl"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {slides.map((src, i) => (
        <img
          key={i}
          src={src}
          alt={`Slide ${i + 1}`}
          aria-hidden={i !== current}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            i === current ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}

      {count > 1 && (
        <>
          <button
            onClick={() => go(current - 1)}
            className="btn btn-circle btn-sm absolute left-3 top-1/2 -translate-y-1/2 border-none bg-tk-accent text-tk-on-accent opacity-80 hover:brightness-95 hover:opacity-100"
            aria-label="Previous slide"
          >
            ❮
          </button>
          <button
            onClick={() => go(current + 1)}
            className="btn btn-circle btn-sm absolute right-3 top-1/2 -translate-y-1/2 border-none bg-tk-accent text-tk-on-accent opacity-80 hover:brightness-95 hover:opacity-100"
            aria-label="Next slide"
          >
            ❯
          </button>
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-2">
            {slides.map((_, i) => (
              <button
                key={i}
                onClick={() => go(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-2.5 rounded-full transition-all ${
                  i === current ? "w-6 bg-tk-accent" : "w-2.5 bg-tk-accent opacity-40"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
};

export default Carousel;
