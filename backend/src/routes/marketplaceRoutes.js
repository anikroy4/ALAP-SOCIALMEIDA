import { Router } from 'express';
import {
  createListing,
  deleteListing,
  getListings,
  updateListingStatus,
} from '../controllers/marketplaceController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/', getListings);
router.post('/', uploadMedia.array('images', 4), createListing);
router.patch('/:id/status', updateListingStatus);
router.delete('/:id', deleteListing);

export default router;
