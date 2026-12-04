'use client';

import React, { useState, useEffect } from 'react';
import { SiteSettings, defaultSiteSettings } from '@/lib/siteSettingsTypes';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  className?: string;
  overrideSettings?: SiteSettings;
}

export default function BrandLogo({
  variant = 'light',
  size = 'md',
  className = '',
  overrideSettings,
}: BrandLogoProps) {
  const [settings, setSettings] = useState<SiteSettings>(overrideSettings || defaultSiteSettings);

  useEffect(() => {
    if (overrideSettings) {
      setSettings(overrideSettings);
      return;
    }

    // Try local storage cache for instant render
    try {
      const cached = localStorage.getItem('nirvorpay_branding_image');
      if (cached) {
        setSettings({ ...defaultSiteSettings, ...JSON.parse(cached) });
      }
    } catch {}

    // Fetch fresh settings
    fetch('/api/v1/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.success && data.settings) {
          setSettings({ ...defaultSiteSettings, ...data.settings });
          try {
            localStorage.setItem('nirvorpay_branding_image', JSON.stringify(data.settings));
          } catch {}
        }
      })
      .catch(() => {});

    // Listen for admin changes
    const handleUpdate = (e: any) => {
      if (e && e.detail) {
        setSettings({ ...defaultSiteSettings, ...e.detail });
      }
    };
    window.addEventListener('brand-settings-changed', handleUpdate);
    return () => window.removeEventListener('brand-settings-changed', handleUpdate);
  }, [overrideSettings]);

  const activeSettings = overrideSettings || settings || defaultSiteSettings;
  const isDark = variant === 'dark';

  // Determine logo source
  let logoSrc = isDark 
    ? (activeSettings.logo_dark_url || activeSettings.logo_url || '/logo-dark.svg')
    : (activeSettings.logo_url || '/logo.svg');

  // Height sizing
  const heightClass = {
    sm: 'h-8 sm:h-9',
    md: 'h-10 sm:h-11',
    lg: 'h-12 sm:h-14',
  }[size] || 'h-10 sm:h-11';

  return (
    <div className={`inline-flex items-center select-none ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoSrc}
        alt={activeSettings.brand_name || 'Nirvor Pay Logo'}
        className={`${heightClass} w-auto object-contain transition-transform duration-200 group-hover:scale-105`}
        loading="eager"
      />
    </div>
  );
}
