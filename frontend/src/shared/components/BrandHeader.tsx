import { motion } from "framer-motion";

interface BrandHeaderProps {
  subtitle?: string;
  compact?: boolean;
}

export default function BrandHeader({
  subtitle = "Direct peer-to-peer file sharing. Zero cloud storage.",
  compact = false,
}: BrandHeaderProps) {
  return (
    <div
      className={`text-center flex flex-col items-center ${compact ? "mb-6" : "mb-7"}`}
    >
      <div className="flex items-center justify-center gap-3 mb-2">
        <motion.div
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.35 }}
          className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/30"
        >
          <motion.div
            initial={{ x: -160, y: 160, opacity: 0, rotate: -135, scale: 0.6 }}
            animate={{ x: 0, y: 0, opacity: 1, rotate: 0, scale: 1 }}
            transition={{
              type: "spring",
              stiffness: 95,
              damping: 13,
              delay: 0.15,
            }}
            whileHover={{ rotate: 15, scale: 1.1 }}
          >
            <svg
              className="w-6 h-6 text-white transform -rotate-45"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2.5}
                d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
              />
            </svg>
          </motion.div>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, x: -8 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, delay: 0.1 }}
          className="text-3xl font-extrabold text-gray-900 tracking-tight"
        >
          AeroDrop
        </motion.h1>
      </div>

      <p className="text-sm text-gray-500">{subtitle}</p>
    </div>
  );
}
