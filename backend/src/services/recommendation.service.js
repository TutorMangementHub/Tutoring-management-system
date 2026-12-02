const freeSlotRepository = require('../repositories/freeSlot.repository');
const groupRepository = require('../repositories/group.repository');
const {
    DAYS,
    formatMinutes,
    MIN_SLOT_MINUTES,
    MAX_SLOT_MINUTES,
} = require('../schemas/freeSlot.schema');

// a normal session is one hour
const SESSION_MINUTES = 60;
// try a new start time every 30 minutes
const STEP_MINUTES = 30;
const MAX_RESULTS = 3;

// build the display data for one time block
function buildSuggestion(day, start, groups) {
    let studentCount = 0;
    const groupNames = [];

    for (const group of groups) {
        studentCount += group.studentCount || 0;
        groupNames.push(group.name);
    }

    return {
        day,
        dayLabel: day.charAt(0) + day.slice(1).toLowerCase(),
        startMin: start,
        endMin: start + SESSION_MINUTES,
        startLabel: formatMinutes(start),
        endLabel: formatMinutes(start + SESSION_MINUTES),
        studentCount,
        groupNames,
    };
}

// get the groups that are free for the whole time block
function findAvailableGroups(slots, groups, day, start) {
    const end = start + SESSION_MINUTES;
    const availableGroups = [];

    for (const group of groups) {
        // empty groups can't fill a session
        if (!group.studentCount) {
            continue;
        }

        let isFree = false;
        for (const slot of slots) {
            if (String(slot.groupId) !== String(group._id)) {
                continue;
            }
            if (slot.dayOfWeek !== day) {
                continue;
            }
            if (slot.startMin <= start && slot.endMin >= end) {
                isFree = true;
                break;
            }
        }

        if (isFree) {
            availableGroups.push(group);
        }
    }

    return availableGroups;
}

// check if two times clash on the same day
function overlaps(first, second) {
    return first.day === second.day
        && first.startMin < second.endMin
        && second.startMin < first.endMin;
}

// make the top 3 times with the most students
function buildSuggestions(slots, groups) {
    const candidates = [];

    for (const day of DAYS) {
        for (
            let start = MIN_SLOT_MINUTES;
            start + SESSION_MINUTES <= MAX_SLOT_MINUTES;
            start += STEP_MINUTES
        ) {
            const availableGroups = findAvailableGroups(slots, groups, day, start);
            if (availableGroups.length === 0) {
                continue;
            }

            candidates.push(buildSuggestion(day, start, availableGroups));
        }
    }

    // most students first, then earlier day and time
    candidates.sort((first, second) => {
        if (second.studentCount !== first.studentCount) {
            return second.studentCount - first.studentCount;
        }

        const dayDiff = DAYS.indexOf(first.day) - DAYS.indexOf(second.day);
        if (dayDiff !== 0) {
            return dayDiff;
        }

        return first.startMin - second.startMin;
    });

    const results = [];
    for (const candidate of candidates) {
        // skip a time that clashes with a time we already picked
        const hasOverlap = results.some((picked) => overlaps(picked, candidate));
        if (hasOverlap) {
            continue;
        }

        results.push(candidate);
        if (results.length === MAX_RESULTS) {
            break;
        }
    }

    return results;
}

// keep only the groups the teacher picked
function filterGroups(groups, gradeId, groupId) {
    let result = groups;

    if (gradeId) {
        result = result.filter((group) => {
            const id = group.gradeId?._id || group.gradeId;
            return String(id) === String(gradeId);
        });
    }

    if (groupId) {
        result = result.filter((group) => String(group._id) === String(groupId));
    }

    return result;
}

// load the data and return the best times
async function getRecommendations({ gradeId = '', groupId = '' } = {}) {
    const [slots, groups] = await Promise.all([
        freeSlotRepository.findAll(),
        groupRepository.findAll({ isActive: true }),
    ]);

    const filteredGroups = filterGroups(groups, gradeId, groupId);
    const groupIds = new Set(filteredGroups.map((group) => String(group._id)));
    const filteredSlots = slots.filter((slot) => groupIds.has(String(slot.groupId)));

    return buildSuggestions(filteredSlots, filteredGroups);
}

module.exports = {
    buildSuggestions,
    filterGroups,
    getRecommendations,
};
