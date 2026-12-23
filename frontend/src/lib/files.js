/** Giới hạn tải tệp, khớp với máy chủ (MAX_UPLOAD_MB và media_files/services.py). */
export const MAX_UPLOAD_MB = 10;
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');
export const MEDIA_ACCEPT = [...IMAGE_TYPES, ...VIDEO_TYPES].join(',');

/**
 * Kiểm tra tệp trước khi tải lên để khỏi tốn dung lượng mạng cho tệp chắc chắn bị máy chủ từ chối.
 * Trả về câu báo lỗi tiếng Việt, hoặc null nếu tệp hợp lệ. Máy chủ vẫn kiểm tra lại nội dung tệp.
 */
export function uploadError(file, { allowVideo = false, maxMB = MAX_UPLOAD_MB } = {}) {
  if (!file) return null;
  const allowed = allowVideo ? [...IMAGE_TYPES, ...VIDEO_TYPES] : IMAGE_TYPES;
  // Một số trình duyệt không nhận ra loại tệp (type rỗng): để máy chủ quyết định.
  if (file.type && !allowed.includes(file.type)) {
    return allowVideo
      ? `"${file.name}" không đúng định dạng. Chỉ nhận ảnh JPG/PNG/WebP/GIF hoặc video MP4/WebM/MOV.`
      : `"${file.name}" không đúng định dạng. Chỉ nhận ảnh JPG/PNG/WebP/GIF.`;
  }
  if (file.size > maxMB * 1024 * 1024) {
    return `"${file.name}" lớn hơn ${maxMB}MB`;
  }
  return null;
}
