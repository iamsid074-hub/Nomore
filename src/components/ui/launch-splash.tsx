"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const SPLASH_KEY = "nomore-splash-shown";

export function LaunchSplash() {
  const [visible, setVisible] = useState(false);
  const [phase, setPhase] = useState<"nomore" | "hiding">("nomore");

  useEffect(() => {
    try {
      if (sessionStorage.getItem(SPLASH_KEY)) return;
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {
      return;
    }

    queueMicrotask(() => setVisible(true));
    const t1 = setTimeout(() => setPhase("hiding"), 620);
    const t2 = setTimeout(() => setVisible(false), 1150);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#F7F8FA] text-[#17191E]"
        >
          <AnimatePresence mode="wait">
            {phase === "nomore" ? (
              <motion.div
                key="nomore"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16 }}
                className="flex items-baseline text-3xl font-bold tracking-[0.12em]"
              >
                <motion.span
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                >
                  NO
                </motion.span>
                <motion.span
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: 0.18,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="text-accent-blue"
                >
                  MORE
                </motion.span>
              </motion.div>
            ) : (
              <motion.p
                key="hiding"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="text-xl font-semibold tracking-tight text-text-secondary"
              >
                Hiding.
              </motion.p>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
