document.addEventListener('DOMContentLoaded', function() {
    // Carousel (only on index page)
    (function initCarousel(){
        const carousel = document.getElementById('heroCarousel');
        if (!carousel) return;
        const track = carousel.querySelector('.carousel-track');
        const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
        const prev = carousel.querySelector('.prev');
        const next = carousel.querySelector('.next');
        const dotsWrap = carousel.querySelector('.carousel-dots');
        let index = 0;

        slides.forEach((_, i) => {
            const dot = document.createElement('button');
            if (i === 0) dot.classList.add('active');
            dot.addEventListener('click', () => goTo(i));
            dotsWrap.appendChild(dot);
        });

        function goTo(i){
            index = (i + slides.length) % slides.length;
            track.style.transform = `translateX(-${index * 100}%)`;
            dotsWrap.querySelectorAll('button').forEach((d, di) => {
                d.classList.toggle('active', di === index);
            });
        }
        function nextSlide(){ goTo(index + 1); }
        function prevSlide(){ goTo(index - 1); }
        next && next.addEventListener('click', nextSlide);
        prev && prev.addEventListener('click', prevSlide);
        setInterval(nextSlide, 5000);
    })();

    const statusMessage = document.getElementById('statusMessage');
    const passengerList = document.getElementById('passengerList');
    const passengersList = document.getElementById('passengers');

    // Check trip status on page load
    checkTripStatus();

    // Function to check trip status
    let latestStatus = null;
    function checkTripStatus() {
        fetch('/api/trip-status/')
            .then(response => response.json())
            .then(data => {
                const status = data.status;
                const tripDate = data.trip_date;
                latestStatus = status;
                
                if (statusMessage) {
                    statusMessage.classList.remove('status-pending','status-open','status-closed');
                    statusMessage.textContent = `Trip ${tripDate} is ${status}`;
                    if (status === 'OPEN') statusMessage.classList.add('status-open');
                    else if (status === 'PENDING') statusMessage.classList.add('status-pending');
                    else statusMessage.classList.add('status-closed');
                }
                
                renderPassengerList(data.bookings || []);
            })
            .catch(error => {
                console.error('Error:', error);
                if (statusMessage) {
                    statusMessage.textContent = 'Error checking trip status';
                }
            });
    }

    // Function to update passenger list
    function renderPassengerList(bookings) {
        if (!passengerList || !passengersList) return;
        
        if (bookings && bookings.length > 0) {
            passengerList.style.display = 'block';
            passengersList.innerHTML = '';
            bookings.forEach(b => {
                const li = document.createElement('li');
                li.textContent = `${b.student_name} (${b.student_id})`;
                passengersList.appendChild(li);
            });
        } else {
            passengerList.style.display = 'none';
            passengersList.innerHTML = '';
        }
    }

    // Handle booking form submission (only on book page)
    const bookForm = document.getElementById('bookForm');
    if (bookForm) {
        bookForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const studentName = document.getElementById('studentName').value;
            const studentId = document.getElementById('studentId').value;

            fetch('/api/book/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify({
                    student_name: studentName,
                    student_id: studentId
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Booking successful');
                    bookForm.reset();
                    checkTripStatus();
                } else if (data.error) {
                    alert(data.error);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Error booking seat');
            });
        });
    }

    // Handle cancellation form submission (only on cancel page)
    const cancelForm = document.getElementById('cancelForm');
    if (cancelForm) {
        cancelForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const studentId = document.getElementById('cancelStudentId').value;

            fetch('/api/cancel/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify({
                    student_id: studentId
                })
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    alert('Booking cancelled');
                    cancelForm.reset();
                    checkTripStatus();
                } else if (data.error) {
                    alert(data.error);
                }
            })
            .catch(error => {
                console.error('Error:', error);
                alert('Error cancelling booking');
            });
        });
    }

    // Function to get CSRF token from cookies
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
});