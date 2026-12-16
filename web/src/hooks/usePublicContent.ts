'use client';

import { useEffect, useState } from 'react';
import { brand, DEFAULT_CITIES } from '@sanidhyam/shared';
import { API_BASE_URL } from '@/lib/api';

export interface PublicContentPayload {
  companyProfile: {
    name: string;
    phone: string;
    email: string;
    emergencyPhone: string;
    domainCom: string;
    domainIn: string;
    address: string;
  };
  cities: string[];
  stats: {
    verifiedCompanions: number;
    activeFamilies: number;
    activeCities: number;
    completedShifts: number;
  };
}

const DEFAULT_PUBLIC: PublicContentPayload = {
  companyProfile: {
    name: brand.legalName,
    phone: brand.supportPhone,
    email: brand.supportEmail,
    emergencyPhone: brand.sosPhone,
    domainCom: brand.domainCom,
    domainIn: brand.domainIn,
    address: 'Thiruvananthapuram, Kerala',
  },
  cities: [...DEFAULT_CITIES],
  stats: {
    verifiedCompanions: 0,
    activeFamilies: 0,
    activeCities: DEFAULT_CITIES.length,
    completedShifts: 0,
  },
};

export function usePublicContent() {
  const [content, setContent] = useState<PublicContentPayload>(DEFAULT_PUBLIC);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE_URL}/public/content`, { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!active || !data) return;
        setContent({
          companyProfile: {
            ...DEFAULT_PUBLIC.companyProfile,
            ...(data.companyProfile || {}),
          },
          cities: Array.isArray(data.cities) && data.cities.length > 0 ? data.cities : DEFAULT_PUBLIC.cities,
          stats: {
            ...DEFAULT_PUBLIC.stats,
            ...(data.stats || {}),
          },
        });
      })
      .catch(() => {
        // Keep honest default placeholders if API unreachable during static preview
      });
    return () => {
      active = false;
    };
  }, []);

  return content;
}
