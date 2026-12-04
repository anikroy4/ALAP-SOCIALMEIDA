import { Router } from 'express';
import {
  addComment,
  addReply,
  createPost,
  deleteComment,
  deletePost,
  getFeed,
  getHashtagPosts,
  getPostById,
  getTrending,
  getUserPosts,
  hidePost,
  reactToPost,
  toggleCommentLike,
  togglePinPost,
  toggleSavePost,
  unhidePost,
  updatePost,
  votePoll,
} from '../controllers/postController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/', getFeed);
router.get('/trending', getTrending);
router.get('/hashtag/:tag', getHashtagPosts);
router.get('/user/:userId', getUserPosts);
router.get('/:id', getPostById);
router.post('/', uploadMedia.array('media', 6), createPost);
router.put('/:id', updatePost);
router.delete('/:id', deletePost);

router.post('/:id/react', reactToPost);
router.post('/:id/comments', addComment);
router.delete('/:id/comments/:commentId', deleteComment);
router.post('/:id/comments/:commentId/like', toggleCommentLike);
router.post('/:id/comments/:commentId/replies', addReply);
router.post('/:id/poll/vote', votePoll);
router.post('/:id/save', toggleSavePost);
router.post('/:id/pin', togglePinPost);
router.post('/:id/hide', hidePost);
router.delete('/:id/hide', unhidePost);

export default router;
