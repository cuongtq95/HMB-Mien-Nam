/**
 * Vietnamese accent-insensitive search normalization & matching utilities.
 *
 * Handles full Vietnamese diacritics, Đ/đ -> d, case-insensitivity, and whitespace normalization.
 * Supports searching across employee name, territory, region, and optional employee code.
 */

export function normalizeVietnameseSearch(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(/[Đđ]/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

export interface SearchableRepFields {
  name?: string | null;
  territory?: string | null;
  region?: string | null;
  employeeCode?: string | null;
  displayName?: string | null;
}

export interface PreNormalizedRepSearch {
  name: string;
  territory: string;
  region: string;
  employeeCode: string;
  combined: string;
}

export function buildRepSearchIndex(rep: SearchableRepFields): PreNormalizedRepSearch {
  const name = normalizeVietnameseSearch(rep.name);
  const displayName = normalizeVietnameseSearch(rep.displayName);
  const territory = normalizeVietnameseSearch(rep.territory);
  const region = normalizeVietnameseSearch(rep.region);
  const employeeCode = normalizeVietnameseSearch(rep.employeeCode);
  const combined = [name, displayName, territory, region, employeeCode]
    .filter(Boolean)
    .join(' ');

  return {
    name,
    territory,
    region,
    employeeCode,
    combined,
  };
}

export function matchesNormalizedSearch(
  indexed: PreNormalizedRepSearch,
  rawQuery: string
): boolean {
  const normalizedQuery = normalizeVietnameseSearch(rawQuery);
  if (!normalizedQuery) return true;

  // Fast path: direct contiguous match in any field or combined haystack
  if (indexed.combined.includes(normalizedQuery)) {
    return true;
  }

  // Multi-word token match (e.g. "nguyen thanh" matches "Nguyễn Phúc Thành", "thanh hcm" matches rep + region)
  const tokens = normalizedQuery.split(' ').filter(Boolean);
  if (tokens.length <= 1) return false;
  return tokens.every((token) => indexed.combined.includes(token));
}

export function matchesRepSearch(rep: SearchableRepFields, rawQuery: string): boolean {
  const normalizedQuery = normalizeVietnameseSearch(rawQuery);
  if (!normalizedQuery) return true;
  return matchesNormalizedSearch(buildRepSearchIndex(rep), normalizedQuery);
}
