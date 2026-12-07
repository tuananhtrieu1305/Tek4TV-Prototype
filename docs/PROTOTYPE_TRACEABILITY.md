# Truy vết prototype Tek4TV — cập nhật 07/12/2026

Nguồn hiện hành: `SRS Tek4tv Module xuất bản đa nền tảng.docx` (FR-01–26, UC-01–20), `Quy tắc chuyển đổi trạng thái nghiệp vụ.docx` (mục 2.6–2.7), `thiet-ke-db.png` và mô tả 5 Editor do người dùng cung cấp ngày 07/12/2026. Giữ nguyên các tệp nguồn.

## Quyết định đối chiếu

- UC-19 / FR-25 mới do người dùng cung cấp trong hội thoại thay thế mô tả quản lý tài khoản trước đó: danh sách theo kênh; xác thực định danh/quyền trước khi kết nối; bật/tắt độc lập; ngắt vô hiệu hóa tham chiếu xác thực; kiểm tra phân biệt lỗi tạm thời với xác thực không hợp lệ. Adapter demo dùng mã `tek4tv-demo`, không thực hiện OAuth thật. Không thay đổi cờ tích hợp API của kênh khi kết nối tài khoản.
- Giữ 7 phân hệ và kiến trúc prototype HTML/CSS/JS hiện tại. Quản lý tài khoản và cấu hình hệ thống là các tab trong Cài đặt kênh, không thêm phân hệ ngoài SRS.
- Quy tắc chi tiết FR-15 và tài liệu chuyển trạng thái được ưu tiên so với mục lục/danh mục UC-06 còn ghi “Tái xuất bản”. Không thêm Republish hoặc xác nhận API thủ công.
- Có 9 trạng thái kế hoạch, 5 trạng thái nội dung, 11 trạng thái xuất bản, 2 trạng thái phiên bản và 4 trạng thái thu hồi. “Cần can thiệp” và kết thúc nghiệp vụ là cờ, không thêm trạng thái xuất bản.
- Lịch đã duyệt đúng hạn có thể khôi phục trong ân hạn 300 giây, kể cả sau khởi động lại. Hết ân hạn hoặc duyệt sau giờ phải đặt lịch mới. Backoff 10–60 giây chỉ kiểm tra trước gửi, không tự Retry API.
- Cửa sổ đối soát mặc định 86400 giây, tính từ lần đầu Chờ xác nhận. Hết hạn giữ kết quả chưa rõ, dừng polling, cảnh báo; vẫn nhận kết quả hợp lệ đến muộn. Retry mặc định tối đa 3, không tính lần đầu.
- Snapshot cấu hình theo phiên lịch/lần yêu cầu; thay cấu hình không thay hạn đang chạy. Store nâng cấp dữ liệu hiện có, không xóa LocalStorage.
- BTV chính được chọn/bỏ phiên bản tạm bằng `currentVersionId`; bản Nháp vẫn sửa được. Gửi duyệt mới khóa phiên bản và cố định đích trong vòng duyệt; phê duyệt tạo snapshot thành phẩm.
- Hủy đầu việc từng gửi API nhưng xác nhận không đăng dẫn đến Kết thúc thất bại; chỉ chưa từng gửi mới Đã hủy. Hủy kế hoạch hoàn tất cần nhập đúng mã. Chấp nhận ngoại lệ cần quyền riêng, lý do, nhật ký; kết quả muộn không mở lại nghiệp vụ.
- Demo cùng một phạm vi tòa soạn. Lãnh đạo mẫu `leader1` có các quyền riêng chuyển giao, chấp nhận ngoại lệ và thu hồi khẩn cấp; Admin không thay quyền duyệt. `createdBy` giữ nguyên khi đổi `ownerId`.

## Đối chiếu DB và thiết kế Editor

