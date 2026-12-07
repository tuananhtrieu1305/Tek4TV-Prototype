# Hướng dẫn trình diễn Tek4TV

## Các luồng mới ngày 07/12/2026

- UC-19 / FR-25 cập nhật: Admin → Cài đặt kênh → **Tài khoản kênh**. Có thể đổi kênh trong tab Tài khoản kênh. **Kết nối API / Kết nối lại** mở bước xác thực: điền đúng định danh ở hai ô, nhập mã thử nghiệm `tek4tv-demo`, tích quyền xuất bản, nhập lý do và xác nhận. Mã sai, thiếu quyền hoặc sai định danh không thay thế kết nối hiện có. Không nhập bí mật thật.
- Công tắc **Sử dụng** độc lập với kết nối API. **Ngắt kết nối** có xác nhận/lý do, giữ tài khoản và lịch sử. **Kiểm tra kết nối** hiển thị kết quả; lỗi tạm thời giữ nguyên tính hợp lệ của xác thực. Hủy hộp thoại không lưu. Kết nối tài khoản không tự bật hoặc sửa khả năng tích hợp của kênh/loại hình; không có nút mô phỏng tích hợp API.
- Chọn Admin → Cài đặt kênh → Tài khoản kênh: kết nối/gia hạn/bật tắt tài khoản mô phỏng, có lý do và xác nhận; không nhập token thật.
- Tab Cấu hình hệ thống: ân hạn, cửa sổ đối soát, backoff, giới hạn Retry. Đơn vị thời gian là giây; thay đổi chỉ áp dụng cho nghiệp vụ mới.
- BTV chính → Đầu việc → Chọn phiên bản: **Chọn tạm** hoặc **Bỏ liên kết tạm** không khóa bản Nháp. **Gửi kiểm duyệt** mới khóa; BTV phối hợp không được gửi/rút duyệt.
- Tạo Template theo loại hình để xem 5 giao diện: Facebook Text Post, Instagram Carousel, YouTube Video, Báo điện tử, Báo in. Image/Print thêm và chuyển ảnh/trang; Video có video/audio/text track và chỉnh cắt/âm lượng; Article có block tiêu đề phụ/đoạn/danh sách. Story đổi định dạng ảnh/video ngay trong Editor.
- Lãnh đạo mẫu đầu tiên có quyền riêng chuyển người phụ trách, thu hồi khẩn cấp và chấp nhận ngoại lệ. Kết thúc hủy có ngoại lệ giữ nguyên kết quả API; hủy kế hoạch hoàn tất cần nhập mã.
- Lịch được duyệt đúng hạn có thể khôi phục trong ân hạn sau khi mở lại. Duyệt sau giờ hoặc quá ân hạn vẫn phải đổi lịch; không tự Retry API.

## Chuẩn bị

Mở `index.html`. Dùng cùng origin/Live Server cho `demo.html` nếu cần điều khiển thời gian. Khi mở tệp trực tiếp, sử dụng các hàm kỹ thuật ở README trên chính tab nghiệp vụ; tránh giả định hai tệp chia sẻ LocalStorage.

Trước mỗi kịch bản độc lập, khôi phục dữ liệu ở trang tiện ích. Thời gian mẫu được tính lại tương đối so với thời điểm khởi tạo. Nếu để buổi demo chạy lâu, một số lịch sẽ đến hạn; đây là hành vi Scheduler, không phải dữ liệu bị mất.

| Người dùng mẫu  | Vai trò / quyền                                                                      |
| --------------- | ------------------------------------------------------------------------------------ |
| Nguyễn Minh Anh | Lãnh đạo; tạo, sửa, điều lịch, xử lý lỗi và hủy kế hoạch mình tạo                    |
| Trần Thu Hà     | BTV; thường là BTV chính; có quyền quản lý Template                                  |
| Lê Hoàng Nam    | BTV; thường phối hợp, nhưng là BTV chính tại DV-030; không có quyền quản lý Template |
| Phạm Thanh Tùng | Người kiểm duyệt được chỉ định mặc định                                              |
| Vũ Đức Huy      | Admin; cấu hình kênh, xem/xuất nhật ký cấu hình; không duyệt nội dung                |
| Đặng Hải Yến    | Lãnh đạo thứ hai; tạo KH-015; dùng kiểm chứng giới hạn quyền sở hữu                  |
| Đỗ Ngọc Linh    | Người kiểm duyệt thứ hai; dùng kiểm chứng phân công                                  |

