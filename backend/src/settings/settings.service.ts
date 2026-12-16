import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { DEFAULT_VITAL_THRESHOLDS, VitalThresholds } from '../common/state-machines';

export interface PlatformSettings {
  geofenceRadiusMeters: number;
  checkInOpenBeforeMinutes: number;
  checkInCloseAfterMinutes: number;
  graceMinutes: number;
  maxClientsPerPartner: number;
  requireCheckInSelfie: boolean;
  billingEnabled: boolean;
  gstEnabled: boolean;
  gstRatePct: number;
  retentionDays: number;
  breakEvenFamilies: number;
  cities: string[];
  vitalRanges: VitalThresholds;
  companyProfile: {
    name: string;
    phone: string;
    email: string;
    emergencyPhone: string;
    domainCom: string;
    domainIn: string;
    address: string;
  };
}

export const DEFAULT_PLATFORM_SETTINGS: PlatformSettings = {
  geofenceRadiusMeters: 100,
  checkInOpenBeforeMinutes: 15,
  checkInCloseAfterMinutes: 60,
  graceMinutes: 10,
  maxClientsPerPartner: 2,
  requireCheckInSelfie: false,
  billingEnabled: true,
  gstEnabled: false,
  gstRatePct: 18,
  retentionDays: 365,
  breakEvenFamilies: 23,
  cities: ['Thiruvananthapuram'],
  vitalRanges: DEFAULT_VITAL_THRESHOLDS,
  companyProfile: {
    name: 'Sanidhyam [Care] Private Limited',
    phone: '[company phone]',
    email: '[company email]',
    emergencyPhone: '[company phone]',
    domainCom: 'sanidhyamcare.com',
    domainIn: 'sanidhyamcare.in',
    address: 'Thiruvananthapuram, Kerala',
  },
};

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAll(): Promise<PlatformSettings> {
    const rows = await this.prisma.setting.findMany();
    const map = new Map(rows.map((r) => [r.key, r.value]));
    return {
      geofenceRadiusMeters: Number(
        map.get('geofenceRadiusMeters') ?? DEFAULT_PLATFORM_SETTINGS.geofenceRadiusMeters,
      ),
      checkInOpenBeforeMinutes: Number(
        map.get('checkInOpenBeforeMinutes') ??
          DEFAULT_PLATFORM_SETTINGS.checkInOpenBeforeMinutes,
      ),
      checkInCloseAfterMinutes: Number(
        map.get('checkInCloseAfterMinutes') ??
          DEFAULT_PLATFORM_SETTINGS.checkInCloseAfterMinutes,
      ),
      graceMinutes: Number(map.get('graceMinutes') ?? DEFAULT_PLATFORM_SETTINGS.graceMinutes),
      maxClientsPerPartner: Number(
        map.get('maxClientsPerPartner') ?? DEFAULT_PLATFORM_SETTINGS.maxClientsPerPartner,
      ),
      requireCheckInSelfie: Boolean(
        map.get('requireCheckInSelfie') ?? DEFAULT_PLATFORM_SETTINGS.requireCheckInSelfie,
      ),
      billingEnabled: Boolean(
        map.get('billingEnabled') ?? DEFAULT_PLATFORM_SETTINGS.billingEnabled,
      ),
      gstEnabled: Boolean(map.get('gstEnabled') ?? DEFAULT_PLATFORM_SETTINGS.gstEnabled),
      gstRatePct: Number(map.get('gstRatePct') ?? DEFAULT_PLATFORM_SETTINGS.gstRatePct),
      retentionDays: Number(map.get('retentionDays') ?? DEFAULT_PLATFORM_SETTINGS.retentionDays),
      breakEvenFamilies: Number(
        map.get('breakEvenFamilies') ?? DEFAULT_PLATFORM_SETTINGS.breakEvenFamilies,
      ),
      cities: Array.isArray(map.get('cities'))
        ? (map.get('cities') as string[])
        : DEFAULT_PLATFORM_SETTINGS.cities,
      vitalRanges: {
        ...DEFAULT_VITAL_THRESHOLDS,
        ...((map.get('vitalRanges') as Partial<VitalThresholds> | undefined) || {}),
      },
      companyProfile: {
        ...DEFAULT_PLATFORM_SETTINGS.companyProfile,
        ...((map.get('companyProfile') as
          | Partial<PlatformSettings['companyProfile']>
          | undefined) || {}),
      },
    };
  }

  async updateMany(
    updates: Partial<PlatformSettings>,
    updatedById: string,
  ): Promise<PlatformSettings> {
    const entries = Object.entries(updates).filter(([, v]) => v !== undefined);
    for (const [key, value] of entries) {
      await this.prisma.setting.upsert({
        where: { key },
        update: { value: value as object, updatedById },
        create: { key, value: value as object, updatedById },
      });
    }
    return this.getAll();
  }
}
