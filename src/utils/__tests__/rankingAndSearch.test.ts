import { describe, expect, test } from 'bun:test';
import { SalesRep, NebiolinaRep } from '../../types';
import {
  normalizeVietnameseSearch,
  matchesRepSearch,
  buildRepSearchIndex,
  matchesNormalizedSearch,
} from '../normalizeSearch';
import {
  isUnassignedRep,
  isMissingTerritory,
  getDisplayRepName,
  getDisplayTerritory,
  classifySalesRep,
  evaluateD2Eligibility,
  computeRegionalRankMap,
  summarizeSalesDataset,
  formatRevenueRatioPercent,
  formatPreventStragglerText,
  UNASSIGNED_REP_DISPLAY_NAME,
  MISSING_TERRITORY_DISPLAY_NAME,
} from '../validateSalesData';
import {
  buildRepKey,
  buildCompactEntriesFromSalesReps,
  computeEntriesHash,
  applyCompactBaselineToSalesReps,
  applyCompactBaselineToNebiolinaReps,
} from '../rankingHistoryHelpers';
import { formatVND, formatScore, formatInteger, UNAVAILABLE_VALUE_LABEL } from '../scoreCalculator';

function makeRep(overrides: Partial<SalesRep> = {}): SalesRep {
  return {
    id: 'rep-1',
    initialRank: 1,
    currentRank: 1,
    name: 'Nguyễn Phúc Thành',
    territory: 'Đắk Lắk',
    region: 'Nam Miền Trung Tây Nguyên',
    targetTotal: 10,
    targetT8: 5,
    targetT9: 5,
    targetT10: 0,
    openNew: 10,
    reCover: 2,
    sku1: 2,
    sku2_4: 5,
    skuGt4: 3,
    revenue: 25_000_000,
    scoreTC1: 0.3,
    scoreTC2: 0.4,
    scoreTC3: 0.0941,
    totalScore: 0.7941,
    isD2Format: true,
    ...overrides,
  };
}

describe('Vietnamese accent-insensitive search normalization', () => {
  test('normalizes Vietnamese diacritics, Đ/đ -> d, case, and repeated whitespace', () => {
    expect(normalizeVietnameseSearch('  Nguyễn   Phúc   Thành ')).toBe('nguyen phuc thanh');
    expect(normalizeVietnameseSearch('Đặng Hoàng Đức')).toBe('dang hoang duc');
    expect(normalizeVietnameseSearch('Đắk Lắk')).toBe('dak lak');
    expect(normalizeVietnameseSearch('Hồ Chí Minh 1')).toBe('ho chi minh 1');
    expect(normalizeVietnameseSearch('Miền Tây')).toBe('mien tay');
  });

  test('matches unaccented queries against accented Vietnamese names, territories, and regions', () => {
    const rep = makeRep({
      name: 'Nguyễn Phúc Thành',
      territory: 'Đắk Lắk',
      region: 'Nam Miền Trung Tây Nguyên',
    });

    expect(matchesRepSearch(rep, 'nguyen phuc thanh')).toBe(true);
    expect(matchesRepSearch(rep, 'NGUYEN THANH')).toBe(true);
    expect(matchesRepSearch(rep, 'dak lak')).toBe(true);
    expect(matchesRepSearch(rep, 'tay nguyen')).toBe(true);
    expect(matchesRepSearch(rep, 'thanh dak')).toBe(true);
    expect(matchesRepSearch(rep, 'khong ton tai')).toBe(false);
  });

  test('handles Đ/đ queries and Miền Tây / Hồ Chí Minh queries accurately', () => {
    const rep1 = makeRep({ name: 'Đặng Minh Quân', territory: 'Cần Thơ', region: 'Miền Tây' });
    const rep2 = makeRep({ name: 'Trần Thị Hoa', territory: 'Quận 7', region: 'Hồ Chí Minh 2' });

    expect(matchesRepSearch(rep1, 'dang')).toBe(true);
    expect(matchesRepSearch(rep1, 'mien tay')).toBe(true);
    expect(matchesRepSearch(rep1, 'can tho')).toBe(true);
    expect(matchesRepSearch(rep2, 'ho chi minh')).toBe(true);
    expect(matchesRepSearch(rep2, 'quan 7')).toBe(true);
  });

  test('pre-normalized index supports searching unassigned rows by "Chưa phân công" and optional employeeCode', () => {
    const idx = buildRepSearchIndex({
      name: '(Trống)',
      displayName: getDisplayRepName('(Trống)'),
      territory: 'Bạc Liêu, Cà Mau',
      region: 'Miền Tây',
      employeeCode: 'NV-042',
    });
    expect(matchesNormalizedSearch(idx, 'chua phan cong')).toBe(true);
    expect(matchesNormalizedSearch(idx, 'bac lieu')).toBe(true);
    expect(matchesNormalizedSearch(idx, 'nv-042')).toBe(true);
  });
});

