"use client";

import { motion } from "motion/react";

/**
 * Brand mark + word across the full page width in a hairline weight. Only the top part of the letters shows:
 * the box is cropped on purpose and the footer ends exactly at the crop, so there is no space below it.
 * It rises in on scroll, then a soft highlight sweeps across it on a loop.
 */
export function FooterWordmark() {
  return (
    <div aria-hidden className="pointer-events-none h-[11.6vw] w-full select-none overflow-hidden text-center">
      <motion.div
        initial={{ y: 48, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
        className="whitespace-nowrap pt-[1.1vw] text-[18.3vw] font-extralight leading-[0.85] tracking-tighter"
      >
        <span className="wordmark-logo" />
        <span className="wordmark-shimmer">OneStack</span>
      </motion.div>
    </div>
  );
}
