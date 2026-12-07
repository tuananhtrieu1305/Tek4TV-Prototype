# Báo cáo kiểm chứng prototype

## Cập nhật theo SRS mới — 07/12/2026

Sửa lỗi kết nối lại YouTube báo “Không tìm thấy kế hoạch”: các thao tác tài khoản chỉ đánh giá và thông báo tới đầu việc có kế hoạch còn tồn tại, chưa xóa mềm. Đầu việc lịch sử được giữ nguyên, không làm hủy giao dịch tài khoản; đầu việc còn hiệu lực vẫn được đánh giá lại. **58/58 nghiệp vụ, 2/2 DOM liên quan và 202/202 kiểm tra tĩnh** đạt. Ca hồi quy bao gồm cả kế hoạch xóa mềm và tham chiếu kế hoạch không còn tồn tại.

UC-19 / FR-25 mới trong hội thoại đã thay thế luồng quản lý tài khoản trước đó. Kết quả mới nhất: **57/57 nghiệp vụ, 33/33 DOM, 202/202 kiểm tra tĩnh** đạt. Kiểm tra cú pháp và định dạng đạt. Đã chạy Chrome headless 1366×768 và 390×844: xác thực ON Plus, bật/tắt độc lập, kiểm tra và ngắt kết nối; không ghi nhận lỗi JavaScript. Đã xem ảnh chụp form và danh sách, chỉnh tiêu đề trên màn hình nhỏ.

Các ca mới kiểm tra mã sai, thiếu quyền, sai định danh không thay thế xác thực hợp lệ; kết nối lại giữ công tắc đang tắt; ngắt không xóa tài khoản/lịch sử; lỗi tạm thời không vô hiệu hóa xác thực; hết hạn được nhận diện; hủy hộp thoại không cập nhật; chỉ Admin được thao tác. Các thay đổi đánh giá lại đầu việc, thông báo và ghi nhật ký. Mã `tek4tv-demo` là dữ liệu thử nghiệm của adapter, không lưu mã nhập vào Store/nhật ký; đây chưa phải OAuth hoặc API thật. Tài khoản kết nối thành công không làm thay đổi khả năng tích hợp của kênh/loại hình. Các ghi chú cũ bên dưới về chặn kết nối tài khoản do kênh chưa tích hợp đã được thay thế bởi luồng này.

Nguồn đối chiếu hiện hành là `SRS Tek4tv Module xuất bản đa nền tảng.docx`, `Quy tắc chuyển đổi trạng thái nghiệp vụ.docx`, `thiet-ke-db.png` và mô tả 5 Editor của người dùng. Không sửa các tệp nguồn. Ma trận hiện hành có **26 FR / 20 UC**; các báo cáo cũ ở dưới là lịch sử kiểm chứng của phiên bản trước.

- Giữ kiến trúc HTML/CSS/JavaScript thuần và LocalStorage. Ánh xạ các thực thể, snapshot và trường riêng theo kênh vào mô hình demo; không triển khai SQL hoặc kết nối nền tảng thật.
- Kiểm tra 9 trạng thái kế hoạch và các nhóm trạng thái độc lập; bản Nháp được chọn tạm vẫn sửa được, chỉ khóa khi gửi duyệt. Hủy phân biệt chưa gửi API với đã gửi nhưng được xác nhận chưa đăng; hủy kế hoạch hoàn tất yêu cầu nhập mã.
- Ân hạn, backoff, giới hạn Retry và cửa sổ đối soát được cố định theo điểm phát sinh nghiệp vụ. Khôi phục trong ân hạn không tạo lần gửi trùng. Hết hạn đối soát giữ kết quả chưa rõ, dừng polling và cảnh báo; kết quả muộn được lưu, không mở lại nghiệp vụ đã đóng ngoại lệ.
- Thêm quản lý tài khoản và cấu hình hệ thống trong Cài đặt kênh; kiểm tra quyền Admin, revision, giá trị hợp lệ và nhật ký. Gia hạn không thay định danh tài khoản đích. Chuyển giao kế hoạch giữ người tạo và lịch sử.
- Template và Phiên bản dùng chung 5 Editor khác biệt: Text Post, Image, Video, Article và Print. Kiểm tra lưu metadata, ảnh/trang, biến đổi layer, Story ảnh/video, cắt đoạn/âm lượng, block bài viết và xem trước khung báo in. Xem trước dùng thay đổi mới nhất của trang đang chỉnh sửa.
- Chrome headless: xem 5 Editor ở **1440×1000**, **1366×768** và **390×844**; không tràn ngang dialog, không ghi nhận lỗi JavaScript. Thử thực tế lưu cấu hình, kết nối tài khoản mô phỏng, lưu/tải lại Carousel và cuộn đến Timeline trên điện thoại. Timeline được thu gọn ở màn hình thấp; điện thoại cuộn trong phần thân Editor, giữ nút lưu và kho tài nguyên có thể truy cập.
- Đã rà diff so với bản sao trước thay đổi; không thêm dependency chạy ứng dụng. Hướng dẫn demo, truy vết FR/UC và đường dẫn SRS đã cập nhật.
- Kết quả cuối: **54/54 ca nghiệp vụ**, **32/32 ca DOM**, **202/202 kiểm tra tĩnh** đạt; kiểm tra cú pháp JavaScript và định dạng các tệp sửa đổi đạt. Các ca hồi quy bao gồm khôi phục mẫu/tải lại hạn đối soát, giới hạn Retry thu hồi đang chạy, đích tài khoản bất biến và kết quả đến muộn.
- Coverage V8 hợp nhất từ bộ nghiệp vụ và DOM trên các dòng JavaScript thêm/sửa so với bản trước: **84,7%** (50452/59577 vị trí UTF-16). Đây là coverage thực thi source range, không phải branch coverage toàn dự án hoặc bằng chứng về chất lượng layout.

