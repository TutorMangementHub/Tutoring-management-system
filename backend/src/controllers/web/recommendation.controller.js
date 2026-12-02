const recommendationService = require('../../services/recommendation.service');
const authService = require('../../services/auth.service');
const gradeService = require('../../services/grade.service');
const groupService = require('../../services/group.service');

async function indexPage(request, response) {
    const filters = {
        gradeId: String(request.query.gradeId || ''),
        groupId: String(request.query.groupId || ''),
    };

    const [recommendations, grades, groups, teacher] = await Promise.all([
        recommendationService.getRecommendations(filters),
        gradeService.listGrades(),
        groupService.listAvailable(),
        authService.getTeacherSummary(request.user.id),
    ]);

    response.render('recommendations/index', {
        title: 'Best session times',
        recommendations,
        grades,
        groups,
        filters,
        teacher,
    });
}

module.exports = {
    indexPage,
};
