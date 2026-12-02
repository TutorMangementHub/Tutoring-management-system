const recommendationService = require('../../services/recommendation.service');
const authService = require('../../services/auth.service');

async function indexPage(request, response) {
    const [recommendations, teacher] = await Promise.all([
        recommendationService.getRecommendations(),
        authService.getTeacherSummary(request.user.id),
    ]);

    response.render('recommendations/index', {
        title: 'Best session times',
        recommendations,
        teacher,
    });
}

module.exports = {
    indexPage,
};
