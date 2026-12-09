export type UserRole = 'admin' | 'faculty' | 'student';

export type RiskLevel = 'optimal' | 'watch' | 'critical';

export type JourneyStage =
  | 'Admission'
  | 'Registration'
  | 'Learning'
  | 'Projects'
  | 'Achievements'
  | 'Internships'
  | 'Graduation';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  departmentId?: string;
  avatarUrl?: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  headName: string;
  building: string;
  targetAttendance: number;
  createdAt: string;
}

export interface DepartmentAnalytics extends Department {
  studentCount: number;
  facultyCount: number;
  avgAttendance: number;
  avgGpa: number;
  avgHealthScore: number;
  avgPlacementReadiness: number;
  achievementsCount: number;
  projectsCount: number;
  atRiskCount: number;
}

export interface SemesterRecord {
  semester: number;
  gpa: number;
  credits: number;
  avgMarks: number;
}

export interface CourseMark {
  id: string;
  studentId: string;
  courseCode: string;
  courseTitle: string;
  semester: number;
  marks: number;
  maxMarks: number;
  grade: string;
}

export interface Student {
  id: string;
  rollNumber: string;
  fullName: string;
  email: string;
  departmentId: string;
  semester: number;
  gpa: number;
  attendanceRate: number;
  participationScore: number;
  activitiesCount: number;
  achievementsCount: number;
  projectsCount: number;
  certificationsCount: number;
  healthScore: number;
  placementReadiness: number;
  riskLevel: RiskLevel;
  journeyStage: JourneyStage;
  skills: string[];
  semesterHistory: SemesterRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface FacultyMember {
  id: string;
  name: string;
  email: string;
  departmentId: string;
  designation: string;
  specialization: string;
  menteesCount: number;
  createdAt: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'excused';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  studentName?: string;
  departmentId: string;
  courseCode: string;
  date: string;
  status: AttendanceStatus;
  markedBy: string;
}

export type AchievementCategory =
  | 'Hackathon'
  | 'Competition'
  | 'Certification'
  | 'Research'
  | 'Leadership';

export interface Achievement {
  id: string;
  studentId: string;
  studentName?: string;
  departmentId?: string;
  title: string;
  category: AchievementCategory;
  issuer: string;
  awardedDate: string;
  points: number;
}

export type ProjectStatus = 'In Progress' | 'Under Review' | 'Published';

export interface Project {
  id: string;
  studentId: string;
  studentName?: string;
  departmentId?: string;
  title: string;
  summary: string;
  techStack: string[];
  status: ProjectStatus;
  updatedAt: string;
}

export type NotificationChannel = 'Announcement' | 'Department' | 'Workshop' | 'Alert';

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  departmentId?: string;
  authorName: string;
  createdAt: string;
}

export type EventCategory = 'Workshop' | 'Placement' | 'Hackathon' | 'Seminar';

export interface CampusEvent {
  id: string;
  title: string;
  category: EventCategory;
  eventDate: string;
  location: string;
  departmentId?: string;
  registrations: number;
  capacity: number;
}

export type InterventionAction =
  | 'Schedule Meeting'
  | 'Recommend Workshop'
  | 'Contact Student';

export type InterventionStatus = 'open' | 'scheduled' | 'resolved';

export interface Intervention {
  id: string;
  studentId: string;
  studentName?: string;
  departmentId?: string;
  healthScore?: number;
  attendanceRate?: number;
  gpa?: number;
  recommendedAction: InterventionAction;
  actionType: InterventionAction;
  notes: string;
  status: InterventionStatus;
  assignedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type ActivityCategory =
  | 'Attendance'
  | 'Achievement'
  | 'Placement'
  | 'Workshop'
  | 'Intervention'
  | 'Academic';

export interface ActivityLog {
  id: string;
  actorName: string;
  category: ActivityCategory;
  summary: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface DashboardOverview {
  totals: {
    students: number;
    faculty: number;
    departments: number;
    attendanceRate: number;
    avgHealthScore: number;
    avgPlacementReadiness: number;
    criticalAlertsCount: number;
    projectsCount: number;
    achievementsCount: number;
  };
  healthDistribution: {
    optimal: number;
    watch: number;
    critical: number;
  };
  placementDistribution: {
    ready: number;
    developing: number;
    early: number;
  };
  criticalAlerts: Array<{
    studentId: string;
    fullName: string;
    rollNumber: string;
    departmentId: string;
    healthScore: number;
    attendanceRate: number;
    gpa: number;
    reason: string;
  }>;
  recentActivities: ActivityLog[];
  departmentComparison: DepartmentAnalytics[];
}
