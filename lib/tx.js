const W = `Bạn bè|Friends|好友|친구|友達
Bạn bè chia sẻ|Shared by friends|好友分享|친구 공유|友達の共有
Tài khoản|Account|账户|계정|アカウント
Đăng nhập|Sign in|登录|로그인|ログイン
Tạo tài khoản|Create account|注册|계정 만들기|アカウント作成
Dùng không cần tài khoản|Continue without account|免账户使用|계정 없이 사용|アカウントなしで使う
Tên đăng nhập|Username|用户名|사용자 이름|ユーザー名
Mật khẩu|Password|密码|비밀번호|パスワード
Khách|Guest|访客|게스트|ゲスト
Link đã chia sẻ|Shared links|分享链接|공유 링크|共有リンク
Kết bạn|Add friend|添加好友|친구 추가|友達追加
Đổi ảnh|Change photo|更换头像|사진 변경|写真変更
Đổi tên|Rename|重命名|이름 변경|名前変更
Đổi mật khẩu|Change password|修改密码|비밀번호 변경|パスワード変更
Lưu liên kết kho|Save storage links|保存存储链接|저장소 링크 저장|リンクを保存
Tải liên kết về máy này|Restore links here|恢复链接|링크 가져오기|リンクを復元
Nhắn tin|Message|发消息|메시지|メッセージ
Mở|Open|打开|열기|開く
Sao chép|Copy|复制|복사|コピー
Di chuyển|Move|移动|이동|移動
Ghim|Pin|置顶|고정|ピン留め
Khóa / mở khóa|Lock / unlock|锁定 / 解锁|잠금 / 해제|ロック / 解除
Thông tin|Info|信息|정보|情報
Xóa|Delete|删除|삭제|削除
Ghi chú|Note|笔记|메모|メモ
Dán|Paste|粘贴|붙여넣기|貼り付け
Gửi bạn bè|Send to friends|发给好友|친구에게 보내기|友達に送る
Copy dán vào app khác|Copy for another app|复制到其他应用|다른 앱에 복사|他のアプリへコピー
Gửi qua Zalo, Telegram…|Share to apps…|分享到应用…|앱으로 공유…|アプリに共有…
Đã ghim|Pinned|已置顶|고정됨|ピン留め
Gần đây|Recent|最近|최근|最近
Bố cục|Layout|布局|레이아웃|レイアウト
Bộ icon|Icon style|图标样式|아이콘 스타일|アイコン
Đóng|Close|关闭|닫기|閉じる
Tạo link|Create link|创建链接|링크 만들기|リンク作成
Tác vụ|Actions|操作|작업|操作
Mở thư mục đích rồi bấm Dán|Open the target folder, then Paste|打开目标文件夹后粘贴|대상 폴더에서 붙여넣기|移動先で貼り付け
Tải file|Upload files|上传文件|파일 업로드|ファイル追加
Tải thư mục|Upload folder|上传文件夹|폴더 업로드|フォルダ追加
Tạo mới|New|新建|새로 만들기|新規
Thùng rác|Trash|回收站|휴지통|ゴミ箱
Khôi phục|Restore|恢复|복원|復元
Sao lưu|Backup|备份|백업|バックアップ
Xuất file|Export|导出|내보내기|書き出し
Nhập file|Import|导入|가져오기|読み込み
Giao diện|Appearance|外观|화면|外観
Bảo mật|Security|安全|보안|セキュリティ
Lưu trữ|Storage|存储|저장소|ストレージ
Thu hồi|Unsend|撤回|보내기 취소|送信取消
Xóa bạn|Remove friend|删除好友|친구 삭제|友達削除
Xóa bạn?|Remove friend?|删除好友？|친구를 삭제할까요?|削除しますか？
Xóa tài khoản|Delete account|注销账户|계정 삭제|アカウント削除
Xóa tài khoản vĩnh viễn?|Delete account forever?|永久注销？|영구 삭제할까요?|完全に削除？
Tin nhắn mới|New message|新消息|새 메시지|新着メッセージ
Ghi chú mới|New note|新笔记|새 메모|新規メモ
Đã sao chép|Copied|已复制|복사됨|コピーしました
Đã gửi|Sent|已发送|전송됨|送信しました
Gửi|Send|发送|보내기|送信
Hủy|Cancel|取消|취소|キャンセル
Đăng xuất|Log out|退出|로그아웃|ログアウト
Mở file|Open file|打开文件|파일 열기|ファイルを開く
Tải xuống|Download|下载|다운로드|ダウンロード
Lưu|Save|保存|저장|保存
Sửa|Edit|编辑|편집|編集`;
const E = [[/EACCESS/, 'MEGA từ chối thao tác này (không có quyền)|MEGA denied this action|MEGA 拒绝了此操作|MEGA가 거부했습니다|MEGAが拒否しました'],
  [/EAGAIN|ERATELIMIT/, 'MEGA đang bận, chờ một lúc rồi thử lại|MEGA is busy, try again shortly|MEGA 繁忙，请稍后重试|MEGA가 혼잡합니다|MEGAが混雑しています'],
  [/EOVERQUOTA/, 'Hết dung lượng hoặc băng thông MEGA|MEGA quota exceeded|MEGA 配额已用完|MEGA 한도 초과|MEGAの上限超過'],[/^granted$/, 'Đã bật thông báo|Notifications on|通知已开启|알림 켜짐|通知をオンにしました'],
  [/^(denied|default)$/, 'Thông báo đang bị chặn|Notifications blocked|通知被阻止|알림 차단됨|通知がブロックされています'],[/invalid login/i, 'Sai tên đăng nhập hoặc mật khẩu|Wrong username or password|用户名或密码错误|이름 또는 비밀번호 오류|ユーザー名かパスワードが違います'],
  [/already registered/i, 'Tên này đã được dùng|Name already taken|用户名已存在|이미 사용 중인 이름|使用済みの名前です'],
  [/rate limit/i, 'Thử quá nhiều lần, hãy chờ một lúc|Too many attempts, wait a while|尝试过多，请稍后|잠시 후 다시 시도|しばらく待ってください'],
  [/permission denied|row-level/i, 'Không có quyền truy cập|Permission denied|没有权限|권한 없음|権限がありません'],
  [/failed to fetch|network/i, 'Lỗi kết nối mạng|Network error|网络错误|네트워크 오류|ネットワークエラー'],
  [/ENOENT \(-9\)/, 'Sai email hoặc mật khẩu MEGA|Wrong MEGA email or password|MEGA 账号或密码错误|MEGA 로그인 오류|MEGAのログインエラー'],
  [/duplicate key/i, 'Dữ liệu đã tồn tại|Already exists|已存在|이미 있음|すでに存在します'],
  [/database error/i, 'Lỗi cơ sở dữ liệu|Database error|数据库错误|데이터베이스 오류|データベースエラー']];
