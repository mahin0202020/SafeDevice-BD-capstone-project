"use client";
import dynamic from "next/dynamic";

const RiskMap = dynamic(() => import("./RiskMapInner"), { ssr: false, loading: () => <div className="h-96 animate-pulse rounded-lg bg-navy-tint" aria-label="Loading map" /> });
export default RiskMap;
