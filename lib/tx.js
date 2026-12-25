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
const E = [[/^granted$/, 'Đã bật thông báo|Notifications on|通知已开启|알림 켜짐|通知をオンにしました'],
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
