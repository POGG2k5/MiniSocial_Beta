import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { postApi } from '../api/endpoints';
import { errorMessage } from '../lib/errors';
import { timeAgo } from '../lib/format';
import { useAuth } from '../store/auth';
import { toast } from '../store/toast';
import { confirmDialog } from './ConfirmDialog';
import { Avatar, Spinner, UserLink } from './ui';

/** onCancel (tuỳ chọn): hiện nút Hủy và cho phép bấm Esc để đóng ô trả lời / sửa (UPDATE_COMMENT_01). */
function CommentForm({
  onSubmit,
  onCancel,
  initial = '',
  placeholder = 'Viết bình luận...',
  autoFocus,
  busy,
}) {
  const [text, setText] = useState(initial);
  const user = useAuth((s) => s.user);
  return (
    <form
      className="flex items-start gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        onSubmit(text, () => setText(''));
      }}
    >
      <Avatar user={user} size={32} />
      <input
        className="input rounded-full py-2"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
        placeholder={placeholder}
        autoFocus={autoFocus}
        maxLength={2000}
        aria-label={placeholder}
      />
      <button className="btn-primary rounded-full px-3 py-2" disabled={busy || !text.trim()}>
        Gửi
      </button>
      {onCancel && (
        <button type="button" className="btn-ghost rounded-full px-3 py-2" onClick={onCancel}>
          Hủy
        </button>
      )}
    </form>
  );
}

/** Số bình luận trong nhánh (gồm chính nó và mọi trả lời bên dưới). */
export function countTree(node) {
  return 1 + (node.replies || []).reduce((sum, r) => sum + countTree(r), 0);
}

function CommentNode({ node, postId, depth, onCountChange }) {
  const qc = useQueryClient();
  const [replying, setReplying] = useState(false);
  const [editing, setEditing] = useState(false);
  const [like, setLike] = useState({ is_liked: !!node.is_liked, likes_count: node.likes_count || 0 });
  useEffect(
    () => setLike({ is_liked: !!node.is_liked, likes_count: node.likes_count || 0 }),
    [node.is_liked, node.likes_count],
  );
  const toggleLike = useMutation({
    mutationFn: () => postApi.likeComment(node.id),
    onMutate: () => {
      const previous = like;
      setLike((l) => ({
        is_liked: !l.is_liked,
        likes_count: Math.max(0, l.likes_count + (l.is_liked ? -1 : 1)),
      }));
      return { previous };
    },
    onSuccess: (d) => setLike(d),
    onError: (e, _v, ctx) => {
      if (ctx?.previous) setLike(ctx.previous);
      toast.error(errorMessage(e));
    },
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ['comments', postId] });
  const reply = useMutation({
    mutationFn: ({ text }) => postApi.comment(postId, text, node.id),
    onSuccess: () => {
      refresh();
      onCountChange?.(1);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const edit = useMutation({
    mutationFn: (text) => postApi.editComment(node.id, text),
    onSuccess: () => {
      setEditing(false);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: () => postApi.deleteComment(node.id),
    onSuccess: () => {
      refresh();
      // Máy chủ xóa cả các trả lời bên dưới nên trừ đúng số bình luận của cả nhánh.
      onCountChange?.(-countTree(node));
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <div className="flex gap-2">
      <Avatar user={node.user} size={32} />
      <div className="min-w-0 flex-1">
        {editing ? (
          <CommentForm
            initial={node.content}
            onSubmit={(t) => edit.mutate(t)}
            onCancel={() => setEditing(false)}
            busy={edit.isPending}
            autoFocus
          />
        ) : (
          <div className="relative inline-block max-w-full rounded-2xl bg-paper px-3 py-2">
            <UserLink user={node.user} className="text-sm" />
            <p className="whitespace-pre-wrap break-words text-sm">{node.content}</p>
            {like.likes_count > 0 && (
              <span
                className="absolute -bottom-2 -right-2 flex items-center gap-0.5 rounded-full bg-white px-1.5 text-xs text-muted shadow"
                aria-label={`${like.likes_count} lượt thích`}
              >
                <span aria-hidden="true">👍</span>
                {like.likes_count}
              </span>
            )}
          </div>
        )}
        <div className="mt-1 flex gap-3 px-2 text-xs text-muted">
          <span>{timeAgo(node.created_at)}</span>
          <button
            className={clsx('font-semibold hover:underline', like.is_liked && 'text-ink')}
            aria-pressed={like.is_liked}
            onClick={() => toggleLike.mutate()}
            disabled={toggleLike.isPending}
          >
            Thích
          </button>
          {node.is_edited && <span>Đã sửa</span>}
          {depth < 3 && (
            <button className="font-semibold hover:underline" onClick={() => setReplying(!replying)}>
              {replying ? 'Hủy trả lời' : 'Trả lời'}
            </button>
          )}
          {node.can_edit && (
            <button className="font-semibold hover:underline" onClick={() => setEditing(!editing)}>
              {editing ? 'Hủy sửa' : 'Sửa'}
            </button>
          )}
          {node.can_delete && (
            <button
              className="font-semibold hover:underline"
              onClick={async () => {
                const ok = await confirmDialog({
                  title: 'Xóa bình luận?',
                  message: 'Bình luận này và các trả lời bên dưới sẽ bị xóa.',
                  confirmText: 'Xóa',
                  danger: true,
                });
                if (ok) remove.mutate();
              }}
            >
              Xóa
            </button>
          )}
        </div>
        {replying && (
          <div className="mt-2">
            <CommentForm
              placeholder={`Trả lời ${node.user?.full_name || ''}...`}
              autoFocus
              onCancel={() => setReplying(false)}
              busy={reply.isPending}
              onSubmit={(text, reset) =>
                reply.mutate(
                  { text },
                  {
                    onSuccess: () => {
                      reset();
                      setReplying(false);
                    },
                  },
                )
              }
            />
          </div>
        )}
        {node.replies?.length > 0 && (
          <div className="mt-2 space-y-3 border-l-2 border-line pl-3">
            {node.replies.map((r) => (
              <CommentNode
                key={r.id}
                node={r}
                postId={postId}
                depth={depth + 1}
                onCountChange={onCountChange}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** UC-15: cây bình luận đa cấp (parent_id). */
export default function CommentThread({ postId, onCountChange }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['comments', postId], queryFn: () => postApi.comments(postId) });
  const add = useMutation({
    mutationFn: (text) => postApi.comment(postId, text),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['comments', postId] });
      onCountChange?.(1);
    },
    onError: (e) => toast.error(errorMessage(e)),
  });
  return (
    <div className="space-y-3 border-t border-line px-4 py-3">
      {q.isLoading ? (
        <Spinner />
      ) : (
        (q.data || []).map((c) => (
          <CommentNode key={c.id} node={c} postId={postId} depth={1} onCountChange={onCountChange} />
        ))
      )}
      <CommentForm busy={add.isPending} onSubmit={(text, reset) => add.mutate(text, { onSuccess: reset })} />
    </div>
  );
}
