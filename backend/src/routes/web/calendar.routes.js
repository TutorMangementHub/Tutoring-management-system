const { Router } = require('express');
const authenticateWeb = require('../../middleware/authenticate-web');
const { authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('../../controllers/web/calendar.controller');
const {
    monthQuerySchema,
    sessionParamsSchema,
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
    validate(sessionParamsSchema, 'params'),
    validate(editSessionBodySchema),
    controller.editSession,
);

router.post(
    '/calendar/sessions/:sessionId/delete',
    authenticateWeb,
    authorize('TEACHER'),
    validate(monthQuerySchema, 'query'),
    validate(sessionParamsSchema, 'params'),
    controller.deleteSession,
);

module.exports = router;
