const Footer = () => {
  return (
    <footer className="border-t border-tk-border bg-tk-surface font-ui">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-6 text-sm text-tk-muted sm:flex-row">
        <p>&copy; {new Date().getFullYear()} TurfKaro. All rights reserved.</p>
        <p>
          Built for multi-sport players &amp; turf owners. Developed by{" "}
          <a
            href="https://github.com/Abdulsheikhwahed"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-tk-accent hover:underline"
          >
            Abdul Wahed
          </a>
        </p>
      </div>
    </footer>
  );
};

export default Footer;