Vai trò chính/phối hợp được xác định trên đầu việc, không phải hai loại tài khoản độc lập. Chuyển người dùng ở header không reset dữ liệu.

## 1. Luồng xuất bản hoàn chỉnh

1. Chọn **Nguyễn Minh Anh → Kế hoạch xuất bản → Tạo kế hoạch**.
2. Đặt tên dễ tìm, chọn một nội dung CMS; chọn Phạm Thanh Tùng làm người duyệt.
3. Đầu việc: Báo điện tử → Bài viết → Tek4TV · Báo điện tử; giờ tương lai đủ thời gian biên tập; Trần Thu Hà là BTV chính, Lê Hoàng Nam phối hợp. Có thể thêm lượt Facebook Text Post khác với lịch riêng.
4. Chọn **Giao kế hoạch**. Ghi lại mã đầu việc trong chi tiết kế hoạch. Không chọn phiên bản ở bước lập kế hoạch.
5. Chuyển **Trần Thu Hà → Phiên bản nội dung → Đầu việc được phân công**, mở đầu việc mới, chọn **Bắt đầu biên tập/Chuẩn bị phiên bản**.
6. Chọn **Từ Template → Bản tin thời sự**, hoặc Thiết kế trống. Nguồn/kênh/loại hình đã kế thừa và không được đổi.
7. Trong Editor, nhập tiêu đề, sapo, nội dung; chọn ảnh CMS; bấm **Lưu thiết kế** và đóng Editor. Mở lại từ Kho phiên bản để kiểm tra phục hồi nếu cần.
8. Trở lại đầu việc, chọn **Chọn bản & gửi duyệt**, chọn bản vừa lưu, xem trước và gửi. Phiên bản chuyển Đã khóa; đầu việc Chờ duyệt.
9. Chuyển **Phạm Thanh Tùng → Phiên bản nội dung → Kiểm duyệt**. Mở đầu việc, đối chiếu chỉ đạo và bấm **Phê duyệt**. Hệ thống tạo bản chốt và tự đánh giá lịch.
10. Chờ đến giờ hoặc dùng **Đến lịch kế tiếp** trên tiện ích cho đến đúng lịch vừa tạo. Scheduler chỉ gửi khi đủ điều kiện. Quan sát Đang xử lý rồi Đã xuất bản trong Trạng thái xuất bản.
11. Chuyển Nguyễn Minh Anh, mở Trạng thái xuất bản → đầu việc: xem lần thực thi, mã bài/URL mẫu, vòng duyệt. Mở **Xem nhật ký** để kiểm tra timeline.

Luồng rút gọn có sẵn: **KH-001 / DV-001** đang biên tập, đã có phiên bản phù hợp; **KH-003 / DV-006** đã duyệt và có lịch khoảng 5 phút sau khởi tạo.

## 2. Người duyệt yêu cầu chỉnh sửa

1. Chọn **Phạm Thanh Tùng**, mở Kiểm duyệt → **KH-001 / DV-002** (Facebook Photo Post).
2. Chọn **Yêu cầu chỉnh sửa**. Thử bỏ trống lý do để thấy validation; sau đó nhập yêu cầu và xác nhận.
3. Chọn **Trần Thu Hà**, mở đầu việc. Bản cũ trong Kho phiên bản vẫn Đã khóa, không sửa trực tiếp.
4. Bắt đầu biên tập, tạo bằng **Sao chép phiên bản**, chọn bản khóa phù hợp. Sửa chữ/ảnh/bố cục, lưu bản Nháp mới.
5. Gửi duyệt lại; chuyển Phạm Thanh Tùng và phê duyệt. Lịch sử có vòng cũ và vòng mới riêng biệt.
6. Có thể kiểm tra **Rút yêu cầu duyệt** bằng Trần Thu Hà trước khi người duyệt ra quyết định; bản đã gửi vẫn khóa sau khi rút.

