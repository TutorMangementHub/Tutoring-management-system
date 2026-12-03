const { Router } = require('express');
const authenticateWeb = require('../../middleware/authenticate-web');
const { authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('../../controllers/web/calendar.controller');
const {
    monthQuerySchema,
    editSessionParamsSchema,
    editSessionBodySchema,
} = require('../../schemas/session.schema');

const router = Router();

router.get(
    '/calendar',
    authenticateWeb,
    authorize('TEACHER'),
    validate(monthQuerySchema, 'query'),
    controller.indexPage,
);

router.post(
    '/calendar/sessions/:sessionId/edit',
    authenticateWeb,
    authorize('TEACHER'),
    validate(monthQuerySchema, 'query'),
    validate(editSessionParamsSchema, 'params'),
    validate(editSessionBodySchema),
    controller.editSession,
);

module.exports = router;
