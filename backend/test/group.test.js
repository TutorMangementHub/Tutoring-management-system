const assert = require('node:assert/strict');
const test = require('node:test');

const { createGroupSchema, updateGroupSchema } = require('../src/schemas/group.schema');
const { cookieName } = require('../src/config/env');
const { createServer } = require('../src');
const { signAccessToken } = require('../src/utils/jwt');

const gradeId = '65f000000000000000000000';

test('createGroupSchema accepts a valid group payload and applies defaults', () => {
    const result = createGroupSchema.parse({
        gradeId,
        number: 2,
        name: '  Group 2  ',
    });

    assert.deepEqual(result, {
        gradeId,
        number: 2,
        name: 'Group 2',
        isActive: true,
    });
});

test('createGroupSchema rejects invalid group data', () => {
    assert.throws(
        () => createGroupSchema.parse({ gradeId: 'not-an-id', number: 0, name: ' ' }),
        /valid MongoDB ObjectId/,
    );
});

test('updateGroupSchema accepts a name or grade change', () => {
    const nameOnly = updateGroupSchema.parse({ name: '  Blue group  ' });
    const gradeOnly = updateGroupSchema.parse({ gradeId });

    assert.deepEqual(nameOnly, { name: 'Blue group' });
    assert.deepEqual(gradeOnly, { gradeId });
});

test('updateGroupSchema rejects invalid values and empty updates', () => {
    assert.equal(updateGroupSchema.safeParse({ name: ' ' }).success, false);
    assert.throws(() => updateGroupSchema.parse({ gradeId: 'not-an-id' }), /valid MongoDB ObjectId/);
    assert.throws(() => updateGroupSchema.parse({}), /Provide a name, grade, or number/);
});

async function requestGroup(payload, token) {
    const server = createServer().listen(0, '127.0.0.1');
    try {
        await new Promise((resolve) => server.once('listening', resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/api/groups`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                ...(token ? { Authorization: `Bearer ${token}` } : {}),
            },
            body: JSON.stringify(payload),
        });
        await response.arrayBuffer();
        return response;
    } finally {
        server.close();
    }
}

test('creating a group requires authentication', async () => {
    const response = await requestGroup({ gradeId, number: 1, name: 'Group 1' });
    assert.equal(response.status, 401);
});

test('only teachers can create groups', async () => {
    const token = signAccessToken({ _id: '65f000000000000000000001', role: 'STUDENT', email: 'student@example.com' });
    const response = await requestGroup({ gradeId, number: 1, name: 'Group 1' }, token);
    assert.equal(response.status, 403);
});

async function requestPath(path, { method = 'GET', token } = {}) {
    const server = createServer().listen(0, '127.0.0.1');
    try {
        await new Promise((resolve) => server.once('listening', resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}${path}`, {
            method,
            redirect: 'manual',
            headers: token ? { Cookie: `${cookieName}=${token}` } : {},
        });
        await response.arrayBuffer();
        return response;
    } finally {
        server.close();
    }
}

const editRoutes = [
    ['GET', `/groups/${gradeId}/edit`],
    ['POST', `/groups/${gradeId}/edit`],
];

for (const [method, path] of editRoutes) {
    test(`${method} ${path} redirects anonymous visitors to login`, async () => {
        const response = await requestPath(path, { method });

        assert.equal(response.status, 302);
        assert.equal(response.headers.get('location'), '/login');
    });

    test(`${method} ${path} forbids students`, async () => {
        const token = signAccessToken({
            _id: '65f000000000000000000002',
            role: 'STUDENT',
            email: 'student@example.com',
        });
        const response = await requestPath(path, { method, token });

        assert.equal(response.status, 403);
    });
}
