const router = require('express').Router();
const { protect, allow } = require('../middleware/auth');
const upload = require('../controllers/uploadController');

router.post('/', protect, allow('student', 'teacher', 'admin'), upload.create);

module.exports = router;
