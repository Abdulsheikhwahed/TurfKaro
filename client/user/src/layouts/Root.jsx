import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";

const Root = () => {
  return (
    <div className="relative z-10 flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-grow pt-24">
        <Outlet />
      </main>
    </div>
  );
};

export default Root;
