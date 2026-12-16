import { useEffect, useState } from "react";

const initialsOf = (name = "") =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("") || "?";

const Avatar = ({
  src,
  name,
  className = "h-10 w-10",
  textClassName = "text-xs",
  shapeClass = "rounded-full",
  imgClassName = "",
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name ? `${name} avatar` : "Profile avatar"}
        className={`${className} ${shapeClass} shrink-0 object-cover ${imgClassName}`}
        onError={() => setFailed(true)}
      />
    );
  }

  return (
    <span
      className={`${className} ${shapeClass} ${textClassName} inline-flex shrink-0 items-center justify-center bg-primary/15 font-semibold text-primary`}
      aria-label={name ? `${name} avatar` : "Profile avatar"}
    >
      {initialsOf(name)}
    </span>
  );
};

export default Avatar;
