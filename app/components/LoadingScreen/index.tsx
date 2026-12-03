import { useEffect, useRef, useState } from "react";
import logo from "~/assets/icon.svg";
import { ANIMATION_DURATION } from "~/constants";

export default function LoadingScreen({ open }: { open: boolean }) {
  const [shouldRender, setShouldRender] = useState(open),
    [visible, setVisible] = useState(open),
    [ripples, setRipples] = useState<number[]>([]),
    // The very first paint is instant; later cycles fade in from transparent.
    isFirstTime = useRef(true);

  useEffect(() => {
    if (open) {
      setShouldRender(true);
      let frame: number | undefined;

      if (isFirstTime.current) {
        setVisible(true);
      } else {
        // Mount transparent first, then transition to opaque on the next frame.
        frame = requestAnimationFrame(() => setVisible(true));
      }

      const interval = setInterval(() => {
        setRipples((prev) => [...prev.slice(-2), Date.now()]);
      }, 700);

      return () => {
        if (frame !== undefined) cancelAnimationFrame(frame);
        clearInterval(interval);
      };
    }

    isFirstTime.current = false;
    // Transition to transparent; unmount only once the transition has finished.
    setVisible(false);
    const timeout = setTimeout(() => {
      setShouldRender(false);
      setRipples([]);
    }, ANIMATION_DURATION);

    return () => clearTimeout(timeout);
  }, [open]);

  if (!shouldRender) return null;

  return (
    <div
      data-loading-overlay=""
      className="fixed inset-0 z-200 flex items-center justify-center bg-primary"
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${ANIMATION_DURATION}ms ease-out`,
      }}
    >
      <div className="relative w-48 h-48 flex items-center justify-center">
        {ripples.map((id) => (
          <div
            key={id}
            className="absolute inset-0 rounded-full border-2 border-side-1/50 animate-[ripple-effect_2s_cubic-bezier(0,0,0.2,1)_forwards]"
          />
        ))}

        <img
          src={logo}
          alt="Hood bin Adel Logo"
          className="w-22 h-22 relative z-10 object-contain animate-[pulse-logo_1.4s_infinite_ease-in-out]"
        />
      </div>
    </div>
  );
}
