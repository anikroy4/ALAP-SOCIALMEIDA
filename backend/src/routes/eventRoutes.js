import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  rsvpEvent,
} from '../controllers/eventController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/', getEvents);
router.post('/', uploadMedia.single('cover'), createEvent);
router.get('/:id', getEventById);
router.post('/:id/rsvp', rsvpEvent);
router.delete('/:id', deleteEvent);

export default router;
