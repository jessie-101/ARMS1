
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    STUDENT = "student"
    SUPERVISOR = "supervisor"
    UNIVERSITY_ADMIN = "university_admin"
    PLATFORM_ADMIN = "platform_admin"

    ROLE_CHOICES = [
        (STUDENT, "Student"),
        (SUPERVISOR, "Supervisor"),
        (UNIVERSITY_ADMIN, "University Administrator"),
        (PLATFORM_ADMIN, "Platform Administrator"),
    ]

    role = models.CharField(
        max_length=30,
        choices=ROLE_CHOICES,
        default=STUDENT,
    )

    institution = models.ForeignKey(
        "institutions.Institution",
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="users",
    )

    campus = models.CharField(max_length=160, blank=True)
    email = models.EmailField(unique=True)
    phone_number = models.CharField(max_length=20, blank=True)
    registration_number = models.CharField(
        max_length=30,
        unique=True,
        null=True,
        blank=True,
    )
    course = models.CharField(max_length=120, blank=True)
    year_of_study = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )
    department = models.CharField(max_length=120, blank=True)
    alternate_email = models.EmailField(blank=True)

    REQUIRED_FIELDS = ["email"]

    def __str__(self):
        return f"{self.username} ({self.role})"
