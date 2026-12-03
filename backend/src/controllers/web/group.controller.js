const groupService = require('../../services/group.service');
const authService = require('../../services/auth.service');
const gradeService = require('../../services/grade.service');

async function teacherDetails(user) {
    return authService.getTeacherSummary(user.id);
}

async function studentsPage(request, response) {
    try {
        const { group, students } = await groupService.listStudents(request.params.id);
        response.render('groups/students', {
            title: `${group.name} · Students`,
            group,
            students,
            teacher: await teacherDetails(request.user),
            error: request.query.error || null,
        });
    } catch {
        response.redirect('/groups');
    }
}

async function removeStudent(request, response) {
    const { id, studentId } = request.params;
    try {
        await groupService.removeStudent(id, studentId);
        response.redirect(`/groups/${id}/students`);
    } catch (error) {
        response.redirect(
            `/groups/${id}/students?error=${encodeURIComponent(error.message || 'The student could not be removed.')}`,
        );
    }
}

async function deleteGroup(request, response) {
    try {
        await groupService.deleteGroup(request.params.id);
        response.redirect('/groups?deleted=1');
    } catch (error) {
        response.redirect(
            `/groups?error=${encodeURIComponent(error.message || 'The group could not be deleted.')}`,
        );
    }
}

async function indexPage(request, response) {
    const [groupPage, teacher] = await Promise.all([
        groupService.listGroupPage(request.query),
        teacherDetails(request.user),
    ]);
    response.render('groups/index', {
        title: 'Groups',
        groups: groupPage.groups,
        grades: groupPage.grades,
        page: groupPage.page,
        pageSize: groupPage.pageSize,
        total: groupPage.total,
        search: groupPage.search,
        gradeId: groupPage.gradeId,
        teacher,
        error: request.query.error || null,
        deleted: request.query.deleted === '1',
        updated: request.query.updated === '1',
    });
}

async function renderCreatePage(response, {
    grades,
    values = {},
    error = null,
    created = false,
    user,
    status = 200,
} = {}) {
    response.status(status).render('groups/create', {
        title: 'Create a group',
        grades: grades || await gradeService.listGrades(),
        values: {
            name: values.name || '',
            number: values.number || '',
            gradeId: values.gradeId || '',
        },
        error,
        created,
        user,
        teacher: await teacherDetails(user),
    });
}

async function createPage(request, response) {
    await renderCreatePage(response, {
        created: request.query.created === '1',
        user: request.user,
    });
}

async function create(request, response) {
    const body = request.validated.body;

    try {
        await groupService.createGroup(body);
        response.redirect('/groups/new?created=1');
    } catch (error) {
        await renderCreatePage(response, {
            values: body,
            error: error.message || 'The group could not be created.',
            user: request.user,
            status: error.status || 400,
        });
    }
}

async function renderEditPage(response, group, {
    values = {},
    error = null,
    user,
    status = 200,
} = {}) {
    response.status(status).render('groups/edit', {
        title: `Edit ${group.name}`,
        group,
        grades: await gradeService.listGrades(),
        values: {
            name: values.name !== undefined ? values.name : group.name,
            gradeId: values.gradeId !== undefined
                ? values.gradeId
                : String(group.gradeId?._id || group.gradeId),
            number: values.number !== undefined ? values.number : group.number,
        },
        error,
        user,
        teacher: await teacherDetails(user),
    });
}

async function editPage(request, response) {
    try {
        const group = await groupService.getGroup(request.params.id);
        await renderEditPage(response, group, { user: request.user });
    } catch {
        response.redirect('/groups');
    }
}

async function update(request, response) {
    const body = request.validated.body;

    try {
        await groupService.updateGroup(request.params.id, body);
        response.redirect('/groups?updated=1');
    } catch (error) {
        try {
            const group = await groupService.getGroup(request.params.id);
            await renderEditPage(response, group, {
                values: body,
                error: error.message || 'The group could not be updated.',
                user: request.user,
                status: error.status || 400,
            });
        } catch {
            response.redirect(
                `/groups?error=${encodeURIComponent(error.message || 'The group could not be updated.')}`,
            );
        }
    }
}

module.exports = {
    indexPage,
    createPage,
    create,
    editPage,
    update,
    studentsPage,
    removeStudent,
    deleteGroup,
};
