/** Quy tắc kiểm tra dữ liệu ở biểu mẫu đăng ký (UC-01). Máy chủ vẫn kiểm tra lại. */

export const PASSWORD_RULES = [
  { test: (p) => p.length >= 8, label: 'Ít nhất 8 ký tự' },
  { test: (p) => /[A-Z]/.test(p), label: 'Có chữ in hoa' },
  { test: (p) => /\d/.test(p), label: 'Có chữ số' },
  { test: (p) => /[^A-Za-z0-9]/.test(p), label: 'Có ký tự đặc biệt' },
];

export const isStrongPassword = (p) => PASSWORD_RULES.every((r) => r.test(p));

/**
 * Validate email chặt hơn type="email" của HTML5:
 * - Phần local không được có ký tự đặc biệt lạ (như ~, !, #, v.v. ở đầu)
 * - Phần domain phải có dạng xxx.yyy (tối thiểu 2 ký tự TLD)
 * - Không chấp nhận IP address thay cho domain
 */
export function isValidEmail(email) {
  // RFC-based but stricter: local@domain.tld
  const re = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!re.test(email)) return false;
  const [, domain] = email.split('@');
  // domain không được bắt đầu hoặc kết thúc bằng dấu chấm/gạch ngang
  if (/^[.-]|[.-]$/.test(domain)) return false;
  // domain phải có ít nhất một dấu chấm và TLD >= 2 ký tự
  const parts = domain.split('.');
  if (parts.length < 2) return false;
  const tld = parts[parts.length - 1];
  if (tld.length < 2) return false;
  return true;
}

/**
 * Chuẩn hóa họ tên: gộp khoảng trắng thừa, bỏ khoảng trắng đầu cuối.
 * NFC: chữ có dấu dạng tổ hợp (NFD, hay gặp khi dán từ macOS) không khớp \p{L} nếu không chuẩn hóa.
 */
export function normalizeFullName(name) {
  return name.normalize('NFC').replace(/\s+/g, ' ').trim();
}

/** Họ tên hợp lệ: ít nhất 2 ký tự, chỉ gồm chữ cái (Unicode) và một dấu cách giữa các từ. */
export function isValidFullName(normalized) {
  return normalized.length >= 2 && /^[\p{L}]+(?:\s[\p{L}]+)*$/u.test(normalized);
}
