import { describe, expect, it } from 'vitest';
import { applyReaction, currentReaction } from '../lib/reactions';

const post = (extra) => ({ likes_count: 5, is_liked: false, my_reaction: null, ...extra });

describe('applyReaction', () => {
  it('chưa bày tỏ: chọn cảm xúc thì cộng 1', () => {
    expect(applyReaction(post(), 'HAHA')).toMatchObject({
      my_reaction: 'HAHA',
      is_liked: true,
      likes_count: 6,
    });
  });

  it('đổi sang cảm xúc khác thì giữ nguyên số đếm', () => {
    expect(applyReaction(post({ my_reaction: 'LIKE', is_liked: true }), 'LOVE')).toMatchObject({
      my_reaction: 'LOVE',
      likes_count: 5,
    });
  });

  it('chọn lại đúng cảm xúc đang có thì gỡ', () => {
    expect(applyReaction(post({ my_reaction: 'SAD', is_liked: true }), 'SAD')).toMatchObject({
      my_reaction: null,
      is_liked: false,
      likes_count: 4,
    });
  });

  it('dữ liệu cũ chỉ có is_liked được coi là Thích', () => {
    expect(currentReaction({ is_liked: true })).toBe('LIKE');
    expect(currentReaction({ is_liked: false })).toBeNull();
  });
});
