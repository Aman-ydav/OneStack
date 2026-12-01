"use client";

import { useEffect, useRef, useState } from "react";
import { Layers } from "lucide-react";

/** The OneStack mark. Uses /public/logo-mark.svg when present, a built-in mark until then. */
export function LogoMark({ size = 24 }: { size?: number }) {
  const ref = useRef<HTMLImageElement>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setOk(false);
  }, []);
  if (ok) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img ref={ref} src="/logo-mark.svg" width={size} height={size} alt="" draggable={false} onError={() => setOk(false)} style={{ width: size, height: size }} />
    );
  }
  return (
    <span className="grid place-items-center rounded-lg bg-gradient-to-br from-indigo-500 to-cyan-400" style={{ width: size, height: size }}>
      <Layers className="text-white" style={{ width: size * 0.58, height: size * 0.58 }} />
    </span>
  );
}

export function Logo({ size = 24 }: { size?: number }) {
  return (
    <span className="flex items-center gap-2">
      <LogoMark size={size} />
      <span>OneStack</span>
    </span>
  );
}
