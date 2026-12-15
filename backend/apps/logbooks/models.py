from django.conf import settings
from django.db import models

class LogbookEntry(models.Model):
    STATUS=[('Pending','Pending'),('Approved','Approved'),('Rejected','Rejected')]
    student=models.ForeignKey(settings.AUTH_USER_MODEL,on_delete=models.CASCADE,related_name='logbook_entries')
    week_number=models.PositiveSmallIntegerField(null=True,blank=True)
    activity=models.TextField()
    skills_gained=models.TextField(blank=True)
    challenges=models.TextField(blank=True)
    remarks=models.TextField(blank=True)
    date_submitted=models.DateField()
    supervisor_comment=models.TextField(blank=True)
    approval_status=models.CharField(max_length=20,choices=STATUS,default='Pending')
    created_at=models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering=['-date_submitted','-created_at']

    def __str__(self):
        return f'{self.student} - {self.date_submitted}'

class ActivityImage(models.Model):
    entry=models.ForeignKey(LogbookEntry,on_delete=models.CASCADE,related_name='images')
    image=models.ImageField(upload_to='activity_images/%Y/%m/')
    caption=models.CharField(max_length=200,blank=True)
    uploaded_at=models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'Image for logbook entry {self.entry_id}'
