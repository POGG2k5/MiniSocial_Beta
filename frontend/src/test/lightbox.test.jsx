import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmHost, confirmDialog } from '../components/ConfirmDialog';
import Lightbox from '../components/Lightbox';

const items = [
  { url: 'https://cdn.test/1.jpg', type: 'IMAGE' },
  { url: 'https://cdn.test/2.jpg', type: 'IMAGE' },
  { url: 'https://cdn.test/3.jpg', type: 'IMAGE' },
];
const current = () => document.querySelector('img').getAttribute('src');

describe('Lightbox', () => {
  it('phím mũi tên chuyển ảnh và quay vòng', () => {
    render(<Lightbox items={items} startIndex={0} onClose={() => {}} />);
    expect(screen.getByText('1 / 3')).toBeInTheDocument();
    fireEvent.keyDown(window, { key: 'ArrowLeft' });
    expect(current()).toBe(items[2].url);
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    expect(current()).toBe(items[0].url);
  });

  it('đang gõ bình luận ở khung bên phải thì phím mũi tên không chuyển ảnh', () => {
    render(<Lightbox items={items} onClose={() => {}} aside={<input aria-label="Viết bình luận..." />} />);
    fireEvent.keyDown(screen.getByLabelText('Viết bình luận...'), { key: 'ArrowRight' });
    expect(current()).toBe(items[0].url);
  });

  it('vuốt ngang trên điện thoại để chuyển ảnh', () => {
    render(<Lightbox items={items} onClose={() => {}} />);
    const stage = document.querySelector('img').parentElement;
    fireEvent.touchStart(stage, { touches: [{ clientX: 300 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 200 }] });
    expect(current()).toBe(items[1].url);
    fireEvent.touchStart(stage, { touches: [{ clientX: 100 }] });
    fireEvent.touchEnd(stage, { changedTouches: [{ clientX: 120 }] });
    expect(current()).toBe(items[1].url);
  });

  it('hiện khung bên phải khi truyền aside', () => {
    render(<Lightbox items={items} onClose={() => {}} aside={<p>Nội dung bài viết</p>} />);
    expect(screen.getByRole('complementary', { name: 'Bài viết' })).toHaveTextContent('Nội dung bài viết');
  });

  it('Escape trong hộp xác nhận mở trên trình xem ảnh không đóng trình xem ảnh', async () => {
    const onClose = vi.fn();
    render(
      <>
        <Lightbox items={items} onClose={onClose} />
        <ConfirmHost />
      </>,
    );
    let answer;
    act(() => {
      answer = confirmDialog({ title: 'Xóa bình luận?' });
    });
    fireEvent.keyDown(window, { key: 'Escape' });
    await expect(answer).resolves.toBe(false);
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
