from django.db import models

class BusTrip(models.Model):
    trip_date = models.DateField()
    status = models.CharField(max_length=10, choices=[
        ('PENDING', 'Pending'),
        ('OPEN', 'Open'),
        ('CLOSED', 'Closed')
    ])

    def __str__(self):
        return f'Trip on {self.trip_date} - {self.status}'

class Booking(models.Model):
    student_name = models.CharField(max_length=100)
    student_id = models.CharField(max_length=20)
    trip = models.ForeignKey(BusTrip, on_delete=models.CASCADE, related_name='bookings')

    class Meta:
        unique_together = ['student_id', 'trip']

    def __str__(self):
        return f'{self.student_name} ({self.student_id})'


class AdminSettings(models.Model):
    """Singleton-like settings row to control portal behavior.

    - current_trip_date: Explicit upcoming trip date set by admin. If null, defaults to next Sunday.
    - force_status: Optional override for portal status. When set to OPEN or CLOSED, overrides automatic logic.
      When null, status is computed from weekday schedule.
    - open_weekdays_csv: Comma-separated integers (0=Mon..6=Sun) indicating days when booking is OPEN automatically.
      Defaults to Wed(2), Fri(4), Sat(5) to match prior behavior.
    """
    current_trip_date = models.DateField(null=True, blank=True)
    force_status = models.CharField(max_length=10, choices=[
        ('OPEN', 'Open'),
        ('CLOSED', 'Closed')
    ], null=True, blank=True)
    open_weekdays_csv = models.CharField(max_length=32, default='2,4,5')

    def get_open_weekdays(self):
        values = []
        for part in (self.open_weekdays_csv or '').split(','):
            part = part.strip()
            if part.isdigit():
                try:
                    values.append(int(part))
                except ValueError:
                    continue
        return [d for d in values if 0 <= d <= 6]

    def __str__(self):
        return 'Admin Settings'