Giới hạn: kết xuất vẫn mô phỏng và lưu snapshot thiết kế, chưa tạo MP4/PNG/PDF production; Timeline không thực hiện dựng/phối trộn đa track bằng FFmpeg. Kiểm tra Chrome không thay thế nghiệm thu đầy đủ mọi trình duyệt, khả năng truy cập hoặc tích hợp CMS/OAuth/API production.

## Lịch sử kiểm chứng — 03/12/2026

Ngày thực hiện: 03/12/2026. Phạm vi: mã mới của prototype; các tài liệu SRS/ERD gốc được giữ nguyên.

## Đã kiểm chứng

- Đọc toàn bộ nội dung SRS, bảng và 60 hình nhúng; đối chiếu sơ đồ cơ sở dữ liệu riêng. Ma trận truy vết phủ 24 FR và 18 UC, đúng 7 phân hệ.
- Kiểm tra cú pháp toàn bộ JavaScript bằng `node --check` và định dạng mã mới. Không có runtime dependency hoặc nguồn tải giao diện từ CDN.
- Bộ nghiệp vụ dùng Node VM, LocalStorage mô phỏng và đồng hồ điều khiển, chạy bằng Node v22.13.0: **38/38 ca đạt** ở lần chạy nghiệm thu cuối.
- Bộ DOM thực thi mã ứng dụng bằng jsdom: **12/12 ca đạt**. Các ca chạy qua màn hình được cấp quyền cho cả 7 người dùng; form giao kế hoạch nhiều đầu việc; tìm kiếm/lọc/phân trang; chọn template/bản sao; lưu/khôi phục văn bản, layer, timeline và dàn trang; gửi/duyệt; lịch ngày/tuần/tháng; xác nhận công tắc kênh; drawer cập nhật trạng thái và đóng an toàn sau xóa mềm. Không thu được lỗi JavaScript trong các luồng DOM đã chạy.
- Kiểm tra tĩnh các script, stylesheet, tài nguyên mẫu, UTF-8 và các liên kết tài liệu bằng `tests/static.test.py`: **175/175 kiểm tra đạt**. Entry point được phục vụ qua HTTP cục bộ và trả về **200**.

## Các bất biến đã kiểm tra

| Nhóm | Kiểm chứng |
|---|---|
| 5 mô hình trạng thái | Đúng 8 kế hoạch / 5 nội dung / 11 xuất bản / 2 phiên bản / 4 thu hồi; các nhóm độc lập |
| Quyền | Sai chủ kế hoạch, BTV phối hợp, sai người duyệt, Admin duyệt nội dung đều bị Service chặn |
| Biên tập / duyệt | Không sửa bản khóa; rút/đổi người duyệt vô hiệu vòng; trả về cần lý do; bản sửa và vòng duyệt mới; bản chốt độc lập |
| Lịch | Giữ duyệt khi đổi giờ; giữ hoãn khi đổi giờ; không tiếp tục giờ quá hạn; mở lại không đăng bù; kênh khôi phục không đăng bù |
| Xuất bản | Thiếu duyệt hoặc cấu hình không gửi; nhận xử lý một lần; kết quả từ Mock API; Retry phải xác nhận chưa đăng và dùng bản chốt cũ |
| Xử lý lỗi | Không Retry khi chưa rõ hoặc đã từng thành công; nội dung lỗi cần bản/vòng/lịch mới; kết thúc thất bại là kết thúc |
| Thu hồi | Thành công xuất bản được giữ; mỗi thử lại là record riêng; kênh tắt không chặn API thu hồi còn khả dụng |
| Hủy | Hủy riêng không tác động việc khác; hủy toàn bộ đợi thu hồi; Hủy chưa hoàn tất có thể tiếp tục xử lý |
| Template | Copy độc lập; sửa không đổi phiên bản cũ; đã dùng không xóa; ngừng không tạo phiên bản mới |
| Lưu trữ / đồng thời | Tải lại giữ dữ liệu; chuyển người dùng giữ Store; revision cũ bị từ chối; khóa Editor ngăn phiên thứ hai và hết hạn |
| An toàn giao diện | Escape nội dung nhập; URL tài nguyên allowlist; import có validation; CSV chống công thức; dialog và control có nhãn |

