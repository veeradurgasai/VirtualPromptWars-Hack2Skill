import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react';
import type { LocationInfo } from '../types';
import { searchLocations } from '../services/openMeteo';

interface LocationSearchProps {
  currentLocation: LocationInfo | null;
  onSelectLocation: (loc: LocationInfo) => void;
  onRequestGeolocation: () => void;
  geoLoading: boolean;
  compact?: boolean;
  placeholder?: string;
}

export const LocationSearch: React.FC<LocationSearchProps> = ({
  currentLocation,
  onSelectLocation,
  onRequestGeolocation,
  geoLoading,
  compact = false,
  placeholder = 'Search city, town, or region...',
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<LocationInfo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      abortRef.current?.abort();
      setResults([]);
      setError(null);
      setLoading(false);
      return;
    }

    const timer = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const locs = await searchLocations(trimmed, controller.signal);
        if (!controller.signal.aborted) {
          setResults(locs);
          setActiveIndex(locs.length > 0 ? 0 : -1);
          setOpen(true);
        }
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          setError(err instanceof Error ? err.message : 'Unable to search locations right now.');
          setResults([]);
          setOpen(true);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleSelect = (loc: LocationInfo) => {
    onSelectLocation(loc);
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? results.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && results[activeIndex]) {
      e.preventDefault();
      handleSelect(results[activeIndex]);
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="flex items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#142B3D]/50 dark:text-[#EDF4FA]/50"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              if (e.target.value.trim().length >= 2) setOpen(true);
            }}
            onFocus={() => {
              if (results.length > 0 || error) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              currentLocation && compact
                ? `Search city (current: ${currentLocation.name})`
                : placeholder
            }
            aria-label="Search for a city, town, or region"
            aria-expanded={open}
            aria-autocomplete="list"
            className={`w-full rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-white dark:bg-[#112030] pl-9 pr-8 text-sm text-[#142B3D] dark:text-[#EDF4FA] placeholder:text-[#142B3D]/45 dark:placeholder:text-[#EDF4FA]/45 transition-colors focus:border-[#3478F6] focus:outline-none ${
              compact ? 'h-10' : 'h-11'
            }`}
          />
          {loading ? (
            <Loader2
              className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-[#3478F6]"
              aria-hidden="true"
            />
          ) : query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                setOpen(false);
              }}
              aria-label="Clear location search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[#142B3D]/50 hover:text-[#142B3D] dark:text-[#EDF4FA]/50 dark:hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          ) : null}
        </div>

        <button
          type="button"
          onClick={onRequestGeolocation}
          disabled={geoLoading}
          title="Use my current location"
          aria-label="Use my current location"
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-white dark:bg-[#112030] text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA] hover:bg-[#DDF3FF]/60 dark:hover:bg-[#1A2E42] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer ${
            compact ? 'h-10 px-3' : 'h-11 px-4'
          }`}
        >
          {geoLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-[#3478F6]" aria-hidden="true" />
          ) : (
            <Crosshair className="h-4 w-4 text-[#3478F6]" aria-hidden="true" />
          )}
          <span className={compact ? 'hidden sm:inline' : 'inline'}>
            {geoLoading ? 'Locating...' : 'Use Location'}
          </span>
        </button>
      </div>

      {open && (query.trim().length >= 2 || error) && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-[#142B3D]/12 dark:border-white/12 bg-white dark:bg-[#112030] shadow-lg"
        >
          {error ? (
            <div className="px-4 py-3 text-sm text-red-600 dark:text-red-400">{error}</div>
          ) : loading && results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              Searching cities via Open-Meteo...
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-3 text-sm text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
              No matching cities found for &ldquo;{query.trim()}&rdquo;.
            </div>
          ) : (
            <ul className="max-h-72 overflow-y-auto divide-y divide-[#142B3D]/6 dark:divide-white/8">
              {results.map((loc, idx) => (
                <li key={loc.id} role="option" aria-selected={idx === activeIndex}>
                  <button
                    type="button"
                    onClick={() => handleSelect(loc)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors cursor-pointer ${
                      idx === activeIndex
                        ? 'bg-[#DDF3FF]/70 dark:bg-[#1A2E42]'
                        : 'hover:bg-[#F4F7FA] dark:hover:bg-[#16283B]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MapPin className="h-4 w-4 shrink-0 text-[#3478F6]" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#142B3D] dark:text-[#EDF4FA]">
                          {loc.name}
                        </p>
                        <p className="truncate text-xs text-[#142B3D]/60 dark:text-[#EDF4FA]/60">
                          {[loc.admin1, loc.country].filter(Boolean).join(', ') || 'Coordinates'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] tabular-nums text-[#142B3D]/45 dark:text-[#EDF4FA]/45 shrink-0">
                      {loc.latitude.toFixed(2)}, {loc.longitude.toFixed(2)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
