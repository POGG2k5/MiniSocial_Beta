"""Validator dùng chung cho serializer của các phân hệ."""

from django.utils import timezone
from rest_framework import serializers


def not_in_future(value):
    """Ngày (vd ngày sinh) không được sau hôm nay theo giờ Việt Nam (TIME_ZONE)."""
    if value and value > timezone.localdate():
        raise serializers.ValidationError("Ngày không được ở tương lai")
    return value
