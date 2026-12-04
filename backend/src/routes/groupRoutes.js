import { Router } from 'express';
import {
  createGroup,
  deleteGroup,
  getGroupCategories,
  getGroupDetail,
  getGroups,
  toggleGroupMembership,
} from '../controllers/groupController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/', getGroups);
router.get('/categories', getGroupCategories);
router.post('/', uploadMedia.single('cover'), createGroup);
router.get('/:idOrSlug', getGroupDetail);
router.post('/:id/membership', toggleGroupMembership);
router.delete('/:id', deleteGroup);

export default router;
