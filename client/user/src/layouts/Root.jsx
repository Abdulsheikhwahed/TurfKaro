import { Outlet } from "react-router-dom";
import Navbar from "../components/layout/Navbar";

const Root = () => {
  return (
    <div className="flex flex-col min-h-screen bg-tk-bg">
      <Navbar />
      <main className="flex-grow pt-24">
        <Outlet />
      </main>
    </div>
  );
};

export default Root;
