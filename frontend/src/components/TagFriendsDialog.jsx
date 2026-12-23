import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, Search } from 'lucide-react';
import clsx from 'clsx';
import { userApi } from '../api/endpoints';
import { foldVietnamese } from '../lib/format';
import { Avatar, ErrorState, Modal, PageLoader } from './ui';

export const MAX_TAGS = 20;

/** Chọn bạn bè để gắn thẻ trong bài viết (tối đa 20, khớp máy chủ). selected: mảng user tóm tắt. */
export default function TagFriendsDialog({ selected, onChange, onClose }) {
  const [q, setQ] = useState('');
  const friends = useQuery({ queryKey: ['friends', 'me'], queryFn: () => userApi.friends() });
  const term = foldVietnamese(q.trim());
  const list = (friends.data || []).filter((u) => !term || foldVietnamese(u.full_name).includes(term));
  const isOn = (u) => selected.some((s) => s.id === u.id);
  const toggle = (u) => {
    if (isOn(u)) onChange(selected.filter((s) => s.id !== u.id));
    else if (selected.length < MAX_TAGS) onChange([...selected, u]);
  };

  return (
    <Modal open onClose={onClose} title="Gắn thẻ bạn bè">
      <div className="relative mb-3">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
        <input
          className="input pl-9"
          placeholder="Tìm bạn bè"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Tìm bạn bè"
        />
      </div>
      {friends.isLoading && <PageLoader />}
      {friends.isError && <ErrorState error={friends.error} onRetry={friends.refetch} />}
      {friends.isSuccess && list.length === 0 && (
        <p className="py-4 text-center text-sm text-muted">
          {friends.data.length ? 'Không tìm thấy bạn bè phù hợp' : 'Bạn chưa có bạn bè để gắn thẻ'}
        </p>
      )}
      <ul className="max-h-80 space-y-1 overflow-y-auto">
        {list.map((u) => (
          <li key={u.id}>
            <button
              type="button"
              className={clsx(
                'flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-paper',
                isOn(u) && 'bg-ink-50',
              )}
              aria-pressed={isOn(u)}
              disabled={!isOn(u) && selected.length >= MAX_TAGS}
              onClick={() => toggle(u)}
            >
              <Avatar user={u} size={36} />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{u.full_name}</span>
              {isOn(u) && <Check className="h-4 w-4 text-ink" aria-hidden="true" />}
            </button>
          </li>
        ))}
      </ul>
      <button className="btn-primary mt-4 w-full" onClick={onClose}>
        Xong{selected.length ? ` (${selected.length})` : ''}
      </button>
    </Modal>
  );
}
