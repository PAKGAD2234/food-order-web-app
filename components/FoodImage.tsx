'use client';

import { useState } from 'react';

interface FoodImageProps {
  src?: string;
  alt: string;
  emoji?: string;
  className?: string;
}

export default function FoodImage({ src, alt, emoji = '🍽️', className = '' }: FoodImageProps) {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-orange-100 via-amber-50 to-orange-50 text-4xl select-none ${className}`}
      >
        <span role="img" aria-label={alt}>
          {emoji}
        </span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={`object-cover ${className}`}
    />
  );
}
