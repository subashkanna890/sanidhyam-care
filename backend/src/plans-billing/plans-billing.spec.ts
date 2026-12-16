import { calculateSubscriptionTotals } from './plans-billing.service';
import { filterWeeklyReportByConsent } from '../care-ops/care-ops.service';

describe('Sanidhyam Plans Pricing & DPDP Consent Unit Tests', () => {
  it('computes Plan 1 monthly advance with GST disabled vs enabled separately', () => {
    const noGst = calculateSubscriptionTotals({
      monthlyPriceInr: 6500,
      billingCycle: 'MONTHLY',
      gstEnabled: false,
      gstRatePct: 18,
    });
    expect(noGst.baseAmountInr).toBe(6500);
    expect(noGst.gstAmountInr).toBe(0);
    expect(noGst.totalPayableInr).toBe(6500);

    const withGst = calculateSubscriptionTotals({
      monthlyPriceInr: 6500,
      billingCycle: 'MONTHLY',
      gstEnabled: true,
      gstRatePct: 18,
    });
    expect(withGst.gstAmountInr).toBe(1170);
    expect(withGst.totalPayableInr).toBe(7670);
  });

  it('applies 1 month free (11x monthly) on annual prepay plus percentage discount & referral visit', () => {
    const res = calculateSubscriptionTotals({
      monthlyPriceInr: 6500,
      perVisitPriceInr: 750,
      billingCycle: 'ANNUAL',
      discount: { discountType: 'PERCENT', discountValue: 10 },
      applyReferralCredit: true,
      availableReferralVisits: 1,
      gstEnabled: false,
      gstRatePct: 18,
    });

    expect(res.annualFreeMonthApplied).toBe(true);
    expect(res.annualSavingsInr).toBe(6500);
    expect(res.baseAmountInr).toBe(71500);
    expect(res.discountAmountInr).toBe(7150);
    expect(res.referralCreditInr).toBe(750);
    expect(res.totalPayableInr).toBe(63600);
  });

  it('strips weekly report photos and voice note when DPDP consent flags are false', () => {
    const sample = {
      id: 'rep-1',
      summaryText: 'Stable week',
      photoUrls: ['/uploads/a.jpg'],
      voiceNoteUrl: '/uploads/v.mp3',
    };

    const strippedAll = filterWeeklyReportByConsent(sample, { allowPhoto: false, allowVoiceNote: false });
    expect(strippedAll.photoUrls).toEqual([]);
    expect(strippedAll.voiceNoteUrl).toBeNull();

    const photoOnly = filterWeeklyReportByConsent(sample, { allowPhoto: true, allowVoiceNote: false });
    expect(photoOnly.photoUrls).toEqual(['/uploads/a.jpg']);
    expect(photoOnly.voiceNoteUrl).toBeNull();
  });
});
