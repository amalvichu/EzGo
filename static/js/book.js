document.addEventListener('DOMContentLoaded', function() {
    const bookForm = document.getElementById('bookForm');
    const statusMessage = document.getElementById('statusMessage');

    function showMessage(text, type) {
        if (statusMessage) {
            statusMessage.textContent = text;
            statusMessage.className = `status-message-form ${type}`; // expects CSS classes like .success / .error
        } else {
            alert(text);
        }
    }

    if (!bookForm) {
        return; // nothing to do on pages without the form
    }

    bookForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const studentNameInput = document.getElementById('studentName');
        const studentIdInput = document.getElementById('studentId');

        const studentName = studentNameInput ? studentNameInput.value.trim() : '';
        const studentId = studentIdInput ? studentIdInput.value.trim() : '';

        if (!studentName || !studentId) {
            showMessage('Please fill your name and student ID.', 'error');
            return;
        }

        fetch('/api/book/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                student_name: studentName,
                student_id: studentId
            })
        })
        .then(async (response) => {
            let data;
            try {
                data = await response.json();
            } catch (err) {
                throw new Error('Invalid server response');
            }
            if (!response.ok) {
                const msg = (data && data.error) ? data.error : 'Booking failed';
                throw new Error(msg);
            }
            return data;
        })
        .then((data) => {
            if (data && data.success) {
                showMessage('Booking successful!', 'success');
                bookForm.reset();
            } else if (data && data.error) {
                showMessage(`Booking failed: ${data.error}`, 'error');
            } else {
                showMessage('Unexpected response from server.', 'error');
            }
        })
        .catch((error) => {
            console.error('Booking error:', error);
            showMessage(error.message || 'An error occurred while booking.', 'error');
        });
    });
});


