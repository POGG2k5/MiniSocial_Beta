"""Kiểm tra URL tệp do người dùng gửi lên có đúng là tệp đã tải lên qua hệ thống (R2/MinIO) hay không."""

from urllib.parse import urlsplit

from django.conf import settings


def is_internal_media_url(url):
    """
    True nếu url nằm dưới MEDIA_PUBLIC_BASE_URL.

    So từng phần (scheme, host, đường dẫn) thay vì str.startswith, vì với base
    "https://media.example.vn" thì startswith vẫn nhận các URL giả mạo như
    "https://media.example.vn.evil.com/x.png" hay "https://media.example.vn@evil.com/x.png".
    """
    if not url:
        return False
    base = urlsplit(settings.MEDIA_PUBLIC_BASE_URL.rstrip("/") + "/")
    target = urlsplit(url)
    return (
        target.scheme == base.scheme
        and target.netloc == base.netloc
        and target.path.startswith(base.path)
        and ".." not in target.path.split("/")
    )
