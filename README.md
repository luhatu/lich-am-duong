# Lịch Âm Dương

Web app tĩnh: lịch ngày / tuần / tháng, highlight Rằm và Mùng 1, ngày đặc biệt đọc từ `events.csv`.

## Đưa lên GitHub Pages
1. Tạo repo mới, giải nén và tải **tất cả** file lên thư mục gốc.
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)` → Save.
3. Mở địa chỉ `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

Sửa `events.csv` ngay trên GitHub rồi Commit, đợi một lúc và tải lại trang.

## Cài lên điện thoại
- iPhone: mở bằng Safari → Chia sẻ → *Thêm vào MH chính*.
- Android: mở bằng Chrome → menu ⋮ → *Thêm vào màn hình chính*.

Mở app một lần khi có mạng, sau đó dùng được offline. Nên thêm vào màn hình chính **trước**, rồi mới nạp CSV riêng trong app đó.

## Thao tác
Chạm tiêu đề: chọn nhanh ngày/tháng/năm. Vuốt ngang: đổi tháng/tuần/ngày. Chạm ngày đang chọn lần nữa: mở view Ngày.

## Thêm sự kiện trên điện thoại
Bấm ⚙ → *Thêm sự kiện*. Sự kiện chỉ lưu trên máy đó; bấm *Xuất CSV để sao lưu* để giữ bản dự phòng.

## Quy ước màu
| Dấu hiệu | Ý nghĩa |
|---|---|
| Số đỏ | Chủ nhật |
| Nền vàng | Ngày lễ (`nghi=1`) |
| Nền xanh dương | Mùng 1, Rằm |
| Nửa vàng, nửa xanh | Ngày lễ trùng Mùng 1 hoặc Rằm |
| Vòng tròn xanh lá | Hôm nay |
| Khung xanh lá | Ngày đang chọn |
| Chấm xám | Có sự kiện khác |

## Cấu trúc events.csv
`lich,ngay,thang,nam,tu_nam,den_nam,ten,nhom,nghi,ghi_chu`

| Cột | Ý nghĩa |
|---|---|
| lich | `duong` hoặc `am` |
| ngay | số ngày; `cuoi` = ngày cuối tháng; `CN2` = Chủ nhật thứ 2 (`T22` = thứ Hai thứ 2), chỉ cho dương lịch |
| thang | 1–12 |
| nam | để trống = lặp hằng năm |
| tu_nam | chỉ áp dụng từ năm này (không bắt buộc) |
| den_nam | chỉ áp dụng đến hết năm này (không bắt buộc) |
| ten | tên hiển thị |
| nhom | `le`, `truyen_thong`, `ky_niem`, `truong_hoc`, `gio`, `sinh_nhat`, `khac` |
| nghi | `1` = ngày lễ, ngày nghỉ (nền vàng) |
| ghi_chu | không bắt buộc |

Ngày âm không lặp lại trong tháng nhuận. Giỗ ngày 30 vào tháng thiếu được tính ngày 29.

Ví dụ:
```
lich,ngay,thang,nam,tu_nam,den_nam,ten,nhom,nghi,ghi_chu
am,12,6,,,,Giỗ ông nội,gio,0,
duong,15,3,,,,Sinh nhật mẹ,sinh_nhat,0,
```

## Dữ liệu riêng tư
Trang GitHub Pages thường công khai. Đừng đưa giỗ, sinh nhật người thân vào `events.csv`; hãy để trong file riêng và dùng nút **Nạp CSV riêng** (dữ liệu chỉ lưu trong trình duyệt của máy đó).

## Lưu ý
- Hỗ trợ 1900–2100, tính theo múi giờ +7. Lịch Việt Nam trước 1968 dùng múi giờ khác nên ngày âm giai đoạn đó có thể lệch.
- Lịch nghỉ bù, hoán đổi thay đổi theo năm: thêm dòng có cột `nam`.
- Âm lịch theo thuật toán của Hồ Ngọc Đức.
