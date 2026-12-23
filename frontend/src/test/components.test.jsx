import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Avatar, EmptyState, ErrorState } from '../components/ui';
import { ROUTER_FUTURE } from '../lib/router';

describe('Avatar', () => {
  it('hiển thị chữ viết tắt khi chưa có ảnh', () => {
    render(<Avatar user={{ id: '1', full_name: 'Nguyễn Văn Đức', avatar_url: '' }} />);
    expect(screen.getByText('VĐ')).toBeInTheDocument();
  });
});

describe('EmptyState', () => {
  it('hiển thị tiêu đề và nút hành động', () => {
    render(
      <MemoryRouter future={ROUTER_FUTURE}>
        <EmptyState title="Bảng tin còn trống" action={<button>Tìm bạn bè</button>}>
          Hãy kết bạn
        </EmptyState>
      </MemoryRouter>,
    );
    expect(screen.getByText('Bảng tin còn trống')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tìm bạn bè' })).toBeInTheDocument();
  });
});

describe('ErrorState', () => {
  it('hiện thông báo lỗi của máy chủ và gọi lại khi bấm Thử lại', () => {
    const onRetry = vi.fn();
    const error = { response: { status: 500, data: { success: false, message: 'Máy chủ đang bận' } } };
    render(<ErrorState error={error} onRetry={onRetry} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Máy chủ đang bận');
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('báo mất kết nối khi không gọi được máy chủ', () => {
    render(<ErrorState error={{ message: 'Network Error' }} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Không kết nối được máy chủ.');
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument();
  });
});
