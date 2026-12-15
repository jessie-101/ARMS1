from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User
@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets=UserAdmin.fieldsets+(('ARMS details',{'fields':('role','institution','phone_number','registration_number','course','year_of_study','department','alternate_email')}),)
    list_display=('username','email','role','institution','is_active')
