'use client';

import React from 'react';
import { PaymentMethodType } from '@/lib/types';

export function GatewayLogo({
  method,
  size = 'md',
}: {
  method: PaymentMethodType;
  size?: 'sm' | 'md' | 'lg';
}) {
  const isLarge = size === 'lg';

  if (method === 'bkash') {
    return (
      <div className="inline-flex items-center gap-2 select-none">
        <span
          className={`font-extrabold tracking-tight text-slate-800 ${
            isLarge ? 'text-2xl sm:text-[28px]' : 'text-lg'
          }`}
          style={{ fontFamily: 'system-ui, -apple-system, sans-serif' }}
        >
          bKash
        </span>
        {/* Crisp bKash Origami Bird SVG */}
        <svg
          viewBox="0 0 64 56"
          className={isLarge ? 'w-11 h-10' : 'w-8 h-7'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M18 4L38 22L28 33L18 4Z" fill="#DF146E" />
          <path d="M28 33L38 22L54 14L40 34L28 33Z" fill="#E2136E" />
          <path d="M28 33L40 34L20 52L28 33Z" fill="#B80C57" />
          <path d="M40 34L54 14L58 19L44 37L40 34Z" fill="#F0438D" />
          <path d="M10 14L24 14L28 24L10 14Z" fill="#9E0B4B" />
          <path d="M54 14L62 15L58 19L54 14Z" fill="#8C0841" />
        </svg>
      </div>
    );
  }

  if (method === 'nagad') {
    return (
      <div className="inline-flex items-center gap-2 select-none">
        <svg
          viewBox="0 0 48 48"
          className={isLarge ? 'w-10 h-10' : 'w-7 h-7'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="24" cy="24" r="21" stroke="#F7941D" strokeWidth="4" fill="#FFF7ED" />
          <path
            d="M25 10C18 14 15 21 17 28C19 34 25 38 31 37C25 34 24 28 27 23C29 19 29 14 25 10Z"
            fill="#ED1C24"
          />
          <circle cx="24" cy="20" r="3.5" fill="#F7941D" />
        </svg>
        <div className="leading-none text-left">
          <span
            className={`font-black text-[#ED1C24] block ${
              isLarge ? 'text-2xl sm:text-[26px]' : 'text-lg'
            }`}
          >
            নগদ
          </span>
          {isLarge && (
            <span className="text-[10px] font-bold tracking-widest text-[#F7941D] uppercase">
              Nagad
            </span>
          )}
        </div>
      </div>
    );
  }

  if (method === 'rocket') {
    return (
      <div className="inline-flex items-center gap-2 select-none">
        <svg
          viewBox="0 0 48 48"
          className={isLarge ? 'w-10 h-10' : 'w-7 h-7'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <rect x="4" y="4" width="40" height="40" rx="12" fill="#8C3494" />
          <path
            d="M24 10C29 15 32 21 32 27L28 31H20L16 27C16 21 19 15 24 10Z"
            fill="#FFFFFF"
          />
          <circle cx="24" cy="22" r="3" fill="#8C3494" />
          <path d="M16 25L12 31L18 30L16 25Z" fill="#E9D5FF" />
          <path d="M32 25L36 31L30 30L32 25Z" fill="#E9D5FF" />
          <path d="M21 32L24 38L27 32H21Z" fill="#FDE047" />
        </svg>
        <div className="leading-none text-left">
          <span
            className={`font-black text-[#7B2CBF] block ${
              isLarge ? 'text-2xl sm:text-[26px]' : 'text-base'
            }`}
          >
            Rocket
          </span>
          {isLarge && (
            <span className="text-[10px] font-bold tracking-wider text-purple-500">
              DBBL Mobile Banking
            </span>
          )}
        </div>
      </div>
    );
  }

  // Upay
  return (
    <div className="inline-flex flex-col items-center justify-center select-none leading-none">
      <div className="flex items-center gap-1.5">
        <svg
          viewBox="0 0 44 40"
          className={isLarge ? 'w-10 h-9' : 'w-7 h-6'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M8 8V22C8 29.732 14.268 36 22 36C29.732 36 36 29.732 36 22V8"
            stroke="#1D4ED8"
            strokeWidth="7"
            strokeLinecap="round"
          />
          <circle cx="22" cy="14" r="5" fill="#FACC15" />
          <path d="M29 6L38 11L29 16V6Z" fill="#FACC15" />
        </svg>
        <span
          className={`font-black text-[#1E3A8A] ${
            isLarge ? 'text-2xl sm:text-[26px]' : 'text-sm'
          }`}
        >
          উপায়
        </span>
      </div>
    </div>
  );
}