Rà soát phạm vi ngược: mọi menu, bộ lọc và thao tác nghiệp vụ được đối chiếu với ma trận FR/UC. Không có nút placeholder, Dashboard thống kê, quản trị CMS/tài khoản, AI, analytics hoặc Republish. Các `placeholder` trong mã chỉ là gợi ý nhập liệu hoặc vùng hiển thị media. Không ghi đè SRS/ERD gốc. Workspace ban đầu không có Git; đã rà soát tập tệp mới và các thay đổi cuối trực tiếp, không tạo repository mới.

## Giới hạn kiểm chứng thực tế

Đã thử kết nối công cụ trình duyệt/Computer Use. Browser access host không khả dụng; sau phục hồi, công cụ Windows dừng với thông báo không xác định được URL hiện tại của Chrome đủ chắc chắn để áp dụng chính sách. Không tiếp tục điều khiển Chrome sau thông báo dừng.

Vì vậy **chưa xác nhận bằng ảnh chụp hoặc trình duyệt thật** các kích thước 1366×768, 1920×1080, tương tác kéo chuột, phát media native, focus/Escape native, download CSV và file input native. DOM test kiểm tra sự kiện, nội dung và lưu trữ nhưng không có layout engine, không chứng minh giao diện không tràn hoặc độ tương phản đạt WCAG. CSS có breakpoint và scroll containment; cần kiểm tra thị giác trên trình duyệt thật khi công cụ sẵn sàng.

Mô phỏng không kiểm thử API production, FFmpeg, render tệp thực, xác thực server hoặc transaction phân tán; các giới hạn được nêu trong README.

## Cập nhật ô chọn có tìm kiếm — 05/12/2026

- Toàn bộ `<select>` hiện có dùng thành phần chung `js/components/search-select.js`: bộ lọc, form kế hoạch/phiên bản/Template, lịch, thuộc tính Editor và chuyển người dùng. Các ô sinh thêm hoặc thay options động được cập nhật cùng cơ chế.
- Popup có hàng tìm kiếm cố định, danh sách riêng cao tối đa 5 lựa chọn (cuộn để xem tiếp); tìm tên không phân biệt hoa/thường và dấu tiếng Việt. Khi sát mép màn hình, popup đổi hướng hoặc giảm số dòng để tránh tràn.
- Giữ nguyên select gốc, giá trị form, trạng thái disabled và các sự kiện input/change; hỗ trợ mũi tên, Enter, Escape và Tab. Dùng Popover nếu có hỗ trợ, định vị fixed bằng JavaScript làm fallback, không thêm thư viện chạy ứng dụng.
- Kết quả: **38/38 ca nghiệp vụ, 16/16 ca DOM và 186/186 kiểm tra tĩnh đạt**. Bốn ca DOM mới kiểm tra phủ tất cả màn hình/ô động, search và cuộn riêng, options phụ thuộc, bàn phím và disabled.
- Coverage V8 cho các khoảng mã của thành phần dropdown mới: **86,2%**; đây là coverage thực thi source range, không phải đo layout hoặc khả năng tương thích của Popover trên trình duyệt thật.
- Browser access host vẫn không khả dụng trong lần kiểm tra này. Chưa kiểm chứng thị giác trên trình duyệt thật; không thay đổi kết luận giới hạn ở trên.

## Cập nhật BTV phối hợp chọn nhiều — 05/12/2026

