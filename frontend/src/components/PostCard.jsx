import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  MessageCircle,
  Share2,
  MoreHorizontal,
  Globe2,
  Users,
  Lock,
  Pin,
  Flag,
  Pencil,
  Trash2,
  AlertTriangle,
  Link2,
} from 'lucide-react';
import clsx from 'clsx';
import { postApi } from '../api/endpoints';
import { errorMessage } from '../lib/errors';
import { PRIVACY_LABEL, compactNumber, timeAgo, truncateText } from '../lib/format';
import { REACTIONS, applyReaction, currentReaction } from '../lib/reactions';
import { toast } from '../store/toast';
import CommentThread from './CommentThread';
import { confirmDialog } from './ConfirmDialog';
import LikersDialog from './LikersDialog';
import Lightbox from './Lightbox';
import ReactionButton from './ReactionButton';
import ReportDialog from './ReportDialog';
import { Avatar, Modal, RetryImage, Spinner, UserLink } from './ui';

const PRIVACY_ICON = { PUBLIC: Globe2, FRIENDS: Users, PRIVATE: Lock };

function MediaTile({ m, single }) {
  if (m.status === 'PROCESSING') {
    return (
      <div className="flex h-full min-h-48 w-full flex-col items-center justify-center gap-2 text-sm text-muted">
        <Spinner />
        Đang xử lý {m.media_type === 'VIDEO' ? 'video' : 'ảnh'}...
      </div>
    );
  }
  if (m.status === 'FAILED') {
    return (
      <div className="flex h-full min-h-48 w-full items-center justify-center p-4 text-center text-sm text-muted">
        Không xử lý được tệp này
      </div>
    );
  }
  if (m.media_type === 'VIDEO') {
    return (
      <video
        src={m.file_url}
        controls
        preload="metadata"
        className={clsx('w-full bg-black object-contain', single ? 'max-h-[560px]' : 'h-full')}
      />
    );
  }
  return (
    <RetryImage
      src={m.file_url}
      className={clsx('w-full object-cover', single ? 'max-h-[560px]' : 'h-full')}
    />
  );
}

/**
 * Lưới ảnh/video của bài viết. 1 tệp: hiển thị nguyên; 2 tệp: 2 ô vuông;
 * 3 tệp: ô lớn bên trái + 2 ô nhỏ (BG_MEDIA_01: trước đây ô thứ 3 bị lệch/che);
 * từ 4 tệp: lưới 2x2, ô cuối hiện +N.
 */