const D = Object.fromEntries(W.split('\n').map(l => [l.split('|')[0], l.split('|')]));
let i = 0;
export const setLang = l => { i = Math.max(0, ['vi', 'en', 'zh', 'ko', 'ja'].indexOf(l)); };
export const T = s => D[s]?.[i] ?? s;
export const err = m => { const hit = E.find(([r]) => r.test(m)); return hit ? (/granted/.test(m) ? '' : '⚠ ') + hit[1].split('|')[i] : T(m); };
;
`MEGA không phản hồi, hãy thử lại|MEGA did not respond, try again|MEGA 无响应，请重试|MEGA 응답 없음, 다시 시도|MEGAが応答しません
Đang lấy link…|Getting link…|正在获取链接…|링크 가져오는 중…|リンク取得中…
Trò chuyện|Chats|聊天|대화|チャット
Được chia sẻ|Shared with me|收到的分享|공유받음|共有されたもの
Tất cả|All|全部|전체|すべて
Hình ảnh|Images|图片|이미지|画像
Tài liệu|Documents|文档|문서|文書
Kho này chỉ đọc|This storage is read only|该存储只读|읽기 전용 저장소|このストレージは読み取り専用
Tải lên|Upload|上传|업로드|アップロード
Không thể dán thư mục vào chính nó|Cannot paste a folder into itself|不能粘贴到自身|자기 자신에 붙여넣을 수 없음|自分自身には貼り付けできません
di chuyển|move|移动|이동|移動
sao chép|copy|复制|복사|コピー
🔒 Đã khóa|🔒 Locked|🔒 已锁定|🔒 잠김|🔒 ロック中
Không khóa|Not locked|未锁定|잠금 없음|ロックなし
Đặt mật khẩu trong Cài đặt trước|Set a password in Settings first|请先在设置中设密码|먼저 설정에서 비밀번호 지정|先に設定でパスワードを設定
Chia sẻ|Share|分享|공유|共有
Đăng xuất? Liên kết kho trên máy này sẽ bị xóa (đăng nhập lại để lấy về).|Log out? Storage links are removed from this device.|退出？本机存储链接将删除。|로그아웃할까요? 이 기기의 연결이 삭제됩니다.|ログアウトしますか？この端末のリンクは削除されます。
Đã sao chép nội dung|Text copied|内容已复制|내용 복사됨|内容をコピーしました
Đã sao chép ảnh|Image copied|图片已复制|이미지 복사됨|画像をコピーしました
Tạo thư mục|Create folder|新建文件夹|폴더 만들기|フォルダ作成
Chọn icon|Choose icon|选择图标|아이콘 선택|アイコン選択
Bỏ ghim|Unpin|取消置顶|고정 해제|ピンを外す
Ghim lên đầu|Pin to top|置顶|맨 위에 고정|先頭に固定
Bỏ yêu thích|Unfavorite|取消收藏|즐겨찾기 해제|お気に入り解除
Yêu thích|Favorite|收藏|즐겨찾기|お気に入り
Mở khóa kho|Unlock storage|解锁存储|저장소 잠금 해제|ロック解除
Khóa kho|Lock storage|锁定存储|저장소 잠금|ストレージをロック
Cho phép đọc/ghi|Allow read/write|允许读写|읽기/쓰기 허용|読み書き可にする
Đặt chỉ đọc|Make read only|设为只读|읽기 전용으로|読み取り専用にする
Lịch sử|History|历史|기록|履歴
Tải lên xong|Upload finished|上传完成|업로드 완료|アップロード完了
Tải xuống xong|Download finished|下载完成|다운로드 완료|ダウンロード完了
Sao chép, di chuyển, xóa|Copy, move, delete|复制、移动、删除|복사, 이동, 삭제|コピー・移動・削除
Kho sắp đầy|Storage almost full|存储将满|저장소 거의 참|容量不足
Thông báo|Notifications|通知|알림|通知
Cổ điển|Classic|经典|클래식|クラシック
Bo tròn|Rounded|圆角|둥근|丸型
Gọn|Compact|紧凑|간결|コンパクト
Kính mờ|Glass|毛玻璃|유리|ガラス
Thư viện icon|Icon library|图标库|아이콘 라이브러리|アイコンライブラリ
Màu|Colorful|彩色|컬러|カラー
Đơn sắc|Monochrome|单色|단색|単色
Nét mảnh|Thin|细线|가는 선|細線
Nét đậm|Bold|粗线|굵은 선|太線
Hình ảnh (emoji)|Emoji|表情图标|이모지|絵文字
Đồng bộ|Sync|同步|동기화|同期
Tùy chọn|Options|选项|옵션|オプション
Xem trước|Preview|预览|미리보기|プレビュー
Mã QR|QR code|二维码|QR 코드|QRコード
Sao chép link|Copy link|复制链接|링크 복사|リンクをコピー
Chưa cấu hình Supabase.|Supabase is not configured.|未配置 Supabase。|Supabase 미설정|Supabase未設定
Nhập tên và mật khẩu|Enter name and password|请输入用户名和密码|이름과 비밀번호 입력|名前とパスワードを入力
Hãy tắt Confirm email trong Supabase|Turn off Confirm email in Supabase|请关闭 Confirm email|Confirm email을 끄세요|Confirm emailをオフに
Thành công|Success|成功|성공|成功
Tên tài khoản của bạn bè|Friend's account name|好友账户名|친구 계정 이름|友達のアカウント名
Không tìm thấy|Not found|未找到|찾을 수 없음|見つかりません
Đã có lời mời|Request already exists|请求已存在|이미 요청됨|申請済みです
Đã gửi lời mời|Request sent|已发送请求|요청 전송됨|申請しました
Tên mới|New name|新名称|새 이름|新しい名前
Mật khẩu đăng nhập mới|New sign-in password|新登录密码|새 로그인 비밀번호|新しいパスワード
Đã đổi|Changed|已修改|변경됨|変更しました
Đồng ý|Accept|同意|수락|承認
Từ chối|Decline|拒绝|거절|拒否
Chưa có bạn bè|No friends yet|暂无好友|친구 없음|友達がいません
Hết hạn sau (ngày, 0 = không)|Expires in (days, 0 = never)|有效天数（0 不限）|만료 일수 (0 없음)|期限日数（0は無期限）
Số lượt mở tối đa (0 = không)|Max opens (0 = unlimited)|最多打开次数（0 不限）|최대 열기 (0 무제한)|最大回数（0は無制限）
Sửa giới hạn|Edit limits|修改限制|제한 수정|制限を編集
Chưa có link nào (cần đăng nhập)|No links yet (sign in required)|暂无链接（需登录）|링크 없음 (로그인 필요)|リンクなし（要ログイン）
Lưu ảnh QR|Save QR image|保存二维码|QR 저장|QRを保存
Mật khẩu (tùy chọn)|Password (optional)|密码（可选）|비밀번호 (선택)|パスワード（任意）
Hết hạn|Expires|有效期|만료|期限
1 ngày|1 day|1 天|1일|1日
7 ngày|7 days|7 天|7일|7日
30 ngày|30 days|30 天|30일|30日
Lượt mở|Opens|次数|열람 수|回数
Đăng nhập để đặt mật khẩu, hạn dùng và quản lý link.|Sign in to set a password, expiry and manage links.|登录后可设密码、期限并管理链接。|로그인하면 비밀번호와 기한을 설정할 수 있습니다.|ログインすると期限やパスワードを設定できます。
Lật|Flip|翻转|뒤집기|反転
Đen trắng|Grayscale|黑白|흑백|白黒
Sáng hơn|Brighten|调亮|밝게|明るく
Mở tab mới|Open in new tab|新标签打开|새 탭에서 열기|新しいタブで開く
Chưa xem được định dạng này, hãy tải xuống.|Preview not supported, please download.|无法预览，请下载。|미리보기 불가, 다운로드하세요.|表示できません。ダウンロードしてください。
Bỏ thay đổi?|Discard changes?|放弃更改？|변경을 버릴까요?|変更を破棄しますか？
Đậm|Bold|粗体|굵게|太字
Nghiêng|Italic|斜体|기울임|斜体
Gạch chân|Underline|下划线|밑줄|下線
Tiêu đề|Title|标题|제목|タイトル
Cỡ chữ|Font size|字号|글자 크기|文字サイズ
Danh sách|List|列表|목록|リスト
Ô việc|Checkbox|待办框|체크박스|チェックボックス
Thụt vào|Indent|缩进|들여쓰기|字下げ
Lùi ra|Outdent|减少缩进|내어쓰기|字上げ
Nội dung|Content|内容|내용|本文
Màu chữ|Text color|文字颜色|글자 색|文字色
Nhập mật khẩu đăng nhập để bật đồng bộ|Enter your password to enable sync|输入登录密码以开启同步|동기화를 위해 비밀번호 입력|同期のためパスワードを入力
Nhập mật khẩu đăng nhập mới, hoặc mật khẩu đã dùng khi Lưu liên kết kho|Enter your new password or the old backup password|输入新密码或旧备份密码|새 비밀번호 또는 이전 백업 비밀번호|新しいか以前のバックアップ用パスワード
Sai mật khẩu, dữ liệu trên mây được giữ nguyên|Wrong password, cloud data kept|密码错误，云端数据保留|비밀번호 오류, 데이터는 유지됨|パスワード違い。データは保持されます
Trên mây chưa có kho nào. Hãy mở web trên máy đang có kho trước.|Nothing in the cloud yet. Open the site on the device that has your storages.|云端暂无存储，请先在原设备打开。|클라우드가 비어 있습니다. 기존 기기에서 먼저 여세요.|クラウドは空です。元の端末で先に開いてください。
Tìm icon (tiếng Anh)|Search icons (English)|搜索图标（英文）|아이콘 검색 (영어)|アイコン検索（英語）
Link không hợp lệ|Invalid link|链接无效|잘못된 링크|無効なリンク
Link đã hết hạn, hết lượt hoặc bị xóa|Link expired, used up or deleted|链接已过期或删除|만료되었거나 삭제된 링크|期限切れか削除されたリンク
Sai mật khẩu|Wrong password|密码错误|비밀번호 오류|パスワードが違います
Thoát ứng dụng?|Exit the app?|退出应用？|앱을 종료할까요?|アプリを終了しますか？
Vẽ|Draw|绘制|그리기|描く
Nhập chữ rồi chạm vào ảnh|Type, then tap the image|输入文字后点图片|입력 후 이미지를 누르세요|入力して画像をタップ
Tải ứng dụng|Get the app|下载应用|앱 받기|アプリを入手
File APK cho Android|APK file for Android|安卓 APK 文件|안드로이드 APK 파일|Android用APKファイル
Cài PWA (không cần file)|Install PWA (no file)|安装 PWA（无需文件）|PWA 설치 (파일 불필요)|PWAをインストール（ファイル不要）
Ứng dụng đã được cài|App already installed|应用已安装|이미 설치됨|インストール済みです
Mở bằng Safari, bấm Chia sẻ rồi chọn "Thêm vào MH chính"|In Safari, tap Share, then Add to Home Screen|用 Safari 打开，点分享，添加到主屏幕|Safari에서 공유 → 홈 화면에 추가|Safariで共有→ホーム画面に追加
Mở menu trình duyệt rồi chọn "Cài đặt ứng dụng" hoặc "Thêm vào màn hình chính"|Open the browser menu, then Install app or Add to Home screen|打开浏览器菜单，选择安装应用或添加到主屏幕|브라우저 메뉴에서 앱 설치 또는 홈 화면에 추가|ブラウザメニューから「アプリをインストール」か「ホーム画面に追加」`.split('\n').forEach(l => { const a = l.split('|'); D[a[0]] = a; });