describe('Unassigned rep, missing territory, and zero-target validation (non-mutating)', () => {
  test('detects (Trống), lowercase (trống), empty name, and maps to clean display label', () => {
    expect(isUnassignedRep({ name: '(Trống)' })).toBe(true);
    expect(isUnassignedRep({ name: '(trống)' })).toBe(true);
    expect(isUnassignedRep({ name: '   ' })).toBe(true);
    expect(isUnassignedRep({ name: 'Nguyễn Văn A' })).toBe(false);
    expect(getDisplayRepName('(Trống)')).toBe(UNASSIGNED_REP_DISPLAY_NAME);
    expect(getDisplayRepName('Nguyễn Phúc Thành')).toBe('Nguyễn Phúc Thành');
  });

  test('detects missing territory ("0", "-", empty) and formats cleanly', () => {
    expect(isMissingTerritory('0')).toBe(true);
    expect(isMissingTerritory('')).toBe(true);
    expect(isMissingTerritory('-')).toBe(true);
    expect(isMissingTerritory('Quận 1')).toBe(false);
    expect(getDisplayTerritory('0')).toBe(MISSING_TERRITORY_DISPLAY_NAME);
    expect(getDisplayTerritory('Tây Ninh')).toBe('Tây Ninh');
  });

  test('classifies valid, unassigned, zero-target (SUP), and missing-territory records without mutating input', () => {
    const valid = makeRep({ id: '1', name: 'Nguyễn Phúc Thành', territory: 'Quận 1', targetTotal: 10 });
    const blank = makeRep({ id: '2', name: '(Trống)', territory: 'Tây Ninh', targetTotal: 0, revenue: 0, totalScore: 0 });
    const sup = makeRep({ id: '3', name: 'Nguyễn Nhựt Trường', territory: 'SUP', targetTotal: 0, revenue: 1_166_667 });
    const zeroTerr = makeRep({ id: '4', name: 'Sầm Thị Bích Ngọc', territory: '0', targetTotal: 12 });

    expect(classifySalesRep(valid).status).toBe('valid_rep');
    expect(classifySalesRep(valid).isSelectableForPersonalView).toBe(true);

    expect(classifySalesRep(blank).status).toBe('unassigned_territory');
    expect(classifySalesRep(blank).isSelectableForPersonalView).toBe(false);

    expect(classifySalesRep(sup).status).toBe('zero_target');
    expect(classifySalesRep(sup).hasZeroTarget).toBe(true);
    expect(classifySalesRep(sup).isSelectableForPersonalView).toBe(true);

    expect(classifySalesRep(zeroTerr).status).toBe('missing_territory');
    expect(classifySalesRep(zeroTerr).hasMissingTerritory).toBe(true);

    const summary = summarizeSalesDataset([valid, blank, sup, zeroTerr]);
    expect(summary.totalRecords).toBe(4);
    expect(summary.validRepCount).toBe(3);
    expect(summary.unassignedCount).toBe(1);
    expect(summary.zeroTargetCount).toBe(2);
    expect(summary.missingTerritoryCount).toBe(1);
    // Original raw name untouched
    expect(blank.name).toBe('(Trống)');
  });
});

