import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";

const nextConfig: NextConfig = {
  // Next 16.5 type-checks every file tsconfig.json includes, so the build failed on Jest-only
  // typings that 16.1.5 never checked. The build only needs app code; tests run in Jest.
  typescript: { tsconfigPath: "tsconfig.build.json" },
};

// 用法: ANALYZE=true npm run build，报告输出到 .next/analyze/
const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

export default withBundleAnalyzer(nextConfig);
