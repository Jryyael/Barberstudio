import React, { useEffect, useState } from 'react';
import { Scissors } from 'lucide-react';

interface SmartImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

/**
 * Renderiza imágenes externas o Base64 con respaldo automático grecorromano si falla la red.
 */
export const SmartImage: React.FC<SmartImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel = 'BARBER STUDIO',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`w-full h-full bg-gradient-to-br from-[#1B1A16] via-[#121216] to-[#09090B] flex flex-col items-center justify-center p-4 text-center border border-[#D4AF37]/20 ${className}`}
      >
        <div className="w-12 h-12 rounded-full bg-[#09090B] border border-[#D4AF37]/45 flex items-center justify-center mb-2">
          <Scissors className="w-5 h-5 text-[#D4AF37]" />
        </div>
        <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-[#F3E5AB]">
          {fallbackLabel}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setHasError(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};
