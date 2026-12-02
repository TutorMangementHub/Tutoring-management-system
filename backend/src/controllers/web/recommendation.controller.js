const recommendationService = require('../../services/recommendation.service');
const authService = require('../../services/auth.service');
const gradeService = require('../../services/grade.service');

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

    response.render('recommendations/index', {
        title: 'Best session times',
        recommendations,
        grades,
        filters,
        teacher,
    });
}

module.exports = {
    indexPage,
};
