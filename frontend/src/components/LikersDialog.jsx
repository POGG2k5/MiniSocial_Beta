import { useQuery } from '@tanstack/react-query';
import { postApi } from '../api/endpoints';
import { REACTIONS } from '../lib/reactions';
import { Avatar, ErrorState, Modal, PageLoader, UserLink } from './ui';

/** Danh sách người đã bày tỏ cảm xúc với bài viết (GET /posts/:id/like/), mở khi bấm vào "N lượt thích". */
export default function LikersDialog({ postId, onClose }) {
  const q = useQuery({ queryKey: ['likers', postId], queryFn: () => postApi.likers(postId) });
  return (
    <Modal open onClose={onClose} title="Cảm xúc về bài viết">
      {q.isLoading && <PageLoader />}
      {q.isError && <ErrorState error={q.error} onRetry={q.refetch} />}
      {q.isSuccess && q.data.length === 0 && (
        <p className="text-sm text-muted">Chưa có ai thích bài viết này.</p>
      )}
      <ul className="-my-2 divide-y divide-line">
        {(q.data || []).map((u) => (
          <li key={u.id} className="flex items-center gap-3 py-2.5">
            <span className="relative">
              <Avatar user={u} size={40} showOnline />
              {REACTIONS[u.reaction] && (
                <span
                  className="absolute -bottom-1 -right-1 text-base leading-none"
                  title={REACTIONS[u.reaction].label}
                  aria-label={REACTIONS[u.reaction].label}
                >
                  {REACTIONS[u.reaction].emoji}
                </span>
              )}
            </span>
            <UserLink user={u} className="min-w-0 flex-1 truncate text-sm" />
          </li>
        ))}
      </ul>
    </Modal>
  );
}
