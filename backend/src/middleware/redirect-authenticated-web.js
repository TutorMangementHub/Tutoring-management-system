const { cookieName } = require('../config/env');
const { verifyAccessToken } = require('../utils/jwt');


function redirectAuthenticatedWeb(request, response, next) {
    response.set('Cache-Control', 'no-store');

    const token = request.cookies?.[cookieName];
    if (!token) {
        next();
        return;
    }

    try {
        verifyAccessToken(token);
        response.redirect('/groups');
    } catch {

        response.clearCookie(cookieName, { path: '/' });
        next();
    }
}

module.exports = redirectAuthenticatedWeb;
