import { describe, expect, it } from 'vitest';
import { cursorOf } from '../api/endpoints';
import { errorMessage, errorCode } from '../lib/errors';
import { uploadError } from '../lib/files';
import { invalidateRelationship, relationshipQueryKeys } from '../lib/relationship';
import { timeAgo, truncateText, foldVietnamese } from '../lib/format';

describe('timeAgo', () => {
  it('hiển thị "Vừa xong" cho mốc thời gian gần', () => {
    expect(timeAgo(new Date().toISOString())).toBe('Vừa xong');
  });
  it('hiển thị số phút', () => {
    const now = Date.now();
    expect(timeAgo(new Date(now - 5 * 60000).toISOString(), now)).toContain('5');
  });
});

describe('errorMessage', () => {
  it('lấy message từ phản hồi chuẩn của API', () => {
    const err = {
      response: { data: { success: false, message: 'Email đã được sử dụng', code: 'EMAIL_EXISTS' } },
    };
    expect(errorMessage(err)).toBe('Email đã được sử dụng');
    expect(errorCode(err)).toBe('EMAIL_EXISTS');
  });
  it('ưu tiên lỗi theo trường khi dữ liệu không hợp lệ', () => {
    const err = {
      response: { data: { message: 'Dữ liệu không hợp lệ', errors: { email: ['Email không hợp lệ'] } } },
    };
    expect(errorMessage(err)).toBe('Email không hợp lệ');
  });
  it('báo mất kết nối', () => {
    expect(errorMessage({ message: 'Network Error' })).toBe('Không kết nối được máy chủ.');
  });
});

describe('cursorOf', () => {
  it('tách cursor từ link next', () => {
    expect(cursorOf('http://api.test/api/v1/posts/feed/?cursor=abc%3D')).toBe('abc=');
    expect(cursorOf(null)).toBeUndefined();
  });
});

describe('mutualLabel', () => {
  it('hiển thị số bạn chung, ẩn khi bằng 0', async () => {
    const { mutualLabel } = await import('../lib/format');
    expect(mutualLabel(3)).toBe('3 bạn chung');
    expect(mutualLabel(0)).toBe('');
  });
});

describe('todayISO', () => {
  it('trả về ngày theo giờ địa phương dạng YYYY-MM-DD', async () => {
    const { todayISO } = await import('../lib/format');
    expect(todayISO(new Date(2026, 0, 5, 1, 30))).toBe('2026-01-05');
    expect(todayISO(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('invalidateRelationship', () => {
  it('làm mới hồ sơ, dòng thời gian và mọi danh sách phụ thuộc quan hệ', () => {
    const calls = [];
    invalidateRelationship({ invalidateQueries: (o) => calls.push(o.queryKey) }, 'u1');
    expect(calls).toEqual(relationshipQueryKeys('u1'));
    expect(calls).toContainEqual(['profile', 'u1']);
    expect(calls).toContainEqual(['user-posts', 'u1']);
    expect(calls).toContainEqual(['suggestions']);
    expect(calls).toContainEqual(['feed']);
  });
});

describe('uploadError', () => {
  const file = (name, type, size) => ({ name, type, size });
  const MB = 1024 * 1024;

  it('nhận ảnh hợp lệ', () => {
    expect(uploadError(file('a.jpg', 'image/jpeg', 2 * MB))).toBeNull();
  });

  it('từ chối ảnh lớn hơn giới hạn', () => {
    expect(uploadError(file('a.png', 'image/png', 11 * MB))).toBe('"a.png" lớn hơn 10MB');
  });

  it('từ chối định dạng không hỗ trợ như HEIC', () => {
    expect(uploadError(file('a.heic', 'image/heic', MB))).toMatch(/không đúng định dạng/);
  });

  it('chỉ nhận video khi cho phép', () => {
    const video = file('v.mp4', 'video/mp4', MB);
    expect(uploadError(video)).toMatch(/không đúng định dạng/);
    expect(uploadError(video, { allowVideo: true })).toBeNull();
  });

  it('để máy chủ quyết định khi trình duyệt không biết loại tệp', () => {
    expect(uploadError(file('a', '', MB))).toBeNull();
  });
});

describe('truncateText', () => {
  it('giữ nguyên bài ngắn', () => {
    expect(truncateText('Xin chào')).toEqual({ text: 'Xin chào', truncated: false });
  });

  it('cắt bài dài ở ranh giới từ và thêm dấu ba chấm', () => {
    const long = 'lời '.repeat(200).trim();
    const r = truncateText(long);
    expect(r.truncated).toBe(true);
    expect(r.text.length).toBeLessThanOrEqual(301);
    expect(r.text.endsWith('lời…')).toBe(true);
  });

  it('cắt bài có quá nhiều dòng', () => {
    const r = truncateText('1\n2\n3\n4\n5\n6\n7\n8');
    expect(r).toEqual({ text: '1\n2\n3\n4\n5\n6…', truncated: true });
  });
});

describe('foldVietnamese', () => {
  it('bỏ dấu và chữ hoa để tìm không dấu', () => {
    expect(foldVietnamese('Nguyễn Văn Đức')).toBe('nguyen van duc');
    expect(foldVietnamese('Nguyễn'.normalize('NFD'))).toBe('nguyen');
    expect(foldVietnamese(undefined)).toBe('');
  });
});
