'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight } from 'lucide-react';
import {
  BannerSlide,
  BannerTheme,
  defaultSiteSettings,
} from '@/lib/siteSettingsTypes';

const THEME_STYLES: Record<
  BannerTheme,
  { wrapper: string; badge: string; cta: string; dotActive: string }
> = {
  emerald: {
    wrapper: 'bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white',
    badge: 'bg-white/20 text-emerald-50 border border-white/25',
    cta: 'bg-white text-emerald-800 hover:bg-emerald-50',
    dotActive: 'bg-white w-4',
  },
  indigo: {
    wrapper: 'bg-gradient-to-r from-indigo-700 via-blue-700 to-violet-800 text-white',
    badge: 'bg-white/20 text-indigo-50 border border-white/25',
    cta: 'bg-white text-indigo-800 hover:bg-indigo-50',
    dotActive: 'bg-white w-4',
  },
  amber: {
    wrapper: 'bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white',
    badge: 'bg-slate-950/25 text-amber-50 border border-white/25',
    cta: 'bg-slate-950 text-white hover:bg-slate-900',
    dotActive: 'bg-white w-4',
  },
  rose: {
    wrapper: 'bg-gradient-to-r from-rose-700 via-pink-700 to-rose-800 text-white',
    badge: 'bg-white/20 text-rose-50 border border-white/25',
    cta: 'bg-white text-rose-800 hover:bg-rose-50',
    dotActive: 'bg-white w-4',
  },
  slate: {
    wrapper: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white',
    badge: 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30',
    cta: 'bg-emerald-500 text-slate-950 hover:bg-emerald-400',
    dotActive: 'bg-emerald-400 w-4',
  },
};

export interface TopSlideBannerProps {
  overrideConfig?: {
    enabled: boolean;
    intervalMs: number;
    slides: BannerSlide[];
  };
}

export default function TopSlideBanner({ overrideConfig }: TopSlideBannerProps) {
  const [enabled, setEnabled] = useState<boolean>(defaultSiteSettings.top_banner_enabled);
  const [intervalMs, setIntervalMs] = useState<number>(defaultSiteSettings.top_banner_interval_ms);
  const [slides, setSlides] = useState<BannerSlide[]>(defaultSiteSettings.top_banner_slides);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (overrideConfig) return;

    let active = true;
    const loadBanner = async () => {
      try {
        const res = await fetch('/api/v1/settings', { cache: 'no-store' });
        const json = await res.json();
        if (active && json?.success && json?.settings) {
          setEnabled(json.settings.top_banner_enabled !== false);
          setIntervalMs(Number(json.settings.top_banner_interval_ms || 4500));
          if (Array.isArray(json.settings.top_banner_slides)) {
            setSlides(json.settings.top_banner_slides);
          }
        }
      } catch {
        // Fallback to default slides silently
      }
    };

    loadBanner();

    const handleSettingsUpdated = (e: any) => {
      const s = e?.detail;
      if (s) {
        setEnabled(s.top_banner_enabled !== false);
        setIntervalMs(Number(s.top_banner_interval_ms || 4500));
        if (Array.isArray(s.top_banner_slides)) {
          setSlides(s.top_banner_slides);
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
    (s) => s && s.is_active !== false && s.title?.trim()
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

  if (!effectiveEnabled || activeSlides.length === 0) {
    return null;
  }

  const safeIndex = currentIndex % activeSlides.length;
  const slide = activeSlides[safeIndex];
  const style = THEME_STYLES[slide.theme] || THEME_STYLES.emerald;
  const isExternal = /^https?:\/\//i.test(slide.cta_link || '');

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % activeSlides.length);
  };

  return (
    <div
      className={`relative w-full transition-colors duration-500 shadow-sm ${style.wrapper}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-2 sm:gap-4">
        {/* Prev Slide Arrow */}
        {activeSlides.length > 1 ? (
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous slide"
            className="p-1 rounded-lg bg-white/10 hover:bg-white/25 transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        ) : (
          <span className="w-4 shrink-0 hidden sm:inline-block" />
        )}

        {/* Active Slide Content */}
        <div
          key={slide.id || safeIndex}
          className="flex-1 flex flex-wrap items-center justify-center gap-2 text-center text-xs sm:text-sm font-medium min-w-0"
        >
          {slide.badge && (
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold shrink-0 ${style.badge}`}
            >
              <Sparkles className="w-3 h-3 text-yellow-300" />
              <span>{slide.badge}</span>
            </span>
          )}

          <span className="font-semibold leading-snug">{slide.title}</span>

          {slide.cta_text && slide.cta_link && (
            isExternal ? (
              <a
                href={slide.cta_link}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold transition-all shadow-sm shrink-0 ${style.cta}`}
              >
                <span>{slide.cta_text}</span>
                <ArrowRight className="w-3 h-3" />
              </a>
            ) : (
              <Link
                href={slide.cta_link}
                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-extrabold transition-all shadow-sm shrink-0 ${style.cta}`}
              >
                <span>{slide.cta_text}</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            )
          )}
        </div>

        {/* Next Slide Arrow & Dots */}
        <div className="flex items-center gap-2 shrink-0">
          {activeSlides.length > 1 && (
            <>
              <div className="hidden sm:flex items-center gap-1">
                {activeSlides.map((s, idx) => (
                  <button
                    key={s.id || idx}
                    type="button"
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === safeIndex ? style.dotActive : 'w-1.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="p-1 rounded-lg bg-white/10 hover:bg-white/25 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
