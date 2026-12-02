const gradeSelect = document.getElementById('gradeId');
const groupSelect = document.getElementById('groupId');
const groupOptions = Array.from(groupSelect.options);

// keep only the groups of the picked grade
function filterGroupOptions() {
    const gradeId = gradeSelect.value;
    const selectedGroup = groupSelect.value;

    groupSelect.innerHTML = '';

    for (const option of groupOptions) {
        const optionGrade = option.getAttribute('data-grade');

        // keep "all groups" and everything when no grade is picked
        if (!option.value || !gradeId || optionGrade === gradeId) {
            groupSelect.appendChild(option);
        }
    }

    // keep the old group if it still belongs to this grade
    groupSelect.value = selectedGroup;
}

gradeSelect.addEventListener('change', filterGroupOptions);
filterGroupOptions();
