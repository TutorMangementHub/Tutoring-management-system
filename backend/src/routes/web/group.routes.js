const { Router } = require('express');
const authenticateWeb = require('../../middleware/authenticate-web');
const { authorize } = require('../../middleware/auth');
const validate = require('../../middleware/validate');
const controller = require('../../controllers/web/group.controller');
const { createGroupSchema, updateGroupSchema, groupParamsSchema } = require('../../schemas/group.schema');

const router = Router();

router.get('/groups', authenticateWeb, authorize('TEACHER'), controller.indexPage);
router.get('/groups/new', authenticateWeb, authorize('TEACHER'), controller.createPage);
router.post(
    '/groups',
    authenticateWeb,
    authorize('TEACHER'),
    validate(createGroupSchema),
    controller.create,
);

router.get(
    '/groups/:id/edit',
    authenticateWeb,
    authorize('TEACHER'),
    validate(groupParamsSchema, 'params'),
    controller.editPage,
);
router.post(
    '/groups/:id/edit',
    authenticateWeb,
    authorize('TEACHER'),
    validate(groupParamsSchema, 'params'),
    validate(updateGroupSchema),
    controller.update,
);

router.get('/groups/:id/students', authenticateWeb, authorize('TEACHER'), controller.studentsPage);
router.post(
    '/groups/:id/students/:studentId/remove',
    authenticateWeb,
    authorize('TEACHER'),
    controller.removeStudent,
);
router.post('/groups/:id/delete', authenticateWeb, authorize('TEACHER'), controller.deleteGroup);

module.exports = router;
