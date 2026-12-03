const assert = require('node:assert/strict');
const test = require('node:test');

const {
    monthQuerySchema,
    sessionParamsSchema,
    editSessionBodySchema,
} = require('../src/schemas/session.schema');
const sessionRepository = require('../src/repositories/session.repository');
const userRepository = require('../src/repositories/user.repository');
const { cookieName } = require('../src/config/env');
const { createServer } = require('../src');
const { signAccessToken } = require('../src/utils/jwt');

const teacherToken = signAccessToken({ _id: '65f000000000000000000010', role: 'TEACHER', email: 'teacher@example.com' });
const studentToken = signAccessToken({ _id: '65f000000000000000000011', role: 'STUDENT', email: 'student@example.com' });

async function getPage(path, token) {
    const server = createServer().listen(0, '127.0.0.1');
    try {
        await new Promise((resolve) => server.once('listening', resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
            redirect: 'manual',
            headers: token ? { Cookie: `${cookieName}=${token}` } : {},
        });
        return { response, html: await response.text() };
    } finally {
        server.close();
    }
}

async function postForm(path, token, values) {
    const server = createServer().listen(0, '127.0.0.1');
    try {
        await new Promise((resolve) => server.once('listening', resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
            method: 'POST',
            redirect: 'manual',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                ...(token ? { Cookie: `${cookieName}=${token}` } : {}),
            },
            body: new URLSearchParams(values),
        });
        await response.text();
        return response;
    } finally {
        server.close();
    }
}

function stubTeacherPage(t, sessions = []) {
    t.mock.method(userRepository, 'findById', async () => ({ fullName: 'Teacher', email: 'teacher@example.com' }));
    return t.mock.method(sessionRepository, 'findAll', async () => sessions);
}

test('monthQuerySchema accepts YYYY-MM and rejects other formats', () => {
    assert.equal(monthQuerySchema.safeParse({}).success, true);
    assert.equal(monthQuerySchema.safeParse({ month: '2026-12' }).success, true);
    assert.equal(monthQuerySchema.safeParse({ month: '2026-13' }).success, false);
    assert.equal(monthQuerySchema.safeParse({ month: '2026-1' }).success, false);
});

test('session schemas accept a valid session id and form', () => {
    assert.equal(sessionParamsSchema.safeParse({ sessionId: '65f000000000000000000012' }).success, true);
    assert.equal(editSessionBodySchema.safeParse({
        title: 'Math revision',
        sessionDate: '2026-12-10',
        startTime: '10:00',
        endTime: '12:00',
    }).success, true);
});

test('edit session schemas reject invalid ids and time formats', () => {
    assert.equal(sessionParamsSchema.safeParse({ sessionId: 'bad-id' }).success, false);
    assert.equal(editSessionBodySchema.safeParse({
        title: 'Math revision',
        sessionDate: '2026-12-10',
        startTime: '10 AM',
        endTime: '12:00',
    }).success, false);
});

test('GET /calendar redirects anonymous visitors to login', async () => {
    const { response } = await getPage('/calendar');

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/login');
});

test('GET /calendar forbids students', async () => {
    const { response } = await getPage('/calendar', studentToken);
    assert.equal(response.status, 403);
});

test('GET /calendar rejects a malformed month', async (t) => {
    stubTeacherPage(t);

    const { response } = await getPage('/calendar?month=december', teacherToken);
    assert.equal(response.status, 400);
});

test('POST /calendar/sessions/:sessionId/edit redirects anonymous users to login', async () => {
    const response = await postForm('/calendar/sessions/65f000000000000000000012/edit', null, {
        title: 'Math revision',
        sessionDate: '2026-12-10',
        startTime: '10:00',
        endTime: '12:00',
    });

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/login');
});

test('POST /calendar/sessions/:sessionId/edit forbids students', async () => {
    const response = await postForm('/calendar/sessions/65f000000000000000000012/edit', studentToken, {
        title: 'Math revision',
        sessionDate: '2026-12-10',
        startTime: '10:00',
        endTime: '12:00',
    });

    assert.equal(response.status, 403);
});

test('a teacher can edit a scheduled session and return to the same month', async (t) => {
    const updateById = t.mock.method(sessionRepository, 'updateById', async (_id, data) => data);
    const response = await postForm(
        '/calendar/sessions/65f000000000000000000012/edit?month=2026-12',
        teacherToken,
        {
            title: 'Updated math session',
            sessionDate: '2026-12-11',
            startTime: '11:30',
            endTime: '12:30',
        },
    );

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/calendar?month=2026-12');
    assert.equal(updateById.mock.calls.length, 1);
    assert.equal(updateById.mock.calls[0].arguments[0], '65f000000000000000000012');
    assert.deepEqual(updateById.mock.calls[0].arguments[1], {
        title: 'Updated math session',
        sessionDate: new Date('2026-12-11T00:00:00.000Z'),
        startMin: 690,
        endMin: 750,
    });
});

