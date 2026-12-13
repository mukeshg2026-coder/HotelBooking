import React, { useState } from 'react';
import { Utensils } from 'lucide-react';

export function FoodImage({ src, alt, className = '' }) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#F2EAE0] text-[#E06D53] ${className}`}
      >
        <Utensils className="w-6 h-6 mb-1 opacity-85" />
        <span className="text-[12px] text-[#14213D]/70">Aurelia Kitchen</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
