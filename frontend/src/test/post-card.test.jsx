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
    react: vi.fn((_id, reaction) =>
      Promise.resolve({ is_liked: true, likes_count: 4, my_reaction: reaction, top_reactions: [reaction] }),
    ),
    likeComment: vi.fn(() => Promise.resolve({ is_liked: true, likes_count: 1 })),
    likers: vi.fn(() => Promise.resolve([{ id: 'u2', full_name: 'Trần Bình', reaction: 'HAHA' }])),
    detail: vi.fn(),
    update: vi.fn((_id, body) => Promise.resolve({ ...body, id: 'p1' })),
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

function renderCard(extra = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter future={ROUTER_FUTURE}>
        <PostCard post={{ ...post, ...extra }} />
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
    await waitFor(() => expect(postApi.react).toHaveBeenCalledWith('p1', 'LIKE'));
    expect(screen.getAllByRole('button', { name: 'Thích', pressed: true })).toHaveLength(2);
  });

  it('mở thanh cảm xúc bằng phím ↑ và chọn Haha', async () => {
    renderCard();
    const like = screen.getByRole('button', { name: 'Thích' });
    fireEvent.keyDown(like, { key: 'ArrowUp' });
    const bar = screen.getByRole('toolbar', { name: 'Chọn cảm xúc' });
    fireEvent.click(within(bar).getByRole('button', { name: 'Haha' }));
    expect(screen.queryByRole('toolbar')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Haha', pressed: true })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /4 lượt thích/ })).toBeInTheDocument();
    await waitFor(() => expect(postApi.react).toHaveBeenCalledWith('p1', 'HAHA'));
  });

  it('thích bình luận ngay trong trình xem ảnh', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: 'Xem ảnh 1' }));
    const aside = screen.getByRole('complementary', { name: 'Bài viết' });
    await within(aside).findByText('Ảnh đẹp quá');
    const [likeComment] = within(aside).getAllByRole('button', { name: 'Thích', pressed: false }).slice(-2);
    fireEvent.click(likeComment);
    await waitFor(() => expect(postApi.likeComment).toHaveBeenCalledWith('c1'));
    expect(within(aside).getByLabelText('1 lượt thích')).toBeInTheDocument();
  });

  it('bấm vào số lượt thích hiện danh sách người đã thích', async () => {
    renderCard();
    fireEvent.click(screen.getByRole('button', { name: '3 lượt thích' }));
    const dialog = await screen.findByRole('dialog', { name: 'Cảm xúc về bài viết' });
    expect(await within(dialog).findByText('Trần Bình')).toBeInTheDocument();
    expect(within(dialog).getByLabelText('Haha')).toBeInTheDocument();
    expect(postApi.likers).toHaveBeenCalledWith('p1');
  });

  it('chủ bài viết sửa được quyền riêng tư', async () => {
    renderCard({ can_edit: true, privacy: 'PUBLIC' });
    fireEvent.click(screen.getByRole('button', { name: 'Tùy chọn bài viết' }));
    fireEvent.click(screen.getByRole('button', { name: 'Chỉnh sửa' }));
    fireEvent.change(screen.getByLabelText('Ai có thể xem'), { target: { value: 'FRIENDS' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));
    await waitFor(() =>
      expect(postApi.update).toHaveBeenCalledWith('p1', { content: 'Chuyến đi Đà Lạt', privacy: 'FRIENDS' }),
    );
    expect(await screen.findByLabelText('Bạn bè')).toBeInTheDocument();
  });

  it('hiện người được gắn thẻ: "cùng với A và N người khác"', () => {
    renderCard({
      tagged: [
        { id: 'u2', full_name: 'Trần Bình' },
        { id: 'u3', full_name: 'Lê Chi' },
        { id: 'u4', full_name: 'Phạm Dũng' },
      ],
    });
    const header = screen.getAllByText('Trần Bình')[0].closest('div');
    expect(header).toHaveTextContent('Nguyễn An cùng với Trần Bình và 2 người khác');
  });
});
