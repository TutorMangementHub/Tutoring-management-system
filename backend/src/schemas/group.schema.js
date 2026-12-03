const { z, objectId } = require('./common');

const createGroupSchema = z.object({
    gradeId: objectId,
    number: z.coerce.number().int().min(1),
    name: z.string().trim().min(1).max(100),
    isActive: z.boolean().default(true),
});

const updateGroupSchema = z
    .object({
        name: z.string().trim().min(1).max(100).optional(),
        gradeId: objectId.optional(),
        number: z.coerce.number().int().min(1).optional(),
    })
    .refine(
        (value) =>
            value.name !== undefined ||
            value.gradeId !== undefined ||
            value.number !== undefined,
        { message: 'Provide a name, grade, or number to update' },
    );

const groupParamsSchema = z.object({
    id: objectId,
});

module.exports = { createGroupSchema, updateGroupSchema, groupParamsSchema };
