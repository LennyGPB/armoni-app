import { useEffect, useState } from "react";

/** Un nombre qui défile de 0 jusqu'à `value` (courte montée, qui ralentit à la fin). */
export function useCountUp(value: number, duration = 600) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const start = Date.now();
    let frame = requestAnimationFrame(function step() {
      const p = Math.min(1, (Date.now() - start) / duration);
      setShown(Math.round(value * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);
  return shown;
}
