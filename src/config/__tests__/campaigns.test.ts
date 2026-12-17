import { describe, expect, test } from 'bun:test';
import { getVietnamDateString, formatVietnamDateDisplay } from '../../utils/rankingHistoryHelpers';
import {
  CAMPAIGN_CONFIG,
  resolveCampaignLifecycle,
  parseSheetDataCutoff,
  resolveDataCutoff,
  UNKNOWN_CUTOFF_LABEL,
} from '../campaigns';
import { isValidCalendarDate } from '../../utils/dateUtils';
import { parseThiDuaD2Csv, parseThiDuaCsv, parseNebiolinaCsv } from '../../services/googleSheetSync';

describe('Vietnam timezone date helper (Asia/Ho_Chi_Minh)', () => {
  test('handles UTC-to-VN midnight rollover accurately (23:59 vs 00:00 VN time)', () => {
    expect(getVietnamDateString(new Date('2026-12-31T16:59:59.000Z'))).toBe('2026-12-31');
    expect(getVietnamDateString(new Date('2026-12-31T17:00:00.000Z'))).toBe('2027-01-01');
  });

  test('handles month-end and leap-year transitions accurately', () => {
    expect(getVietnamDateString(new Date('2026-11-30T16:59:59.000Z'))).toBe('2026-11-30');
    expect(getVietnamDateString(new Date('2026-11-30T17:00:00.000Z'))).toBe('2026-12-01');
    expect(getVietnamDateString(new Date('2028-02-28T17:00:00.000Z'))).toBe('2028-02-29');
    expect(getVietnamDateString(new Date('2028-02-29T17:00:00.000Z'))).toBe('2028-03-01');
  });

  test('never falls back to hardcoded 2026-11-18 even if Intl throws', () => {
    const originalDTF = Intl.DateTimeFormat;
    try {
      (Intl as unknown as { DateTimeFormat: unknown }).DateTimeFormat = () => {
        throw new Error('Simulated missing ICU timezone data');
      };
      const result = getVietnamDateString(new Date('2027-03-15T18:00:00.000Z'));
      expect(result).toBe('2027-03-16');
      expect(result).not.toBe('2026-11-18');
    } finally {
      (Intl as unknown as { DateTimeFormat: unknown }).DateTimeFormat = originalDTF;
    }
  });

  test('formats ISO dates to DD/MM/YYYY display', () => {
    expect(formatVietnamDateDisplay('2026-12-31')).toBe('31/12/2026');
  });
});

describe('Campaign lifecycle resolution (Đợt 2, Nebiolina, Đợt 1)', () => {
  test('preserves official Đợt 2 schedule 01/11/2026 – 31/12/2026', () => {
    expect(CAMPAIGN_CONFIG.general_d2.officialStartDate).toBe('01/11/2026');
    expect(CAMPAIGN_CONFIG.general_d2.officialEndDate).toBe('31/12/2026');
    expect(CAMPAIGN_CONFIG.general_d2.officialStartDateIso).toBe('2026-11-01');
    expect(CAMPAIGN_CONFIG.general_d2.officialEndDateIso).toBe('2026-12-31');
  });

  test('transitions Đợt 2 through upcoming -> active -> ended across Asia/Ho_Chi_Minh boundaries', () => {
    const beforeStart = resolveCampaignLifecycle('general_d2', new Date('2026-10-31T16:59:59.000Z'));
    expect(beforeStart.state).toBe('upcoming');
    expect(beforeStart.isActive).toBe(false);
    expect(beforeStart.statusLabel).toBe('Sắp diễn ra');

    const startMoment = resolveCampaignLifecycle('general_d2', new Date('2026-10-31T17:00:00.000Z'));
    expect(startMoment.vnDate).toBe('2026-11-01');
    expect(startMoment.state).toBe('active');
    expect(startMoment.isActive).toBe(true);
    expect(startMoment.statusLabel).toBe('Đang diễn ra');

    const lastSecondOf2026VN = resolveCampaignLifecycle('general_d2', new Date('2026-12-31T16:59:59.000Z'));
    expect(lastSecondOf2026VN.vnDate).toBe('2026-12-31');
    expect(lastSecondOf2026VN.state).toBe('active');
    expect(lastSecondOf2026VN.isActive).toBe(true);

    const firstSecondOf2027VN = resolveCampaignLifecycle('general_d2', new Date('2026-12-31T17:00:00.000Z'));
    expect(firstSecondOf2027VN.vnDate).toBe('2027-01-01');
    expect(firstSecondOf2027VN.state).toBe('ended');
    expect(firstSecondOf2027VN.isActive).toBe(false);
    expect(firstSecondOf2027VN.statusLabel).toBe('Đã kết thúc');
  });

  test('preserves approved finalized status override for completed campaigns (Nebiolina & T8–T10)', () => {
    const midCampaignDate = new Date('2026-10-15T05:00:00.000Z');
    const neb = resolveCampaignLifecycle('nebiolina', midCampaignDate);
    expect(neb.state).toBe('finalized');
    expect(neb.isOverridden).toBe(true);
    expect(neb.statusLabel).toBe('Hoàn thành');
    expect(neb.statusLongLabel).toBe('Đã hoàn thành');

    const d1 = resolveCampaignLifecycle('general', midCampaignDate);
    expect(d1.state).toBe('finalized');
    expect(d1.isOverridden).toBe(true);
    expect(d1.statusLabel).toBe('Hoàn thành');
    expect(d1.statusLongLabel).toBe('Đã hoàn thành');
  });
});