describe('Regional Top 5 / Top 10 & D2 Eligibility logic', () => {
  test('derives regional rank from official rank without overwriting currentRank', () => {
    const reps: SalesRep[] = [
      makeRep({ id: 'r1', currentRank: 1, region: 'Hồ Chí Minh 1' }),
      makeRep({ id: 'r2', currentRank: 2, region: 'Miền Tây' }),
      makeRep({ id: 'r3', currentRank: 6, region: 'Hồ Chí Minh 1' }),
      makeRep({ id: 'r4', currentRank: 9, region: 'Hồ Chí Minh 1' }),
      makeRep({ id: 'r5', currentRank: 12, region: 'Hồ Chí Minh 1' }),
      makeRep({ id: 'r6', currentRank: 15, region: 'Hồ Chí Minh 1' }),
      makeRep({ id: 'r7', currentRank: 19, region: 'Hồ Chí Minh 1' }),
    ];

    const allMap = computeRegionalRankMap(reps, 'ALL');
    expect(allMap.get('r3')).toBe(6);

    const hcm1Map = computeRegionalRankMap(reps, 'Hồ Chí Minh 1');
    // Official ranks 1, 6, 9, 12, 15 become regional Top 5 (#1..#5), while #19 is #6
    expect(hcm1Map.get('r1')).toBe(1);
    expect(hcm1Map.get('r3')).toBe(2);
    expect(hcm1Map.get('r4')).toBe(3);
    expect(hcm1Map.get('r5')).toBe(4);
    expect(hcm1Map.get('r6')).toBe(5);
    expect(hcm1Map.get('r7')).toBe(6);
    expect(hcm1Map.has('r2')).toBe(false);

    // Official currentRank is NEVER mutated
    expect(reps[2].currentRank).toBe(6);
    expect(reps[5].currentRank).toBe(15);
  });

  test('regional rank stays stable even if input array was sorted by another column', () => {
    const repsSortedByName: SalesRep[] = [
      makeRep({ id: 'b', name: 'An', currentRank: 18, region: 'Miền Trung' }),
      makeRep({ id: 'a', name: 'Bình', currentRank: 4, region: 'Miền Trung' }),
      makeRep({ id: 'c', name: 'Cường', currentRank: 11, region: 'Miền Trung' }),
    ];
    const map = computeRegionalRankMap(repsSortedByName, 'Miền Trung');
    expect(map.get('a')).toBe(1);
    expect(map.get('c')).toBe(2);
    expect(map.get('b')).toBe(3);
  });

  test('evaluates D2 personal target accurately and never fabricates regional Q4 confirmation', () => {
    const met = evaluateD2Eligibility(makeRep({ targetTotal: 8, openNew: 9 }));
    expect(met.hasTarget).toBe(true);
    expect(met.personalTargetMet).toBe(true);
    expect(met.completionRate).toBe(113);
    expect(met.personalStatusLabel).toContain('Đã đạt chỉ tiêu cá nhân');
    expect(met.regionalConditionNote).toContain('Chờ xác nhận điều kiện khu vực');

    const unmet = evaluateD2Eligibility(makeRep({ targetTotal: 8, openNew: 5 }));
    expect(unmet.personalTargetMet).toBe(false);
    expect(unmet.completionRate).toBe(63);

    const zeroTarget = evaluateD2Eligibility(makeRep({ targetTotal: 0, openNew: 1 }));
    expect(zeroTarget.hasTarget).toBe(false);
    expect(zeroTarget.personalTargetMet).toBe(false);
    expect(zeroTarget.completionRate).toBeNull();
  });
});

describe('Ranking History matching & idempotency', () => {
  test('matches reps across NFC/NFD Unicode, case/whitespace differences, and avoids duplicate-name collision', () => {
    const nfc = 'Nguyễn Văn A'.normalize('NFC');
    const nfd = 'Nguyễn Văn A'.normalize('NFD');
    expect(buildRepKey(nfc, '  Quận   1 ')).toBe(buildRepKey(nfd, 'quận 1'));

    const baseline = buildCompactEntriesFromSalesReps([
      makeRep({ id: '1', name: 'Nguyễn Văn A', territory: 'Quận 1', currentRank: 3, totalScore: 0.5 }),
      makeRep({ id: '2', name: 'Nguyễn Văn A', territory: 'Quận 7', currentRank: 10, totalScore: 0.2 }),
      makeRep({ id: '3', name: '(Trống)', territory: 'Tây Ninh', currentRank: 45, totalScore: 0 }),
    ]);
    // Unassigned (Trống) excluded from compact history
    expect(baseline).toHaveLength(2);

    const updated = applyCompactBaselineToSalesReps(
      [
        makeRep({ id: '1', name: 'Nguyễn Văn A', territory: 'Quận 1', currentRank: 1, totalScore: 0.7 }),
        makeRep({ id: '2', name: 'Nguyễn Văn A', territory: 'Quận 7', currentRank: 12, totalScore: 0.2 }),
        makeRep({ id: '3', name: 'Nguyễn Văn A', territory: 'Thủ Đức', currentRank: 20, totalScore: 0.1 }),
      ],
      baseline
    );

    expect(updated[0].rankDelta).toBe(2); // 3 -> 1 (+2)
    expect(updated[1].rankDelta).toBe(-2); // 10 -> 12 (-2)
    // Duplicate name with brand-new territory MUST be treated as new (not collided with Quận 1 or Quận 7)
    expect(updated[2].previousRank).toBeNull();
  });

  test('computes deterministic hash for identical snapshots and detects real changes', () => {
    const entriesA = buildCompactEntriesFromSalesReps([makeRep({ id: '1', totalScore: 0.7941 })]);
    const entriesB = buildCompactEntriesFromSalesReps([makeRep({ id: '1', totalScore: 0.7941 })]);
    const entriesC = buildCompactEntriesFromSalesReps([makeRep({ id: '1', totalScore: 0.8001 })]);

    expect(computeEntriesHash(entriesA)).toBe(computeEntriesHash(entriesB));
    expect(computeEntriesHash(entriesA)).not.toBe(computeEntriesHash(entriesC));
  });

  test('applies compact baseline accurately to Nebiolina reps', () => {
    const nebRep: NebiolinaRep = {
      id: 'neb-1',
      initialRank: 2,
      currentRank: 1,
      name: 'Ngô Quốc Trải',
      territory: 'Cần Thơ',
      region: 'Miền Tây',
      openNewCount: 10,
      newRevenue: 40_000_000,
      openNewRatio: 2,
      revenueRatio: 2,
      openNewScore: 1.2,
      revenueScore: 0.615,
      totalScore: 1.815,
      isQualified: true,
      unmetConditions: [],
    };
    const [applied] = applyCompactBaselineToNebiolinaReps([nebRep], [
      { k: buildRepKey('Ngô Quốc Trải', 'Cần Thơ'), r: 3, s: 1.5, o: 8, v: 30_000_000 },
    ]);
    expect(applied.rankDelta).toBe(2);
    expect(applied.openNewDelta).toBe(2);
    expect(applied.revenueDelta).toBe(10_000_000);
  });
});

