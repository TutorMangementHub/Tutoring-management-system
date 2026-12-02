#!/usr/bin/env node

const path = require('node:path');

try {
    process.loadEnvFile(path.resolve(__dirname, '../.env'));
} catch (error) {
    if (error.code !== 'ENOENT') throw error;
}

const db = require('../src/config/db');
const {
    Grade,
    Group,
    User,
    FreeSlot,
    Session,
    Notification,
} = require('../src/models');
const { hashPassword } = require('../src/utils/password');
const { toMinutes } = require('../src/schemas/freeSlot.schema');

const GRADE_LEVELS = ['7eme', '8eme', '9eme', '1Sec', '2Sec', '3Sec', '4Sec'];

const GROUP_DATA = [
    { grade: '7eme', name: '7eme-G1', students: 6 },
    { grade: '7eme', name: '7eme-G2', students: 5 },
    { grade: '7eme', name: '7eme-G3', students: 3 },
    { grade: '8eme', name: '8eme-G1', students: 5 },
    { grade: '8eme', name: '8eme-G2', students: 4 },
    { grade: '8eme', name: '8eme-G3', students: 3 },
    { grade: '9eme', name: '9eme-G1', students: 6 },
    { grade: '9eme', name: '9eme-G2', students: 4 },
    { grade: '9eme', name: '9eme-G3', students: 3 },
    { grade: '1Sec', name: '1Sec-G1', students: 7 },
    { grade: '1Sec', name: '1Sec-G2', students: 5 },
    { grade: '1Sec', name: '1Sec-G3', students: 4 },
    { grade: '2Sec', name: '2Sec-G1', students: 5 },
    { grade: '2Sec', name: '2Sec-G2', students: 4 },
    { grade: '2Sec', name: '2Sec-G3', students: 3 },
    { grade: '3Sec', name: '3Sec-G1', students: 4 },
    { grade: '3Sec', name: '3Sec-G2', students: 3 },
    { grade: '3Sec', name: '3Sec-G3', students: 2 },
    { grade: '4Sec', name: '4Sec-G1', students: 6 },
    { grade: '4Sec', name: '4Sec-G2', students: 5 },
    { grade: '4Sec', name: '4Sec-G3', students: 3 },
];

const STUDENT_PASSWORD = 'student123';

const FREE_SLOTS = [
    { group: '7eme-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },
    { group: '8eme-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },
    { group: '9eme-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },
    { group: '1Sec-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },
    { group: '2Sec-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },
    { group: '3Sec-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },
    { group: '4Sec-G1', dayOfWeek: 'MONDAY', start: '08:00', end: '09:00' },

    { group: '7eme-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },
    { group: '8eme-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },
    { group: '9eme-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },
    { group: '1Sec-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },
    { group: '2Sec-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },
    { group: '3Sec-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },
    { group: '4Sec-G2', dayOfWeek: 'MONDAY', start: '10:00', end: '11:00' },

    { group: '7eme-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },
    { group: '8eme-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },
    { group: '9eme-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },
    { group: '1Sec-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },
    { group: '2Sec-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },
    { group: '3Sec-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },
    { group: '4Sec-G3', dayOfWeek: 'TUESDAY', start: '09:00', end: '10:00' },

    { group: '7eme-G1', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '7eme-G2', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '8eme-G1', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '8eme-G2', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '9eme-G1', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '9eme-G3', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '1Sec-G1', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },
    { group: '1Sec-G3', dayOfWeek: 'WEDNESDAY', start: '14:00', end: '15:00' },

    { group: '9eme-G2', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '1Sec-G2', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '2Sec-G1', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '2Sec-G2', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '2Sec-G3', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '3Sec-G1', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '3Sec-G3', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },
    { group: '4Sec-G1', dayOfWeek: 'THURSDAY', start: '10:00', end: '11:00' },

    { group: '7eme-G3', dayOfWeek: 'SATURDAY', start: '09:00', end: '10:00' },
    { group: '8eme-G3', dayOfWeek: 'SATURDAY', start: '09:00', end: '10:00' },
    { group: '3Sec-G2', dayOfWeek: 'SATURDAY', start: '09:00', end: '10:00' },
    { group: '4Sec-G2', dayOfWeek: 'SATURDAY', start: '09:00', end: '10:00' },
    { group: '4Sec-G3', dayOfWeek: 'SATURDAY', start: '09:00', end: '10:00' },
];

async function clearData() {
    await Notification.deleteMany({});
    await Session.deleteMany({});
    await FreeSlot.deleteMany({});
    await User.deleteMany({ role: 'STUDENT' });
    await Group.deleteMany({});
    await Grade.deleteMany({});
}

async function createGrades() {
    const grades = new Map();

    for (const level of GRADE_LEVELS) {
        const grade = await Grade.create({ level });
        grades.set(level, grade);
    }

    return grades;
}

async function createGroupsAndStudents(grades) {
    const passwordHash = await hashPassword(STUDENT_PASSWORD);
    const numberPerGrade = new Map();
    const groupIds = new Map();
    let studentNumber = 0;

    for (const item of GROUP_DATA) {
        const number = (numberPerGrade.get(item.grade) || 0) + 1;
        numberPerGrade.set(item.grade, number);

        const group = await Group.create({
            gradeId: grades.get(item.grade)._id,
            number,
            name: item.name,
            isActive: true,
            studentCount: item.students,
        });

        groupIds.set(item.name, group._id);

        for (let i = 0; i < item.students; i++) {
            studentNumber += 1;

            await User.create({
                role: 'STUDENT',
                fullName: `Student ${studentNumber}`,
                email: `student${studentNumber}@example.com`,
                passwordHash,
                isActive: true,
                groupId: group._id,
            });
        }
    }

    return { studentCount: studentNumber, groupIds };
}

async function createFreeSlots(groupIds) {
    let slotCount = 0;

    for (const slot of FREE_SLOTS) {
        const groupId = groupIds.get(slot.group);
        if (!groupId) {
            continue;
        }

        await FreeSlot.create({
            groupId,
            dayOfWeek: slot.dayOfWeek,
            startMin: toMinutes(slot.start),
            endMin: toMinutes(slot.end),
        });
        slotCount += 1;
    }

    return slotCount;
}

async function resetDemoData() {
    if (!process.env.MONGODB_URI) {
        throw new Error('MONGODB_URI is required (set it in backend/.env)');
    }

    await clearData();

    const grades = await createGrades();
    const { studentCount, groupIds } = await createGroupsAndStudents(grades);
    const slotCount = await createFreeSlots(groupIds);

    console.log('Demo data is ready');
    console.log(`Grades: ${grades.size}`);
    console.log(`Groups: ${GROUP_DATA.length}`);
    console.log(`Students: ${studentCount}`);
    console.log(`Free time slots: ${slotCount}`);
    console.log(`Student login password: ${STUDENT_PASSWORD}`);
    console.log('The teacher account was not touched');
}

if (!process.argv.includes('--yes')) {
    console.log('This script deletes all groups, grades, students, sessions and free time.');
    console.log('Run it with --yes to continue:');
    console.log('  node scripts/reset-demo-data.js --yes');
    process.exit(0);
}

db.connect()
    .then(resetDemoData)
    .then(() => db.disconnect())
    .catch(async (error) => {
        console.error(`Reset failed: ${error.message}`);
        await db.disconnect();
        process.exitCode = 1;
    });
