document.querySelectorAll('.schedule-session-form').forEach((form) => {
    const dateInput = form.querySelector('input[type="date"]');
    const button = form.querySelector('button[type="submit"]');

    const updateButton = () => {
        button.disabled = !dateInput.value;
    };

    dateInput.addEventListener('change', updateButton);
    dateInput.addEventListener('input', updateButton);
    updateButton();
});
