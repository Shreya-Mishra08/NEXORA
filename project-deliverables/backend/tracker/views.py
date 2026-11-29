import json
import os
from django.contrib.auth import authenticate, get_user_model
from django.db import transaction
from django.db.models import Avg
from google import genai
from rest_framework import permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    AIRecommendation,
    Certificate,
    Internship,
    LearningProgress,
    Skill,
    StudentProfile,
)
from .serializers import (
    AIRecommendationSerializer,
    CertificateSerializer,
    InternshipSerializer,
    LearningProgressSerializer,
    SkillSerializer,
    StudentProfileSerializer,
)

User = get_user_model()


class RegisterView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        email = (request.data.get('email') or '').strip().lower()
        password = request.data.get('password') or ''
        full_name = (request.data.get('full_name') or '').strip()
        username = (request.data.get('username') or email.split('@')[0]).strip()

        if not full_name or not email or len(password) < 8:
            return Response(
                {'error': 'Valid full_name, email, and 8+ character password are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if User.objects.filter(email=email).exists() or User.objects.filter(username=username).exists():
            return Response(
                {'error': 'An account with this email or username already exists.'},
                status=status.HTTP_409_CONFLICT,
            )

        with transaction.atomic():
            user = User.objects.create_user(username=username, email=email, password=password)
            profile = StudentProfile.objects.create(
                user=user,
                full_name=full_name,
                college=(request.data.get('college') or '').strip(),
                branch=(request.data.get('branch') or 'Computer Science').strip(),
                semester=int(request.data.get('semester') or 6),
                graduation_year=int(request.data.get('graduation_year') or 2027),
                career_goal=(request.data.get('career_goal') or 'Full-Stack Software Engineer').strip(),
            )
            token, _ = Token.objects.get_or_create(user=user)

        return Response(
            {'token': token.key, 'profile': StudentProfileSerializer(profile).data},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        identifier = (request.data.get('email') or request.data.get('username') or '').strip().lower()
        password = request.data.get('password') or ''

        user = User.objects.filter(email=identifier).first() or User.objects.filter(username=identifier).first()
        if not user:
            return Response({'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

        authenticated_user = authenticate(username=user.username, password=password)
        if not authenticated_user:
            return Response({'error': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)

        token, _ = Token.objects.get_or_create(user=authenticated_user)
        profile, _ = StudentProfile.objects.get_or_create(
            user=authenticated_user,
            defaults={'full_name': authenticated_user.username},
        )
        return Response({'token': token.key, 'profile': StudentProfileSerializer(profile).data})


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'message': 'Signed out successfully.'})


class CurrentUserView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response({'profile': StudentProfileSerializer(request.user.student_profile).data})


class DashboardSummaryView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile = request.user.student_profile
        internships = profile.internships.all()
        skills = profile.skills.all()
        courses = profile.learning_courses.all()

        return Response(
            {
                'profile': StudentProfileSerializer(profile).data,
                'metrics': {
                    'total_internships': internships.count(),
                    'active_applications': internships.exclude(status__in=['Saved', 'Rejected']).count(),
                    'offer_count': internships.filter(status='Offer').count(),
                    'total_skills': skills.count(),
                    'avg_skill_proficiency': round(skills.aggregate(avg=Avg('progress'))['avg'] or 0),
                    'certificates_count': profile.certificates.count(),
                    'courses_count': courses.count(),
                    'avg_learning_progress': round(courses.aggregate(avg=Avg('progress_percent'))['avg'] or 0),
                },
            }
        )


class StudentOwnedViewSet(viewsets.ModelViewSet):
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return self.queryset.filter(student=self.request.user.student_profile)

    def perform_create(self, serializer):
        serializer.save(student=self.request.user.student_profile)


class InternshipViewSet(StudentOwnedViewSet):
    queryset = Internship.objects.all()
    serializer_class = InternshipSerializer


class SkillViewSet(StudentOwnedViewSet):
    queryset = Skill.objects.all()
    serializer_class = SkillSerializer


class CertificateViewSet(StudentOwnedViewSet):
    queryset = Certificate.objects.all()
    serializer_class = CertificateSerializer


class LearningProgressViewSet(StudentOwnedViewSet):
    queryset = LearningProgress.objects.all()
    serializer_class = LearningProgressSerializer


class ProfileAPIView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        serializer = StudentProfileSerializer(request.user.student_profile)
        return Response({'profile': serializer.data})

    def patch(self, request):
        serializer = StudentProfileSerializer(
            request.user.student_profile, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({'profile': serializer.data})


class AICareerCoachView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        recs = AIRecommendation.objects.filter(
            student=request.user.student_profile
        )[:15]
        return Response({'items': AIRecommendationSerializer(recs, many=True).data})

    def post(self, request):
        profile = request.user.student_profile
        career_goal = request.data.get('career_goal') or profile.career_goal
        skills = list(
            profile.skills.values('name', 'category', 'level', 'progress')
        )
        courses = list(
            profile.learning_courses.values(
                'course_title', 'category', 'progress_percent', 'status'
            )
        )

        api_key = os.environ.get('GEMINI_API_KEY', '').strip()
        if not api_key:
            rec = self._build_fallback(
                profile,
                career_goal,
                skills,
                'GEMINI_API_KEY is not configured; using rule-based career engine.',
            )
            return Response(
                {'item': AIRecommendationSerializer(rec).data},
                status=status.HTTP_201_CREATED,
            )

        try:
            client = genai.Client(api_key=api_key)
            prompt = (
                f"Analyze student career readiness for '{career_goal}'. "
                f"Branch: {profile.branch}, Semester: {profile.semester}. "
                f"Skills: {json.dumps(skills)}. Courses: {json.dumps(courses)}. "
                "Return JSON with keys: readiness_score (0-100), summary, "
                "skill_gaps, recommended_skills, roadmap_steps."
            )
            response = client.models.generate_content(
                model='gemini-4-hydrogen',
                contents=prompt,
                config={'response_mime_type': 'application/json'},
            )
            data = json.loads(response.text)
            rec = AIRecommendation.objects.create(
                student=profile,
                career_goal=career_goal,
                source='gemini',
                fallback_reason=None,
                summary=data.get('summary', ''),
                readiness_score=int(data.get('readiness_score', 70)),
                skill_gaps=data.get('skill_gaps', []),
                recommended_skills=data.get('recommended_skills', []),
                roadmap_steps=data.get('roadmap_steps', []),
            )
        except Exception as exc:
            rec = self._build_fallback(profile, career_goal, skills, str(exc))

        return Response(
            {'item': AIRecommendationSerializer(rec).data},
            status=status.HTTP_201_CREATED,
        )

    def _build_fallback(self, profile, career_goal, skills, reason):
        avg = (
            int(sum(s['progress'] for s in skills) / len(skills))
            if skills
            else 35
        )
        return AIRecommendation.objects.create(
            student=profile,
            career_goal=career_goal,
            source='rule_based_fallback',
            fallback_reason=reason,
            summary=(
                f"Rule-based evaluation for {career_goal}: average tracked "
                f"skill proficiency is {avg}%."
            ),
            readiness_score=min(95, max(20, avg)),
            skill_gaps=[],
            recommended_skills=[],
            roadmap_steps=[],
        )
