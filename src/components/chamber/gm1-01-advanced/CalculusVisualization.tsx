"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/math";

interface CalculusVisualizationProps {
  quest: any;
  inputs: Record<string, string>;
  checkStatus: { ok: boolean; correct: string } | null;
}

export default function CalculusVisualization({
  quest,
  inputs,
  checkStatus,
}: CalculusVisualizationProps) {
  const { t } = useLanguage();
  void inputs;
  const copy = t("gm1_01_advanced.visualization") as {
    title: string;
    x_label: string;
    y_label: string;
    function_label: string;
    point_label: string;
    no_data: string;
    derivative_verified: string;
    check_calculation: string;
    ready_to_analyze: string;
  };
  // Parse function from LaTeX
  const functionData = useMemo(() => {
    if (!quest?.functionLatex) return null;
    
    // Extract coefficients and function type
    const latex = quest.functionLatex;
    return {
      latex,
      type: latex.includes("\\sin") ? "trig" : latex.includes("\\cos") ? "trig" : "polynomial"
    };
  }, [quest]);

  // Generate curve points
  const curvePoints = useMemo(() => {
    if (!functionData) return "";
    
    const points: string[] = [];
    const xMin = -2;
    const xMax = 4;
    const step = 0.05;
    
    for (let x = xMin; x <= xMax; x += step) {
      // Simple evaluation for visualization
      let y = 0;
      if (functionData.type === "trig") {
        y = (x * x + x) * Math.sin(x);
      } else {
        y = x * x - 2 * x + 1;
      }
      
      const sx = 50 + ((x - xMin) / (xMax - xMin)) * 500;
      const sy = 300 - y * 30;
      points.push(`${sx},${sy}`);
    }
    
    return points.join(" ");
  }, [functionData]);

  if (!quest) {
    return (
      <div className="w-full h-full flex items-center justify-center text-white/60 text-sm">
        {copy.no_data}
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[680px] flex-col gap-4">
      <div className="relative flex min-h-[680px] flex-1 items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-black/20 p-4">
        <svg
          viewBox="0 0 600 400"
          className="h-auto w-full max-w-[960px]"
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Grid */}
          {Array.from({ length: 11 }, (_, i) => (
            <line
              key={`v${i}`}
              x1={50 + i * 50}
              y1={50}
              x2={50 + i * 50}
              y2={350}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          ))}
          {Array.from({ length: 7 }, (_, i) => (
            <line
              key={`h${i}`}
              x1={50}
              y1={50 + i * 50}
              x2={550}
              y2={50 + i * 50}
              stroke="rgba(255,255,255,0.05)"
              strokeWidth="1"
            />
          ))}
          
          {/* Axes */}
          <line x1={50} y1={200} x2={550} y2={200} stroke="#00e5ff" strokeWidth="2" />
          <line x1={300} y1={50} x2={300} y2={350} stroke="#00e5ff" strokeWidth="2" />
          
          {/* Function curve */}
          <motion.polyline
            points={curvePoints}
            fill="none"
            stroke="#39ff14"
            strokeWidth="3"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.5, ease: "easeInOut" }}
          />
          
          {/* Derivative indicator */}
          {checkStatus?.ok && (
            <motion.circle
              cx={350}
              cy={150}
              r="8"
              fill="#ff2d7d"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.5 }}
            />
          )}
          
          {/* Labels */}
          <text x={540} y={205} fill="#00e5ff" fontSize="14" fontFamily="monospace">{copy.x_label}</text>
          <text x={305} y={60} fill="#00e5ff" fontSize="14" fontFamily="monospace">{copy.y_label}</text>
        </svg>
      </div>
      
      <div className="text-xs text-white/60 font-mono text-center">
        {checkStatus ? (
          checkStatus.ok ? (
            <span className="text-green-400">✓ {copy.derivative_verified}</span>
          ) : (
            <span className="text-pink-400">✗ {copy.check_calculation}</span>
          )
        ) : (
          copy.ready_to_analyze
        )}
      </div>
    </div>
  );
}
