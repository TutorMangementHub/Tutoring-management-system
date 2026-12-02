const HttpError = require('../utils/http-error');

function sendError(response, status, code, message, details) {
    const payload = { error: { code, message } };
    if (details !== undefined) {
        payload.error.details = details;
    }
    response.status(status).json(payload);
}

function wantsHtml(request) {
    return !request.path.startsWith('/api') && request.accepts('html');
}

function renderValidationError(request, response, status, message, details) {
    response.status(status).render('errors/validation', {
        title: 'Validation failed',
        status,
        message,
        details: details || [],
        backUrl: request.get('referer') || '/groups',
    });
}

function errorHandler(error, request, response, _next) {
    if (error instanceof HttpError) {
        if (wantsHtml(request)) {
            renderValidationError(request, response, error.status, error.message, error.details);
            return;
        }
        sendError(response, error.status, error.code, error.message, error.details);
        return;
    }

    if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map((issue) => ({
            path: issue.path,
            message: issue.message,
        }));
        if (wantsHtml(request)) {
            renderValidationError(request, response, 400, 'Validation failed', details);
            return;
        }
        sendError(response, 400, 'VALIDATION_ERROR', 'Validation failed', details);
        return;
    }

    if (error.name === 'CastError') {
        const message = `Invalid identifier for ${error.path}`;
        if (wantsHtml(request)) {
            renderValidationError(request, response, 400, message, []);
            return;
        }
        sendError(response, 400, 'INVALID_ID', message);
        return;
    }

    if (error.code === 11000) {
        sendError(response, 409, 'DUPLICATE_KEY', 'A record with these values already exists', error.keyValue);
        return;
    }

    if (error.type === 'entity.parse.failed') {
        sendError(response, 400, 'INVALID_JSON', 'Request body is not valid JSON');
        return;
    }

    console.error('Unhandled error', error);
    sendError(response, 500, 'INTERNAL_ERROR', 'Internal server error');
}

module.exports = errorHandler;
