import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ConfirmHost, confirmDialog } from '../components/ConfirmDialog';

describe('confirmDialog', () => {
  it('trả về true khi bấm nút xác nhận', async () => {
    render(<ConfirmHost />);
    let answer;
    act(() => {
      answer = confirmDialog({ title: 'Xóa bài?', confirmText: 'Xóa' });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xóa' }));
    await expect(answer).resolves.toBe(true);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('trả về false khi bấm Hủy', async () => {
    render(<ConfirmHost />);
    let answer;
    act(() => {
      answer = confirmDialog({ title: 'Xóa bài?' });
    });
    fireEvent.click(screen.getByRole('button', { name: 'Hủy' }));
    await expect(answer).resolves.toBe(false);
  });

  it('mở hộp thoại mới thì hộp thoại cũ trả về false', async () => {
    render(<ConfirmHost />);
    let first;
    act(() => {
      first = confirmDialog({ title: 'Một' });
    });
    act(() => {
      confirmDialog({ title: 'Hai' });
    });
    await expect(first).resolves.toBe(false);
    expect(screen.getByRole('dialog', { name: 'Hai' })).toBeInTheDocument();
  });
});
