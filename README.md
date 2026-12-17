# HMB Miền Nam - Bảng Thi Đua Nhân Viên Bán Hàng

Hệ thống theo dõi và cập nhật tiến độ thi đua bán hàng thời gian thực, bảng xếp hạng và phân tích trực quan cho HMB Miền Nam.

## Các chiến dịch hỗ trợ

- **Top Mở Mới Miền Nam – Đợt 2** (`general_d2`, 01/11/2026 – 31/12/2026)
- **Thi Đua Mở Mới Nebiolina** (`nebiolina`)
- **Top Mở Mới Miền Nam – Đợt 1** (`general`)

## Công nghệ sử dụng

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Motion, Recharts, Lucide React
- **Backend / Database:** Firebase (Authentication, Cloud Firestore Enterprise)
- **Đồng bộ dữ liệu:** Google Sheets Live Sync và lưu lịch sử xếp hạng trên Firestore

## Cài đặt và chạy cục bộ

1. Cài đặt thư viện (khuyến nghị `bun` hoặc `npm`):
   ```bash
   bun install
   ```
2. Tạo file `.env` từ `.env.example` và điền các biến môi trường cần thiết:
   - `GEMINI_API_KEY`
   - `APP_URL`
3. Chạy máy chủ phát triển tại `http://localhost:3000`:
   ```bash
   bun run dev
   ```
4. Kiểm tra kiểu dữ liệu và đóng gói production:
   ```bash
   bun run lint
   bun run build
   ```

## Cấu trúc chính

- `src/App.tsx`: Luồng chính, quản lý chiến dịch, đồng bộ Google Sheets và Firestore
- `src/config/campaigns.ts`: Cấu hình thông tin và thời gian các chiến dịch
- `src/components/`: Podium, bảng xếp hạng, biểu đồ, bộ lọc, modal chia sẻ thành tích và tra cứu cá nhân
- `src/components/nebiolina/`: Giao diện và bảng xếp hạng riêng cho chiến dịch Nebiolina
- `src/firebase.ts`: Khởi tạo Firebase App, Auth và Firestore (`firebase-applet-config.json`)
- `firestore.rules` & `firebase.json`: Quy tắc bảo mật và cấu hình Firestore
- `security_spec.md`: Tài liệu mô tả phân quyền và kiểm soát truy cập

## Quy trình đồng bộ Google AI Studio và GitHub

- Đẩy thay đổi từ Google AI Studio lên nhánh `main` trên GitHub trước khi kéo về máy làm việc.
- Khi sửa trên máy, kiểm tra `npm run lint` và `npm run build` rồi push lên `main`; khi quay lại Google AI Studio, đồng bộ lại từ GitHub để tránh ghi đè code.
