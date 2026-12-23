import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { postApi } from '../api/endpoints';
import PostCard from '../components/PostCard';
import { ROUTER_FUTURE } from '../lib/router';

vi.mock('../api/endpoints', () => ({
  postApi: {
    comments: vi.fn(() =>
      Promise.resolve([
        {
          id: 'c1',
          user: { id: 'u2', full_name: 'Trần Bình' },
          content: 'Ảnh đẹp quá',
          created_at: new Date().toISOString(),
          replies: [
            {
              id: 'c2',
              user: { id: 'u1', full_name: 'Nguyễn An' },
              content: 'Cảm ơn',
              created_at: new Date().toISOString(),
              replies: [],
              can_delete: true,
            },
          ],
          can_delete: true,
        },
      ]),
    ),
    comment: vi.fn(() => Promise.resolve({})),
    deleteComment: vi.fn(() => Promise.resolve({})),
    like: vi.fn(() => Promise.resolve({ is_liked: true, likes_count: 1 })),
    likers: vi.fn(() => Promise.resolve([{ id: 'u2', full_name: 'Trần Bình' }])),
    detail: vi.fn(),
  },
}));

const post = {
  id: 'p1',
  author: { id: 'u1', full_name: 'Nguyễn An' },
  content: 'Chuyến đi Đà Lạt',
  privacy: 'PUBLIC',
  created_at: new Date().toISOString(),
  likes_count: 3,
  comments_count: 2,
  shares_count: 0,
  is_liked: false,
  can_edit: false,
  can_delete: false,
  media: [
    { id: 'm1', media_type: 'IMAGE', status: 'READY', file_url: 'https://cdn.test/1.jpg' },
    { id: 'm2', media_type: 'IMAGE', status: 'READY', file_url: 'https://cdn.test/2.jpg' },
  ],
};

function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter future={ROUTER_FUTURE}>
        <PostCard post={post} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('PostCard', () => {
  beforeEach(() => vi.clearAllMocks());

  it('bấm vào ảnh mở trình xem ảnh kèm bài viết và bình luận ở khung bên phải', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Xem ảnh 2' }));
    const viewer = screen.getByRole('dialog', { name: 'Xem ảnh' });
    expect(within(viewer).getByText('2 / 2')).toBeInTheDocument();
    const aside = within(viewer).getByRole('complementary', { name: 'Bài viết' });
    expect(within(aside).getByText('Chuyến đi Đà Lạt')).toBeInTheDocument();
    expect(await within(aside).findByText('Ảnh đẹp quá')).toBeInTheDocument();
    expect(within(aside).getByLabelText('Viết bình luận...')).toBeInTheDocument();
  });

  it('thích trong trình xem ảnh cập nhật luôn bài viết bên ngoài', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Xem ảnh 1' }));
    const aside = screen.getByRole('complementary', { name: 'Bài viết' });
    fireEvent.click(within(aside).getByRole('button', { name: 'Thích' }));
    await waitFor(() => expect(postApi.like).toHaveBeenCalledWith('p1'));
    expect(screen.getAllByRole('button', { name: 'Thích', pressed: true })).toHaveLength(2);
  });

  it('bấm vào số lượt thích hiện danh sách người đã thích', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: '3 lượt thích' }));
    const dialog = await screen.findByRole('dialog', { name: 'Người đã thích' });
    expect(await within(dialog).findByText('Trần Bình')).toBeInTheDocument();
    expect(postApi.likers).toHaveBeenCalledWith('p1');
  });
});
