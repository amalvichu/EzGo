from django.urls import path
from . import views

app_name = 'bus_booking'

urlpatterns = [
    path('', views.index, name='index'),
    path('dashboard/', views.admin_dashboard, name='admin_dashboard'),
    path('book/', views.book_page, name='book_page'),
    path('cancel/', views.cancel_page, name='cancel_page'),
    path('api/trip-status/', views.trip_status, name='trip_status'),
    path('api/book/', views.book, name='book'),
    path('api/cancel/', views.cancel, name='cancel'),
    path('api/admin/export-csv/', views.export_csv, name='export_csv'),
    path('api/admin/set-trip/', views.admin_set_trip, name='admin_set_trip'),
    path('api/admin/set-status/', views.admin_set_status, name='admin_set_status'),
    path('api/admin/set-open-days/', views.admin_set_open_days, name='admin_set_open_days'),
]