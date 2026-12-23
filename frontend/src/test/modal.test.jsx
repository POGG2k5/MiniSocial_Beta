import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmHost, confirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/ui';

function Harness({ onClose = () => {} }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Mở</button>
      <Modal
        open={open}
        title="Thử"
        onClose={() => {
          onClose();
          setOpen(false);
        }}
      >
        <input aria-label="Tên" />
        <button>Lưu</button>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('Escape đóng hộp thoại và trả con trỏ về nút đã mở', () => {
    render(<Harness />);
    const opener = screen.getByRole('button', { name: 'Mở' });
    opener.focus();
    fireEvent.click(opener);
    expect(screen.getByRole('dialog')).toHaveFocus();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(opener).toHaveFocus();
  });

  it('khóa cuộn trang khi mở và mở lại khi đóng', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Mở' }));
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(document.body.style.overflow).toBe('');
  });

  it('Tab ở phần tử cuối quay về phần tử đầu, Shift+Tab ở đầu nhảy về cuối', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Mở' }));
    const dialog = screen.getByRole('dialog');
    const close = screen.getByRole('button', { name: 'Đóng' });
    const save = screen.getByRole('button', { name: 'Lưu' });
    save.focus();
    fireEvent.keyDown(dialog, { key: 'Tab' });
    expect(close).toHaveFocus();
    fireEvent.keyDown(dialog, { key: 'Tab', shiftKey: true });
    expect(save).toHaveFocus();
  });

  it('Escape chỉ đóng hộp thoại trên cùng khi có hộp thoại lồng nhau', async () => {
    const onClose = vi.fn();
    render(
      <>
        <Harness onClose={onClose} />
        <ConfirmHost />
      </>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Mở' }));
    let answer;
    act(() => {
      answer = confirmDialog({ title: 'Chắc chưa?' });
    });
    expect(screen.getAllByRole('dialog')).toHaveLength(2);
    fireEvent.keyDown(window, { key: 'Escape' });
    await expect(answer).resolves.toBe(false);
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(onClose).not.toHaveBeenCalled();
  });
});
