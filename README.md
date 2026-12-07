# Tek4TV · Prototype xuất bản đa nền tảng

Interactive prototype bằng **HTML5, CSS3 và JavaScript thuần**, bám theo `docs/SRS Tek4tv Module xuất bản đa nền tảng.docx`. Không có backend, framework, CDN, bước build hoặc dependency để chạy giao diện.

## Mở và sử dụng

Đã cập nhật ngày **07/12/2026** theo SRS mới, ERD mới và `docs/Quy tắc chuyển đổi trạng thái nghiệp vụ.docx`. Cài đặt kênh có thêm tab **Tài khoản kênh** và **Cấu hình hệ thống**. Template và phiên bản sử dụng 5 Editor riêng; xem ánh xạ tại `docs/PROTOTYPE_TRACEABILITY.md`.

1. Mở `index.html` bằng Chrome, Edge hoặc Firefox hiện hành. Cho phép trình duyệt sử dụng LocalStorage.
2. Dữ liệu mẫu tự khởi tạo với đầy đủ 9 trạng thái kế hoạch, các trạng thái nội dung/xuất bản/thu hồi, 5 nhóm Editor và lịch sử liên quan.
3. Chuyển người dùng bằng danh sách ở góc trên bên phải. Dữ liệu dùng chung được giữ nguyên.

Cũng có thể dùng **VS Code Live Server**. Hoặc, nếu có Python:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

Mở `http://127.0.0.1:4173/index.html`. Đây chỉ là server tệp tĩnh tùy chọn, không phải backend của prototype.

Nên dùng cùng một địa chỉ truy cập trong suốt buổi demo. `file://`, `localhost`, `127.0.0.1` và các cổng khác nhau có vùng lưu trữ riêng. Không có yêu cầu tải dữ liệu hay giao diện từ Internet.

## Trình diễn

- Tám luồng và dữ liệu cần chọn: [DEMO_GUIDE](docs/DEMO_GUIDE.md).
- Đối chiếu 26 FR / 20 UC và các quyết định diễn giải: [PROTOTYPE_TRACEABILITY](docs/PROTOTYPE_TRACEABILITY.md).
- Kiểm thử và giới hạn kiểm chứng: [VERIFICATION](docs/VERIFICATION.md).

Tiện ích riêng ở `demo.html` hỗ trợ tiến thời gian, đến lịch tiếp theo, khôi phục mẫu và thu hồi khóa Editor bởi Admin. Mở trang này **trên cùng Live Server/origin** với `index.html`. Khi dùng `file://`, trình duyệt có thể tách LocalStorage theo từng tệp; sử dụng các hàm kỹ thuật ngay trên tab `index.html`:

```javascript
Tek.scheduler.next();       // Đến hạn kế tiếp; vẫn kiểm tra mọi điều kiện SRS
Tek.scheduler.advance(1);   // Tiến đồng hồ demo 1 phút
Tek.store.reset();          // Khôi phục dữ liệu mẫu, thời gian tương đối mới
```

Các hàm không sửa trực tiếp kết quả xuất bản hoặc thu hồi. Không có nút xuất bản ngay, ép thành công, xác nhận thủ công hoặc Republish trên giao diện nghiệp vụ.

## Cấu trúc

```text
index.html                  Điểm truy cập chính
demo.html                   Tiện ích môi trường demo tách riêng
css/                        Nền tảng, bố cục, thành phần, Editor
js/constants.js             Code và nhãn của 5 nhóm trạng thái
js/seed-data.js              Dữ liệu CMS, người dùng, kế hoạch, media, lịch sử
js/store.js                 LocalStorage và giao dịch trên bản sao
js/permissions.js           RBAC, phạm vi và quyền theo đối tượng
js/state-machine.js         Chuyển trạng thái, đánh giá lịch, tổng hợp kế hoạch
js/services.js              Các thao tác nghiệp vụ và kiểm tra điều kiện
js/mock-api.js              Adapter có kết quả xác định, không kết nối bên ngoài
js/scheduler.js             Thực thi theo lịch, tiếp nhận và đối soát bất đồng bộ
js/components/ui.js         Dialog gốc, bảng, badge, thông báo, tiện ích an toàn
js/modules/                 Kế hoạch, nội dung, Editor, lịch, trạng thái, thư viện
js/app.js                   Điều hướng, chuyển người dùng, cập nhật giao diện
assets/                     SVG và âm hiệu mẫu tại chỗ
docs/                       SRS gốc, ERD gốc, truy vết, hướng dẫn và kiểm chứng
tests/                      Kiểm thử nghiệp vụ và kiểm thử tương tác DOM
```

