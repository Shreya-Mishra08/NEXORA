from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter

from .views import (
    AICareerCoachView,
    CertificateViewSet,
    CurrentUserView,
    DashboardSummaryView,
    InternshipViewSet,
    LearningProgressViewSet,
    LoginView,
    LogoutView,
    ProfileAPIView,
    RegisterView,
    SkillViewSet,
)

router = DefaultRouter()
router.register(r'internships', InternshipViewSet, basename='internship')
router.register(r'skills', SkillViewSet, basename='skill')
router.register(r'certificates', CertificateViewSet, basename='certificate')
router.register(r'learning', LearningProgressViewSet, basename='learning')

urlpatterns = [
    path('api/auth/register/', RegisterView.as_view(), name='auth-register'),
    path('api/auth/login/', LoginView.as_view(), name='auth-login'),
    path('api/auth/logout/', LogoutView.as_view(), name='auth-logout'),
    path('api/auth/me/', CurrentUserView.as_view(), name='auth-me'),
    path('api/dashboard/summary/', DashboardSummaryView.as_view(), name='dashboard-summary'),
    path('api/', include(router.urls)),
    path('api/profile/', ProfileAPIView.as_view(), name='student-profile'),
    path('api/ai/recommend/', AICareerCoachView.as_view(), name='ai-recommend'),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path(
        'api/schema/swagger-ui/',
        SpectacularSwaggerView.as_view(url_name='schema'),
        name='swagger-ui',
    ),
]
