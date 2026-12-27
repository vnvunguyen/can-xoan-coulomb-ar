# Cân xoắn Coulomb AR

## Mở trên máy tính
Bấm đúp `index.html` (Chrome hoặc Edge, cần Internet để tải thư viện three.js và phông chữ). Chọn **AR thẻ marker** để dùng webcam. Không có camera thì dùng **Xem 3D**.

## Mở trên điện thoại
Trình duyệt chỉ cho dùng camera khi trang có địa chỉ `https://`, nên cần đưa cả thư mục lên một dịch vụ lưu trữ web tĩnh như Netlify Drop (app.netlify.com/drop) hoặc GitHub Pages. Sau đó tạo mã QR từ địa chỉ nhận được cho học sinh quét.

| Chế độ | Thiết bị |
|---|---|
| Xem 3D | Mọi máy |
| AR thẻ marker | iPhone, Android, laptop có camera |
| AR mặt bàn | Android có ARCore, trình duyệt Chrome |

## Thẻ marker
Mở `the-marker.html`, in ở tỉ lệ 100%. Giữ nguyên viền trắng, tránh lóa và không che góc thẻ. Khi cầm thẻ thẳng đứng trước webcam, bấm **Dựng đứng mô hình**.

## Gợi ý tiết dạy
1. Lặp lại phép đo của Coulomb: q₁ = q₂ = 20 nC, α = 0°, 126°, 567°. Góc θ vào khoảng 36°, 18°, 9°: r giảm một nửa thì lực tăng khoảng 4 lần.
2. Đo thêm α = 40° và 300°, xem đồ thị F theo 1/r².
3. Đổi điện tích, chỉnh α để θ trở về khoảng 36°, xem đồ thị F theo |q₁q₂|.
4. Mở **Tìm k**.

Bật "Học sinh tự tính F" ở tab Số liệu trước khi đo nếu muốn học sinh tự tính. Phiếu in: `phieu-hoc-tap.html`.

## Thông số và giới hạn
L = 10 cm, C = 1,425·10⁻⁴ N·m/rad, bán kính quả cầu 5 mm. Đây là bộ số chọn để tái hiện các góc đo của Coulomb, không phải thông số của cân gốc. Hai quả cầu được coi là điện tích điểm; bỏ qua rò điện, hưởng ứng và lực đẩy Archimedes.

Hình ảnh camera được xử lí ngay trên máy, không gửi đi đâu.
