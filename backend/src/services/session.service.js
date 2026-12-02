const HttpError = require('../utils/http-error');
const Session = require('../models/Session');
const sessionRepository = require('../repositories/session.repository');
const userRepository = require('../repositories/user.repository');
const recommendationService = require('./recommendation.service');
const { centerTimezone } = require('../config/env');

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

module.exports = { getStudentCalendar, getStudentUpcoming, createFromRecommendation };
