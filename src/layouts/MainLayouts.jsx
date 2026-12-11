
import { motion } from "framer-motion";
import Sidebar from "../components/Sidebar";
import Header from "../components/Header";

const pageVariants = {
  initial: {
    opacity: 0,
    y: 18,
    scale: 0.985,
  },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
  },
};

export default function MainLayout({ children }) {
  return (
    <div className="app-shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <Sidebar />

      <div className="main-area">
        <Header />

        <motion.main
          className="page-content"
          variants={pageVariants}
          initial="initial"
          animate="animate"
          transition={{
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