## 3. Đổi lịch, tạm hoãn và tiếp tục

1. Chọn **Nguyễn Minh Anh → Lịch xuất bản**. Kiểm tra chế độ Ngày/Tuần/Tháng và bộ lọc.
2. Chọn **KH-003 / DV-007**, đang Tạm hoãn. Panel bên phải hiển thị thời gian từ kế hoạch.
3. **Đổi lịch** sang giờ tương lai, nhập lý do. Trạng thái vẫn Tạm hoãn; bản duyệt không mất.
4. **Tiếp tục**, xác nhận lý do: nếu còn đủ điều kiện sẽ Đã lên lịch. Có thể Tạm hoãn lần nữa.
5. Với **KH-011 / DV-023**, trạng thái Lỡ lịch: phải đặt giờ mới tương lai; không có nút đăng bù.
6. Dùng tiện ích đến hạn để quan sát Scheduler chỉ thực thi lịch hiệu lực.

## 4. Xử lý lỗi xuất bản

Chọn **Nguyễn Minh Anh → Trạng thái xuất bản**, lọc Thất bại hoặc tìm KH-005.

- **DV-011 (quota):** xem mã lỗi/lịch sử → Đối soát → Retry xuất bản, nhập lý do. Lần mới dùng cùng bản chốt; sau khoảng 1,5 giây được API mẫu xác nhận thành công. Lần thất bại cũ được giữ.
- **DV-012 (nội dung):** không cung cấp Retry trực tiếp. Chọn **Yêu cầu biên tập lại**, nhập lý do. Chuyển BTV, tạo Nháp mới, gửi và duyệt lại; Lãnh đạo **đặt lịch mới** trước khi Scheduler có thể chạy.
- **DV-013 (chưa rõ):** không Retry. Chọn Đối soát; lần đầu vẫn Chờ xác nhận, lần tiếp theo API mẫu xác nhận đã đăng. Không tạo lần thực thi thứ hai.
- Để thử **Kết thúc xử lý**, khôi phục mẫu, mở DV-012, nhập lý do kết thúc. Đầu việc chuyển Đã kết thúc thất bại và không phát hành tiếp.
- **KH-017 / DV-032, DV-033** bổ sung ví dụ lỗi xác thực và kết nối.

## 5. Thu hồi và thử lại thu hồi

1. Chọn **Nguyễn Minh Anh → Trạng thái xuất bản → KH-004 / DV-009**, đã xuất bản, chưa thu hồi.
2. Chọn **Thu hồi nội dung**, nhập lý do. Quan sát Đang thu hồi → Đã thu hồi; xuất bản vẫn Đã xuất bản.
3. Trường hợp lỗi có sẵn: **KH-008 / DV-018**, đã xuất bản, thu hồi thất bại do kết nối. Xem lỗi → Đối soát thu hồi → Thử lại thu hồi.
4. Sau phản hồi API mẫu, lần thu hồi thứ hai thành công. Lần đầu không bị xóa hoặc ghi đè.
5. Chưa rõ kết quả thu hồi: **KH-018 / DV-034**. Đối soát lần một còn chờ, lần hai xác nhận; không gửi yêu cầu mới khi chưa rõ.

## 6. Hủy đầu việc và hủy toàn bộ kế hoạch