test('a teacher cannot save a session when the end time is not after the start time', async (t) => {
    const updateById = t.mock.method(sessionRepository, 'updateById', async () => ({}));
    const response = await postForm(
        '/calendar/sessions/65f000000000000000000012/edit',
        teacherToken,
        {
            title: 'Math revision',
            sessionDate: '2026-12-10',
            startTime: '12:00',
            endTime: '11:00',
        },
    );

    assert.equal(response.status, 400);
    assert.equal(updateById.mock.calls.length, 0);
});

test('POST /calendar/sessions/:sessionId/delete redirects anonymous users to login', async () => {
    const response = await postForm('/calendar/sessions/65f000000000000000000012/delete', null, {});

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/login');
});

test('POST /calendar/sessions/:sessionId/delete forbids students', async () => {
    const response = await postForm('/calendar/sessions/65f000000000000000000012/delete', studentToken, {});

    assert.equal(response.status, 403);
});

test('a teacher can delete a scheduled session and return to the same month', async (t) => {
    const deleteById = t.mock.method(sessionRepository, 'deleteById', async () => ({
        _id: '65f000000000000000000012',
    }));

    const response = await postForm(
        '/calendar/sessions/65f000000000000000000012/delete?month=2026-12',
        teacherToken,
        {},
    );

    assert.equal(response.status, 302);
    assert.equal(response.headers.get('location'), '/calendar?month=2026-12');
    assert.equal(deleteById.mock.calls.length, 1);
    assert.equal(deleteById.mock.calls[0].arguments[0], '65f000000000000000000012');
});

test('a teacher cannot delete a session with a malformed id', async (t) => {
    const deleteById = t.mock.method(sessionRepository, 'deleteById', async () => ({}));

    const response = await postForm('/calendar/sessions/not-an-id/delete', teacherToken, {});

    assert.equal(response.status, 400);
    assert.equal(deleteById.mock.calls.length, 0);
});

test('deleting a session that does not exist returns 404', async (t) => {
    t.mock.method(sessionRepository, 'deleteById', async () => null);

    const response = await postForm(
        '/calendar/sessions/65f000000000000000000099/delete',
        teacherToken,
        {},
    );

    assert.equal(response.status, 404);
});

test('GET /calendar shows a session on its day with month navigation', async (t) => {
    const findAll = stubTeacherPage(t, [
        {
            _id: 's1',
            title: 'Math revision',
            sessionDate: new Date('2026-12-10T00:00:00.000Z'),
            startMin: 600,
            endMin: 720,
            groupIds: [{ _id: 'g1', name: 'Group A' }, { _id: 'g2', name: 'Group B' }],
        },
    ]);

    const { response, html } = await getPage('/calendar?month=2026-12', teacherToken);

    assert.equal(response.status, 200);
    assert.deepEqual(findAll.mock.calls[0].arguments[0], {
        from: new Date('2026-12-01T00:00:00.000Z'),
        to: new Date('2026-12-31T00:00:00.000Z'),
    });
    assert.match(html, /December 2026/);
    assert.match(html, /month=2026-11/);
    assert.match(html, /month=2027-01/);
    assert.match(html, /10:00–12:00/);
    assert.match(html, /Math revision/);
    assert.match(html, /name="title" value="Math revision"/);
    assert.match(html, /name="sessionDate" value="2026-12-10"/);
    assert.match(html, /name="startTime" value="10:00"/);
    assert.match(html, /name="endTime" value="12:00"/);
    assert.match(html, /calendar\/sessions\/s1\/edit\?month=2026-12/);
    assert.match(html, /calendar\/sessions\/s1\/delete\?month=2026-12/);
    assert.match(html, /Group A, Group B/);
    assert.doesNotMatch(html, /Sunday/);
});

test('the month grid is Monday to Saturday and pads with the neighbouring months', async (t) => {
    stubTeacherPage(t);

    const { html } = await getPage('/calendar?month=2026-11', teacherToken);

    const cells = html.match(/class="month-cell/g) || [];
    const outside = html.match(/class="month-cell is-outside/g) || [];
    assert.equal(cells.length, 30);
    assert.equal(outside.length, 5);
});
