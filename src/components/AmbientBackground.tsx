import React from "react";

const PARTICLES = [
  { left: "8%", size: 3, duration: "19s", delay: "-4s", opacity: 0.35 },
  { left: "16%", size: 2, duration: "24s", delay: "-11s", opacity: 0.28 },
  { left: "24%", size: 4, duration: "21s", delay: "-7s", opacity: 0.25 },
  { left: "34%", size: 2, duration: "18s", delay: "-15s", opacity: 0.4 },
  { left: "43%", size: 3, duration: "26s", delay: "-3s", opacity: 0.24 },
  { left: "54%", size: 2, duration: "20s", delay: "-9s", opacity: 0.36 },
  { left: "63%", size: 3, duration: "23s", delay: "-14s", opacity: 0.3 },
  { left: "72%", size: 4, duration: "25s", delay: "-6s", opacity: 0.22 },
  { left: "81%", size: 2, duration: "17s", delay: "-12s", opacity: 0.38 },
  { left: "89%", size: 3, duration: "22s", delay: "-2s", opacity: 0.28 },
  { left: "95%", size: 2, duration: "27s", delay: "-16s", opacity: 0.32 },
  { left: "48%", size: 3, duration: "28s", delay: "-19s", opacity: 0.2 },
];

export function AmbientBackground() {
  return (
    <div className="ambient-bg" aria-hidden="true">
      <div className="ambient-orb ambient-orb-gold" />
      <div className="ambient-orb ambient-orb-sapphire" />
      <div className="ambient-orb ambient-orb-plum" />

      <div className="ambient-particles">
        {PARTICLES.map((p, idx) => (
          <span
            key={idx}
            className="ambient-particle"
            style={
              {
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                animationDuration: p.duration,
                animationDelay: p.delay,
                "--particle-opacity": p.opacity,
              } as React.CSSProperties
            }
          />
        ))}
      </div>
    </div>
  );
}
