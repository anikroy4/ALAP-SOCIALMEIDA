import { useEffect, useRef } from 'react';
import { onLive } from '../utils/liveBus';

/**
 * Keeps a locally managed post list (profile, circle, hashtag pages) in sync
 * with live post:new / post:updated / post:deleted Socket.IO events.
 */
export default function useLivePostList(setPosts, { acceptNew } = {}) {
  const acceptRef = useRef(acceptNew);
  acceptRef.current = acceptNew;

  useEffect(() => {
    const offUpdated = onLive('post:updated', (post) =>
      setPosts((prev) => prev.map((p) => (p._id === post._id ? post : p)))
    );
    const offDeleted = onLive('post:deleted', ({ postId }) =>
      setPosts((prev) => prev.filter((p) => p._id !== postId))
    );
    const offNew = onLive('post:new', (post) => {
      if (!acceptRef.current?.(post)) return;
      setPosts((prev) => (prev.some((p) => p._id === post._id) ? prev : [post, ...prev]));
    });

    return () => {
      offUpdated();
      offDeleted();
      offNew();
    };
  }, [setPosts]);
}
