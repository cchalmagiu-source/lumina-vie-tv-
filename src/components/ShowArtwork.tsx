import { useState } from 'react';
import { ShowItem } from '../data/siteData';

interface ShowArtworkProps {
  show: ShowItem;
  className?: string;
  priority?: boolean;
}

export function ShowArtwork({ show, className = '', priority = false }: ShowArtworkProps) {
  const [imageError, setImageError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Grafică editorială dedicată pentru „Adevărul despre erezii”
  if (show.artworkVariant === 'editorial-truth' || !show.image || imageError) {
    return (
      <div
        className={`cinema-media-inner relative flex h-full w-full items-center justify-center overflow-hidden bg-[#101D35] ${className}`}
        role="img"
        aria-label={show.imageAlt || `Ilustrație editorială pentru emisiunea ${show.title}`}
      >
        <svg
          viewBox="0 0 640 480"
          className="h-full w-full"
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <defs>
            <radialGradient id={`glow-${show.slug}`} cx="50%" cy="46%" r="55%">
              <stop offset="0%" stopColor="#C8A96B" stopOpacity="0.24" />
              <stop offset="55%" stopColor="#1A2D4E" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#101D35" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="640" height="480" fill="#101D35" />
          <rect width="640" height="480" fill={`url(#glow-${show.slug})`} />

          {/* Linii arhitecturale fine */}
          <rect
            x="44"
            y="44"
            width="552"
            height="392"
            fill="none"
            stroke="#C8A96B"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          <circle
            cx="320"
            cy="240"
            r="146"
            fill="none"
            stroke="#C8A96B"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
          <circle
            cx="320"
            cy="240"
            r="98"
            fill="none"
            stroke="#C8A96B"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <line
            x1="320"
            y1="74"
            x2="320"
            y2="406"
            stroke="#C8A96B"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
          <line
            x1="154"
            y1="240"
            x2="486"
            y2="240"
            stroke="#C8A96B"
            strokeOpacity="0.25"
            strokeWidth="1"
          />
          <line
            x1="217"
            y1="137"
            x2="423"
            y2="343"
            stroke="#C8A96B"
            strokeOpacity="0.12"
            strokeWidth="1"
          />
          <line
            x1="423"
            y1="137"
            x2="217"
            y2="343"
            stroke="#C8A96B"
            strokeOpacity="0.12"
            strokeWidth="1"
          />
          <circle cx="320" cy="240" r="6" fill="#C8A96B" fillOpacity="0.9" />
          <path
            d="M320 156 L329 231 L404 240 L329 249 L320 324 L311 249 L236 240 L311 231 Z"
            fill="none"
            stroke="#C8A96B"
            strokeWidth="1.25"
            strokeOpacity="0.82"
          />
        </svg>

        <div className="pointer-events-none absolute inset-x-7 bottom-6 flex items-end justify-between text-[#FAFAF8]/88">
          <span className="font-serif text-[18px] italic tracking-normal transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5">
            {show.title}
          </span>
          <span className="font-mono text-[12px] tracking-widest text-[#C8A96B] tabular-nums">
            {show.orderNumber}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className={`img-placeholder h-full w-full ${loaded ? 'is-loaded' : ''}`}>
      <img
        src={show.image}
        alt={show.imageAlt || show.title}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(true);
          setImageError(true);
        }}
        className={`cinema-media-inner h-full w-full object-cover ${
          show.imageObjectPosition || 'object-[50%_22%]'
        } ${
          loaded ? 'opacity-100' : 'opacity-0'
        } transition-opacity duration-500 ${className}`}
      />
    </div>
  );
}
