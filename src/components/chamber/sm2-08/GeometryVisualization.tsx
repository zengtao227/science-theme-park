"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import { useLanguage } from "@/lib/i18n/math";

interface GeometryVisualizationProps {
  quest: any;
  inputs: Record<string, string>;
  checkStatus: { ok: boolean; correct: string } | null;
}

export default function GeometryVisualization({
  quest,
  inputs,
  checkStatus,
}: GeometryVisualizationProps) {
  const { t } = useLanguage();
  void inputs;
  const copy = t("sm2_08.geometry_visualization") as {
    width: string;
    height: string;
    no_data: string;
    geometry_verified: string;
    check_calculation: string;
    analyze_shape: string;
  };
  const shapeData = useMemo(() => {
    if (!quest) return null;
    
    // Determine shape type from quest
    const stage = typeof quest.stage === "string" ? quest.stage : "";
    
    return {
      stage,
      type: stage === "ANGLES" ? "triangle" : stage === "AREAS" ? "rectangle" : "circle"
    };
  }, [quest]);

  const renderShape = () => {
    if (!shapeData) return null;

    switch (shapeData.type) {
      case "triangle":
        return (
          <motion.g
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <polygon
              points="300,100 150,350 450,350"
              fill="none"
              stroke="#00e5ff"
              strokeWidth="3"
            />
            {/* Angle markers */}
            <circle cx="300" cy="100" r="20" fill="none" stroke="#39ff14" strokeWidth="2" />
            <circle cx="150" cy="350" r="20" fill="none" stroke="#39ff14" strokeWidth="2" />
            <circle cx="450" cy="350" r="20" fill="none" stroke="#39ff14" strokeWidth="2" />
            
            {/* Labels */}
            <text x="300" y="90" fill="#00e5ff" fontSize="16" textAnchor="middle">A</text>
            <text x="140" y="370" fill="#00e5ff" fontSize="16" textAnchor="middle">B</text>
            <text x="460" y="370" fill="#00e5ff" fontSize="16" textAnchor="middle">C</text>
          </motion.g>
        );

      case "rectangle":
        return (
          <motion.g
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <rect
              x="150"
              y="100"
              width="300"
              height="200"
              fill="none"
              stroke="#00e5ff"
              strokeWidth="3"
            />
            {/* Dimension lines */}
            <line x1="150" y1="320" x2="450" y2="320" stroke="#39ff14" strokeWidth="2" />
            <line x1="470" y1="100" x2="470" y2="300" stroke="#39ff14" strokeWidth="2" />
            
            {/* Labels */}
            <text x="300" y="340" fill="#39ff14" fontSize="14" textAnchor="middle">{copy.width}</text>
            <text x="490" y="200" fill="#39ff14" fontSize="14" textAnchor="middle">{copy.height}</text>
          </motion.g>
        );

      case "circle":
        return (
          <motion.g
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
          >
            <circle
              cx="300"
              cy="200"
              r="120"
              fill="none"
              stroke="#00e5ff"
              strokeWidth="3"
            />
            {/* Radius line */}
            <line x1="300" y1="200" x2="420" y2="200" stroke="#39ff14" strokeWidth="2" />
            <circle cx="300" cy="200" r="4" fill="#ff2d7d" />
            
            {/* Labels */}
            <text x="360" y="195" fill="#39ff14" fontSize="14" textAnchor="middle">r</text>
          </motion.g>
        );

      default:
        return null;
    }
  };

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
          {Array.from({ length: 13 }, (_, i) => (
            <line
              key={`v${i}`}
              x1={i * 50}
              y1={0}
              x2={i * 50}
              y2={400}
              stroke="rgba(255,255,255,0.03)"
              strokeWidth="1"
            />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <line
              key={`h${i}`}
              x1={0}
              y1={i * 50}
              x2={600}
              y2={i * 50}
              stroke="rgba(255,255,255,0.03)"
              strokeWidth="1"
            />
          ))}

          {/* Shape */}
          {renderShape()}

          {/* Success indicator */}
          {checkStatus?.ok && (
            <motion.circle
              cx="550"
              cy="50"
              r="20"
              fill="#39ff14"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: "spring", stiffness: 200 }}
            >
              <animate attributeName="opacity" values="1;0.5;1" dur="2s" repeatCount="indefinite" />
            </motion.circle>
          )}
        </svg>
      </div>

      <div className="text-xs text-white/60 font-mono text-center">
        {checkStatus ? (
          checkStatus.ok ? (
            <span className="text-green-400">✓ {copy.geometry_verified}</span>
          ) : (
            <span className="text-pink-400">✗ {copy.check_calculation}</span>
          )
        ) : (
          copy.analyze_shape
        )}
      </div>
    </div>
  );
}
