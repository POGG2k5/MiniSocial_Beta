import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postApi } from '../api/endpoints';
import PostComposer from '../components/PostComposer';

vi.mock('../api/endpoints', () => ({
  postApi: { create: vi.fn(() => Promise.resolve({ id: 'p1', is_flagged: false })) },
  userApi: {
    friends: vi.fn(() =>
      Promise.resolve([
        { id: 'u2', full_name: 'Trần Bình' },
        { id: 'u3', full_name: 'Lê Đức Anh' },
      ]),
    ),
  },
}));

function renderComposer(props) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <PostComposer {...props} />
    </QueryClientProvider>,
  );
}

describe('PostComposer gắn thẻ bạn bè', () => {
  beforeEach(() => vi.clearAllMocks());

  it('tìm bạn không dấu, chọn rồi gửi kèm tagged_user_ids', async () => {
    renderComposer();
    fireEvent.change(screen.getByLabelText('Nội dung bài viết'), { target: { value: 'Đi chơi' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gắn thẻ' }));
    const dialog = await screen.findByRole('dialog', { name: 'Gắn thẻ bạn bè' });
    fireEvent.change(within(dialog).getByLabelText('Tìm bạn bè'), { target: { value: 'duc anh' } });
    expect(within(dialog).queryByText('Trần Bình')).not.toBeInTheDocument();
    fireEvent.click(await within(dialog).findByRole('button', { name: /Lê Đức Anh/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Xong (1)' }));

    expect(screen.getByText('cùng với')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Đăng' }));
    await waitFor(() => expect(postApi.create).toHaveBeenCalled());
    const fd = postApi.create.mock.calls[0][0];
    expect(fd.getAll('tagged_user_ids')).toEqual(['u3']);
    await waitFor(() => expect(screen.queryByText('cùng với')).not.toBeInTheDocument());
  });

  it('bài trong nhóm không có nút gắn thẻ', () => {
    renderComposer({ groupId: 'g1' });
    expect(screen.queryByRole('button', { name: 'Gắn thẻ' })).not.toBeInTheDocument();
  });
});
