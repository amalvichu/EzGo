from django.contrib import admin
from .models import BusTrip, Booking

@admin.register(BusTrip)
class BusTripAdmin(admin.ModelAdmin):
    list_display = ('trip_date', 'status')
    list_filter = ('status',)
    date_hierarchy = 'trip_date'

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('student_name', 'student_id', 'trip')
    list_filter = ('trip__trip_date',)
    search_fields = ('student_name', 'student_id')
