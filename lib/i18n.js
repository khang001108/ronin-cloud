export const LANGS = { vi: 'Tiếng Việt', en: 'English', zh: '中文', ko: '한국어', ja: '日本語' };
const W = `all|Tổng quan|Overview|文件|파일|ファイル
image|Hình ảnh|Images|图片|이미지|画像
video|Video|Videos|视频|동영상|動画
audio|Âm nhạc|Music|音乐|음악|音楽
doc|Tài liệu|Documents|文档|문서|文書
trans|Truyền file|Transfers|传输|전송|転送
set|Cài đặt|Settings|设置|설정|設定
store|Kho lưu trữ|Storage|存储|저장소|ストレージ
links|Liên kết|Links|链接|링크|リンク
up|Tải lên|Upload|上传|업로드|アップロード
folder|Thư mục|Folder|文件夹|폴더|フォルダ
back|Quay lại|Back|返回|뒤로|戻る
selall|Chọn tất cả|Select all|全选|모두 선택|すべて選択
dl|Tải đã chọn|Download|下载|다운로드|ダウンロード
del|Xóa đã chọn|Delete|删除|삭제|削除
ref|Làm mới|Refresh|刷新|새로고침|更新
search|Tìm kiếm file|Search files|搜索文件|파일 검색|検索
name|Tên|Name|名称|이름|名前
date|Mới nhất|Newest|最新|최신|新着
size|Dung lượng|Size|大小|크기|サイズ
connect|Kết nối|Connect|连接|연결|接続
disconnect|Ngắt kết nối|Disconnect|断开|연결 해제|切断
empty|Chưa có file nào|No files yet|暂无文件|파일 없음|ファイルなし
drop|Kéo thả file vào đây để tải lên|Drop files here to upload|拖放文件上传|파일을 끌어다 놓으세요|ここにドロップ
logout|Đăng xuất|Log out|退出|로그아웃|ログアウト
login|Đăng nhập|Sign in|登录|로그인|ログイン
lang|Ngôn ngữ|Language|语言|언어|言語
theme|Giao diện|Theme|主题|테마|テーマ
light|Sáng|Light|浅色|라이트|ライト
dark|Tối|Dark|深色|다크|ダーク
system|Theo hệ thống|System|跟随系统|시스템|システム
access|Quyền truy cập|Access|访问权限|접근 권한|アクセス権
read|Chỉ đọc|Read only|只读|읽기 전용|読み取り専用
write|Đọc / ghi|Read / write|读写|읽기 / 쓰기|読み書き
old|Mật khẩu hiện tại|Current password|当前密码|현재 비밀번호|現在のパスワード
new|Mật khẩu mới (để trống để gỡ)|New password (empty removes)|新密码（留空则移除）|새 비밀번호 (비우면 삭제)|新しいパスワード（空で解除）
pw|Mật khẩu|Password|密码|비밀번호|パスワード
save|Lưu|Save|保存|저장|保存
saved|Đã lưu|Saved|已保存|저장됨|保存しました
wrong|Sai mật khẩu|Wrong password|密码错误|비밀번호 오류|パスワードが違います
about|Thông tin|About|关于|정보|情報
note|Mật khẩu chỉ khóa màn hình trên trình duyệt này|The password only locks this browser|密码仅锁定此浏览器|이 브라우저만 잠급니다|このブラウザのみロックします
done|Hoàn thành|Complete|完成|완료|完了
fail|Lỗi|Failed|失败|실패|失敗
copy|Sao chép link|Copy link|复制链接|링크 복사|リンクをコピー`;
const D = Object.fromEntries(W.split('\n').map(l => { const [k, ...v] = l.split('|'); return [k, v]; }));
export const tr = lang => k => D[k][Object.keys(LANGS).indexOf(lang)] ?? D[k][1];
const X = {
  vi: ['Áp dụng', 'Đã áp dụng thay đổi', 'đã dùng', 'Tên mới', 'Tên thư mục', 'Dán link (https://…)', 'Xóa mục đã chọn?', 'Chia sẻ', 'còn'],
  en: ['Apply', 'Changes applied', 'used', 'New name', 'Folder name', 'Paste a link (https://…)', 'Delete selected items?', 'Share', 'left'],
  zh: ['应用', '已应用更改', '已用', '新名称', '文件夹名称', '粘贴链接 (https://…)', '删除所选项目？', '分享', '剩余'],
  ko: ['적용', '변경 적용됨', '사용', '새 이름', '폴더 이름', '링크 붙여넣기 (https://…)', '선택 항목을 삭제할까요?', '공유', '남음'],
  ja: ['適用', '変更を適用しました', '使用中', '新しい名前', 'フォルダ名', 'リンクを貼り付け (https://…)', '選択項目を削除しますか？', '共有', '残り']
};
['apply', 'applied', 'used', 'newname', 'fname', 'paste', 'confirm', 'share', 'left'].forEach((k, i) => (D[k] = Object.keys(LANGS).map(l => X[l][i])));
const Y = {
  color: ['Màu chủ đạo', 'Accent color', '主题色', '강조 색상', 'テーマカラー'],
  overview: ['Tổng quan', 'Overview', '总览', '개요', '概要'],
  other: ['Khác', 'Others', '其他', '기타', 'その他'],
  recent: ['Gần đây', 'Recent', '最近', '최근', '最近'],
  fav: ['Yêu thích', 'Favorites', '收藏', '즐겨찾기', 'お気に入り'],
  suggested: ['Gợi ý', 'Suggested', '推荐', '추천', 'おすすめ'],
  items: ['mục', 'items', '项', '개', '件']
};
Object.assign(D, Y);
'ok:OK:OK,cancel:Hủy:Cancel,add:Thêm tài khoản:Add account,pool:Dung lượng tổng:Total storage,stats:Thống kê và dọn dẹp:Stats and cleanup,big:File lớn nhất:Largest files,dup:File trùng:Duplicates,hollow:Thư mục rỗng:Empty folders,trash:Dọn thùng rác MEGA:Empty MEGA trash,install:Cài ứng dụng:Install app,notify:Bật thông báo:Notifications,full:Kho sắp đầy:Storage almost full,auto:Đặt mật khẩu để tự đăng nhập lần sau:Set a password to sign in automatically'.split(',').forEach(x => { const [k, ...v] = x.split(':'); D[k] = v; });
