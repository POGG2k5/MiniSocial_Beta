/** Các loại cảm xúc, khớp Like.Reaction ở máy chủ (thứ tự hiển thị trên thanh chọn). */
export const REACTIONS = {
  LIKE: { emoji: '👍', label: 'Thích', color: 'text-ink' },
  LOVE: { emoji: '❤️', label: 'Yêu thích', color: 'text-danger' },
  HAHA: { emoji: '😆', label: 'Haha', color: 'text-amber-600' },
  WOW: { emoji: '😮', label: 'Wow', color: 'text-amber-600' },
  SAD: { emoji: '😢', label: 'Buồn', color: 'text-amber-600' },
  ANGRY: { emoji: '😡', label: 'Phẫn nộ', color: 'text-orange-700' },
};
export const REACTION_KEYS = Object.keys(REACTIONS);

/** Cảm xúc hiện tại của mình với bài viết (dữ liệu cũ chỉ có is_liked thì coi là Thích). */
export const currentReaction = (post) => post.my_reaction ?? (post.is_liked ? 'LIKE' : null);

/** Chọn lại đúng cảm xúc đang có thì gỡ, chọn loại khác thì đổi (giống máy chủ). */
export const nextReaction = (current, chosen) => (current === chosen ? null : chosen);

/** Cập nhật lạc quan bài viết trước khi máy chủ trả lời. */
export function applyReaction(post, chosen) {
  const current = currentReaction(post);
  const next = nextReaction(current, chosen);
  return {
    ...post,
    my_reaction: next,
    is_liked: !!next,
    likes_count: Math.max(0, post.likes_count + (next ? 1 : 0) - (current ? 1 : 0)),
  };
}
