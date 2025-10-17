document.addEventListener('DOMContentLoaded', function() {
    // --- DOM Element References (support old and new DOM IDs) ---
    const statusCard = document.getElementById('status-card');
    const statusTitle = document.getElementById('status-title') || document.querySelector('#statusMessage');
    const statusDescription = document.getElementById('status-description') || document.querySelector('#statusMessage');

    const bookingSection = document.getElementById('booking-section');
    const cancellationSection = document.getElementById('cancellation-section');
    const passengerListSection = document.getElementById('passenger-list-section') || document.getElementById('passengerList');

    const bookForm = document.getElementById('bookForm');
    const cancelForm = document.getElementById('cancelForm');
    
    const passengersList = document.getElementById('passengers');
    const passengerCount = document.getElementById('passenger-count');

    // --- State Management ---
    const API_URL = '/api/trip-status/';
    let currentTripStatus = null;

    // --- Functions ---

    /**
     * Hides all dynamic sections on the page.
     */
    function hideAllSections() {
        if (bookingSection) bookingSection.classList.add('hidden');
        if (cancellationSection) cancellationSection.classList.add('hidden');
        if (passengerListSection) passengerListSection.classList.add('hidden');
    }

    /**
     * Renders the UI based on the trip status received from the API.
     * @param {object} data - The API response data.
     */
    function renderUI(data) {
        currentTripStatus = data.status;
        const tripDate = data.trip_date;

        hideAllSections();
        if (statusCard) statusCard.classList.remove('status-open', 'status-pending', 'status-closed');

        switch (currentTripStatus) {
            case 'OPEN':
                if (statusCard) statusCard.classList.add('status-open');
                if (statusTitle) statusTitle.textContent = `Booking is OPEN for ${tripDate}`;
                if (statusDescription && statusDescription !== statusTitle) statusDescription.textContent = "You can book or cancel your seat now.";
                if (bookingSection) bookingSection.classList.remove('hidden');
                if (cancellationSection) cancellationSection.classList.remove('hidden');
                break;
            case 'PENDING':
                if (statusCard) statusCard.classList.add('status-pending');
                if (statusTitle) statusTitle.textContent = 'Booking Opens Soon';
                if (statusDescription && statusDescription !== statusTitle) statusDescription.textContent = `Check back on Friday to book your seat for the trip on ${tripDate}.`;
                break;
            case 'CLOSED':
                if (statusCard) statusCard.classList.add('status-closed');
                if (statusTitle) statusTitle.textContent = `Booking is CLOSED for ${tripDate}`;
                if (statusDescription && statusDescription !== statusTitle) statusDescription.textContent = "The final passenger list is now available below.";
                if (passengerListSection) passengerListSection.classList.remove('hidden');
                renderPassengerList(data.bookings || []);
                break;
            default:
                if (statusTitle) statusTitle.textContent = 'Error';
                if (statusDescription && statusDescription !== statusTitle) statusDescription.textContent = 'Could not determine the trip status. Please try again later.';
        }
    }
    
    /**
     * Populates the passenger list in the UI.
     * @param {Array} bookings - An array of booking objects.
     */
    function renderPassengerList(bookings) {
        if (!passengersList) return;
        passengersList.innerHTML = '';
        if (bookings && bookings.length > 0) {
            if (passengerCount) passengerCount.textContent = `Total Passengers: ${bookings.length}`;
            bookings.forEach(b => {
                const li = document.createElement('li');
                li.textContent = `${b.student_name} (${b.student_id})`;
                passengersList.appendChild(li);
            });
        } else if (passengerCount) {
            passengerCount.textContent = 'No passengers have booked yet.';
        }
    }
    
    /**
     * Fetches the latest trip status from the server and updates the UI.
     */
    function fetchTripStatus() {
        fetch(API_URL)
            .then(response => {
                if (!response.ok) {
                    throw new Error('Network response was not ok');
                }
                return response.json();
            })
            .then(data => {
                renderUI(data);
            })
            .catch(error => {
                console.error('Error fetching trip status:', error);
                if (statusTitle) statusTitle.textContent = 'Connection Error';
                if (statusDescription && statusDescription !== statusTitle) statusDescription.textContent = 'Could not connect to the server. Please check your internet connection and refresh the page.';
            });
    }

    // --- Event Listeners ---

    // Handle Booking Form Submission
    if (bookForm) bookForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const studentName = document.getElementById('studentName').value;
        const studentId = document.getElementById('studentId').value;

        fetch('/api/book/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                student_name: studentName,
                student_id: studentId
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Booking successful!');
                bookForm.reset();
            } else if (data.error) {
                alert(`Booking failed: ${data.error}`);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('An error occurred while booking.');
        });
    });

    // Handle Cancellation Form Submission
    if (cancelForm) cancelForm.addEventListener('submit', function(e) {
        e.preventDefault();
        const studentId = document.getElementById('cancelStudentId').value;

        fetch('/api/cancel/', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                student_id: studentId
            })
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                alert('Your booking has been cancelled.');
                cancelForm.reset();
            } else if (data.error) {
                alert(`Cancellation failed: ${data.error}`);
            }
        })
        .catch(error => {
            console.error('Error:', error);
            alert('An error occurred during cancellation.');
        });
    });

    // --- Initial Load ---
    fetchTripStatus();

    // --- Carousel Initialization ---
    const carousel = document.getElementById('heroCarousel');
    if (carousel) {
        const track = carousel.querySelector('.carousel-track');
        const slides = Array.from(carousel.querySelectorAll('.carousel-slide'));
        const prevBtn = carousel.querySelector('.carousel-control.prev');
        const nextBtn = carousel.querySelector('.carousel-control.next');
        const dotsContainer = carousel.querySelector('.carousel-dots');

        let currentIndex = Math.max(0, slides.findIndex(s => s.classList.contains('active')));
        if (currentIndex < 0) currentIndex = 0;
        let autoPlayTimer = null;
        const autoPlayIntervalMs = 5000;

        function goTo(index) {
            if (!track || slides.length === 0) return;
            currentIndex = (index + slides.length) % slides.length;
            const offset = -currentIndex * 100;
            track.style.transform = `translateX(${offset}%)`;
            slides.forEach((s, i) => s.classList.toggle('active', i === currentIndex));
            updateDots();
        }

        function next() { goTo(currentIndex + 1); }
        function prev() { goTo(currentIndex - 1); }

        function buildDots() {
            if (!dotsContainer) return;
            dotsContainer.innerHTML = '';
            slides.forEach((_, i) => {
                const btn = document.createElement('button');
                btn.setAttribute('aria-label', `Slide ${i + 1}`);
                btn.addEventListener('click', () => goTo(i));
                dotsContainer.appendChild(btn);
            });
            updateDots();
        }

        function updateDots() {
            if (!dotsContainer) return;
            const buttons = dotsContainer.querySelectorAll('button');
            buttons.forEach((b, i) => b.classList.toggle('active', i === currentIndex));
        }

        function startAuto() {
            stopAuto();
            autoPlayTimer = setInterval(next, autoPlayIntervalMs);
        }
        function stopAuto() {
            if (autoPlayTimer) clearInterval(autoPlayTimer);
            autoPlayTimer = null;
        }

        // Controls
        if (nextBtn) nextBtn.addEventListener('click', () => { next(); startAuto(); });
        if (prevBtn) prevBtn.addEventListener('click', () => { prev(); startAuto(); });

        // Hover pause
        carousel.addEventListener('mouseenter', stopAuto);
        carousel.addEventListener('mouseleave', startAuto);

        // Basic swipe support
        let startX = null;
        carousel.addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
        }, { passive: true });
        carousel.addEventListener('touchmove', (e) => {
            // ignore
        }, { passive: true });
        carousel.addEventListener('touchend', (e) => {
            if (startX == null) return;
            const dx = e.changedTouches[0].clientX - startX;
            if (Math.abs(dx) > 40) {
                if (dx < 0) { next(); } else { prev(); }
                startAuto();
            }
            startX = null;
        });

        buildDots();
        goTo(currentIndex);
        startAuto();
    }
});