- **Hủy riêng:** Nguyễn Minh Anh → Kế hoạch → KH-002 → chọn một đầu việc → Hủy đầu việc và nhập lý do. Đầu việc khác giữ nguyên.
- **Hủy toàn bộ có cả đã đăng/chưa đăng:** có thể thực hiện trên kế hoạch tự tạo ở kịch bản 1 sau khi một lượt đăng xong và lượt khác còn chờ; hoặc dùng KH-007 có lượt đã đăng, hủy và kết thúc thất bại. Chọn Hủy kế hoạch, xác nhận lý do. Hệ thống hủy việc chưa đăng, thu hồi việc đã đăng và giữ lịch sử.
- **Hủy chưa hoàn tất:** KH-008 có lỗi thu hồi. Chọn **Tiếp tục xử lý hủy**. Hệ thống đối soát, tạo lần thu hồi tiếp theo; chỉ chuyển Đã hủy khi mọi điều kiện hoàn tất.
- **Đang hủy / chưa rõ:** KH-009 / DV-020. Không đánh dấu Đã hủy khi chưa xác định bài đã đăng hay chưa. Đối soát xác nhận đã đăng sẽ dẫn đến thu hồi trong hủy toàn bộ. Quá hạn xác nhận sẽ có Hủy chưa hoàn tất.
- **Xóa Nháp:** KH-006 hoặc KH-012 → Xóa bản nháp → xác nhận. Đây là xóa mềm; nhật ký được giữ.

## 7. Cấu hình kênh và loại hình

1. Chọn **Vũ Đức Huy → Cài đặt kênh**.
2. Facebook Reel ban đầu đang tắt; các loại hình khác đang bật. Tắt toàn bộ Facebook và xác nhận.
3. Chuyển Nguyễn Minh Anh xem lịch/đầu việc Facebook chưa gửi: Bị chặn khi còn tương lai; Tạm hoãn giữ nguyên; Thất bại giữ nguyên và bị chặn Retry. Bài đã đăng không đổi trạng thái.
4. Chuyển Admin bật lại Facebook. Cấu hình riêng Reel vẫn tắt; các loại hình khác khôi phục đúng cờ riêng.
5. Bật riêng Reel để **KH-011 / DV-024** được đánh giá lại. Nếu lịch vẫn tương lai và bản duyệt hợp lệ, nó Đã lên lịch. Nếu đã qua giờ, nó Lỡ lịch.
6. Xem TikTok, các kênh OTT và YouTube Community Post: chưa đủ API, không được bật.
7. Thu hồi một bài đã đăng vẫn được phép khi kênh tắt nếu API thu hồi khả dụng.

## 8. Vòng đời Template và dữ liệu độc lập

1. Chọn **Trần Thu Hà → Kho Template → Tạo Template**. Chọn Báo điện tử/Bài viết, Tạo từ đầu; nhập chữ, chọn ảnh, lưu thiết kế.
2. Tạo phiên bản độc lập trong Kho phiên bản bằng Template vừa tạo; lưu và ghi lại mã phiên bản.
3. Sửa Template, đổi tiêu đề/màu, lưu. Mở lại phiên bản ở bước 2: thiết kế cũ không bị đổi.
4. Ngừng sử dụng Template. Nó không còn trong lựa chọn **Từ Template** cho phiên bản mới; phiên bản cũ vẫn xem được.
5. Thử xóa Template đã dùng: UI không cung cấp Xóa, Service cũng từ chối. **TPL-008** chưa từng dùng có thể được xóa; mẫu khác có thể sao chép thành bản riêng.
6. Import: Tạo Template → Báo điện tử/Bài viết → Nhập Template → chọn `docs/template-example.json` → vào Editor và lưu. JSON sai schema/loại hình/tài nguyên bị từ chối.
7. Chuyển Lê Hoàng Nam: vẫn tra cứu Template nhưng không có các thao tác quản lý.

## Kiểm tra quyền và lưu trữ nhanh

- Nguyễn Minh Anh xem KH-015 nhưng không được sửa/hủy/đổi lịch; Đặng Hải Yến là người tạo.
- Lê Hoàng Nam phối hợp tại DV-001 nên không gửi/rút duyệt; tại DV-030 người này là BTV chính và có các thao tác tương ứng.
- Đỗ Ngọc Linh không thể duyệt vòng thuộc Phạm Thanh Tùng; Admin không mặc định có quyền duyệt.
- Sau một thay đổi, tải lại `index.html`: dữ liệu và lịch sử vẫn còn.
- Export nhật ký: Lãnh đạo xuất theo phạm vi/bộ lọc; Admin chỉ xuất cấu hình. BTV và người duyệt không có quyền xuất trong cấu hình demo đã chọn.