- Thay nhóm checkbox BTV phối hợp bằng ô tìm kiếm trực tiếp, chọn nhiều và hiển thị thẻ có nút bỏ chọn. Danh sách có dấu tích, tối đa 5 dòng cuộn; ô tìm kiếm nằm ngoài vùng cuộn và danh sách giữ mở khi chọn tiếp.
- Kiểm tra lưu/mở lại kế hoạch, thêm đầu việc không mất lựa chọn, trạng thái khóa, Enter/Backspace/Escape và nhập tiếng Việt qua IME. Giữ quy tắc nghiệp vụ về BTV chính và BTV phối hợp; các BTV bổ sung trong kiểm thử chỉ là fixture.
- Kết quả: **38/38 ca nghiệp vụ, 18/18 ca DOM và 186/186 kiểm tra tĩnh đạt**. Coverage V8 source range của thành phần chọn lựa: **88,2%**.
- Đã chạy Chrome headless riêng biệt ở viewport **1366×768 và 390×844**, kiểm tra chọn nhiều, bỏ thẻ, cuộn 5 dòng, tìm kiếm cố định, Escape/Tab và vị trí popup; không ghi nhận lỗi JavaScript. Đã xem ảnh chụp hai viewport. Sửa trường hợp trình duyệt tự cuộn đến ô nhập làm danh sách vừa mở bị đóng.
- Kiểm chứng Chrome này chỉ áp dụng cho ô chọn BTV phối hợp; không mở rộng kết luận cho các luồng media, download hoặc toàn bộ giao diện đã nêu ở phần giới hạn.

## Cập nhật thứ tự danh sách — 05/12/2026

- Kế hoạch, đầu việc, kho phiên bản, kho Template và tài nguyên Editor hiển thị theo thời gian tạo giảm dần; nhật ký, thông báo và lịch sử duyệt/xuất bản/thu hồi theo thời điểm phát sinh giảm dần. Sắp xếp trước khi phân trang; mục thêm sau đứng trước khi trùng thời gian.
- Sau khi tạo kế hoạch, phiên bản hoặc Template từ trang sau, danh sách liên quan trở về trang 1. Việc sắp xếp dùng bản sao, không đổi thứ tự các mảng trong Store.
- Bổ sung thời gian tạo cho đầu việc và tài nguyên tải lên. Dữ liệu cũ thiếu thời gian tạo dùng thời gian cập nhật hoặc thời gian tạo kế hoạch; khi lưu lại phiên bản/Template cũ, mốc này được giữ để lần chỉnh sửa sau không đổi thứ tự theo thời gian tạo.
- Kết quả: **38/38 ca nghiệp vụ, 23/23 ca DOM và 186/186 kiểm tra tĩnh đạt**; cú pháp và định dạng các tệp JavaScript đã sửa đều đạt. Coverage V8 source range trên các dòng JavaScript thay đổi: **90,4%**.
- Năm ca DOM mới kiểm tra thứ tự theo thời điểm thực (có múi giờ), thời gian trùng/thiếu, dữ liệu Store không bị sắp xếp tại chỗ, phân trang, lịch sử, tài nguyên tải lên và tạo mới từ trang 2.

## Cập nhật kích thước ô lịch — 05/12/2026

- Ô lịch Tháng/Tuần cao cố định **280px**, hiển thị tối đa **2 đầu việc**; phần còn lại có nút **Xem chi tiết (+N)**. Ô hẹp hiển thị nút **+N** với nhãn truy cập đầy đủ.
- Bấm nút hoặc nhấn Enter mở chế độ Ngày đúng ngày được chọn, giữ bộ lọc và hiển thị đủ đầu việc. Đóng panel đầu việc cũ và chuyển focus đến tiêu đề ngày. Chế độ Ngày không giới hạn số đầu việc.
- Chrome headless ở độ rộng **1366, 1920 và 390px** xác nhận mọi ô cao bằng nhau, nội dung không tràn ô khi có **20 đầu việc và tiêu đề dài**, nút xem thêm nằm trong ô và mở đủ 20 đầu việc. Đã xem ảnh chụp desktop/mobile.
- Kết quả: **38/38 ca nghiệp vụ, 25/25 ca DOM và 186/186 kiểm tra tĩnh đạt**; cú pháp và định dạng đạt. Hai ca DOM mới kiểm tra lịch Tháng/Tuần, giữ bộ lọc, focus, số đầu việc ẩn, trường hợp vừa đủ và ngày trống. Coverage V8 source range trên các dòng JavaScript lịch thay đổi: **100%**.

## Cập nhật danh sách cấu hình kênh — 05/12/2026

- Cài đặt kênh chuyển từ lưới thẻ sang danh sách xổ xuống cùng kiểu Trạng thái xuất bản. Mỗi kênh dùng `details/summary`, mặc định thu gọn; mở để xem công tắc kênh và bảng loại hình. Có thể mở nhiều kênh cùng lúc.
- Giữ kênh đang mở sau khi xác nhận đổi cấu hình. Công tắc vẫn dùng luồng xác nhận hiện có; loại hình bị khóa khi kênh tắt hoặc chưa đáp ứng API.
- **26/26 ca DOM, 38/38 ca nghiệp vụ và 186/186 kiểm tra tĩnh đạt**. Chrome headless xác nhận thao tác chuột, Enter/Space, xác nhận công tắc, giữ trạng thái mở và bố cục ở độ rộng 1366/390px; đã xem ảnh chụp cả hai kích thước. Cú pháp và định dạng đạt.
