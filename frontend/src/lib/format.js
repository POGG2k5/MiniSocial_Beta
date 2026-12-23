const rtf = new Intl.RelativeTimeFormat('vi', { numeric: 'auto' });

export function timeAgo(iso, now = Date.now()) {
  if (!iso) return '';
  const diff = (new Date(iso).getTime() - now) / 1000;
  const abs = Math.abs(diff);
  if (abs < 45) return 'Vừa xong';
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 7 * 86400) return rtf.format(Math.round(diff / 86400), 'day');
  return new Date(iso).toLocaleDateString('vi-VN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function clockTime(iso) {
  return new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

export function compactNumber(n) {
  return new Intl.NumberFormat('vi-VN', { notation: 'compact' }).format(n || 0);
}

/** UPDATE_ADDFRIEND_01: "3 bạn chung"; không có bạn chung thì trả chuỗi rỗng. */
export function mutualLabel(count) {
  return count > 0 ? `${count} bạn chung` : '';
}

export const PRIVACY_LABEL = { PUBLIC: 'Công khai', FRIENDS: 'Bạn bè', PRIVATE: 'Chỉ mình tôi' };
export const ROLE_LABEL = { ADMIN: 'Quản trị viên', MOD: 'Kiểm duyệt viên', MEMBER: 'Thành viên' };

/** Ngày hôm nay theo giờ máy người dùng, dạng YYYY-MM-DD (dùng cho max của input type="date").
 * Không dùng toISOString(): đó là giờ UTC, ở Việt Nam trước 7h sáng sẽ ra ngày hôm qua. */
export function todayISO(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Rút gọn bài viết dài như Facebook: giữ tối đa `maxLines` dòng và `maxChars` ký tự, cắt ở ranh giới từ.
 * Trả về { text, truncated }.
 */
export function truncateText(text, { maxChars = 300, maxLines = 6 } = {}) {
  if (!text) return { text: '', truncated: false };
  const lines = text.split('\n');
  let out = lines.slice(0, maxLines).join('\n');
  if (out.length > maxChars) {
    const cut = out.slice(0, maxChars);
    const space = cut.lastIndexOf(' ');
    out = space > maxChars * 0.6 ? cut.slice(0, space) : cut;
  }
  if (out.length >= text.length) return { text, truncated: false };
  return { text: `${out.trimEnd()}…`, truncated: true };
}

/** Bỏ dấu tiếng Việt + chữ thường, để tìm "nguyen van an" ra "Nguyễn Văn An". */
export function foldVietnamese(text) {
  return (text || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}
