# cap-Screen v1
**cap-Screen v1** là công cụ chụp màn hình nhanh, nhẹ, được xây dựng bằng **Electron + TypeScript**, cho phép bạn kéo chọn vùng, hiển thị preview và tự động lưu ảnh vào thư mục chỉ định.

## Tính năng chính
- Chọn vùng màn hình bằng overlay trong suốt  
- Không khóa ứng dụng khác khi kéo chọn  
- Viền highlight vùng đã chọn  
- Electron + TypeScript + DesktopCapturer  
- Hỗ trợ Windows 10/11

## Cách sử dụng
1. Mở ứng dụng  
2. Chọn thư mục lưu ảnh
3. Nhấn **Start**  
4. Kéo vùng muốn chụp  
5. Nhấn **Q** để chụp
6. Nhập tên ảnh và ảnh sẽ được lưu vào thư mục đã chỉ đinh
7. Nhấn **D** để thoát khỏi chế độ cap-screen

## Cài đặt & chạy
### Cài dependencies
npm install
### Chạy chế độ dev
npm run start
### Build file .exe
npm run make