import { describe, expect, it } from 'vitest';
import { countTree } from '../components/CommentThread';

describe('countTree', () => {
  it('đếm bình luận cùng mọi trả lời bên dưới (để trừ đúng số khi xóa)', () => {
    const node = { id: 1, replies: [{ id: 2, replies: [{ id: 3, replies: [] }] }, { id: 4 }] };
    expect(countTree(node)).toBe(4);
    expect(countTree({ id: 5 })).toBe(1);
  });
});
