import React, { useEffect, useState } from 'react';
import { Car } from 'lucide-react';
import { getCachedCmsMediaUrl, resolveCmsMediaRef } from '../lib/cmsService';
import { isCmsMediaRef } from '../lib/mediaUpload';

interface KiaLogoProps {
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Resolves regular URLs immediately and cms-media://<id> refs via cached CMS media API fetch.
 */
export function useResolvedMediaUrl(src?: string | null): string {
  const [resolved, setResolved] = useState<string>(() => {
    if (!src) return '';
    if (!isCmsMediaRef(src)) return src;
    return getCachedCmsMediaUrl(src) ?? '';
  });

  useEffect(() => {
    let active = true;
    if (!src) {
      setResolved('');
      return () => {
        active = false;
      };
    }
    if (!isCmsMediaRef(src)) {
      setResolved(src);
      return () => {
        active = false;
      };
    }
    const cached = getCachedCmsMediaUrl(src);
    if (cached !== null) {
      setResolved(cached);
      return () => {
        active = false;
      };
    }
    resolveCmsMediaRef(src).then((url) => {
      if (active && url) setResolved(url);
    });
    return () => {
      active = false;
    };
  }, [src]);

  return resolved;
}

/**
 * Kia CI 2.0 minimalist geometric wordmark (single clean element)
 */
export function KiaLogo({ className = 'h-6 w-auto', style }: KiaLogoProps) {
  return (
    <svg
      viewBox="0 0 116 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-label="Kia"
      role="img"
    >
      <path
        d="M5 27V5H12.5V16.8L29.5 5H39.8L22.2 17.2L37 27H26.4L16.3 20.1L12.5 22.8V27H5Z"
        fill="currentColor"
      />
      <path d="M51 27V5H58.8V27H51Z" fill="currentColor" />
      <path
        d="M68 27L83.4 5H91.6L111 27H101.6L96.8 21.3H79.9L75.8 27H68ZM84.2 15.6H92.4L88.1 10.4L84.2 15.6Z"
        fill="currentColor"
      />
    </svg>
  );
}

interface VehicleImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

/**
 * Zero-Broken-Image resilient media frame with styled architectural fallback
 * and flicker-free cms-media://<id> resolution.
 */
export function VehicleImage({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
}: VehicleImageProps) {
  const resolvedSrc = useResolvedMediaUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolvedSrc]);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#0B1C29] via-[#162938] to-[#05141F] flex flex-col items-center justify-center p-6 text-white/80">
        <Car className="w-10 h-10 mb-3 text-white/50" strokeWidth={1.5} />
        <span className="text-sm font-medium tracking-tight text-white/90 text-center">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  if (!resolvedSrc) {
    return <div className="w-full h-full bg-[#0B1622]" aria-label={alt} />;
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
