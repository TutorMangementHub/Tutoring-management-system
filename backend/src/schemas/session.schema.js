const { z, objectId } = require('./common');
const { DAYS } = require('./freeSlot.schema');

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format');

const calendarQuerySchema = z.object({
    from: dateOnly.optional(),
    to: dateOnly.optional(),
});

const upcomingQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(50).optional(),
});

const scheduleSessionParamsSchema = z.object({
    gradeId: objectId,
    day: z.enum(DAYS),
    startMin: z.coerce.number().int().min(480).max(960),
});

const scheduleSessionBodySchema = z.object({
    sessionDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD'),
});

module.exports = {
    calendarQuerySchema,
    upcomingQuerySchema,
    scheduleSessionParamsSchema,
    scheduleSessionBodySchema,
};
