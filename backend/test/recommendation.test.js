const assert = require('node:assert/strict');
const test = require('node:test');

const { buildSuggestions, filterGroups } = require('../src/services/recommendation.service');
const { cookieName } = require('../src/config/env');
const { createServer } = require('../src');
const { signAccessToken } = require('../src/utils/jwt');

const groups = [
    { _id: 'g1', name: 'Group 1', studentCount: 3 },
    { _id: 'g2', name: 'Group 2', studentCount: 2 },
    { _id: 'g3', name: 'Group 3', studentCount: 0 },
];

test('picks the time where the most students are free', () => {
    const slots = [
        { groupId: 'g1', dayOfWeek: 'MONDAY', startMin: 480, endMin: 600 },
        { groupId: 'g2', dayOfWeek: 'MONDAY', startMin: 480, endMin: 600 },
        { groupId: 'g1', dayOfWeek: 'TUESDAY', startMin: 480, endMin: 600 },
    ];

    const results = buildSuggestions(slots, groups);

    assert.equal(results[0].day, 'MONDAY');
    assert.equal(results[0].startLabel, '08:00');
    assert.equal(results[0].endLabel, '09:00');
    assert.equal(results[0].studentCount, 5);
    assert.deepEqual(results[0].groupNames, ['Group 1', 'Group 2']);
});

test('ignores groups with no students', () => {
    const slots = [
        { groupId: 'g3', dayOfWeek: 'MONDAY', startMin: 480, endMin: 540 },
    ];

    const results = buildSuggestions(slots, groups);

    assert.equal(results.length, 0);
});

test('returns nothing when there is no free time', () => {
    const results = buildSuggestions([], groups);

    assert.deepEqual(results, []);
});

test('returns at most 3 times that do not overlap', () => {
    const slots = [
        { groupId: 'g1', dayOfWeek: 'MONDAY', startMin: 480, endMin: 540 },
        { groupId: 'g1', dayOfWeek: 'TUESDAY', startMin: 480, endMin: 540 },
        { groupId: 'g1', dayOfWeek: 'WEDNESDAY', startMin: 480, endMin: 540 },
        { groupId: 'g1', dayOfWeek: 'THURSDAY', startMin: 480, endMin: 540 },
    ];

    const results = buildSuggestions(slots, groups);

    assert.equal(results.length, 3);
    assert.equal(results[0].day, 'MONDAY');
    assert.equal(results[1].day, 'TUESDAY');
    assert.equal(results[2].day, 'WEDNESDAY');
});

test('skips a time that clashes with a better time', () => {
    const slots = [
        { groupId: 'g1', dayOfWeek: 'MONDAY', startMin: 480, endMin: 570 },
    ];

    const results = buildSuggestions(slots, groups);

    assert.equal(results.length, 1);
    assert.equal(results[0].startLabel, '08:00');
});

test('filters groups by grade', () => {
    const groupsWithGrades = [
        { _id: 'g1', gradeId: { _id: 'grade1' } },
        { _id: 'g2', gradeId: { _id: 'grade2' } },
    ];

    const results = filterGroups(groupsWithGrades, 'grade1', '');

    assert.equal(results.length, 1);
    assert.equal(results[0]._id, 'g1');
});

test('filters groups by group', () => {
    const results = filterGroups(groups, '', 'g2');

    assert.equal(results.length, 1);
    assert.equal(results[0]._id, 'g2');
});

test('GET /recommendations sends anonymous visitors to login', async () => {
    const server = createServer().listen(0, '127.0.0.1');

    try {
        await new Promise((resolve) => server.once('listening', resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/recommendations`, {
            redirect: 'manual',
        });

        await response.arrayBuffer();
        assert.equal(response.status, 302);
        assert.equal(response.headers.get('location'), '/login');
    } finally {
        server.close();
    }
});

test('GET /recommendations forbids students', async () => {
    const server = createServer().listen(0, '127.0.0.1');
    const token = signAccessToken({
        _id: '65f000000000000000000002',
        role: 'STUDENT',
        email: 'student@example.com',
    });

    try {
        await new Promise((resolve) => server.once('listening', resolve));
        const address = server.address();
        const response = await fetch(`http://127.0.0.1:${address.port}/recommendations`, {
            redirect: 'manual',
            headers: { Cookie: `${cookieName}=${token}` },
        });

        await response.arrayBuffer();
        assert.equal(response.status, 403);
    } finally {
        server.close();
    }
});
