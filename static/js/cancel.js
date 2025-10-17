document.addEventListener('DOMContentLoaded', function() {
    const cancelForm = document.getElementById('cancelForm');
    const statusMessage = document.getElementById('statusMessage');

    function showMessage(text, type) {
        if (statusMessage) {
            statusMessage.textContent = text;
            statusMessage.className = `status-message-form ${type}`;
        }
        // Always show a popup for immediate feedback
        alert(text);
    }

    if (!cancelForm) {
        return;
    }

    cancelForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const input = document.getElementById('cancelStudentId');
        const studentId = input ? input.value.trim() : '';

        if (!studentId) {
            showMessage('Please enter your Student ID.', 'error');
            return;
        }

        fetch('/api/cancel/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ student_id: studentId })
        })
        .then(async (response) => {
            let data;
            try { data = await response.json(); } catch (_) { throw new Error('Invalid server response'); }
            if (!response.ok) {
                const msg = (data && data.error) ? data.error : 'Cancellation failed';
                throw new Error(msg);
            }
            return data;
        })
        .then((data) => {
            if (data && data.success) {
                showMessage('Your booking has been cancelled.', 'success');
                cancelForm.reset();
            } else if (data && data.error) {
                showMessage(`Cancellation failed: ${data.error}`, 'error');
            } else {
                showMessage('Unexpected response from server.', 'error');
            }
        })
        .catch((error) => {
            console.error('Cancellation error:', error);
            showMessage(error.message || 'An error occurred during cancellation.', 'error');
        });
    });
});


