document.addEventListener('DOMContentLoaded', function() {
    const tripDateEl = document.getElementById('tripDate');
    const tripStatusEl = document.getElementById('tripStatus');
    const passengersList = document.getElementById('passengers');

    // Admin controls
    const tripDateInput = document.getElementById('tripDateInput');
    const setTripBtn = document.getElementById('setTripBtn');
    const statusBtns = document.querySelectorAll('.status-btn');
    const openDaysInput = document.getElementById('openDaysInput');
    const setOpenDaysBtn = document.getElementById('setOpenDaysBtn');

    function refresh() {
        fetch('/api/trip-status/')
            .then(r => r.json())
            .then(data => {
                tripDateEl.textContent = `Trip Date: ${data.trip_date}`;
                tripStatusEl.textContent = `Status: ${data.status}`;
                passengersList.innerHTML = '';
                (data.bookings || []).forEach(b => {
                    const li = document.createElement('li');
                    li.textContent = `${b.student_name} (${b.student_id})`;
                    passengersList.appendChild(li);
                });
            })
            .catch(err => console.error(err));
    }

    // Set trip date
    setTripBtn.addEventListener('click', function() {
        const date = tripDateInput.value;
        if (!date) {
            alert('Please select a date');
            return;
        }
        
        fetch('/api/admin/set-trip/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({ trip_date: date })
        })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                alert('Trip date updated successfully');
                refresh();
            } else {
                alert(data.error || 'Error updating trip date');
            }
        })
        .catch(err => {
            console.error(err);
            alert('Error updating trip date');
        });
    });

    // Set status override
    statusBtns.forEach(btn => {
        btn.addEventListener('click', function() {
            const status = this.dataset.status || null;
            
            fetch('/api/admin/set-status/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify({ status: status })
            })
            .then(r => r.json())
            .then(data => {
                if (data.success) {
                    alert(status ? `Status set to ${status}` : 'Status override cleared');
                    refresh();
                } else {
                    alert(data.error || 'Error updating status');
                }
            })
            .catch(err => {
                console.error(err);
                alert('Error updating status');
            });
        });
    });

    // Set open days
    setOpenDaysBtn.addEventListener('click', function() {
        const daysStr = openDaysInput.value.trim();
        if (!daysStr) {
            alert('Please enter weekdays (0-6, comma separated)');
            return;
        }
        
        const days = daysStr.split(',').map(d => parseInt(d.trim())).filter(d => !isNaN(d) && d >= 0 && d <= 6);
        
        fetch('/api/admin/set-open-days/', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: JSON.stringify({ open_weekdays: days })
        })
        .then(r => r.json())
        .then(data => {
            if (data.success) {
                alert('Open days updated successfully');
                refresh();
            } else {
                alert(data.error || 'Error updating open days');
            }
        })
        .catch(err => {
            console.error(err);
            alert('Error updating open days');
        });
    });

    // CSRF token helper
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }

    refresh();
});


