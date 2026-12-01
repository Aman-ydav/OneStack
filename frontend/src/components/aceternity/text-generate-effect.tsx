"use client";

import { useEffect } from "react";
import { motion, stagger, useAnimate } from "motion/react";
import { cn } from "@/lib/utils";

/** Aceternity-style Text Generate Effect: words fade in one by one. */
export const TextGenerateEffect = ({
  words,
  className,
  delay = 0,
}: {
  words: string;
  className?: string;
  delay?: number;
}) => {
  const [scope, animate] = useAnimate();
  const list = words.split(" ");
  useEffect(() => {
    animate("span", { opacity: 1, filter: "blur(0px)" }, { duration: 0.7, delay: stagger(0.07, { startDelay: delay }) });
  }, [animate, delay]);
  return (
    <div className={cn("font-medium", className)}>
      <motion.div ref={scope}>
        {list.map((w, i) => (
          <motion.span key={w + i} className="opacity-0" style={{ filter: "blur(8px)" }}>
            {w}{" "}
          </motion.span>
        ))}
      </motion.div>
    </div>
  );
};