function MediaGrid({ media, onOpen }) {
  if (!media?.length) return null;
  const shown = media.slice(0, 4);
  const count = shown.length;
  return (
    <div
      className={clsx(
        'grid gap-0.5 bg-line',
        count === 1 && 'grid-cols-1',
        count === 2 && 'aspect-[2/1] grid-cols-2',
        count >= 3 && 'aspect-square grid-cols-2 grid-rows-2',
      )}
    >
      {shown.map((m, i) => (
        <div
          key={m.id}
          className={clsx(
            'relative min-h-0 overflow-hidden bg-ink-50',
            count === 3 && i === 0 && 'row-span-2',
          )}
        >
          {m.media_type === 'IMAGE' && m.status !== 'PROCESSING' && m.status !== 'FAILED' ? (
            <button
              type="button"
              className="block h-full w-full cursor-zoom-in"
              onClick={() => onOpen(m.id)}
              aria-label={`Xem ảnh ${i + 1}`}
            >
              <MediaTile m={m} single={count === 1} />
            </button>
          ) : (
            <MediaTile m={m} single={count === 1} />
          )}
          {i === 3 && media.length > 4 && (
            <button
              type="button"
              onClick={() => onOpen(m.id)}
              className="absolute inset-0 flex items-center justify-center bg-ink-900/55 text-2xl font-bold text-white"
              aria-label={`Xem thêm ${media.length - 4} ảnh`}
            >
              +{media.length - 4}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** Nội dung bài viết; bài dài được rút gọn kèm nút "Xem thêm" / "Ẩn bớt". */
export function PostText({ text }) {
  const [expanded, setExpanded] = useState(false);
  const short = truncateText(text);
  return (
    <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">
      {expanded || !short.truncated ? text : short.text}
      {short.truncated && (
        <>
          {' '}
          <button className="font-semibold text-muted hover:underline" onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Ẩn bớt' : 'Xem thêm'}
          </button>
        </>
      )}
    </p>
  );
}

export async function copyPostLink(postId) {
  const url = `${window.location.origin}/posts/${postId}`;
  try {
    await navigator.clipboard.writeText(url);
    toast.success('Đã sao chép liên kết bài viết');
  } catch {
    toast.error('Không sao chép được, hãy mở bài viết và sao chép địa chỉ trên trình duyệt');
  }
}

function Menu({ post, onEdit, onReport, onDelete, onPin }) {
  const [open, setOpen] = useState(false);
  const item = 'flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-paper';
  return (
    <div className="relative">
      <button
        className="rounded-full p-1.5 hover:bg-paper"
        onClick={() => setOpen(!open)}
        aria-label="Tùy chọn bài viết"
      >
        <MoreHorizontal className="h-5 w-5 text-muted" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-1 w-52 overflow-hidden rounded-xl border border-line bg-white py-1 shadow-lg">
            {post.can_edit && (
              <>
                <button className={item} onClick={() => (setOpen(false), onEdit())}>
                  <Pencil className="h-4 w-4" /> Chỉnh sửa
                </button>
                {!post.group && (
                  <button className={item} onClick={() => (setOpen(false), onPin())}>
                    <Pin className="h-4 w-4" /> {post.is_pinned ? 'Bỏ ghim' : 'Ghim lên trang cá nhân'}
                  </button>
                )}
              </>
            )}
            <button className={item} onClick={() => (setOpen(false), copyPostLink(post.id))}>
              <Link2 className="h-4 w-4" /> Sao chép liên kết
            </button>
            {post.can_delete && (
              <button className={clsx(item, 'text-danger')} onClick={() => (setOpen(false), onDelete())}>
                <Trash2 className="h-4 w-4" /> Xóa bài viết
              </button>
            )}
            {!post.can_edit && (
              <button className={item} onClick={() => (setOpen(false), onReport())}>
                <Flag className="h-4 w-4" /> Báo cáo bài viết
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function PostCard({ post: initial, queryKeys = [['feed']], defaultShowComments = false }) {
  const qc = useQueryClient();
  const [post, setPost] = useState(initial);
  const [showComments, setShowComments] = useState(defaultShowComments);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(initial.content);
  const [draftPrivacy, setDraftPrivacy] = useState(initial.privacy);
  const [sharing, setSharing] = useState(false);
  const [shareText, setShareText] = useState('');
  const [report, setReport] = useState(null);
  const [viewer, setViewer] = useState(null);
  const [showLikers, setShowLikers] = useState(false);
  useEffect(() => setPost(initial), [initial]);

  // BG_MEDIA_01: ảnh bài viết được Celery nén nền. Khi còn tệp PROCESSING thì hỏi lại
  // trạng thái mỗi 2 giây (tối đa ~2 phút) và chỉ tải ảnh khi đã READY, tránh tải URL chưa tồn tại.
  const processing = post.media?.some((m) => m.status === 'PROCESSING');
  const mediaPoll = useQuery({
    queryKey: ['post-media', post.id],
    queryFn: () => postApi.detail(post.id),
    enabled: !!processing && !post._deleted,
    refetchInterval: (query) => (query.state.dataUpdateCount >= 60 ? false : 2000),
    gcTime: 0,
  });
  useEffect(() => {
    if (mediaPoll.data?.media) setPost((p) => ({ ...p, media: mediaPoll.data.media }));
  }, [mediaPoll.data]);
  const refresh = () => queryKeys.forEach((k) => qc.invalidateQueries({ queryKey: k }));
  const onError = (e) => toast.error(errorMessage(e));

  // Bày tỏ cảm xúc: cập nhật lạc quan, máy chủ trả về số đếm và top cảm xúc chính xác; lỗi thì trả lại như cũ.
  const react = useMutation({
    mutationFn: (reaction) => postApi.react(post.id, reaction),
    onMutate: (reaction) => {
      const previous = post;
      setPost((p) => applyReaction(p, reaction));
      return { previous };
    },
    onSuccess: (d) => setPost((p) => ({ ...p, ...d })),
    onError: (e, _reaction, ctx) => {
      if (ctx?.previous) setPost(ctx.previous);
      onError(e);
    },
  });
  const update = useMutation({
    mutationFn: () =>
      postApi.update(post.id, post.group ? { content: draft } : { content: draft, privacy: draftPrivacy }),
    onSuccess: (p) => {
      const privacyChanged = p.privacy !== post.privacy;
      setPost((old) => ({ ...old, ...p }));
      setEditing(false);
      toast.success('Đã cập nhật bài viết');
      // Đổi quyền riêng tư thì bảng tin / dòng thời gian của người khác có thể thay đổi.
      if (privacyChanged) refresh();
    },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => postApi.remove(post.id),
    onSuccess: () => {
      toast.success('Đã xóa bài viết');
      setPost((p) => ({ ...p, _deleted: true }));
      refresh();
    },
    onError,
  });
  const pin = useMutation({
    mutationFn: () => postApi.pin(post.id),
    onSuccess: (d) => {
      setPost((p) => ({ ...p, ...d }));
      refresh();
    },
    onError,
  });
  const share = useMutation({
    mutationFn: () => postApi.share(post.id, shareText),
    onSuccess: () => {
      toast.success('Đã chia sẻ lên trang cá nhân');
      setSharing(false);
      setShareText('');
      setPost((p) => ({ ...p, shares_count: p.shares_count + 1 }));
    },
    onError,
  });

  if (post._deleted) return null;
  const PrivacyIcon = PRIVACY_ICON[post.privacy] || Globe2;
  const byline = (
    <>
      <Link to={`/u/${post.author?.id}`}>
        <Avatar user={post.author} showOnline />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] leading-snug">
          <UserLink user={post.author} />
          {post.group && (
            <>
              <span className="text-muted"> trong </span>
              <Link to={`/groups/${post.group.id}`} className="font-semibold hover:underline">
                {post.group.name}
              </Link>
            </>
          )}
          {post.tagged?.length > 0 && (
            <>
              <span className="text-muted"> cùng với </span>
              <UserLink user={post.tagged[0]} />
              {post.tagged.length === 2 && (
                <>
                  <span className="text-muted"> và </span>
                  <UserLink user={post.tagged[1]} />
                </>
              )}
              {post.tagged.length > 2 && (
                <span
                  className="text-muted"
                  title={post.tagged
                    .slice(1)
                    .map((u) => u.full_name)
                    .join(', ')}
                >
                  {' '}
                  và {post.tagged.length - 1} người khác
                </span>
              )}
            </>
          )}
        </div>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
          <Link to={`/posts/${post.id}`} className="hover:underline">
            {timeAgo(post.created_at)}
          </Link>
          {post.is_edited && <span>(đã sửa)</span>}
          {!post.group && <PrivacyIcon className="h-3.5 w-3.5" aria-label={PRIVACY_LABEL[post.privacy]} />}
          {post.is_pinned && <Pin className="h-3.5 w-3.5 text-amber-600" aria-label="Đã ghim" />}
        </div>
      </div>
    </>
  );
  const statsAndActions = (
    <>
      <div className="flex items-center justify-between px-4 py-2 text-xs text-muted">
        <span>
          {post.likes_count > 0 && (
            <button className="flex items-center gap-1.5 hover:underline" onClick={() => setShowLikers(true)}>
              {post.top_reactions?.length > 0 && (
                <span className="flex -space-x-1 text-sm leading-none" aria-hidden="true">
                  {post.top_reactions.map((k) => (
                    <span key={k}>{REACTIONS[k]?.emoji}</span>
                  ))}
                </span>
              )}
              {compactNumber(post.likes_count)} lượt thích
            </button>
          )}
        </span>
        <span className="flex gap-3">
          {post.comments_count > 0 && (
            <button className="hover:underline" onClick={() => setShowComments(true)}>
              {compactNumber(post.comments_count)} bình luận
            </button>
          )}
          {post.shares_count > 0 && <span>{compactNumber(post.shares_count)} chia sẻ</span>}
        </span>
      </div>

      <div className="mx-4 grid grid-cols-3 border-t border-line py-1">
        <ReactionButton value={currentReaction(post)} onReact={(k) => react.mutate(k)} />
        <button
          className="btn rounded-lg font-medium text-muted hover:bg-paper"
          onClick={() => setShowComments(!showComments)}
        >
          <MessageCircle className="h-[18px] w-[18px]" /> Bình luận
        </button>
        <button
          className="btn rounded-lg font-medium text-muted hover:bg-paper disabled:opacity-40"
          onClick={() => setSharing(true)}
          disabled={post.privacy !== 'PUBLIC' || !!post.group}
          title={post.privacy !== 'PUBLIC' || post.group ? 'Chỉ chia sẻ được bài viết công khai' : undefined}
        >
          <Share2 className="h-[18px] w-[18px]" /> Chia sẻ
        </button>
      </div>
    </>
  );
  const onCommentCount = (d) => setPost((p) => ({ ...p, comments_count: p.comments_count + d }));
  // Chế độ xem ảnh kiểu Facebook: ảnh bên trái, bài viết + bình luận bên phải (màn hình rộng).
  const viewerAside = (
    <>
      <div className="flex items-start gap-3 border-b border-line px-4 py-4">{byline}</div>
      {post.content && (
        <div className="px-4 pt-3">
          <PostText key={post.content} text={post.content} />
        </div>
      )}
      {statsAndActions}
      <CommentThread postId={post.id} onCountChange={onCommentCount} />
    </>
  );

  return (
    <article className="card overflow-hidden">
      {post.is_flagged && (
        <div className="flex items-center gap-2 bg-amber-50 px-4 py-2 text-xs text-ink-900">
          <AlertTriangle className="h-4 w-4 text-amber-600" />
          Bài viết đang bị ẩn với người khác do chứa từ ngữ không phù hợp, chờ quản trị viên xem xét.
        </div>
      )}
      <header className="flex items-start gap-3 px-4 pt-4">
        {byline}
        <Menu
          post={post}
          onEdit={() => {
            setDraft(post.content);
            setDraftPrivacy(post.privacy);
            setEditing(true);
          }}
          onPin={() => pin.mutate()}
          onReport={() => setReport({ type: 'POST', id: post.id })}
          onDelete={async () => {
            const ok = await confirmDialog({
              title: 'Xóa bài viết?',
              message: 'Bài viết sẽ bị gỡ khỏi bảng tin và trang cá nhân.',
              confirmText: 'Xóa',
              danger: true,
            });
            if (ok) remove.mutate();
          }}
        />
      </header>

      <div className="px-4 py-3">
        {editing ? (
          <div className="space-y-2">
            <textarea
              className="input min-h-24"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label="Nội dung bài viết"
            />
            <div className="flex flex-wrap items-center justify-end gap-2">
              {!post.group && (
                <select
                  value={draftPrivacy}
                  onChange={(e) => setDraftPrivacy(e.target.value)}
                  className="mr-auto rounded-lg border border-line bg-white px-2 py-2 text-sm"
                  aria-label="Ai có thể xem"
                >
                  {Object.entries(PRIVACY_LABEL).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
              <button className="btn-ghost" onClick={() => setEditing(false)}>
                Hủy
              </button>
              <button className="btn-primary" onClick={() => update.mutate()} disabled={update.isPending}>
                Lưu thay đổi
              </button>
            </div>
          </div>
        ) : (
          post.content && <PostText key={post.content} text={post.content} />
        )}
      </div>

      <MediaGrid
        media={post.media}
        onOpen={(mediaId) => {
          const ready = post.media.filter((x) => x.status !== 'PROCESSING' && x.status !== 'FAILED');
          const items = ready.map((x) => ({ url: x.file_url, type: x.media_type }));
          setViewer({
            items,
            start: Math.max(
              0,
              ready.findIndex((x) => x.id === mediaId),
            ),
          });
        }}
      />
      {viewer && (
        <Lightbox
          items={viewer.items}
          startIndex={viewer.start}
          onClose={() => setViewer(null)}
          aside={viewerAside}
        />
      )}

      {statsAndActions}

      {showComments && <CommentThread postId={post.id} onCountChange={onCommentCount} />}

      <Modal open={sharing} onClose={() => setSharing(false)} title="Chia sẻ bài viết">
        <textarea
          className="input min-h-24"
          placeholder="Nói gì đó về bài viết này..."
          value={shareText}
          onChange={(e) => setShareText(e.target.value)}
        />
        <button className="btn-primary mt-3 w-full" onClick={() => share.mutate()} disabled={share.isPending}>
          Chia sẻ lên trang cá nhân
        </button>
      </Modal>
      {report && <ReportDialog target={report} onClose={() => setReport(null)} />}
      {showLikers && <LikersDialog postId={post.id} onClose={() => setShowLikers(false)} />}
    </article>
  );
}
