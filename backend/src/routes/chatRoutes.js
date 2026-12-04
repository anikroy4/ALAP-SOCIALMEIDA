import { Router } from 'express';
import {
  getConversations,
  getMessages,
  getOrCreateConversation,
  reactToMessage,
  sendMessage,
  unsendMessage,
} from '../controllers/chatController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/conversations', getConversations);
router.post('/conversations', getOrCreateConversation);
router.get('/conversations/:conversationId/messages', getMessages);
router.post(
  '/conversations/:conversationId/messages',
  uploadMedia.single('media'),
  sendMessage
);
router.post('/messages/:messageId/react', reactToMessage);
router.delete('/messages/:messageId', unsendMessage);

export default router;
