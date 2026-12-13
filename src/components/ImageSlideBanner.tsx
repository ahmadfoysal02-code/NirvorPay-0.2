'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  ImageBannerSlide,
  defaultSiteSettings,
} from '@/lib/siteSettingsTypes';

export interface ImageSlideBannerProps {
  overrideConfig?: {
    enabled: boolean;
    intervalMs: number;
    slides: ImageBannerSlide[];
  };
}

export default function ImageSlideBanner({ overrideConfig }: ImageSlideBannerProps) {
  const [hasLoaded, setHasLoaded] = useState<boolean>(Boolean(overrideConfig));
  const [enabled, setEnabled] = useState<boolean>(false);
  const [intervalMs, setIntervalMs] = useState<number>(defaultSiteSettings.image_banner_interval_ms);
  const [slides, setSlides] = useState<ImageBannerSlide[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    if (overrideConfig) {
      setHasLoaded(true);
      return;
    }

    let active = true;
    const loadBanner = async () => {
      try {
        const res = await fetch('/api/v1/settings', { cache: 'no-store' });
        const json = await res.json();
        if (active && json?.success && json?.settings) {
          setEnabled(json.settings.image_banner_enabled !== false);
          setIntervalMs(Number(json.settings.image_banner_interval_ms || 4500));
          setSlides(Array.isArray(json.settings.image_banner_slides) ? json.settings.image_banner_slides : []);
        }
      } catch {
        // Keep empty state on error rather than rendering hardcoded fallback slides
      } finally {
        if (active) {
          setHasLoaded(true);
        }
      }
    };

    loadBanner();

    const handleSettingsUpdated = (e: any) => {
      const s = e?.detail;
      if (s) {
        setHasLoaded(true);
        setEnabled(s.image_banner_enabled !== false);
        setIntervalMs(Number(s.image_banner_interval_ms || 4500));
        if (Array.isArray(s.image_banner_slides)) {
          setSlides(s.image_banner_slides);
        }
      }
    };

    window.addEventListener('brand-settings-changed', handleSettingsUpdated);
    return () => {
      active = false;
      window.removeEventListener('brand-settings-changed', handleSettingsUpdated);
    };
  }, [overrideConfig]);

  const effectiveEnabled = overrideConfig ? overrideConfig.enabled : enabled;
  const effectiveInterval = overrideConfig ? overrideConfig.intervalMs : intervalMs;
  const activeSlides = (overrideConfig ? overrideConfig.slides : slides).filter(
    (s) => s && s.is_active !== false && s.image_url?.trim()
  );

  useEffect(() => {
    if (currentIndex >= activeSlides.length) {
      setCurrentIndex(0);
    }
  }, [activeSlides.length, currentIndex]);

  useEffect(() => {
    if (!effectiveEnabled || activeSlides.length <= 1 || isPaused) return;
    const delay = Math.max(2000, Number(effectiveInterval || 4500));
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
    }, delay);
    return () => clearInterval(timer);
  }, [effectiveEnabled, activeSlides.length, effectiveInterval, isPaused]);

  if (!hasLoaded || !effectiveEnabled || activeSlides.length === 0) {
    return null;
  }

  const safeIndex = currentIndex % activeSlides.length;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || activeSlides.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const diff = touchStartX.current - endX;
    if (Math.abs(diff) > 40) {
      if (diff > 0) handleNext();
      else handlePrev();
    }
    touchStartX.current = null;
  };

  return (
    <section className="bg-white pt-4 sm:pt-6 pb-2">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div
          className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-slate-200 shadow-lg bg-slate-900 group"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Horizontal Sliding Track */}
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${safeIndex * 100}%)` }}
          >
            {activeSlides.map((slide, idx) => {
              const isExternal = /^https?:\/\//i.test(slide.link_url || '');
              const imgEl = (
                <div className="relative w-full aspect-[16/5] sm:aspect-[16/4] min-h-[120px] max-h-[380px] bg-slate-900">
                  <img
                    src={slide.image_url}
                    alt={slide.title || `Banner Slide ${idx + 1}`}
                    className="w-full h-full object-cover object-center select-none"
                    draggable={false}
                  />
                </div>
              );

              return (
                <div key={slide.id || idx} className="w-full flex-shrink-0">
                  {slide.link_url?.trim() ? (
                    isExternal ? (
                      <a
                        href={slide.link_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full"
                      >
                        {imgEl}
                      </a>
                    ) : (
                      <Link href={slide.link_url} className="block w-full">
                        {imgEl}
                      </Link>
                    )
                  ) : (
                    imgEl
                  )}
                </div>
              );
            })}
          </div>

          {/* Left / Right Navigation Arrows */}
          {activeSlides.length > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous banner slide"
                className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white backdrop-blur flex items-center justify-center transition-all opacity-80 sm:opacity-0 sm:group-hover:opacity-100 shadow-md"
              >
                <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              <button
                type="button"
                onClick={handleNext}
                aria-label="Next banner slide"
                className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-slate-950/55 hover:bg-slate-950/80 text-white backdrop-blur flex items-center justify-center transition-all opacity-80 sm:opacity-0 sm:group-hover:opacity-100 shadow-md"
              >
                <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>

              {/* Bottom Dot Indicators */}
              <div className="absolute bottom-2.5 sm:bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-950/45 backdrop-blur-sm">
                {activeSlides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Banner slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      idx === safeIndex ? 'w-6 bg-[#0077FF]' : 'w-2 bg-white/60 hover:bg-white'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
