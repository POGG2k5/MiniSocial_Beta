import { describe, expect, it } from 'vitest';
import { isStrongPassword, isValidEmail, isValidFullName, normalizeFullName } from '../lib/validation';

describe('normalizeFullName / isValidFullName', () => {
  const valid = (s) => isValidFullName(normalizeFullName(s));

  it('nhận tên tiếng Việt có dấu và gộp khoảng trắng thừa', () => {
    expect(normalizeFullName('  Nguyễn   Văn  An ')).toBe('Nguyễn Văn An');
    expect(valid('Nguyễn Văn An')).toBe(true);
  });

  it('nhận tên gõ dạng tổ hợp NFD (dán từ macOS)', () => {
    expect(valid('Nguyễn Đức'.normalize('NFD'))).toBe(true);
  });

  it('từ chối tên 1 ký tự, có số hoặc ký tự đặc biệt', () => {
    expect(valid('A')).toBe(false);
    expect(valid('An123')).toBe(false);
    expect(valid('An_Bình')).toBe(false);
    expect(valid('   ')).toBe(false);
  });
});

describe('isValidEmail', () => {
  it('nhận email thông thường', () => {
    expect(isValidEmail('sv.nguyen@student.edu.vn')).toBe(true);
    expect(isValidEmail('a+tag@gmail.com')).toBe(true);
  });

  it('từ chối email sai dạng', () => {
    expect(isValidEmail('abc')).toBe(false);
    expect(isValidEmail('a@b')).toBe(false);
    expect(isValidEmail('a@b.c')).toBe(false);
    expect(isValidEmail('a@-b.com')).toBe(false);
    expect(isValidEmail('a@127.0.0.1')).toBe(false);
    expect(isValidEmail('~a!@gmail.com')).toBe(false);
  });
});

describe('isStrongPassword', () => {
  it('cần đủ 8 ký tự, chữ in hoa, chữ số và ký tự đặc biệt', () => {
    expect(isStrongPassword('Matkhau@1')).toBe(true);
    expect(isStrongPassword('Mk@1')).toBe(false);
    expect(isStrongPassword('matkhau@1')).toBe(false);
    expect(isStrongPassword('Matkhau@x')).toBe(false);
    expect(isStrongPassword('Matkhau12')).toBe(false);
  });
});
