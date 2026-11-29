from rest_framework import serializers
from .models import (
    AIRecommendation,
    Certificate,
    Internship,
    LearningProgress,
    Skill,
    StudentProfile,
)


class StudentProfileSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = StudentProfile
        fields = [
            'id',
            'username',
            'email',
            'full_name',
            'college',
            'branch',
            'semester',
            'graduation_year',
            'career_goal',
            'bio',
            'github_url',
            'linkedin_url',
            'theme_preference',
            'email_reminders',
            'weekly_digest',
            'updated_at',
        ]


class InternshipSerializer(serializers.ModelSerializer):
    class Meta:
        model = Internship
        exclude = ['student']


class SkillSerializer(serializers.ModelSerializer):
    class Meta:
        model = Skill
        exclude = ['student']


class CertificateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Certificate
        exclude = ['student']


class LearningProgressSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningProgress
        exclude = ['student']


class AIRecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIRecommendation
        exclude = ['student']
