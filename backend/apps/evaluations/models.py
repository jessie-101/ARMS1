
from django.conf import settings
from django.db import models
from django.core.validators import MaxValueValidator, MinValueValidator


class Evaluation(models.Model):
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="evaluations",
    )

    supervisor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="evaluations_given",
    )

    technical_skills = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(20)],
    )

    communication = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(20)],
    )

    punctuality = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(20)],
    )

    overall_score = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(0), MaxValueValidator(60)],
    )

    remarks = models.TextField(blank=True)

    evaluation_date = models.DateField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        scores = [
            self.technical_skills,
            self.communication,
            self.punctuality,
        ]

        if all(score is not None for score in scores):
            self.overall_score = sum(scores)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"Evaluation for {self.student} by {self.supervisor}"
