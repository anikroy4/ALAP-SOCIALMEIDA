import { Router } from 'express';
import {
  acceptFriendRequest,
  cancelFriendRequest,
  changePassword,
  declineFriendRequest,
  discoverPeople,
  getBirthdays,
  getFriendsOverview,
  getProfile,
  searchUsers,
  sendFriendRequest,
  toggleFollow,
  unfriendUser,
  updateProfile,
  updateProfileMedia,
  updateSettings,
} from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = Router();

router.use(protect);

router.get('/friends/overview', getFriendsOverview);
router.get('/birthdays', getBirthdays);
router.get('/search', searchUsers);
router.get('/discover', discoverPeople);
router.put('/profile', updateProfile);
router.post('/profile/media/:type', uploadMedia.single('file'), updateProfileMedia);
router.put('/settings', updateSettings);
router.put('/password', changePassword);

router.get('/:idOrUsername', getProfile);
router.post('/:id/friend-request', sendFriendRequest);
router.post('/:id/friend-accept', acceptFriendRequest);
router.post('/:id/friend-decline', declineFriendRequest);
router.delete('/:id/friend-cancel', cancelFriendRequest);
router.delete('/:id/unfriend', unfriendUser);
router.post('/:id/follow', toggleFollow);

export default router;
