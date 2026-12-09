export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CampusOS Institutional Intelligence API',
    version: '1.0.0',
    description:
      'REST APIs for CampusOS covering Authentication, Role-Based Access, Student Success Engine, Attendance Hub, Academic Performance, Achievement Portfolio, Department Intelligence, Intervention Center, and Placement Readiness.',
  },
  servers: [{ url: '/api', description: 'CampusOS API Server' }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      StudentInput: {
        type: 'object',
        required: ['rollNumber', 'fullName', 'email', 'departmentId', 'semester', 'gpa', 'attendanceRate'],
        properties: {
          rollNumber: { type: 'string', example: 'CSE-2026-042' },
          fullName: { type: 'string', example: 'Aria Verma' },
          email: { type: 'string', format: 'email', example: 'aria.v@campusos.edu' },
          departmentId: { type: 'string', example: 'dept_cse' },
          semester: { type: 'integer', minimum: 1, maximum: 12, example: 5 },
          gpa: { type: 'number', minimum: 0, maximum: 4, example: 3.65 },
          attendanceRate: { type: 'number', minimum: 0, maximum: 100, example: 88 },
          participationScore: { type: 'number', minimum: 0, maximum: 100, example: 84 },
          activitiesCount: { type: 'integer', minimum: 0, example: 4 },
          journeyStage: {
            type: 'string',
            enum: ['Admission', 'Registration', 'Learning', 'Projects', 'Achievements', 'Internships', 'Graduation'],
          },
          skills: { type: 'array', items: { type: 'string' }, example: ['TypeScript', 'React', 'SQL'] },
        },
      },
      AttendanceInput: {
        type: 'object',
        required: ['studentId', 'courseCode', 'date', 'status'],
        properties: {
          studentId: { type: 'string', example: 'stu_101' },
          courseCode: { type: 'string', example: 'CS-401' },
          date: { type: 'string', example: '2026-12-08' },
          status: { type: 'string', enum: ['present', 'absent', 'excused'] },
        },
      },
      InterventionInput: {
        type: 'object',
        required: ['studentId', 'actionType', 'notes'],
        properties: {
          studentId: { type: 'string', example: 'stu_102' },
          actionType: { type: 'string', enum: ['Schedule Meeting', 'Recommend Workshop', 'Contact Student'] },
          notes: { type: 'string', example: 'Advisor review scheduled for attendance recovery plan.' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/public/pulse': {
      get: {
        tags: ['Public'],
        summary: 'Get public Campus Pulse metrics, live feed, and upcoming workshops',
        security: [],
        responses: { '200': { description: 'Campus Pulse snapshot' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Authentication'],
        summary: 'Register a new CampusOS user (bcrypt + JWT)',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password', 'role'],
                properties: {
                  name: { type: 'string' },
                  email: { type: 'string', format: 'email' },
                  password: { type: 'string', minLength: 8 },
                  role: { type: 'string', enum: ['admin', 'faculty', 'student'] },
                  departmentId: { type: 'string' },
                },
              },
            },
          },
        },
        responses: { '201': { description: 'Registered and JWT issued' }, '400': { description: 'Validation error' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Authenticate with email and password',
        security: [],
        responses: { '200': { description: 'JWT issued' }, '401': { description: 'Invalid credentials' } },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Authentication'],
        summary: 'Initiate password reset flow',
        security: [],
        responses: { '200': { description: 'Reset instructions processed' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Authentication'],
        summary: 'Get authenticated user profile',
        responses: { '200': { description: 'Current user' }, '401': { description: 'Unauthorized' } },
      },
    },
    '/dashboard/overview': {
      get: {
        tags: ['Command Center'],
        summary: 'Fetch institutional KPIs, Health Score overview, Placement Readiness, and Critical Alerts',
        responses: { '200': { description: 'Dashboard overview payload' } },
      },
    },
    '/students': {
      get: {
        tags: ['Student Management'],
        summary: 'Search, filter, sort, and paginate students',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'departmentId', in: 'query', schema: { type: 'string' } },
          { name: 'riskLevel', in: 'query', schema: { type: 'string', enum: ['optimal', 'watch', 'critical'] } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['fullName', 'gpa', 'attendanceRate', 'healthScore', 'placementReadiness'] } },
          { name: 'sortOrder', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'] } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 8 } },
        ],
        responses: { '200': { description: 'Paginated student list' } },
      },
      post: {
        tags: ['Student Management'],
        summary: 'Create a student record and compute Student Success Engine score',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/StudentInput' } } },
        },
        responses: { '201': { description: 'Student created' }, '403': { description: 'Requires admin or faculty role' } },
      },
    },
    '/students/{id}': {
      get: {
        tags: ['Student Management'],
        summary: 'Get detailed student record with marks, attendance, projects, and achievements',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Student detail' }, '404': { description: 'Not found' } },
      },
      put: {
        tags: ['Student Management'],
        summary: 'Update student record and recalculate Student Success Engine score',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Student updated' } },
      },
      delete: {
        tags: ['Student Management'],
        summary: 'Delete student record (Admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Deleted' }, '403': { description: 'Admin required' } },
      },
    },
    '/attendance': {
      get: {
        tags: ['Attendance Hub'],
        summary: 'Fetch daily, monthly, heatmap, and department attendance analytics',
        parameters: [
          { name: 'departmentId', in: 'query', schema: { type: 'string' } },
          { name: 'date', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Attendance analytics & logs' } },
      },
      post: {
        tags: ['Attendance Hub'],
        summary: 'Mark daily student attendance',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/AttendanceInput' } } },
        },
        responses: { '201': { description: 'Attendance recorded' } },
      },
    },
    '/academics': {
      get: {
        tags: ['Academic Performance'],
        summary: 'Get GPA distribution, semester trends, and course marks',
        responses: { '200': { description: 'Academic performance payload' } },
      },
    },
    '/academics/marks': {
      post: {
        tags: ['Academic Performance'],
        summary: 'Record course marks and update semester GPA',
        responses: { '201': { description: 'Marks recorded' } },
      },
    },
    '/achievements': {
      get: { tags: ['Achievement Portfolio'], summary: 'List achievements, hackathons, competitions, and certifications', responses: { '200': { description: 'Achievements list' } } },
      post: { tags: ['Achievement Portfolio'], summary: 'Add a new student achievement', responses: { '201': { description: 'Created' } } },
    },
    '/projects': {
      get: { tags: ['Achievement Portfolio'], summary: 'List student engineering and research projects', responses: { '200': { description: 'Projects list' } } },
      post: { tags: ['Achievement Portfolio'], summary: 'Create a student project', responses: { '201': { description: 'Created' } } },
    },
    '/notifications': {
      get: { tags: ['Communication Center'], summary: 'List announcements, department messages, and workshop alerts', responses: { '200': { description: 'Notifications list' } } },
      post: { tags: ['Communication Center'], summary: 'Publish announcement or department alert', responses: { '201': { description: 'Created' } } },
    },
    '/events': {
      get: { tags: ['Communication Center'], summary: 'List campus events and workshops', responses: { '200': { description: 'Events list' } } },
      post: { tags: ['Communication Center'], summary: 'Create campus event or workshop', responses: { '201': { description: 'Created' } } },
    },
    '/events/{id}/register': {
      post: {
        tags: ['Communication Center'],
        summary: 'Register for a campus workshop or event',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Registered' } },
      },
    },
    '/departments': {
      get: { tags: ['Department Intelligence'], summary: 'Compare departments across attendance, GPA, achievements, and student distribution', responses: { '200': { description: 'Department analytics' } } },
    },
    '/faculty': {
      get: { tags: ['Department Intelligence'], summary: 'List faculty directory', responses: { '200': { description: 'Faculty list' } } },
      post: { tags: ['Department Intelligence'], summary: 'Add faculty member (Admin only)', responses: { '201': { description: 'Created' } } },
    },
    '/interventions': {
      get: { tags: ['Intervention Center'], summary: 'Get at-risk students and intervention workflows', responses: { '200': { description: 'Interventions list' } } },
      post: {
        tags: ['Intervention Center'],
        summary: 'Create an intervention workflow',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/InterventionInput' } } },
        },
        responses: { '201': { description: 'Intervention created' } },
      },
    },
    '/interventions/{id}': {
      patch: {
        tags: ['Intervention Center'],
        summary: 'Update intervention status or notes',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Intervention updated' } },
      },
    },
    '/placement-readiness': {
      get: { tags: ['Placement Readiness'], summary: 'Evaluate placement readiness scores across projects, skills, certifications, achievements, and GPA', responses: { '200': { description: 'Placement readiness insights' } } },
    },
    '/activity-logs': {
      get: { tags: ['Command Center'], summary: 'Get institutional activity feed', responses: { '200': { description: 'Activity logs' } } },
    },
  },
};
