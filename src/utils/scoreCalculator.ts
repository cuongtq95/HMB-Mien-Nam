/**
 * Các hàm định dạng hiển thị tiền tệ và điểm số (dữ liệu & điểm số lấy trực tiếp từ Google Sheets).
 * Kiểm tra an toàn Number.isFinite / null / undefined / NaN để tránh hiển thị NaN hoặc ép thành 0 sai lệch nghiệp vụ.
 */

export const UNAVAILABLE_VALUE_LABEL = 'Chưa có dữ liệu';

export function isValidNumericValue(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

export function formatVND(amount: number | null | undefined, isPrivate: boolean = false): string {
  if (isPrivate) {
    return '***,*** đ';
  }
  if (!isValidNumericValue(amount)) {
    return UNAVAILABLE_VALUE_LABEL;
  }
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatScore(score: number | null | undefined, decimals: number = 4): string {
  if (!isValidNumericValue(score)) {
    return UNAVAILABLE_VALUE_LABEL;
  }
  return score.toFixed(decimals);
}

export function formatInteger(value: number | null | undefined): string {
  if (!isValidNumericValue(value)) {
    return UNAVAILABLE_VALUE_LABEL;
  }
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(value);
}
