'use client';

import React, { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { PhoneCall, MessageCircle, Mail, X, Headphones } from 'lucide-react';

interface SupportInfo {
  phone: string;
  whatsapp: string;
  email: string;
  hours: string;
}

function applyFavicon(faviconUrl?: string) {
  if (typeof document === 'undefined') return;
  const resolved = !faviconUrl || faviconUrl === '/logo.svg' ? '/logo-icon.png' : faviconUrl;
  const rels = ['icon', 'shortcut icon', 'apple-touch-icon'];
  for (const rel of rels) {
    let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement | null;
    if (!link) {
      link = document.createElement('link');
      link.rel = rel;
      document.head.appendChild(link);
    }
    link.href = resolved;
  }
}

export default function GlobalSiteEffects() {
  const pathname = usePathname() || '';
  const [support, setSupport] = useState<SupportInfo>({
    phone: '',
    whatsapp: '',
    email: '',
    hours: '',
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;
    const loadSettings = async () => {
      try {
        const res = await fetch('/api/v1/settings', { cache: 'no-store' });
        const json = await res.json();
        if (active && json?.success && json?.settings) {
          const s = json.settings;
          if (s.favicon_url) applyFavicon(s.favicon_url);
          setSupport({
            phone: s.support_phone || '',
            whatsapp: s.support_whatsapp || '',
            email: s.support_email || '',
            hours: s.support_hours || '',
          });
        }
      } catch {}
    };

    loadSettings();

    const handleUpdated = (e: any) => {
      const s = e?.detail;
      if (s) {
        if (s.favicon_url) applyFavicon(s.favicon_url);
        setSupport({
          phone: s.support_phone || '',
          whatsapp: s.support_whatsapp || '',
          email: s.support_email || '',
          hours: s.support_hours || '',
        });
      }
    };

    window.addEventListener('brand-settings-changed', handleUpdated);
    return () => {
      active = false;
      window.removeEventListener('brand-settings-changed', handleUpdated);
    };
  }, []);

  const hideFloating =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/pay');

  const hasSupport = Boolean(support.phone || support.whatsapp);
  if (hideFloating || !hasSupport) return null;

  const waDigits = (support.whatsapp || support.phone).replace(/\D/g, '');
  const waHref = waDigits
    ? `https://wa.me/${waDigits.startsWith('0') ? '88' + waDigits : waDigits}`
    : '';

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-72 bg-white rounded-3xl border border-slate-200 shadow-2xl p-5 space-y-3 text-slate-900">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#E6F3FF] text-[#0077FF] flex items-center justify-center">
                <Headphones className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-extrabold text-[#0B1E3F]">সরাসরি সাপোর্ট</h4>
                {support.hours && <p className="text-[10px] text-slate-500">{support.hours}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 text-xs font-bold">
            {support.phone && (
              <a
                href={`tel:${support.phone}`}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-[#E6F3FF] border border-slate-200 text-[#0B1E3F] transition-colors"
              >
                <PhoneCall className="w-4 h-4 text-[#0077FF] shrink-0" />
                <span>কল করুন: {support.phone}</span>
              </a>
            )}

            {waHref && (
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-[#0077FF] hover:bg-[#0062D6] text-white transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>হোয়াটসঅ্যাপে চ্যাট করুন</span>
              </a>
            )}

            {support.email && (
              <a
                href={`mailto:${support.email}`}
                className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 transition-colors"
              >
                <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                <span className="truncate">{support.email}</span>
              </a>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label="সাপোর্ট নম্বর দেখুন"
        className="h-12 px-4 rounded-full bg-[#0077FF] hover:bg-[#0062D6] text-white font-extrabold text-xs shadow-xl shadow-[#0077FF]/30 flex items-center gap-2 transition-all hover:scale-105"
      >
        <Headphones className="w-4 h-4" />
        <span>সাপোর্ট</span>
      </button>
    </div>
  );
}
