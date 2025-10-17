import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')  # Use non-GUI backend for server environment
import matplotlib.pyplot as plt
from datetime import datetime, timedelta
from .models import BusTrip, Booking
import os
from django.conf import settings

class BookingAnalytics:
    def __init__(self):
        self.df = None
        self.update_data()
    
    def update_data(self):
        # Get all bookings with their trip dates
        bookings = Booking.objects.select_related('trip').all()
        data = [{
            'trip_date': booking.trip.trip_date,
            'student_id': booking.student_id,
            'student_name': booking.student_name,
            'status': booking.trip.status
        } for booking in bookings]
        
        # Create pandas DataFrame
        self.df = pd.DataFrame(data)
        if not self.df.empty:
            self.df['trip_date'] = pd.to_datetime(self.df['trip_date'])
            self.df['week'] = self.df['trip_date'].dt.isocalendar().week
            self.df['month'] = self.df['trip_date'].dt.month
    
    def get_weekly_stats(self):
        if self.df is None or self.df.empty:
            return {'bookings': 0, 'unique_students': 0}
        
        current_week = datetime.now().isocalendar().week
        week_data = self.df[self.df['week'] == current_week]
        
        return {
            'bookings': len(week_data),
            'unique_students': week_data['student_id'].nunique()
        }
    
    def generate_booking_trend_plot(self):
        if self.df is None or self.df.empty:
            return None
        
        # Create booking trends plot
        plt.figure(figsize=(10, 6))
        bookings_by_week = self.df.groupby('week').size()
        
        plt.plot(bookings_by_week.index, bookings_by_week.values, marker='o')
        plt.title('Weekly Booking Trends')
        plt.xlabel('Week Number')
        plt.ylabel('Number of Bookings')
        plt.grid(True)
        
        # Save plot to static directory (ensure directory exists, use OS-safe path)
        images_dir = os.path.join(settings.BASE_DIR, 'static', 'images')
        os.makedirs(images_dir, exist_ok=True)
        plot_path = os.path.join(images_dir, 'booking_trend.png')
        plt.savefig(plot_path)
        plt.close()
        
        return '/static/images/booking_trend.png'
    
    def get_popular_booking_times(self):
        if self.df is None or self.df.empty:
            return []
        
        # Use numpy to analyze booking patterns
        booking_counts = np.array(self.df.groupby('trip_date').size())
        peak_indices = np.argsort(booking_counts)[-3:]  # Top 3 busiest days
        
        dates = self.df['trip_date'].unique()
        peak_dates = dates[peak_indices]
        
        return [{
            'date': date.strftime('%Y-%m-%d'),
            'bookings': int(booking_counts[i])
        } for i, date in enumerate(peak_dates)]