const router = require('express').Router();
const { protect } = require('../middleware/auth');
const auth = require('../controllers/authController');

router.post('/register', auth.register);
router.post('/login', auth.login);
router.get('/me', protect, auth.me);
router.patch('/profile', protect, auth.updateProfile);

module.exports = router;
