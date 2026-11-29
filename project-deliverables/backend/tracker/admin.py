from django.contrib import admin
from .models import (
    AIRecommendation,
    Certificate,
    Internship,
    LearningProgress,
    Skill,
    StudentProfile,
)

admin.site.register(StudentProfile)
admin.site.register(Internship)
admin.site.register(Skill)
admin.site.register(Certificate)
admin.site.register(LearningProgress)
admin.site.register(AIRecommendation)
