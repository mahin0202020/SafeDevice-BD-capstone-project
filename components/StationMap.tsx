"use client";
import dynamic from "next/dynamic";

const Inner = dynamic(() => import("./StationMapInner"), { ssr: false, loading: () => <div className="h-80 animate-pulse rounded-lg bg-navy-tint" aria-label="Loading map" /> });
export default Inner;
