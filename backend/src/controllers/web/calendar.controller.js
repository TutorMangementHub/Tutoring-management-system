const sessionService = require('../../services/session.service');
const authService = require('../../services/auth.service');
const { centerTimezone } = require('../../config/env');

const DAY_MS = 24 * 60 * 60 * 1000;

function buildWeeks(month, sessions) {
    const [year, number] = month.split('-').map(Number);
    const firstDay = Date.UTC(year, number - 1, 1);
    const lastDay = Date.UTC(year, number, 0);

    const sessionsByDate = {};
    for (const session of sessions) {
        sessionsByDate[session.dateKey] = sessionsByDate[session.dateKey] || [];
        sessionsByDate[session.dateKey].push(session);
    }

    const weekday = new Date(firstDay).getUTCDay(); // 0 = Sunday
    let cursor = weekday === 0 ? firstDay + DAY_MS : firstDay - ((weekday + 6) % 7) * DAY_MS;

    const weeks = [];
    while (cursor <= lastDay) {
        const week = [];
        for (let i = 0; i < 6; i += 1) {
            const dateKey = new Date(cursor).toISOString().slice(0, 10);
            week.push({
                dateKey,
                dayNumber: new Date(cursor).getUTCDate(),
                inMonth: dateKey.startsWith(month),
                sessions: sessionsByDate[dateKey] || [],
            });
            cursor += DAY_MS;
        }
        cursor += DAY_MS; 
        weeks.push(week);
    }
    return weeks;
}
function redirectToMonth(response, month) {
    response.redirect(month ? `/calendar?month=${month}` : '/calendar');
}

async function editSession(request, response) {
    await sessionService.updateScheduledSession(
        request.validated.params.sessionId,
        request.validated.body,
    );

    redirectToMonth(response, request.validated.query.month);
}

async function deleteSession(request, response) {
    await sessionService.deleteScheduledSession(request.validated.params.sessionId);

    redirectToMonth(response, request.validated.query.month);
}

async function indexPage(request, response) {
    const { month } = request.validated.query;

    const [calendar, teacher] = await Promise.all([
        sessionService.getTeacherCalendar({ month }),
        authService.getTeacherSummary(request.user.id),
    ]);

    const todayKey = new Intl.DateTimeFormat('en-CA', { timeZone: centerTimezone }).format(new Date());

    response.render('calendar/index', {
        title: 'Calendar',
        teacher,
        month: calendar.month,
        monthLabel: calendar.monthLabel,
        prevMonth: calendar.prevMonth,
        nextMonth: calendar.nextMonth,
        weeks: buildWeeks(calendar.month, calendar.sessions),
        todayKey,
    });
}

module.exports = { indexPage, editSession, deleteSession };
