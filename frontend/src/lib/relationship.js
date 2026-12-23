/**
 * Sau khi quan hệ với một người thay đổi (kết bạn, hủy kết bạn, chặn, bỏ chặn...), mọi danh sách
 * phụ thuộc vào quan hệ đó đều có thể đã cũ: hồ sơ, dòng thời gian, bạn bè, lời mời, gợi ý,
 * kết quả tìm kiếm, danh sách chặn và bảng tin. Chỉ truy vấn đang hiển thị mới tải lại ngay,
 * các truy vấn khác được đánh dấu cũ và tải lại khi mở tới.
 */
export const relationshipQueryKeys = (userId) => [
  ['profile', userId],
  ['user-posts', userId],
  ['friends'],
  ['friend-requests'],
  ['suggestions'],
  ['search'],
  ['blocks'],
  ['feed'],
];

export function invalidateRelationship(queryClient, userId) {
  relationshipQueryKeys(userId).forEach((queryKey) => queryClient.invalidateQueries({ queryKey }));
}
