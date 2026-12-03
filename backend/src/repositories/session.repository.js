const { Session } = require('../models');



function findForGroup(groupId, { from, to } = {}) {
    const filter = { groupIds: groupId };
    if (from || to) {
        filter.sessionDate = {};
        if (from) filter.sessionDate.$gte = from;
        if (to) filter.sessionDate.$lte = to;
    }
    return Session.find(filter)
        .populate('groupIds', 'name')
        .sort({ sessionDate: 1, startMin: 1 })
        .lean();
}

function findUpcomingForGroup(groupId, { limit = 5, from = new Date() } = {}) {
    return Session.find({ groupIds: groupId, sessionDate: { $gte: from } })
        .populate('groupIds', 'name')
        .sort({ sessionDate: 1, startMin: 1 })
        .limit(limit)
        .lean();
}

function findAll({ from, to } = {}) {
    const filter = {};
    if (from || to) {
        filter.sessionDate = {};
        if (from) filter.sessionDate.$gte = from;
        if (to) filter.sessionDate.$lte = to;
    }
    return Session.find(filter)
        .populate('groupIds', 'name')
        .sort({ sessionDate: 1, startMin: 1 })
        .lean();
}

function create(data) {
    return Session.create(data);
}

function updateById(id, data) {
    return Session.findByIdAndUpdate(id, data, { new: true, runValidators: true });
}

function deleteById(id) {
    return Session.findByIdAndDelete(id).lean();
}

function findOverlapping({ groupIds, sessionDate, startMin, endMin }) {
    return Session.findOne({
        groupIds: { $in: groupIds },
        sessionDate,
        startMin: { $lt: endMin },
        endMin: { $gt: startMin },
    }).lean();
}

module.exports = { findForGroup, findUpcomingForGroup, findAll, create, updateById, deleteById, findOverlapping };
