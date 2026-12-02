const { Router } = require('express');
const authenticateWeb = require('../../middleware/authenticate-web');
const { authorize } = require('../../middleware/auth');
const controller = require('../../controllers/web/recommendation.controller');

const router = Router();

router.get(
    '/recommendations',
    authenticateWeb,
    authorize('TEACHER'),
    controller.indexPage,
);

module.exports = router;
