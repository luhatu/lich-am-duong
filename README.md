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
| Nền màu theo nhóm | Vàng: nghỉ lễ · xám: giỗ · xanh lá nhạt: sinh nhật · hồng nhạt: kỷ niệm |
| Nền xanh dương | Mùng 1, Rằm |
| Nửa trên, nửa dưới (view Tháng) | Ngày có từ 2 màu trở lên: hai màu ưu tiên cao nhất |
| Vòng tròn xanh lá | Hôm nay |
| Khung xanh lá | Ngày đang chọn |
| Chấm xám | Sự kiện (nhóm `khac`) |

## Nhóm người dùng (cột ma_nhom)
Thêm cột `ma_nhom` vào `events.csv` (vị trí nào cũng được, nên để đầu file):
- Để trống: mọi người đều thấy (ngày lễ, sự kiện chung).
- Ghi mã, ví dụ `01-457`: chỉ người nhập mã này thấy. Nhiều nhóm dùng chung một dòng: `01-457|02-845`.
- Người thuộc nhiều nhóm gõ các mã cách nhau bằng `|`, `,` hoặc `;`, ví dụ `01-457|02-845`: thấy dòng chung và dòng của cả hai nhóm. Link cũng nhận nhiều mã: `?ma=01-457|02-845`.
- Lần đầu vào app, người dùng nhập mã rồi bấm **Đăng nhập**, hoặc bấm **Dùng không mã**. Lựa chọn được nhớ trên máy đó; đổi trong ⚙ → Nhóm người dùng.
- Có thể gửi link sẵn mã: `https://<tài-khoản>.github.io/<tên-repo>/?ma=01-457`.
- Mã không phân biệt hoa thường. Mã chỉ hợp lệ khi có ít nhất một dòng trong CSV dùng mã đó.
- Lưu ý: đây chỉ là bộ lọc hiển thị để lịch gọn mắt, **không phải bảo mật**. Ai mở trực tiếp `events.csv` vẫn đọc được mọi dòng, nên đừng đưa thông tin riêng tư vào.
- iPhone: app thêm vào màn hình chính lưu dữ liệu riêng với Safari, nên nhập mã ngay trong app đã cài (hoặc mở link `?ma=` từ app đó).

## Cấu trúc events.csv
`lich,ngay,thang,nam,lap,tu_nam,den_nam,ten,nhom,ghi_chu`

| Cột | Ý nghĩa |
|---|---|
| lich | `duong` hoặc `am` |
| ngay | số ngày; `cuoi` = ngày cuối tháng; `CN2` = Chủ nhật thứ 2 (`T22` = thứ Hai thứ 2), chỉ cho dương lịch |
| thang | 1–12 |
| nam | năm (năm âm nếu `lich=am`); để trống = lặp hằng năm |
| den_nam | chỉ áp dụng đến hết năm này (không bắt buộc) |
| ten | tên hiển thị |
| nhom | `le` (Nghỉ lễ, nền vàng), `gio` (Ngày giỗ, nền xám), `sinh_nhat` (nền xanh lá nhạt), `ky_niem` (nền hồng nhạt), `khac` (Sự kiện, chấm xám) |
| tu_nam | năm gốc của sinh nhật, giỗ, kỷ niệm: từ năm này trở đi sự kiện lặp hằng năm và tên hiện thêm “(N năm)”, ví dụ `sn Minh Anh (4 năm)` |
| lap | `1` = lặp lại hằng năm kể cả khi có ghi `nam` (năm gốc, dùng để hiện “N năm”, “N tuổi”). Để trống: có `nam` thì chỉ đúng năm đó, không có `nam` thì lặp hằng năm |
| ghi_chu | không bắt buộc |

Ngày âm không lặp lại trong tháng nhuận. Giỗ ngày 30 vào tháng thiếu được tính ngày 29.

Ví dụ:
```
lich,ngay,thang,nam,lap,tu_nam,den_nam,ten,nhom,ghi_chu
am,12,6,2010,1,,,Giỗ ông nội,gio,
duong,15,3,1965,1,,,Sinh nhật mẹ,sinh_nhat,
```

## Dữ liệu riêng tư
Trang GitHub Pages thường công khai. Đừng đưa giỗ, sinh nhật người thân vào `events.csv`; hãy để trong file riêng và dùng nút **Nạp CSV riêng** (dữ liệu chỉ lưu trong trình duyệt của máy đó).

## Lưu ý
- Hỗ trợ 1900–2100, tính theo múi giờ +7. Lịch Việt Nam trước 1968 dùng múi giờ khác nên ngày âm giai đoạn đó có thể lệch.
- Lịch nghỉ bù, hoán đổi thay đổi theo năm: thêm dòng có cột `nam`.
- Âm lịch theo thuật toán của Hồ Ngọc Đức.


Nhóm cũ `truyen_thong`, `truong_hoc` tự tính là `khac`. Dòng cũ có `nghi=1` tự tính là `le`. Một ngày có nhiều sự kiện thì màu theo thứ tự ưu tiên: sinh nhật, kỷ niệm, giỗ, nghỉ lễ, Mùng 1/Rằm. View Tháng tô tối đa 2 màu (nửa trên là ưu tiên 1, nửa dưới là ưu tiên 2); các view khác chỉ tô một màu ưu tiên cao nhất.