| DB mới | Mô hình demo / giao diện |
|---|---|
| PUBLICATION_PLANS, PUBLICATION_TASKS, TASK_EDITORS | `plans`, `tasks`, `primaryId`, `collaboratorIds`, `ownerId`; giữ lịch sử và revision |
| CONTENT_VERSIONS, CURRENT_CONTENT_VERSION_Id | `versions`, `tasks.currentVersionId`; chọn tạm không khóa |
| REVIEW_ROUNDS, PUBLICATION_EXECUTIONS, PUBLICATION_RECALLS | `rounds.destination/snapshot`, `executions`, `recalls`; mỗi Retry là bản ghi riêng |
| SYSTEM_CONFIGURATIONS | `config`, `schedulePolicy`, thời hạn đối soát và giới hạn Retry chụp tại điểm phát sinh |
| CHANNEL_ACCOUNTS | `accounts`, hạn kết nối, `enabled/valid`, tham chiếu `demo-vault`; không nhập hoặc lưu token thật |
| TEMPLATES.DesignJSON, CONTENT_VERSIONS.DesignJSON | `design`, `layers`, `pages`, `clips`, `blocks`, `publishing` |
| FACEBOOK_POSTS, X_POSTS | Text Post: nội dung và liên kết; quyền trả lời |
| INSTAGRAM_POSTS/REELS, FACEBOOK_REELS | Caption, địa điểm, ảnh bìa, chia sẻ lên Feed |
| YOUTUBES, TIKTOK_VIDEOS/PHOTO_POSTS | Tiêu đề, mô tả, quyền riêng tư, tags, chuyên mục, trẻ em, nội dung tổng hợp, bình luận/Duet/Stitch |
| ONLINE_ARTICLES, PRINT_ARTICLES | Tiêu đề/Sapo/body, chuyên mục/slug; khổ giấy/cột/trang/khung |

Các trường đặc thù được lưu trong JSON thiết kế của prototype và được ánh xạ theo bảng trên; demo không triển khai SQL Server, OAuth, FFmpeg hoặc API nền tảng thật. Một số bảng snapshot/RowVersion production cần hoàn thiện khi triển khai backend; không sửa ERD của người dùng để tự bổ sung giả định.

Năm Editor dùng chung cho Template và Phiên bản: Text Post (composer xã hội), Image (canvas/layer/danh sách ảnh), Video (preview và video/audio/text tracks), Article (bài viết dài và block nội dung), Print (trang báo, khung, cột và danh sách trang). Story cho phép đổi Image/Video; YouTube Video mặc định ngang, Reel/Shorts mặc định dọc. Các kênh chưa có quyền API vẫn khóa theo cấu hình.

## Ma trận FR / UC