describe('Formatting & safe numeric rendering', () => {
  test('handles NaN, Infinity, null, undefined without leaking "NaN" and enforces Privacy Mode', () => {
    expect(formatVND(NaN, false)).toBe(UNAVAILABLE_VALUE_LABEL);
    expect(formatVND(Infinity, false)).toBe(UNAVAILABLE_VALUE_LABEL);
    expect(formatVND(null, false)).toBe(UNAVAILABLE_VALUE_LABEL);
    expect(formatVND(undefined, false)).toBe(UNAVAILABLE_VALUE_LABEL);
    expect(formatVND(25_000_000, true)).toBe('***,*** đ');
    expect(formatScore(NaN)).toBe(UNAVAILABLE_VALUE_LABEL);
    expect(formatScore(0.7941, 4)).toBe('0.7941');
    expect(formatInteger(NaN)).toBe(UNAVAILABLE_VALUE_LABEL);
  });

  test('P1-01: formats Nebiolina revenue ratio accurately without 100% fallback on zero/invalid totalSales', () => {
    // totalSales = 0 -> "—" (NEVER "100%")
    expect(formatRevenueRatioPercent(0, 0)).toBe('—');
    expect(formatRevenueRatioPercent(5_000_000, 0)).toBe('—');
    // totalSales null / undefined / NaN / negative -> "—"
    expect(formatRevenueRatioPercent(5_000_000, null)).toBe('—');
    expect(formatRevenueRatioPercent(5_000_000, undefined)).toBe('—');
    expect(formatRevenueRatioPercent(5_000_000, NaN)).toBe('—');
    expect(formatRevenueRatioPercent(5_000_000, -100)).toBe('—');
    // newRevenue invalid -> "—"
    expect(formatRevenueRatioPercent(NaN, 10_000_000)).toBe('—');
    expect(formatRevenueRatioPercent(null, 10_000_000)).toBe('—');
    expect(formatRevenueRatioPercent(undefined, 10_000_000)).toBe('—');
    // totalSales > 0 & newRevenue = 0 -> "0.0%"
    expect(formatRevenueRatioPercent(0, 20_000_000)).toBe('0.0%');
    // equal -> "100.0%"
    expect(formatRevenueRatioPercent(20_000_000, 20_000_000)).toBe('100.0%');
    // normal fraction -> exact 1 decimal
    expect(formatRevenueRatioPercent(15_406_484, 25_149_075)).toBe('61.3%');
    // > 100% NOT clamped
    expect(formatRevenueRatioPercent(25_000_000, 20_000_000)).toBe('125.0%');
  });

  test('P2-05: prevents straggler trailing numbers/tokens using non-breaking spaces without mutating semantic text', () => {
    expect(formatPreventStragglerText('Hồ Chí Minh 1')).toBe('Hồ Chí Minh\u00A01');
    expect(formatPreventStragglerText('Hồ Chí Minh 2')).toBe('Hồ Chí Minh\u00A02');
    expect(formatPreventStragglerText('Bình Định 1')).toBe('Bình Định\u00A01');
    expect(formatPreventStragglerText('Đắk Lắk 2')).toBe('Đắk Lắk\u00A02');
    expect(formatPreventStragglerText('Miền Tây')).toBe('Miền\u00A0Tây');
    expect(formatPreventStragglerText('Miền Trung')).toBe('Miền\u00A0Trung');
    expect(formatPreventStragglerText('Nam Miền Trung Tây Nguyên')).toBe('Nam Miền Trung Tây\u00A0Nguyên');
    expect(formatPreventStragglerText('Quận 12, H. Hóc Môn, H. Củ Chi')).toContain('Quận\u00A012');
    expect(formatPreventStragglerText('')).toBe('');
    expect(formatPreventStragglerText(null)).toBe('');
  });
});
