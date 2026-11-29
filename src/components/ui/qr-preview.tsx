"use client";

import * as React from "react";

const qrUrlCache = new Map<string, string>();

interface QrPreviewProps {
  url: string;
  fallbackDataUrl?: string;
  alt: string;
  size?: number;
  className?: string;
}

export function QrPreview({
  url,
  fallbackDataUrl,
  alt,
  size = 256,
  className,
}: QrPreviewProps) {
  const [src, setSrc] = React.useState<string>(
    () => fallbackDataUrl || qrUrlCache.get(url) || ""
  );

  React.useEffect(() => {
    if (fallbackDataUrl) {
      setSrc(fallbackDataUrl);
      return;
    }
    const cached = qrUrlCache.get(url);
    if (cached) {
      setSrc(cached);
      return;
    }

    let cancelled = false;
    import("qrcode")
      .then(({ default: QRCode }) =>
        QRCode.toDataURL(url, {
          width: size,
          margin: 1,
          errorCorrectionLevel: "M",
        })
      )
      .then((dataUrl) => {
        qrUrlCache.set(url, dataUrl);
        if (!cancelled) setSrc(dataUrl);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [url, fallbackDataUrl, size]);

  if (!src) {
    return (
      <div
        aria-label={alt}
        className={`animate-pulse bg-stone-100 ${className || ""}`}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} className={className} />
  );
}
