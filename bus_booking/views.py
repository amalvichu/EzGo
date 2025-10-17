from django.shortcuts import render
from django.http import JsonResponse, HttpResponse
from django.views.decorators.http import require_http_methods
from django.views.decorators.csrf import csrf_exempt
from .models import BusTrip, Booking, AdminSettings
from datetime import datetime, timedelta
import json
import csv
try:
    from .analytics import BookingAnalytics
except Exception:
    BookingAnalytics = None
import os

def get_next_sunday():
    today = datetime.now().date()
    days_until_sunday = (6 - today.weekday()) % 7
    if days_until_sunday == 0 and datetime.now().hour >= 18:  # After 6 PM on Sunday
        days_until_sunday = 7
    return today + timedelta(days=days_until_sunday)

def get_admin_settings():
    obj, _ = AdminSettings.objects.get_or_create(id=1)
    return obj

def compute_current_trip_date():
    settings_obj = get_admin_settings()
    if settings_obj.current_trip_date:
        return settings_obj.current_trip_date
    return get_next_sunday()

def compute_portal_status():
    settings_obj = get_admin_settings()
    if settings_obj.force_status:
        return settings_obj.force_status
    today = datetime.now().date()
    weekday = today.weekday()
    open_days = set(settings_obj.get_open_weekdays())
    if weekday in open_days:
        return 'OPEN'
    # Default pending Mon-Thu when not explicitly open, and closed on Sunday
    return 'CLOSED' if weekday == 6 else 'PENDING'

def index(request):
    return render(request, 'bus_booking/index.html')

def book_page(request):
    return render(request, 'bus_booking/book.html')

def cancel_page(request):
    return render(request, 'bus_booking/cancel.html')

def admin_dashboard(request):
    weekly_stats = {'bookings': 0, 'unique_students': 0}
    booking_trend_url = None
    popular_times = []

    if BookingAnalytics is not None:
        try:
            analytics = BookingAnalytics()
            weekly_stats = analytics.get_weekly_stats()
            booking_trend_url = analytics.generate_booking_trend_plot()
            popular_times = analytics.get_popular_booking_times()
        except Exception:
            pass

    context = {
        'weekly_stats': weekly_stats,
        'booking_trend_url': booking_trend_url,
        'popular_times': popular_times
    }
    return render(request, 'bus_booking/admin.html', context)

def trip_status(request):
    trip_date = compute_current_trip_date()
    status = compute_portal_status()
    trip, _ = BusTrip.objects.get_or_create(
        trip_date=trip_date,
        defaults={'status': status}
    )
    if trip.status != status:
        trip.status = status
        trip.save()

    bookings = [{
        'student_name': booking.student_name,
        'student_id': booking.student_id
    } for booking in trip.bookings.all()]

    return JsonResponse({'status': trip.status, 'trip_date': str(trip.trip_date), 'bookings': bookings})

@csrf_exempt
@require_http_methods(['POST'])
def book(request):
    data = json.loads(request.body)
    trip_date = compute_current_trip_date()
    status = compute_portal_status()
    trip, _ = BusTrip.objects.get_or_create(trip_date=trip_date, defaults={'status': status})
    if trip.status != status:
        trip.status = status
        trip.save()

    if trip.status != 'OPEN':
        return JsonResponse({'error': 'Booking is not open'}, status=400)

    # prevent dup per trip
    if Booking.objects.filter(trip=trip, student_id=data.get('student_id')).exists():
        return JsonResponse({'error': 'Already booked for this trip'}, status=400)

    Booking.objects.create(
        student_name=data.get('student_name', '').strip(),
        student_id=data.get('student_id', '').strip(),
        trip=trip
    )
    return JsonResponse({'success': True})

@csrf_exempt
@require_http_methods(['POST'])
def cancel(request):
    data = json.loads(request.body)
    trip_date = compute_current_trip_date()
    status = compute_portal_status()
    trip, _ = BusTrip.objects.get_or_create(trip_date=trip_date, defaults={'status': status})

    if trip.status != 'OPEN':
        return JsonResponse({'error': 'Cancellation is not allowed at this time'}, status=400)

    try:
        booking = Booking.objects.get(trip=trip, student_id=data.get('student_id'))
    except Booking.DoesNotExist:
        return JsonResponse({'error': 'Booking not found'}, status=404)
    booking.delete()
    return JsonResponse({'success': True})

def export_csv(request):
    trip_date = compute_current_trip_date()
    status = compute_portal_status()
    trip, _ = BusTrip.objects.get_or_create(trip_date=trip_date, defaults={'status': status})

    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename=passenger_list_{trip_date}.csv'

    writer = csv.writer(response)
    writer.writerow(['Student Name', 'Student ID'])
    for booking in trip.bookings.all().order_by('student_name'):
        writer.writerow([booking.student_name, booking.student_id])
    return response


# Admin controls APIs
@csrf_exempt
@require_http_methods(['POST'])
def admin_set_trip(request):
    data = json.loads(request.body or '{}')
    date_str = data.get('trip_date')
    if not date_str:
        return JsonResponse({'error': 'trip_date is required (YYYY-MM-DD)'}, status=400)
    try:
        trip_date = datetime.strptime(date_str, '%Y-%m-%d').date()
    except ValueError:
        return JsonResponse({'error': 'Invalid date format, expected YYYY-MM-DD'}, status=400)
    settings_obj = get_admin_settings()
    settings_obj.current_trip_date = trip_date
    settings_obj.save()
    return JsonResponse({'success': True, 'current_trip_date': str(trip_date)})

@csrf_exempt
@require_http_methods(['POST'])
def admin_set_status(request):
    data = json.loads(request.body or '{}')
    status = data.get('status')  # OPEN, CLOSED, or None to clear
    if status not in ('OPEN', 'CLOSED', None):
        return JsonResponse({'error': 'status must be OPEN, CLOSED, or null'}, status=400)
    settings_obj = get_admin_settings()
    settings_obj.force_status = status
    settings_obj.save()
    return JsonResponse({'success': True, 'force_status': status})

@csrf_exempt
@require_http_methods(['POST'])
def admin_set_open_days(request):
    data = json.loads(request.body or '{}')
    open_days = data.get('open_weekdays', [])  # list of ints 0..6
    try:
        cleaned = [int(x) for x in open_days if 0 <= int(x) <= 6]
    except Exception:
        return JsonResponse({'error': 'open_weekdays must be a list of integers 0..6'}, status=400)
    settings_obj = get_admin_settings()
    settings_obj.open_weekdays_csv = ','.join(str(x) for x in sorted(set(cleaned)))
    settings_obj.save()
    return JsonResponse({'success': True, 'open_weekdays': cleaned})
