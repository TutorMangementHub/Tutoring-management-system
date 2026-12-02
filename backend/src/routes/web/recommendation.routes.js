const { Router } = require('express');
const authenticateWeb = require('../../middleware/authenticate-web');
const { authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('../../controllers/web/recommendation.controller');
const {
    scheduleSessionParamsSchema,
    scheduleSessionBodySchema,
} = require('../../schemas/session.schema');

const router = Router();

router.get(
    '/recommendations',
    authenticateWeb,
    authorize('TEACHER'),
    controller.indexPage,
);

router.post(
    '/recommendations/:gradeId/:day/:startMin/schedule',
    authenticateWeb,
    authorize('TEACHER'),
    validate(scheduleSessionParamsSchema, 'params'),
    validate(scheduleSessionBodySchema, 'body'),
    controller.scheduleSession,
);

module.exports = router;
