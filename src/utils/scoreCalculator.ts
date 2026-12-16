/**
 * Các hàm định dạng hiển thị tiền tệ và điểm số (dữ liệu & điểm số lấy trực tiếp từ Google Sheets).
 */

export function formatVND(amount: number, isPrivate: boolean = false): string {
  if (isPrivate) {
    return '***,*** đ';
  }
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatScore(score: number, decimals: number = 4): string {
  return score.toFixed(decimals);
}
