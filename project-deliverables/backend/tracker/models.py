from django.conf import settings
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class StudentProfile(models.Model):
    THEME_CHOICES = [('dark', 'Dark'), ('light', 'Light')]

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='student_profile',
    )
    full_name = models.CharField(max_length=150)
    college = models.CharField(max_length=200, blank=True, default='')
    branch = models.CharField(max_length=150, blank=True, default='')
    semester = models.PositiveSmallIntegerField(
        default=6, validators=[MinValueValidator(1), MaxValueValidator(12)]
    )
    graduation_year = models.PositiveSmallIntegerField(default=2027)
    career_goal = models.CharField(
        max_length=200, default='Full-Stack Software Engineer'
    )
    bio = models.TextField(blank=True, default='')
    github_url = models.URLField(max_length=300, blank=True, default='')
    linkedin_url = models.URLField(max_length=300, blank=True, default='')
    theme_preference = models.CharField(
        max_length=10, choices=THEME_CHOICES, default='dark'
    )
    email_reminders = models.BooleanField(default=True)
    weekly_digest = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"{self.full_name} ({self.career_goal})"


class Internship(models.Model):
    STATUS_CHOICES = [
        ('Saved', 'Saved'),
        ('Applied', 'Applied'),
        ('OA / Assessment', 'OA / Assessment'),
        ('Interview', 'Interview'),
        ('Offer', 'Offer'),
        ('Rejected', 'Rejected'),
    ]
    WORK_MODE_CHOICES = [
        ('Remote', 'Remote'),
        ('Hybrid', 'Hybrid'),
        ('On-site', 'On-site'),
    ]

    student = models.ForeignKey(
        StudentProfile, on_delete=models.CASCADE, related_name='internships'
    )
    company = models.CharField(max_length=160)
    role = models.CharField(max_length=160)
    location = models.CharField(max_length=120, default='Remote')
    work_mode = models.CharField(
        max_length=20, choices=WORK_MODE_CHOICES, default='Hybrid'
    )
    stipend = models.CharField(max_length=80, blank=True, default='')
    applied_date = models.DateField(null=True, blank=True)
    start_date = models.DateField(null=True, blank=True)
    end_date = models.DateField(null=True, blank=True)
    deadline = models.DateField(null=True, blank=True)
    status = models.CharField(max_length=30, choices=STATUS_CHOICES, default='Saved')
    notes = models.TextField(blank=True, default='')
    job_url = models.URLField(max_length=300, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-updated_at', '-id']


class Skill(models.Model):
    CATEGORY_CHOICES = [
        ('Frontend', 'Frontend'),
        ('Backend', 'Backend'),
        ('AI / ML', 'AI / ML'),
        ('Database', 'Database'),
        ('Cloud & DevOps', 'Cloud & DevOps'),
        ('Core CS', 'Core CS'),
    ]
    LEVEL_CHOICES = [
        ('Beginner', 'Beginner'),
        ('Intermediate', 'Intermediate'),
        ('Advanced', 'Advanced'),
    ]

    student = models.ForeignKey(
        StudentProfile, on_delete=models.CASCADE, related_name='skills'
    )
    name = models.CharField(max_length=140)
    category = models.CharField(
        max_length=30, choices=CATEGORY_CHOICES, default='Core CS'
    )
    level = models.CharField(
        max_length=20, choices=LEVEL_CHOICES, default='Beginner'
    )
    progress = models.PositiveSmallIntegerField(
        default=0, validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    target_role_weight = models.PositiveSmallIntegerField(
        default=80, validators=[MinValueValidator(10), MaxValueValidator(100)]
    )
    notes = models.TextField(blank=True, default='')
    updated_at = models.DateTimeField(auto_now=True)


class Certificate(models.Model):
    student = models.ForeignKey(
        StudentProfile, on_delete=models.CASCADE, related_name='certificates'
    )
    title = models.CharField(max_length=200)
    issuer = models.CharField(max_length=160)
    credential_id = models.CharField(max_length=120, blank=True, default='')
    credential_url = models.URLField(max_length=300, blank=True, default='')
    completion_date = models.DateField(null=True, blank=True)
    expiry_date = models.DateField(null=True, blank=True)
    certificate_file = models.FileField(
        upload_to='certificates/%Y/%m/', null=True, blank=True
    )
    skills_covered = models.CharField(max_length=300, blank=True, default='')
    created_at = models.DateTimeField(auto_now_add=True)


class LearningProgress(models.Model):
    STATUS_CHOICES = [
        ('Not Started', 'Not Started'),
        ('In Progress', 'In Progress'),
        ('Completed', 'Completed'),
    ]

    student = models.ForeignKey(
        StudentProfile, on_delete=models.CASCADE, related_name='learning_courses'
    )
    course_title = models.CharField(max_length=200)
    platform = models.CharField(max_length=140)
    category = models.CharField(
        max_length=30, choices=Skill.CATEGORY_CHOICES, default='Core CS'
    )
    progress_percent = models.PositiveSmallIntegerField(
        default=0, validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    hours_completed = models.DecimalField(max_digits=6, decimal_places=2, default=0)
    total_hours = models.DecimalField(max_digits=6, decimal_places=2, default=10)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default='In Progress'
    )
    target_date = models.DateField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)


class AIRecommendation(models.Model):
    SOURCE_CHOICES = [
        ('gemini', 'Gemini AI'),
        ('rule_based_fallback', 'Rule-Based Fallback'),
    ]

    student = models.ForeignKey(
        StudentProfile, on_delete=models.CASCADE, related_name='ai_recommendations'
    )
    career_goal = models.CharField(max_length=200)
    source = models.CharField(max_length=30, choices=SOURCE_CHOICES)
    fallback_reason = models.TextField(null=True, blank=True)
    summary = models.TextField()
    readiness_score = models.PositiveSmallIntegerField(
        default=0, validators=[MinValueValidator(0), MaxValueValidator(100)]
    )
    skill_gaps = models.JSONField(default=list)
    recommended_skills = models.JSONField(default=list)
    roadmap_steps = models.JSONField(default=list)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