describe('Strict calendar date & Google Sheets cutoff parsing', () => {
  test('validates real calendar dates and rejects impossible dates', () => {
    expect(isValidCalendarDate(30, 11, 2026)).toBe(true);
    expect(isValidCalendarDate(29, 2, 2028)).toBe(true);
    expect(isValidCalendarDate(29, 2, 2026)).toBe(false);
    expect(isValidCalendarDate(30, 2, 2026)).toBe(false);
    expect(isValidCalendarDate(31, 4, 2026)).toBe(false);
    expect(isValidCalendarDate(32, 13, 2026)).toBe(false);
  });

  test('parses DD-MM-YYYY, DD/MM/YYYY, D/M/YYYY and Vietnamese range formats accurately', () => {
    const r1 = parseSheetDataCutoff('Từ ngày: 01-11-2026 đến ngày 30-11-2026');
    expect(r1.isValid).toBe(true);
    expect(r1.startDate).toBe('01/11/2026');
    expect(r1.endDate).toBe('30/11/2026');
    expect(r1.compactRange).toBe('01/11 – 30/11/2026');

    const r2 = parseSheetDataCutoff('1/11/2026 - 9/12/2026');
    expect(r2.isValid).toBe(true);
    expect(r2.compactRange).toBe('01/11 – 09/12/2026');
    expect(r2.endDate).toBe('09/12/2026');

    const r3 = parseSheetDataCutoff('Chốt ngày 15/12/2026');
    expect(r3.isValid).toBe(true);
    expect(r3.endDate).toBe('15/12/2026');
  });

  test('rejects invalid dates and reversed ranges instead of displaying corrupt cutoff', () => {
    expect(parseSheetDataCutoff('Từ ngày: 01-11-2026 đến ngày 32-13-2026').isValid).toBe(false);
    expect(parseSheetDataCutoff('Từ ngày: 31-12-2026 đến ngày 01-11-2026').isValid).toBe(false);
    expect(parseSheetDataCutoff('30/02/2026').isValid).toBe(false);
    expect(parseSheetDataCutoff('').isValid).toBe(false);
    expect(parseSheetDataCutoff('Không rõ ngày').isValid).toBe(false);
  });

  test('resolveDataCutoff prioritizes live > cache > unknown and NEVER substitutes 31/12/2026', () => {
    const fromLive = resolveDataCutoff('Từ ngày: 01-11-2026 đến ngày 30-11-2026', 'Từ ngày: 01-11-2026 đến ngày 20-11-2026');
    expect(fromLive.isValid).toBe(true);
    expect(fromLive.endDate).toBe('30/11/2026');

    const fromCache = resolveDataCutoff('', 'Từ ngày: 01-11-2026 đến ngày 20-11-2026');
    expect(fromCache.isValid).toBe(true);
    expect(fromCache.endDate).toBe('20/11/2026');

    const unknown = resolveDataCutoff('', '');
    expect(unknown.isValid).toBe(false);
    expect(unknown.endDate).toBeNull();
    expect(unknown.displayLabel).toBe(UNKNOWN_CUTOFF_LABEL);
    expect(unknown.displayLabel).not.toContain('31/12/2026');
  });

  test('CSV parsers return empty cutoff when sheet header lacks valid date (never fallback to campaign end date)', () => {
    const d2MissingDateCsv = [
      'THỨ HẠNG,NHÂN VIÊN BÁN HÀNG,ĐỊA BÀN,KHU VỰC,TARGET TỔNG,TARGET T11,TARGET T12,KH MM,KH TP,SKU MM,SKU TP,DS MM,DS TP,TC1,TC2,TC3,TỔNG,',
      '1,Nguyễn Văn A,Quận 1,Hồ Chí Minh 1,10,5,5,4,1,8,2,10000000,2000000,0.1920,0.2400,0.1000,0.5320,',
    ].join('\n');
    const parsedD2 = parseThiDuaD2Csv(d2MissingDateCsv);
    expect(parsedD2.updatePeriod).toBe('');

    const d1MissingDateCsv = [
      'THỨ HẠNG,NHÂN VIÊN BÁN HÀNG,ĐỊA BÀN,KHU VỰC,TARGET TỔNG,T8,T9,T10,MỞ MỚI,TÁI PHỦ,1 SKU,2-4 SKU,>4 SKU,DOANH SỐ,TC1,TC2,TC3,ĐIỂM THI ĐUA,',
      '1,Nguyễn Văn A,Quận 1,Hồ Chí Minh 1,10,3,3,4,5,1,1,2,2,15000000,0.3,0.2,0.1,0.6,',
    ].join('\n');
    const parsedD1 = parseThiDuaCsv(d1MissingDateCsv);
    expect(parsedD1.updatePeriod).toBe('');

    const nebMissingDateCsv = [
      'Thi đua Mở mới Nebiolina (T10-T11),NHÂN VIÊN,ĐỊA BÀN,KHU VỰC,KH MUA,TỔNG DS,KH MỞ MỚI,DS MỞ MỚI,ĐIỂM ĐỘ PHỦ,ĐIỂM DS,TỔNG ĐIỂM,',
      '1,Nguyễn Văn A,Quận 1,Hồ Chí Minh 1,8,30000000,5,25000000,0.6,0.5,1.1,',
    ].join('\n');
    const parsedNeb = parseNebiolinaCsv(nebMissingDateCsv);
    expect(parsedNeb.l1DateRange).toBe('');
  });
});