## Phạm vi mô phỏng

- **CMS và API:** dữ liệu CMS chỉ đọc. Xuất bản, đối soát và thu hồi dùng adapter JavaScript xác định; có tài khoản mô phỏng, không có token, kết nối hay bài đăng thật. URL `example.invalid` là mã nhận diện kết quả mẫu, không phải liên kết đến bài thật.
- **Editor:** văn bản, sapo, ảnh, font/màu, căn lề, layer kéo thả và tọa độ số, bố cục báo in, tỷ lệ khung hình, đoạn media, điểm cắt, thứ tự clip, phát/xem trước, undo/redo và khôi phục dữ liệu hoạt động trong phạm vi prototype. Media mẫu video sử dụng cảnh minh họa có chuyển động; có thể tải video/audio nhỏ để xem bằng HTML Media API. Âm hiệu WAV có sẵn tại chỗ.
- **Kết xuất:** mô phỏng tiến độ và lưu một bản sao thiết kế thành phẩm gắn với revision hiện tại. Không tạo tệp MP4/PNG/PDF production hoặc chạy FFmpeg. Gửi duyệt kiểm tra thiết kế/thành phẩm khớp nhau và tài nguyên bắt buộc.
- **Định dạng:** kiểm tra tối thiểu tài nguyên theo nhóm Editor; không thực hiện toàn bộ bộ quy tắc định dạng, kích thước, quota hoặc chính sách API thật. Import Template nhận JSON schema `tek4-template-v1`; mẫu nằm ở `docs/template-example.json`. Tệp media tải lên giới hạn 1 MB để phù hợp LocalStorage; không nhận HTML/SVG tùy ý từ người dùng.
- **Lịch:** ISO UTC, hiển thị giờ Việt Nam UTC+7. Scheduler chạy khi trang còn mở, không phụ thuộc người dùng được chọn. Khi mở lại, lịch đã được duyệt đúng hạn được khôi phục trong ân hạn; hết ân hạn chuyển Lỡ lịch. Duyệt trễ phải đặt lịch mới. Trình duyệt đóng thì JavaScript không thể chạy Worker như production; khi mở lại vẫn giữ và đối soát các lần đã gửi.
- **Đồng thời:** revision dữ liệu và khóa Editor 2 phút, heartbeat 30 giây; phát hiện xung đột thay vì ghi đè. Giao dịch local và nhận xử lý lịch ngăn tạo trùng trong một phiên tác nghiệp. Đây không phải transaction server hay khóa phân tán giữa nhiều thiết bị; nên demo bằng một tab nghiệp vụ và tab tiện ích, không chạy nhiều phiên Scheduler đồng thời trên nhiều cửa sổ.
- **Quyền:** kiểm tra lại ở Service, không chỉ ẩn nút. Đây là mô phỏng RBAC trong trình duyệt, không thay thế xác thực/ủy quyền phía server. Không lưu bí mật trong mã nguồn, Store hoặc nhật ký.
- **Lưu trữ:** chỉ trong trình duyệt/origin hiện tại. Dữ liệu tồn tại khi tải lại, không đồng bộ nhiều máy. Nếu hết quota, thao tác báo lỗi và giữ thiết kế đang nhập.
- **SRS chưa rõ/mâu thuẫn:** các quyết định được ghi rõ ở đầu tài liệu truy vết, bao gồm quyền xem/xuất log, quyền quản lý Template và ưu tiên mục 2.6 so với hình/ERD cũ.

## Kiểm thử dành cho phát triển

Không cần Node để chạy prototype. Nếu có Node 18 trở lên, bộ nghiệp vụ không cần cài package:

```powershell
node tests/business.test.cjs
```

Bộ DOM tùy chọn dùng jsdom, chỉ cài vào thư mục tạm bị bỏ qua; không thêm dependency cho ứng dụng:

```powershell
npm install --prefix .work/test-runtime --no-audit --no-fund --package-lock=false jsdom
node tests/dom.test.cjs
```

Kiểm tra tệp và đường dẫn bằng Python chuẩn:

```powershell
python tests/static.test.py
```

DOM test không thay thế kiểm tra ảnh chụp, kích thước thật hay tương tác chuột trong trình duyệt. Xem báo cáo kiểm chứng để biết phần nào đã được chạy.
