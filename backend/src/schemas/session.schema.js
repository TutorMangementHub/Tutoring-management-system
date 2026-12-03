const { z, objectId } = require('./common');
const { DAYS } = require('./freeSlot.schema');

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a date in YYYY-MM-DD format');
const timeOnly = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use a time in HH:MM format');

const editSessionParamsSchema = z.object({
    sessionId: objectId,
});

const editSessionBodySchema = z.object({
    title: z.string().trim().min(1, 'Title is required'),
    sessionDate: dateOnly,
    startTime: timeOnly,
    endTime: timeOnly,
});

const calendarQuerySchema = z.object({
    from: dateOnly.optional(),
    to: dateOnly.optional(),
});

const upcomingQuerySchema = z.object({
    limit: z.coerce.number().int().min(1).max(50).optional(),
});

const monthQuerySchema = z.object({
    month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use a month in YYYY-MM format').optional(),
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
    monthQuerySchema,
    editSessionParamsSchema,
    editSessionBodySchema,
    scheduleSessionParamsSchema,
    scheduleSessionBodySchema,
};
