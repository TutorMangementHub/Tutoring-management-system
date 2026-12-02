const recommendationService = require('../../services/recommendation.service');
const sessionService = require('../../services/session.service');
const authService = require('../../services/auth.service');
const gradeService = require('../../services/grade.service');
const { centerTimezone } = require('../../config/env');

async function indexPage(request, response) {
    const [grades, teacher] = await Promise.all([
        gradeService.listGrades(),
        authService.getTeacherSummary(request.user.id),
    ]);

    const filters = {
        gradeId: String(request.query.gradeId || ''),
    };

    if (!filters.gradeId) {
        filters.gradeId = String(grades[0]?._id || '');
    }

    const recommendations = await recommendationService.getRecommendations(filters);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: centerTimezone }).format(new Date());

    response.render('recommendations/index', {
        title: 'Best session times',
        recommendations,
        grades,
        filters,
        teacher,
        today,
        error: request.query.error || null,
        scheduled: request.query.scheduled === '1',
    });
}

async function scheduleSession(request, response) {
    const { gradeId, day, startMin } = request.validated.params;
    const { sessionDate } = request.validated.body;

    try {
        await sessionService.createFromRecommendation({
            gradeId,
            day,
            startMin,
            sessionDate,
        });
        response.redirect(`/recommendations?gradeId=${gradeId}&scheduled=1`);
    } catch (error) {
        response.redirect(
            `/recommendations?gradeId=${gradeId}&error=${encodeURIComponent(error.message)}`,
        );
    }
}

module.exports = {
    indexPage,
    scheduleSession,
};
