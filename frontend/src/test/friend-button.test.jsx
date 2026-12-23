import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userApi } from '../api/endpoints';
import { ConfirmHost } from '../components/ConfirmDialog';
import FriendButton from '../components/FriendButton';

vi.mock('../api/endpoints', () => ({
  userApi: {
    sendRequest: vi.fn(() => Promise.resolve({})),
    accept: vi.fn(() => Promise.resolve({})),
    decline: vi.fn(() => Promise.resolve({})),
    cancel: vi.fn(() => Promise.resolve({})),
    unfriend: vi.fn(() => Promise.resolve({})),
    unblock: vi.fn(() => Promise.resolve({})),
  },
}));

function renderButton(relationship, onChanged) {
  const qc = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const invalidate = vi.spyOn(qc, 'invalidateQueries');
  render(
    <QueryClientProvider client={qc}>
      <FriendButton userId="u1" relationship={relationship} onChanged={onChanged} />
      <ConfirmHost />
    </QueryClientProvider>,
  );
  return { invalidate };
}

describe('FriendButton', () => {
  beforeEach(() => vi.clearAllMocks());

  it('chưa là bạn: bấm Kết bạn gửi lời mời và làm mới dữ liệu liên quan', async () => {
    const onChanged = vi.fn();
    const { invalidate } = renderButton({ status: 'NONE' }, onChanged);
    fireEvent.click(screen.getByRole('button', { name: 'Kết bạn' }));
    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(userApi.sendRequest).toHaveBeenCalledWith('u1');
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['suggestions'] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['profile', 'u1'] });
  });

  it('đã gửi lời mời: bấm Thu hồi gọi hủy với đúng mã lời mời', async () => {
    renderButton({ status: 'PENDING_SENT', friendship_id: 'f9' });
    fireEvent.click(screen.getByRole('button', { name: 'Thu hồi lời mời' }));
    await waitFor(() => expect(userApi.cancel).toHaveBeenCalledWith('f9'));
  });

  it('nhận được lời mời: hiện Chấp nhận và Từ chối', async () => {
    renderButton({ status: 'PENDING_RECEIVED', friendship_id: 'f7' });
    fireEvent.click(screen.getByRole('button', { name: 'Chấp nhận' }));
    await waitFor(() => expect(userApi.accept).toHaveBeenCalledWith('f7'));
    expect(screen.getByRole('button', { name: 'Từ chối' })).toBeInTheDocument();
  });

  it('đã là bạn: chỉ hủy kết bạn sau khi xác nhận', async () => {
    renderButton({ status: 'FRIENDS' });
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Bạn bè' })));
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(userApi.unfriend).not.toHaveBeenCalled();

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Bạn bè' })));
    fireEvent.click(screen.getByRole('button', { name: 'Hủy kết bạn' }));
    await waitFor(() => expect(userApi.unfriend).toHaveBeenCalledWith('u1'));
  });

  it('đang chặn: hiện Bỏ chặn', async () => {
    renderButton({ status: 'BLOCKED' });
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ chặn' }));
    await waitFor(() => expect(userApi.unblock).toHaveBeenCalledWith('u1'));
  });

  it('bị người kia chặn hoặc là chính mình: không hiện nút nào', () => {
    renderButton({ status: 'BLOCKED_BY' });
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
