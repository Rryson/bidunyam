"use client";
import React from "react";

export const Logo: React.FC<{ className?: string }> = ({ className = "" }) => {
  return (
    <span className={`font-sans text-xl font-semibold tracking-tight text-[#1C1C1A] ${className}`}>
      bi<span className="font-bold">Dünya</span>
    </span>
  );
};
