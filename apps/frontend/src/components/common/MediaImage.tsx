'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';
import { mediaImageUrl } from '@/lib/utils/media';

interface MediaImageProps {
  /** R2 object key (avatarKey/coverKey); resolved through the API image endpoint. */
  imageKey?: string | null;
  /** Pre-resolved absolute URL (e.g. PublicUser.avatarUrl); takes precedence over imageKey. */
  src?: string | null;
  alt: string;
  /** Shown when there is no image, or it fails to load. */
  fallback: ReactNode;
  /**
   * Classes for the wrapper. Must size it and establish a positioning context
   * for the filled image — pass `relative` (or `absolute inset-0`) plus the
   * intended width/height, rounding and background.
   */
  className?: string;
  /** Forwarded to next/image `sizes`; tune to the rendered pixel size. */
  sizes?: string;
}

/**
 * Renders a cover/avatar from R2 with a graceful placeholder. Uses next/image
 * (filled) against a stable, cacheable API URL; on a missing key or load error
 * it shows the supplied fallback icon instead.
 */
export function MediaImage({ imageKey, src, alt, fallback, className, sizes = '64px' }: MediaImageProps) {
  const [errored, setErrored] = useState(false);
  const resolved = src ?? mediaImageUrl(imageKey);

  return (
    <span className={cn('flex items-center justify-center overflow-hidden', className)}>
      {resolved && !errored ? (
        <Image
          src={resolved}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          onError={() => setErrored(true)}
        />
      ) : (
        fallback
      )}
    </span>
  );
}
