"""
Không cho bất kỳ lớp cache trung gian nào (Cloudflare, proxy, trình duyệt) lưu phản hồi API.

Nội dung API phụ thuộc người đang đăng nhập (ví dụ dòng thời gian trang cá nhân lọc theo
quyền riêng tư). Nếu CDN cache theo URL, người khác sẽ nhận nhầm phản hồi của chủ trang,
kể cả bài "Chỉ mình tôi".
"""

from django.utils.cache import patch_cache_control, patch_vary_headers


class NoStoreApiMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if request.path.startswith("/api/"):
            patch_cache_control(response, private=True, no_store=True, max_age=0)
            patch_vary_headers(response, ("Authorization", "Cookie"))
        return response
