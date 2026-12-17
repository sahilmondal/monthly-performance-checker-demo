"use client";

import { motion } from "motion/react";
import { CRYSTAL_EASE, CRYSTAL_SPRING } from "@/components/motion/primitives";

/**
 * Illustration 1: Structured 3-dimension scoring calibration.
 * Three precision tracks with animated active calibration nodes.
 */
export function CalibrationIllustration() {
  const tracks = [
    { y: 44, fillPct: 0.78, color: "var(--chart-1)", delay: 0.1 },
    { y: 80, fillPct: 0.9, color: "var(--chart-2)", delay: 0.2 },
    { y: 116, fillPct: 0.66, color: "var(--chart-3)", delay: 0.3 },
  ];

  return (
    <svg
      viewBox="0 0 320 160"
      className="h-full w-full"
      role="img"
      aria-label="Three calibrated performance score tracks"
    >
      {/* Subtle architectural grid lines */}
      {[76, 132, 188, 244].map((x) => (
        <line
          key={x}
          x1={x}
          y1={24}
          x2={x}
          y2={136}
          stroke="var(--border)"
          strokeWidth="1"
          strokeDasharray="3 3"
          opacity="0.7"
        />
      ))}

      {tracks.map((t) => {
        const startX = 48;
        const width = 224;
        const nodeX = startX + width * t.fillPct;
        return (
          <g key={t.y}>
            {/* Label stub */}
            <rect x="24" y={t.y - 3} width="14" height="6" rx="3" fill="var(--muted-foreground)" opacity="0.3" />
            {/* Base rail */}
            <rect x={startX} y={t.y - 3} width={width} height="6" rx="3" fill="var(--muted)" />
            {/* Animated active fill */}
            <motion.rect
              x={startX}
              y={t.y - 3}
              height="6"
              rx="3"
              fill={t.color}
              initial={{ width: 0 }}
              whileInView={{ width: width * t.fillPct }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.65, delay: t.delay, ease: CRYSTAL_EASE }}
            />
            {/* Tick marks */}
            {[0.25, 0.5, 0.75].map((tick) => (
              <line
                key={tick}
                x1={startX + width * tick}
                y1={t.y - 5}
                x2={startX + width * tick}
                y2={t.y + 5}
                stroke="var(--card)"
                strokeWidth="1.5"
              />
            ))}
            {/* Active calibration handle */}
            <motion.circle
              cx={nodeX}
              cy={t.y}
              r="7.5"
              fill="var(--card)"
              stroke={t.color}
              strokeWidth="2.5"
              initial={{ scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ delay: t.delay + 0.35, ...CRYSTAL_SPRING }}
            />
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Illustration 2: AI coaching & score-comment alignment.
 * Shorthand fragments flow through a faceted prism into structured, verified feedback.
 */
export function AlignmentIllustration() {
  return (
    <svg
      viewBox="0 0 320 160"
      className="h-full w-full"
      role="img"
      aria-label="Rough shift notes refined into aligned feedback"
    >
      {/* Left shorthand fragments */}
      <g opacity="0.55">
        <rect x="26" y="48" width="54" height="6" rx="3" fill="var(--muted-foreground)" />
        <rect x="26" y="64" width="38" height="6" rx="3" fill="var(--muted-foreground)" />
        <rect x="26" y="80" width="60" height="6" rx="3" fill="var(--primary)" opacity="0.7" />
        <rect x="26" y="96" width="44" height="6" rx="3" fill="var(--muted-foreground)" />
      </g>

      {/* Connecting flow lines */}
      <motion.path
        d="M92 78 C 110 78, 114 78, 128 78"
        fill="none"
        stroke="var(--border)"
        strokeWidth="1.5"
        strokeDasharray="3 3"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.45, ease: CRYSTAL_EASE }}
      />
      <motion.path
        d="M174 78 C 190 78, 194 78, 208 78"
        fill="none"
        stroke="var(--primary)"
        strokeWidth="1.5"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.45, delay: 0.25, ease: CRYSTAL_EASE }}
      />

      {/* Center faceted prism */}
      <motion.g
        initial={{ scale: 0.85, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ delay: 0.12, ...CRYSTAL_SPRING }}
      >
        <path
          d="M151 50 L174 63.5 V92.5 L151 106 L128 92.5 V63.5 Z"
          fill="var(--primary)"
          opacity="0.12"
          stroke="var(--primary)"
          strokeWidth="1.5"
        />
        <path
          d="M151 58 L166 67 V89 L151 98 L136 89 V67 Z"
          fill="var(--primary)"
        />
        <path
          d="M151 58 L166 67 L151 78 L136 67 Z"
          fill="var(--chart-3)"
          opacity="0.85"
        />
        <path
          d="M151 78 L166 67 V89 L151 98 Z"
          fill="var(--chart-2)"
          opacity="0.75"
        />
      </motion.g>

      {/* Right structured feedback card + verified check */}
      <motion.g
        initial={{ opacity: 0, x: 8 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.45, delay: 0.3, ease: CRYSTAL_EASE }}
      >
        <rect
          x="210"
          y="38"
          width="86"
          height="82"
          rx="10"
          fill="var(--card)"
          stroke="var(--border)"
          strokeWidth="1.25"
        />
        <rect x="222" y="52" width="60" height="6" rx="3" fill="var(--foreground)" opacity="0.8" />
        <rect x="222" y="64" width="52" height="5" rx="2.5" fill="var(--muted-foreground)" opacity="0.45" />
        <rect x="222" y="75" width="56" height="5" rx="2.5" fill="var(--muted-foreground)" opacity="0.45" />
        <rect x="222" y="86" width="36" height="5" rx="2.5" fill="var(--muted-foreground)" opacity="0.45" />

        {/* Verification seal */}
        <circle cx="282" cy="106" r="10" fill="var(--score-exceptional)" />
        <path
          d="M277.5 106 L280.5 109 L286.5 103"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </motion.g>
    </svg>
  );
}

/**
 * Illustration 3: Continuous employee trajectory & growth milestones.
 * Smooth ascending Bezier curve across monthly checkpoints.
 */
export function TrajectoryIllustration() {
  const curve = "M 34 114 C 82 110, 108 92, 152 84 C 194 76, 224 52, 282 40";
  const area = `${curve} L 282 132 L 34 132 Z`;
  const nodes = [
    { cx: 34, cy: 114, delay: 0.15 },
    { cx: 114, cy: 93, delay: 0.28 },
    { cx: 196, cy: 70, delay: 0.41 },
    { cx: 282, cy: 40, delay: 0.54, active: true },
  ];

  return (
    <svg
      viewBox="0 0 320 160"
      className="h-full w-full"
      role="img"
      aria-label="Ascending monthly performance timeline"
    >
      <defs>
        <linearGradient id="landing-traj-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.16" />
          <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Baseline horizontal guides */}
      {[44, 88, 132].map((y) => (
        <line
          key={y}
          x1="24"
          y1={y}
          x2="296"
          y2={y}
          stroke="var(--border)"
          strokeWidth="1"
          opacity="0.7"
        />
      ))}

      {/* Soft area wash */}
      <motion.path
        d={area}
        fill="url(#landing-traj-fill)"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.55, delay: 0.15 }}
      />

      {/* Curve stroke */}
      <motion.path
        d={curve}
        fill="none"
        stroke="var(--primary)"
        strokeWidth="2.5"
        strokeLinecap="round"
        initial={{ pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.75, ease: CRYSTAL_EASE }}
      />

      {/* Milestone nodes */}
      {nodes.map((n) => (
        <motion.g
          key={n.cx}
          initial={{ scale: 0, opacity: 0 }}
          whileInView={{ scale: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.4 }}
          transition={{ delay: n.delay, ...CRYSTAL_SPRING }}
        >
          {n.active ? (
            <circle cx={n.cx} cy={n.cy} r="11" fill="var(--primary)" opacity="0.14" />
          ) : null}
          <circle
            cx={n.cx}
            cy={n.cy}
            r={n.active ? "5.5" : "4.5"}
            fill={n.active ? "var(--primary)" : "var(--card)"}
            stroke="var(--primary)"
            strokeWidth="2"
          />
        </motion.g>
      ))}
    </svg>
  );
}
