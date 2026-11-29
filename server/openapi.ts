export function buildOpenApiSpec(baseUrl: string) {
  return {
    openapi: '3.0.3',
    info: {
      title: 'NEXORA REST API',
      version: '1.1.0',
      description:
        'NEXORA — AI-Based Internship & Skill Tracker REST API supporting authentication, password recovery, guided onboarding, student profiles, internships, skills, certificates with file uploads, learning progress, and Gemini-powered career recommendations.',
    },
    servers: [{ url: baseUrl || 'http://localhost:3000', description: 'NEXORA API Server' }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'HMAC-SHA256 Token',
        },
      },
    },
    security: [{ BearerAuth: [] }],
    paths: {
      '/api/auth/register': {
        post: {
          tags: ['Authentication'],
          summary: 'Register a new student account',
          security: [],
          responses: { '201': { description: 'Account created and session token returned' } },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Authentication'],
          summary: 'Authenticate student and obtain session token',
          security: [],
          responses: { '200': { description: 'Authenticated' } },
        },
      },
      '/api/auth/me': {
        get: {
          tags: ['Authentication'],
          summary: 'Retrieve current authenticated student profile',
          responses: { '200': { description: 'Current student profile' } },
        },
      },
      '/api/auth/forgot-password': {
        post: {
          tags: ['Authentication'],
          summary: 'Issue a timed 6-digit password recovery code',
          security: [],
          responses: { '200': { description: 'Recovery request accepted' } },
        },
      },
      '/api/auth/reset-password': {
        post: {
          tags: ['Authentication'],
          summary: 'Reset password using verified 6-digit recovery code',
          security: [],
          responses: { '200': { description: 'Password reset succeeded' } },
        },
      },
      '/api/auth/change-password': {
        post: {
          tags: ['Authentication'],
          summary: 'Change authenticated student password',
          responses: { '200': { description: 'Password updated' } },
        },
      },
      '/api/onboarding/complete': {
        post: {
          tags: ['Onboarding'],
          summary: 'Save guided onboarding career goal, starter skills, and optional first internship',
          responses: { '200': { description: 'Onboarding completed' } },
        },
      },
      '/api/account': {
        delete: {
          tags: ['Account'],
          summary: 'Permanently delete authenticated student account and uploaded files',
          responses: { '200': { description: 'Account deleted' } },
        },
      },
      '/api/dashboard/summary': {
        get: {
          tags: ['Dashboard'],
          summary: 'Get aggregated internship metrics, skill charts, deadlines, and recent activity',
          responses: { '200': { description: 'Dashboard summary payload' } },
        },
      },
      '/api/profile': {
        get: {
          tags: ['Profile'],
          summary: 'Get student profile',
          responses: { '200': { description: 'StudentProfile object' } },
        },
        patch: {
          tags: ['Profile'],
          summary: 'Update student profile, career goal, and preferences',
          responses: { '200': { description: 'Updated StudentProfile' } },
        },
      },
      '/api/internships': {
        get: {
          tags: ['Internships'],
          summary: 'List internships with search, status filter, and pagination',
          responses: { '200': { description: 'Paginated internships' } },
        },
        post: {
          tags: ['Internships'],
          summary: 'Create a new internship record',
          responses: { '201': { description: 'Internship created' } },
        },
      },
      '/api/internships/{id}': {
        patch: {
          tags: ['Internships'],
          summary: 'Update an internship record or Kanban status',
          responses: { '200': { description: 'Internship updated' } },
        },
        delete: {
          tags: ['Internships'],
          summary: 'Delete an internship record',
          responses: { '200': { description: 'Internship deleted' } },
        },
      },
      '/api/skills': {
        get: {
          tags: ['Skills'],
          summary: 'List skills with category filter and search',
          responses: { '200': { description: 'Skills list' } },
        },
        post: {
          tags: ['Skills'],
          summary: 'Add a skill with proficiency level and percentage',
          responses: { '201': { description: 'Skill created' } },
        },
      },
      '/api/skills/{id}': {
        patch: {
          tags: ['Skills'],
          summary: 'Update skill proficiency level or progress',
          responses: { '200': { description: 'Skill updated' } },
        },
        delete: {
          tags: ['Skills'],
          summary: 'Delete a skill',
          responses: { '200': { description: 'Skill deleted' } },
        },
      },
      '/api/certificates': {
        get: {
          tags: ['Certificates'],
          summary: 'List earned certificates',
          responses: { '200': { description: 'Certificates list' } },
        },
        post: {
          tags: ['Certificates'],
          summary: 'Create certificate with optional multipart file upload (PDF/image)',
          responses: { '201': { description: 'Certificate uploaded' } },
        },
      },
      '/api/certificates/{id}/file': {
        get: {
          tags: ['Certificates'],
          summary: 'Securely download/view uploaded certificate file',
          responses: { '200': { description: 'Binary file stream' } },
        },
      },
      '/api/learning': {
        get: {
          tags: ['Learning Progress'],
          summary: 'List courses and learning progress',
          responses: { '200': { description: 'Learning courses list' } },
        },
        post: {
          tags: ['Learning Progress'],
          summary: 'Add a learning course or track',
          responses: { '201': { description: 'Course created' } },
        },
      },
      '/api/ai/recommend': {
        post: {
          tags: ['AI Career Coach'],
          summary: 'Run Gemini AI career analysis (or rule-based fallback) and persist history',
          responses: { '201': { description: 'AIRecommendation created' } },
        },
      },
      '/api/ai/recommendations': {
        get: {
          tags: ['AI Career Coach'],
          summary: 'Retrieve saved AI recommendation history',
          responses: { '200': { description: 'Recommendation history list' } },
        },
      },
    },
  };
}

export function buildPostmanCollection(baseUrl: string) {
  const url = baseUrl || 'http://localhost:3000';
  return {
    info: {
      name: 'NEXORA API Collection',
      schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json',
      description: 'Postman collection for testing NEXORA AI-Based Internship & Skill Tracker endpoints.',
    },
    variable: [
      { key: 'baseUrl', value: url },
      { key: 'token', value: '' },
    ],
    item: [
      {
        name: 'Auth - Login Demo Student',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json' }],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              { email: 'aarav.sharma@skillorbit.edu', password: 'SkillOrbit2026!' },
              null,
              2
            ),
          },
          url: '{{baseUrl}}/api/auth/login',
        },
      },
      {
        name: 'Dashboard - Summary',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{token}}' }],
          url: '{{baseUrl}}/api/dashboard/summary',
        },
      },
      {
        name: 'Internships - List',
        request: {
          method: 'GET',
          header: [{ key: 'Authorization', value: 'Bearer {{token}}' }],
          url: '{{baseUrl}}/api/internships?page=1&pageSize=20',
        },
      },
      {
        name: 'Skills - Create',
        request: {
          method: 'POST',
          header: [
            { key: 'Authorization', value: 'Bearer {{token}}' },
            { key: 'Content-Type', value: 'application/json' },
          ],
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              { name: 'GraphQL', category: 'Backend', level: 'Intermediate', progress: 60 },
              null,
              2
            ),
          },
          url: '{{baseUrl}}/api/skills',
        },
      },
      {
        name: 'AI Career Coach - Generate Recommendation',
        request: {
          method: 'POST',
          header: [
            { key: 'Authorization', value: 'Bearer {{token}}' },
            { key: 'Content-Type', value: 'application/json' },
          ],
          body: {
            mode: 'raw',
            raw: JSON.stringify({ focus_note: 'Summer 2027 internships' }, null, 2),
          },
          url: '{{baseUrl}}/api/ai/recommend',
        },
      },
    ],
  };
}
