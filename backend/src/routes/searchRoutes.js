import { Router } from 'express';
import { globalSearch, quickSearch } from '../controllers/searchController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/', protect, globalSearch);
router.get('/quick', protect, quickSearch);

export default router;
