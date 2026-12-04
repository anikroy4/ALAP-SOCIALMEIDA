import { Router } from 'express';
import {
  createStory,
  deleteStory,
  getStories,
  reactStory,
  viewStory,
} from '../controllers/storyController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/', getStories);
router.post('/', uploadMedia.single('media'), createStory);
router.post('/:id/view', viewStory);
router.post('/:id/react', reactStory);
router.delete('/:id', deleteStory);

export default router;