| FR | UC | Màn hình / thành phần / hành động | Logic dùng chung | Kiểm thử |
|---|---|---|---|---|
| FR-01 | UC-01 | Kế hoạch: tìm kiếm, bộ lọc mở rộng, phân trang, drawer chi tiết | `permissions`, lọc cùng nguồn Store | Lọc từng trường; xem không ghi dữ liệu; BTV không thấy ngoài phân công |
| FR-02 | UC-02 | Form kế hoạch: nguồn CMS, người duyệt, nhiều đầu việc, Nháp/Giao | `services.savePlan`, kiểm tra đích và tương lai | Lưu thiếu phân công ở Nháp; Giao thiếu dữ liệu bị chặn; hai lượt cùng kênh |
| FR-03 | UC-03 | Sửa kế hoạch, trường khóa theo trạng thái, lý do | `services.savePlan`, vô hiệu vòng chờ khi đổi người duyệt | Người khác không sửa; đổi đích phải vô hiệu duyệt; đổi giờ giữ bản chốt |
| FR-04 | UC-03 | Xóa Nháp; Hủy kế hoạch/đầu việc; Tiếp tục xử lý hủy | `cancelPlan`, `cancelTask`, tổng hợp 2.6.1 | Hủy chưa rõ phải đối soát; lỗi thu hồi giữ Hủy chưa hoàn tất |
| FR-05 | UC-08 | Kho phiên bản, lọc nguồn/kênh/loại/template/trạng thái; chi tiết/xem trước | phạm vi phiên bản, Store chung | Chỉ xem bản được phép; preview đúng thiết kế lưu |
| FR-06 | UC-09 | Tạo độc lập/từ đầu việc; template/bản sao/trống; Editor | `saveVersion`, deep copy thiết kế | Kế thừa đích không sửa; kênh tắt không tạo; nguồn không đổi |
| FR-07 | UC-10 | Editor Nháp, lưu, undo/redo, tài nguyên | revision/lease, kiểm tra Nháp chưa khóa, kể cả đã chọn tạm | Không sửa bản khóa; từ chối revision cũ; phục hồi thiết kế |
| FR-08 | UC-11 | Tab Đầu việc, Bắt đầu, Tạo/chọn bản, Xem trước, Gửi/Rút duyệt | `startTask`, `submit`, `withdraw` | BTV phối hợp không gửi/rút; thiếu media không gửi; bản cũ luôn khóa |
| FR-09 | UC-12 | Tab Kiểm duyệt, preview, Duyệt/Trả về có lý do | `review`, snapshot độc lập | Đúng người/vòng; duyệt trễ thành Lỡ lịch; duyệt từng việc |
| FR-10 | UC-04 | Lịch Ngày/Tuần/Tháng, lịch nhỏ, bộ lọc, panel phải | task.schedule duy nhất | Đồng bộ từ kế hoạch; mỗi lượt một mục; UTC+7 |
| FR-11 | UC-04 | Đổi lịch, Hoãn, Tiếp tục, lý do | `schedule`, revision lịch | Đổi giờ giữ duyệt/hoãn; tiếp tục giờ quá hạn phải giờ mới |
| FR-12 | UC-04 | Scheduler tự động toàn ứng dụng | `scheduler`, kiểm tra trước gửi, loại trùng | Không đăng bù, không gửi thiếu duyệt, hoãn, hủy hoặc tắt kênh |
| FR-13 | UC-05 | Trạng thái, lịch sử lần xuất bản, mã bài/URL/phản hồi | Mock API bất đồng bộ, snapshot vòng duyệt | Upload chưa phải thành công; không tạo yêu cầu trùng |
| FR-14 | UC-05 | Kế hoạch → đầu việc → lịch sử; tiến độ | `state-machine.aggregate`, Store | Thu hồi lỗi giữ Đã xuất bản; số liệu tổng hợp đúng |
| FR-15 | UC-06 | Đối soát, Retry, Biên tập lại, Kết thúc thất bại | API query trước retry; bản chốt bất biến | Không retry khi chưa rõ/đã từng đăng; sửa cần bản và vòng mới/lịch mới |
| FR-16 | UC-07 | Thu hồi, đối soát, thử lại; lịch sử riêng | Mock recall, mỗi lần một record | Kênh tắt vẫn thu hồi; không lặp khi chưa rõ; thành công chỉ từ API |
| FR-17 | UC-13 | Nhật ký tự sinh từ nghiệp vụ | `store.audit`, append-only | Trước/sau, actor, đối tượng, quyết định, snapshot/lần thực thi |
| FR-18 | UC-13 | Bộ lọc nguồn → kế hoạch → kênh/đầu việc, timeline, chi tiết, xuất | scope nhật ký, CSV an toàn | Không sửa/xóa log; không xuất ngoài quyền/phạm vi |
| FR-19 | UC-14 | Kho Template: bộ lọc, chi tiết, preview | cùng Store | Xem không ghi; lọc đúng trạng thái |
| FR-20 | UC-15 | Tạo từ đầu, import JSON, sao chép; Editor | `saveTemplate`, validate schema | Import lỗi bị chặn; bản sao độc lập; khôi phục thiết kế |
| FR-21 | UC-16 | Sửa thông tin → Editor, lưu | revision + lease biên tập | Giữ version đã tạo; từ chối xung đột |
| FR-22 | UC-17 | Ngừng, kích hoạt, xóa chưa dùng, xác nhận | `templateAction`, usedEver | Đã dùng không xóa; ngừng không xuất hiện khi tạo bản |
| FR-23 | UC-18 | Cài đặt kênh, loại hình, trạng thái/capability API | `permissions`, cấu hình riêng con | Chỉ Admin truy cập; hiển thị chờ quyền API |
| FR-24 | UC-18 | Công tắc cha/con có xác nhận | `toggleChannel`, đánh giá lại task | Giữ cờ con, giữ duyệt/lịch sử; không đăng bù khi bật lại |
| FR-25 | UC-19 | Tab Tài khoản kênh, kết nối/gia hạn/bật tắt mô phỏng | `saveAccount`, revision, đánh giá khả dụng | Admin, token không lộ, tài khoản tắt không gửi mới |
| FR-26 | UC-20 | Tab Cấu hình hệ thống, lý do/xác nhận/khôi phục mặc định | `saveSystemConfig`, snapshot chính sách | Giá trị nguyên hợp lệ, revision, không đổi hạn đang chạy |
