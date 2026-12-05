'use client';

import React from 'react';
import { PaymentMethodType } from '@/lib/types';

const GATEWAY_LOGOS: Record<
  PaymentMethodType,
  { src: string; alt: string; mdClass: string; lgClass: string; smClass: string }
> = {
  bkash: {
    src: '/logos/bkash.png',
    alt: 'bKash',
    smClass: 'h-8 w-auto max-w-[115px]',
    mdClass: 'h-14 w-auto max-w-[145px]',
    lgClass: 'h-20 sm:h-24 w-auto max-w-[220px]',
  },
  nagad: {
    src: '/logos/nagad.png',
    alt: 'Nagad',
    smClass: 'h-8 w-auto max-w-[115px]',
    mdClass: 'h-14 w-auto max-w-[145px]',
    lgClass: 'h-20 sm:h-24 w-auto max-w-[220px]',
  },
  rocket: {
    src: '/logos/rocket.webp',
    alt: 'Rocket',
    smClass: 'h-6 w-auto max-w-[95px]',
    mdClass: 'h-10 w-auto max-w-[120px]',
    lgClass: 'h-14 sm:h-16 w-auto max-w-[175px]',
  },
  upay: {
    src: '/logos/upay.webp',
    alt: 'Upay',
    smClass: 'h-7 w-auto max-w-[90px]',
    mdClass: 'h-11 w-auto max-w-[105px]',
    lgClass: 'h-14 sm:h-16 w-auto max-w-[155px]',
  },
};

export function GatewayLogo({
  method,
  size = 'md',
}: {
  method: PaymentMethodType;
  size?: 'sm' | 'md' | 'lg';
}) {
  const logo = GATEWAY_LOGOS[method];
  const sizeClass =
    size === 'lg' ? logo.lgClass : size === 'sm' ? logo.smClass : logo.mdClass;

  return (
    <img
      src={logo.src}
      alt={logo.alt}
      className={`${sizeClass} object-contain select-none`}
      draggable={false}
    />
  );
}
