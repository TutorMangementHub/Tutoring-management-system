const HttpError = require('../utils/http-error');
const Session = require('../models/Session');
const sessionRepository = require('../repositories/session.repository');
const userRepository = require('../repositories/user.repository');
const recommendationService = require('./recommendation.service');
const { centerTimezone } = require('../config/env');
const { formatMinutes } = require('../schemas/freeSlot.schema');

const DEFAULT_LIMIT = 5;
const WEEKDAY_BY_INDEX = [
    'SUNDAY',
    'MONDAY',
    'TUESDAY',
    'WEDNESDAY',
    'THURSDAY',
    'FRIDAY',
    'SATURDAY',
];


async function resolveStudentGroup(userId) {
    const user = await userRepository.findById(userId);
    if (!user) {
        throw HttpError.notFound('User not found');
    }
    if (!user.groupId) {
        throw HttpError.badRequest('You are not assigned to a group yet');
    }
    return user.groupId;
}


function parseDay(value) {
    const date = Session.toMidnightUTC(value);
    if (!(date instanceof Date)) {
        throw HttpError.badRequest(`"${value}" is not a valid date`);
    }
    return date;
}

function parseTime(value) {
    const [hours, minutes] = value.split(':').map(Number);
    return hours * 60 + minutes;
}

function toDisplay(session) {
    return {
        id: session._id,
        title: session.title,
        sessionDate: session.sessionDate,
        startMin: session.startMin,
        endMin: session.endMin,
        groups: session.groupIds.map((group) => group.name),
    };
}

async function getStudentCalendar(userId, { from, to } = {}) {
    const groupId = await resolveStudentGroup(userId);

    const range = {};
    if (from) range.from = parseDay(from);
    if (to) range.to = parseDay(to);

    if (range.from && range.to && range.from > range.to) {
        throw HttpError.badRequest('"from" must be before or equal to "to"');
    }

    const sessions = await sessionRepository.findForGroup(groupId, range);
    return sessions.map(toDisplay);
}

async function getStudentUpcoming(userId, { limit = DEFAULT_LIMIT } = {}) {
    const groupId = await resolveStudentGroup(userId);

    const sessions = await sessionRepository.findUpcomingForGroup(groupId, {
        limit,
        from: Session.toMidnightUTC(new Date()),
    });
    return sessions.map(toDisplay);
}

async function getTeacherCalendar({ month } = {}) {
    const currentMonth = month || new Intl.DateTimeFormat('en-CA', {
        timeZone: centerTimezone,
        year: 'numeric',
        month: '2-digit',
    }).format(new Date());

    const [year, number] = currentMonth.split('-').map(Number);
    const monthIndex = number - 1;

    // Sessions are stored at UTC midnight, so these boundaries are inclusive.
    const from = new Date(Date.UTC(year, monthIndex, 1));
    const to = new Date(Date.UTC(year, monthIndex + 1, 0));

    // The repository already sorts by date then start time.
    const sessions = await sessionRepository.findAll({ from, to });

    return {
        month: currentMonth,
        monthLabel: from.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }),
        prevMonth: new Date(Date.UTC(year, monthIndex - 1, 1)).toISOString().slice(0, 7),
        nextMonth: new Date(Date.UTC(year, monthIndex + 1, 1)).toISOString().slice(0, 7),
        sessions: sessions.map((session) => ({
            id: session._id,
            title: session.title,
            dateKey: session.sessionDate.toISOString().slice(0, 10),
            startLabel: formatMinutes(session.startMin),
            endLabel: formatMinutes(session.endMin),
            groupNames: session.groupIds.map((group) => group.name),
        })),
    };
}

async function updateScheduledSession(sessionId, { title, sessionDate, startTime, endTime }) {
    const startMin = parseTime(startTime);
    const endMin = parseTime(endTime);

    if (startMin >= endMin) {
        throw HttpError.badRequest('End time must be after start time');
    }

    const session = await sessionRepository.updateById(sessionId, {
        title,
        sessionDate: parseDay(sessionDate),
        startMin,
        endMin,
    });

    if (!session) {
        throw HttpError.notFound('Scheduled session not found');
    }

    return session;
}

async function deleteScheduledSession(sessionId) {
    const session = await sessionRepository.deleteById(sessionId);

    if (!session) {
        throw HttpError.notFound('Scheduled session not found');
    }

    return session;
}

async function createFromRecommendation({ gradeId, day, startMin, sessionDate }) {
    const recommendations = await recommendationService.getRecommendations({ gradeId });
    const match = recommendations.find(
        (item) => item.day === day && item.startMin === startMin,
    );

    if (!match) {
        throw HttpError.badRequest('This time is no longer available.');
    }

    const date = parseDay(sessionDate);

    if (WEEKDAY_BY_INDEX[date.getUTCDay()] !== day) {
        throw HttpError.badRequest(`Choose a date that falls on ${day}.`);
    }

    const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: centerTimezone }).format(new Date());
    if (sessionDate < todayKey) {
        throw HttpError.badRequest('Choose a future session date.');
    }

    const overlapping = await sessionRepository.findOverlapping({
        groupIds: match.groupIds,
        sessionDate: date,
        startMin: match.startMin,
        endMin: match.endMin,
    });

    if (overlapping) {
        throw HttpError.conflict('One of these groups already has a session at that time.');
    }

    return sessionRepository.create({
        title: `${match.groupNames.join(' + ')} session`,
        groupIds: match.groupIds,
        sessionDate: date,
        startMin: match.startMin,
        endMin: match.endMin,
    });
}

module.exports = {
    getStudentCalendar,
    getStudentUpcoming,
    getTeacherCalendar,
    updateScheduledSession,
    deleteScheduledSession,
    createFromRecommendation,
};
