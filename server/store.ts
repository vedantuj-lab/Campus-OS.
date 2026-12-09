import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type {
  Achievement,
  ActivityCategory,
  ActivityLog,
  AttendanceRecord,
  CampusEvent,
  CourseMark,
  Department,
  DepartmentAnalytics,
  FacultyMember,
  Intervention,
  InterventionAction,
  NotificationItem,
  Project,
  RiskLevel,
  Student,
  UserRole,
} from '../src/types/campus.ts';

export interface ServerUser {
  id: string;
  name: string;
  email: string;
  passwordHash?: string;
  role: UserRole;
  departmentId?: string;
  authProvider: 'local' | 'google';
  resetTokenHash?: string;
  resetTokenExpiresAt?: number;
  createdAt: string;
}

export function computeHealthScore(params: {
  attendanceRate: number;
  gpa: number;
  achievementsCount: number;
  participationScore: number;
  activitiesCount: number;
}): { healthScore: number; riskLevel: RiskLevel } {
  const attendanceComponent = Math.min(100, Math.max(0, params.attendanceRate)) * 0.3;
  const gpaComponent = Math.min(100, Math.max(0, (params.gpa / 4.0) * 100)) * 0.3;
  const achievementComponent = Math.min(100, params.achievementsCount * 22) * 0.15;
  const participationComponent = Math.min(100, Math.max(0, params.participationScore)) * 0.15;
  const activityComponent = Math.min(100, params.activitiesCount * 16) * 0.1;

  const healthScore = Math.round(
    attendanceComponent +
      gpaComponent +
      achievementComponent +
      participationComponent +
      activityComponent
  );

  const riskLevel: RiskLevel =
    healthScore < 65 ? 'critical' : healthScore < 78 ? 'watch' : 'optimal';

  return { healthScore, riskLevel };
}

export function computePlacementReadiness(params: {
  gpa: number;
  projectsCount: number;
  skillsCount: number;
  certificationsCount: number;
  achievementsCount: number;
}): number {
  const gpaScore = Math.min(100, (params.gpa / 4.0) * 100) * 0.3;
  const projectScore = Math.min(100, params.projectsCount * 30) * 0.25;
  const skillsScore = Math.min(100, params.skillsCount * 14) * 0.2;
  const certScore = Math.min(100, params.certificationsCount * 34) * 0.15;
  const achScore = Math.min(100, params.achievementsCount * 25) * 0.1;
  return Math.round(gpaScore + projectScore + skillsScore + certScore + achScore);
}

export function recommendInterventionAction(student: Student): InterventionAction {
  if (student.attendanceRate < 70 || student.healthScore < 60) {
    return 'Schedule Meeting';
  }
  if (student.gpa < 2.9 || student.projectsCount === 0) {
    return 'Recommend Workshop';
  }
  return 'Contact Student';
}

const nowIso = (minsAgo = 0) =>
  new Date(Date.now() - minsAgo * 60_000).toISOString();

export const store = {
  users: [] as ServerUser[],
  adminClaimed: false,
  departments: [
    {
      id: 'dept_cse',
      code: 'CSE',
      name: 'Computer Science & Engineering',
      headName: 'Dr. Elena Rostova',
      building: 'Turing Hall',
      targetAttendance: 85,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'dept_ece',
      code: 'ECE',
      name: 'Electrical & Systems Engineering',
      headName: 'Dr. Marcus Vance',
      building: 'Maxwell Innovation Wing',
      targetAttendance: 82,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'dept_mech',
      code: 'MECH',
      name: 'Mechanical & Robotics',
      headName: 'Prof. Vikramaditya Nair',
      building: 'Archimedes Lab Complex',
      targetAttendance: 80,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'dept_bio',
      code: 'BIO',
      name: 'Biomedical & Life Sciences',
      headName: 'Dr. Claire Moreau',
      building: 'Franklin Science Pavilion',
      targetAttendance: 84,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'dept_fin',
      code: 'FIN',
      name: 'Quantitative Finance & Analytics',
      headName: 'Prof. David Chen',
      building: 'Sterling Commons',
      targetAttendance: 85,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
  ] as Department[],

  faculty: [
    {
      id: 'fac_1',
      name: 'Dr. Elena Rostova',
      email: 'e.rostova@campusos.edu',
      departmentId: 'dept_cse',
      designation: 'Professor & Department Chair',
      specialization: 'Distributed Systems & Fault Tolerance',
      menteesCount: 18,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'fac_2',
      name: 'Dr. Marcus Vance',
      email: 'm.vance@campusos.edu',
      departmentId: 'dept_ece',
      designation: 'Professor & Department Chair',
      specialization: 'VLSI & Embedded Silicon',
      menteesCount: 15,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'fac_3',
      name: 'Prof. Vikramaditya Nair',
      email: 'v.nair@campusos.edu',
      departmentId: 'dept_mech',
      designation: 'Associate Professor',
      specialization: 'Autonomous Mechatronics',
      menteesCount: 14,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'fac_4',
      name: 'Dr. Claire Moreau',
      email: 'c.moreau@campusos.edu',
      departmentId: 'dept_bio',
      designation: 'Professor & Research Lead',
      specialization: 'Computational Genomics',
      menteesCount: 12,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'fac_5',
      name: 'Prof. David Chen',
      email: 'd.chen@campusos.edu',
      departmentId: 'dept_fin',
      designation: 'Senior Lecturer',
      specialization: 'Stochastic Risk Modeling',
      menteesCount: 16,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
    {
      id: 'fac_6',
      name: 'Dr. Priya Subramanian',
      email: 'p.subramanian@campusos.edu',
      departmentId: 'dept_cse',
      designation: 'Assistant Professor',
      specialization: 'Applied Machine Learning & NLP',
      menteesCount: 20,
      createdAt: '2024-08-15T09:00:00.000Z',
    },
  ] as FacultyMember[],

  students: [] as Student[],
  attendance: [] as AttendanceRecord[],
  courseMarks: [] as CourseMark[],
  achievements: [] as Achievement[],
  projects: [] as Project[],
  notifications: [] as NotificationItem[],
  events: [] as CampusEvent[],
  interventions: [] as Intervention[],
  activityLogs: [] as ActivityLog[],
};

function initSeedData() {
  const rawStudents: Array<
    Omit<Student, 'healthScore' | 'placementReadiness' | 'riskLevel' | 'createdAt' | 'updatedAt'>
  > = [
    {
      id: 'stu_101',
      rollNumber: 'CSE-2026-001',
      fullName: 'Ananya Deshmukh',
      email: 'ananya.d@campusos.edu',
      departmentId: 'dept_cse',
      semester: 7,
      gpa: 3.91,
      attendanceRate: 95,
      participationScore: 92,
      activitiesCount: 6,
      achievementsCount: 4,
      projectsCount: 3,
      certificationsCount: 3,
      journeyStage: 'Internships',
      skills: ['TypeScript', 'Distributed Systems', 'PostgreSQL', 'React', 'Docker', 'AWS'],
      semesterHistory: [
        { semester: 4, gpa: 3.78, credits: 22, avgMarks: 88 },
        { semester: 5, gpa: 3.84, credits: 24, avgMarks: 90 },
        { semester: 6, gpa: 3.88, credits: 22, avgMarks: 92 },
        { semester: 7, gpa: 3.91, credits: 20, avgMarks: 94 },
      ],
    },
    {
      id: 'stu_102',
      rollNumber: 'CSE-2026-014',
      fullName: 'Rohan Kulkarni',
      email: 'rohan.k@campusos.edu',
      departmentId: 'dept_cse',
      semester: 5,
      gpa: 2.68,
      attendanceRate: 61,
      participationScore: 54,
      activitiesCount: 1,
      achievementsCount: 1,
      projectsCount: 1,
      certificationsCount: 0,
      journeyStage: 'Learning',
      skills: ['Python', 'JavaScript', 'SQL'],
      semesterHistory: [
        { semester: 2, gpa: 3.12, credits: 20, avgMarks: 76 },
        { semester: 3, gpa: 2.95, credits: 22, avgMarks: 71 },
        { semester: 4, gpa: 2.81, credits: 22, avgMarks: 68 },
        { semester: 5, gpa: 2.68, credits: 20, avgMarks: 64 },
      ],
    },
    {
      id: 'stu_103',
      rollNumber: 'ECE-2026-008',
      fullName: 'Maya Lin',
      email: 'maya.lin@campusos.edu',
      departmentId: 'dept_ece',
      semester: 7,
      gpa: 3.74,
      attendanceRate: 91,
      participationScore: 88,
      activitiesCount: 5,
      achievementsCount: 3,
      projectsCount: 3,
      certificationsCount: 2,
      journeyStage: 'Internships',
      skills: ['Embedded C', 'Verilog', 'RTOS', 'PCB Design', 'Python'],
      semesterHistory: [
        { semester: 4, gpa: 3.55, credits: 22, avgMarks: 84 },
        { semester: 5, gpa: 3.64, credits: 22, avgMarks: 86 },
        { semester: 6, gpa: 3.7, credits: 24, avgMarks: 88 },
        { semester: 7, gpa: 3.74, credits: 20, avgMarks: 90 },
      ],
    },
    {
      id: 'stu_104',
      rollNumber: 'MECH-2026-019',
      fullName: 'Lucas Sterling',
      email: 'lucas.s@campusos.edu',
      departmentId: 'dept_mech',
      semester: 5,
      gpa: 2.49,
      attendanceRate: 58,
      participationScore: 48,
      activitiesCount: 1,
      achievementsCount: 0,
      projectsCount: 1,
      certificationsCount: 0,
      journeyStage: 'Learning',
      skills: ['SolidWorks', 'MATLAB'],
      semesterHistory: [
        { semester: 2, gpa: 2.98, credits: 20, avgMarks: 74 },
        { semester: 3, gpa: 2.84, credits: 22, avgMarks: 70 },
        { semester: 4, gpa: 2.65, credits: 20, avgMarks: 65 },
        { semester: 5, gpa: 2.49, credits: 20, avgMarks: 60 },
      ],
    },
    {
      id: 'stu_105',
      rollNumber: 'BIO-2026-004',
      fullName: 'Zara Al-Mansoor',
      email: 'zara.m@campusos.edu',
      departmentId: 'dept_bio',
      semester: 6,
      gpa: 3.82,
      attendanceRate: 93,
      participationScore: 90,
      activitiesCount: 5,
      achievementsCount: 3,
      projectsCount: 2,
      certificationsCount: 2,
      journeyStage: 'Achievements',
      skills: ['Bioinformatics', 'R', 'Python', 'CRISPR Assay', 'Statistical Modeling'],
      semesterHistory: [
        { semester: 3, gpa: 3.69, credits: 20, avgMarks: 85 },
        { semester: 4, gpa: 3.74, credits: 22, avgMarks: 87 },
        { semester: 5, gpa: 3.79, credits: 22, avgMarks: 89 },
        { semester: 6, gpa: 3.82, credits: 22, avgMarks: 91 },
      ],
    },
    {
      id: 'stu_106',
      rollNumber: 'FIN-2026-011',
      fullName: 'Ethan Brooks',
      email: 'ethan.b@campusos.edu',
      departmentId: 'dept_fin',
      semester: 8,
      gpa: 3.68,
      attendanceRate: 88,
      participationScore: 84,
      activitiesCount: 4,
      achievementsCount: 2,
      projectsCount: 2,
      certificationsCount: 3,
      journeyStage: 'Graduation',
      skills: ['Quantitative Modeling', 'Python', 'Financial Econometrics', 'Tableau', 'SQL'],
      semesterHistory: [
        { semester: 5, gpa: 3.52, credits: 20, avgMarks: 83 },
        { semester: 6, gpa: 3.59, credits: 20, avgMarks: 85 },
        { semester: 7, gpa: 3.64, credits: 18, avgMarks: 87 },
        { semester: 8, gpa: 3.68, credits: 16, avgMarks: 89 },
      ],
    },
    {
      id: 'stu_107',
      rollNumber: 'CSE-2027-023',
      fullName: 'Siddharth Rao',
      email: 'siddharth.r@campusos.edu',
      departmentId: 'dept_cse',
      semester: 3,
      gpa: 3.18,
      attendanceRate: 74,
      participationScore: 71,
      activitiesCount: 3,
      achievementsCount: 1,
      projectsCount: 1,
      certificationsCount: 1,
      journeyStage: 'Projects',
      skills: ['C++', 'React', 'Node.js', 'Git'],
      semesterHistory: [
        { semester: 1, gpa: 3.35, credits: 20, avgMarks: 79 },
        { semester: 2, gpa: 3.24, credits: 22, avgMarks: 76 },
        { semester: 3, gpa: 3.18, credits: 22, avgMarks: 74 },
      ],
    },
    {
      id: 'stu_108',
      rollNumber: 'ECE-2027-031',
      fullName: 'Nadia Okafor',
      email: 'nadia.o@campusos.edu',
      departmentId: 'dept_ece',
      semester: 4,
      gpa: 2.55,
      attendanceRate: 63,
      participationScore: 58,
      activitiesCount: 2,
      achievementsCount: 0,
      projectsCount: 0,
      certificationsCount: 1,
      journeyStage: 'Registration',
      skills: ['Circuit Analysis', 'C', 'LabVIEW'],
      semesterHistory: [
        { semester: 1, gpa: 3.05, credits: 20, avgMarks: 74 },
        { semester: 2, gpa: 2.88, credits: 20, avgMarks: 70 },
        { semester: 3, gpa: 2.71, credits: 22, avgMarks: 66 },
        { semester: 4, gpa: 2.55, credits: 20, avgMarks: 62 },
      ],
    },
    {
      id: 'stu_109',
      rollNumber: 'MECH-2026-005',
      fullName: 'Arjun Malhotra',
      email: 'arjun.m@campusos.edu',
      departmentId: 'dept_mech',
      semester: 7,
      gpa: 3.59,
      attendanceRate: 89,
      participationScore: 86,
      activitiesCount: 4,
      achievementsCount: 2,
      projectsCount: 2,
      certificationsCount: 2,
      journeyStage: 'Internships',
      skills: ['ROS2', 'ANSYS', 'CAD/CAM', 'Python', 'Control Theory'],
      semesterHistory: [
        { semester: 4, gpa: 3.41, credits: 22, avgMarks: 81 },
        { semester: 5, gpa: 3.48, credits: 22, avgMarks: 83 },
        { semester: 6, gpa: 3.54, credits: 22, avgMarks: 85 },
        { semester: 7, gpa: 3.59, credits: 20, avgMarks: 87 },
      ],
    },
    {
      id: 'stu_110',
      rollNumber: 'BIO-2028-012',
      fullName: 'Hannah Park',
      email: 'hannah.p@campusos.edu',
      departmentId: 'dept_bio',
      semester: 2,
      gpa: 3.42,
      attendanceRate: 86,
      participationScore: 81,
      activitiesCount: 3,
      achievementsCount: 1,
      projectsCount: 1,
      certificationsCount: 1,
      journeyStage: 'Admission',
      skills: ['Molecular Biology', 'Python', 'Biostatistics'],
      semesterHistory: [
        { semester: 1, gpa: 3.38, credits: 18, avgMarks: 81 },
        { semester: 2, gpa: 3.42, credits: 20, avgMarks: 83 },
      ],
    },
    {
      id: 'stu_111',
      rollNumber: 'FIN-2027-017',
      fullName: 'Mateo Alvarez',
      email: 'mateo.a@campusos.edu',
      departmentId: 'dept_fin',
      semester: 5,
      gpa: 2.71,
      attendanceRate: 64,
      participationScore: 59,
      activitiesCount: 1,
      achievementsCount: 0,
      projectsCount: 1,
      certificationsCount: 0,
      journeyStage: 'Learning',
      skills: ['Excel VBA', 'Python', 'Accounting'],
      semesterHistory: [
        { semester: 2, gpa: 3.1, credits: 20, avgMarks: 75 },
        { semester: 3, gpa: 2.92, credits: 20, avgMarks: 71 },
        { semester: 4, gpa: 2.8, credits: 20, avgMarks: 68 },
        { semester: 5, gpa: 2.71, credits: 20, avgMarks: 65 },
      ],
    },
    {
      id: 'stu_112',
      rollNumber: 'CSE-2026-009',
      fullName: 'Elena Novak',
      email: 'elena.n@campusos.edu',
      departmentId: 'dept_cse',
      semester: 8,
      gpa: 3.87,
      attendanceRate: 94,
      participationScore: 91,
      activitiesCount: 5,
      achievementsCount: 3,
      projectsCount: 4,
      certificationsCount: 3,
      journeyStage: 'Graduation',
      skills: ['Go', 'Kubernetes', 'TypeScript', 'Rust', 'GraphQL'],
      semesterHistory: [
        { semester: 5, gpa: 3.79, credits: 22, avgMarks: 89 },
        { semester: 6, gpa: 3.82, credits: 22, avgMarks: 91 },
        { semester: 7, gpa: 3.85, credits: 20, avgMarks: 92 },
        { semester: 8, gpa: 3.87, credits: 16, avgMarks: 94 },
      ],
    },
  ];

  store.students = rawStudents.map((s) => {
    const { healthScore, riskLevel } = computeHealthScore({
      attendanceRate: s.attendanceRate,
      gpa: s.gpa,
      achievementsCount: s.achievementsCount,
      participationScore: s.participationScore,
      activitiesCount: s.activitiesCount,
    });
    const placementReadiness = computePlacementReadiness({
      gpa: s.gpa,
      projectsCount: s.projectsCount,
      skillsCount: s.skills.length,
      certificationsCount: s.certificationsCount,
      achievementsCount: s.achievementsCount,
    });
    return {
      ...s,
      healthScore,
      riskLevel,
      placementReadiness,
      createdAt: '2024-09-01T08:00:00.000Z',
      updatedAt: nowIso(30),
    };
  });

  // Seed 14 days of attendance records across students
  const dates: string[] = [];
  for (let d = 0; d < 14; d++) {
    const dt = new Date(Date.now() - d * 86_400_000);
    dates.push(dt.toISOString().slice(0, 10));
  }
  const courses: Record<string, string> = {
    dept_cse: 'CS-401',
    dept_ece: 'EC-312',
    dept_mech: 'ME-305',
    dept_bio: 'BI-240',
    dept_fin: 'FN-310',
  };

  let attCounter = 1;
  for (const stu of store.students) {
    for (let i = 0; i < dates.length; i++) {
      const presentThreshold = stu.attendanceRate / 100;
      const hash = ((attCounter * 37 + i * 13) % 100) / 100;
      const status =
        hash <= presentThreshold
          ? 'present'
          : hash <= presentThreshold + 0.06
            ? 'excused'
            : 'absent';
      store.attendance.push({
        id: `att_${attCounter++}`,
        studentId: stu.id,
        studentName: stu.fullName,
        departmentId: stu.departmentId,
        courseCode: courses[stu.departmentId] || 'GEN-101',
        date: dates[i],
        status,
        markedBy: 'Dr. Elena Rostova',
      });
    }
  }

  store.courseMarks = [
    { id: 'mk_1', studentId: 'stu_101', courseCode: 'CS-401', courseTitle: 'Distributed Architecture', semester: 7, marks: 94, maxMarks: 100, grade: 'A+' },
    { id: 'mk_2', studentId: 'stu_101', courseCode: 'CS-412', courseTitle: 'Compiler Construction', semester: 7, marks: 91, maxMarks: 100, grade: 'A' },
    { id: 'mk_3', studentId: 'stu_102', courseCode: 'CS-301', courseTitle: 'Operating Systems', semester: 5, marks: 64, maxMarks: 100, grade: 'C+' },
    { id: 'mk_4', studentId: 'stu_102', courseCode: 'CS-305', courseTitle: 'Database Internals', semester: 5, marks: 62, maxMarks: 100, grade: 'C' },
    { id: 'mk_5', studentId: 'stu_103', courseCode: 'EC-312', courseTitle: 'Digital VLSI Design', semester: 7, marks: 89, maxMarks: 100, grade: 'A' },
    { id: 'mk_6', studentId: 'stu_104', courseCode: 'ME-305', courseTitle: 'Thermodynamics II', semester: 5, marks: 58, maxMarks: 100, grade: 'D+' },
    { id: 'mk_7', studentId: 'stu_105', courseCode: 'BI-240', courseTitle: 'Genomic Algorithms', semester: 6, marks: 92, maxMarks: 100, grade: 'A+' },
    { id: 'mk_8', studentId: 'stu_106', courseCode: 'FN-310', courseTitle: 'Derivatives & Hedging', semester: 8, marks: 88, maxMarks: 100, grade: 'A' },
  ];

  store.achievements = [
    { id: 'ach_1', studentId: 'stu_101', title: '1st Place — National Systems Hackathon', category: 'Hackathon', issuer: 'ACM Collegiate Chapter', awardedDate: '2026-10-18', points: 250 },
    { id: 'ach_2', studentId: 'stu_101', title: 'AWS Certified Solutions Architect', category: 'Certification', issuer: 'Amazon Web Services', awardedDate: '2026-09-04', points: 180 },
    { id: 'ach_3', studentId: 'stu_103', title: 'IEEE Hardware Design Finalist', category: 'Competition', issuer: 'IEEE Region 6', awardedDate: '2026-11-02', points: 200 },
    { id: 'ach_4', studentId: 'stu_105', title: 'Published Paper: CRISPR Alignment Speedup', category: 'Research', issuer: 'BioCompute Symposium', awardedDate: '2026-11-12', points: 300 },
    { id: 'ach_5', studentId: 'stu_106', title: 'CFA Level I Quantitative Distinction', category: 'Certification', issuer: 'CFA Institute', awardedDate: '2026-08-22', points: 220 },
    { id: 'ach_6', studentId: 'stu_112', title: 'Cloud Native Security Contributor Award', category: 'Leadership', issuer: 'CNCF University Guild', awardedDate: '2026-11-20', points: 190 },
    { id: 'ach_7', studentId: 'stu_109', title: 'Autonomous Rover Mobility Winner', category: 'Competition', issuer: 'SAE Robotics Challenge', awardedDate: '2026-10-29', points: 240 },
    { id: 'ach_8', studentId: 'stu_107', title: 'Campus FinTech Sprint Runner-Up', category: 'Hackathon', issuer: 'CampusOS Innovation Lab', awardedDate: '2026-11-15', points: 140 },
  ];

  store.projects = [
    {
      id: 'prj_1',
      studentId: 'stu_101',
      title: 'RaftKV Consensus Engine',
      summary: 'Linearizable distributed key-value store with snapshot compaction and cluster telemetry.',
      techStack: ['Go', 'gRPC', 'TypeScript', 'Docker'],
      status: 'Published',
      updatedAt: nowIso(120),
    },
    {
      id: 'prj_2',
      studentId: 'stu_103',
      title: 'Low-Power Edge ECG Co-Processor',
      summary: 'FPGA-accelerated arrhythmia detector operating under 18mW power envelope.',
      techStack: ['Verilog', 'Embedded C', 'KiCad'],
      status: 'Published',
      updatedAt: nowIso(240),
    },
    {
      id: 'prj_3',
      studentId: 'stu_105',
      title: 'Protein Folding Trajectory Visualizer',
      summary: 'Interactive structural biology benchmark suite for rapid sequence motif clustering.',
      techStack: ['Python', 'PyTorch', 'React'],
      status: 'Under Review',
      updatedAt: nowIso(360),
    },
    {
      id: 'prj_4',
      studentId: 'stu_109',
      title: '6-DOF Compliant Robotic Gripper',
      summary: 'Force-feedback actuator assembly with real-time impedance control.',
      techStack: ['ROS2', 'C++', 'SolidWorks'],
      status: 'Published',
      updatedAt: nowIso(500),
    },
    {
      id: 'prj_5',
      studentId: 'stu_112',
      title: 'Zero-Trust Campus Mesh Gateway',
      summary: 'mTLS ingress controller with automated certificate rotation for student labs.',
      techStack: ['Rust', 'Kubernetes', 'Envoy'],
      status: 'Published',
      updatedAt: nowIso(90),
    },
    {
      id: 'prj_6',
      studentId: 'stu_102',
      title: 'Campus Transit Telemetry Scraper',
      summary: 'Shuttle arrival estimator using GTFS-RT feeds.',
      techStack: ['Python', 'SQL'],
      status: 'In Progress',
      updatedAt: nowIso(720),
    },
  ];

  store.notifications = [
    {
      id: 'not_1',
      title: 'Fall Placement Drive — Systems & Cloud Cohort',
      message: 'Technical interview scheduling opens Monday 09:00 for students with Placement Readiness >= 75.',
      channel: 'Placement' as never, // normalized below
      departmentId: 'dept_cse',
      authorName: 'Office of Career Intelligence',
      createdAt: nowIso(25),
    },
    {
      id: 'not_2',
      title: 'Attendance Threshold Policy Reminder',
      message: 'Students below 70% cumulative attendance require faculty advisor sign-off prior to mid-term labs.',
      channel: 'Alert',
      authorName: 'Academic Operations',
      createdAt: nowIso(70),
    },
    {
      id: 'not_3',
      title: 'Department Seminar: Silicon Photonics & AI Accelerators',
      message: 'Hosted in Maxwell Innovation Wing Auditorium B. All ECE & CSE juniors encouraged to attend.',
      channel: 'Department',
      departmentId: 'dept_ece',
      authorName: 'Dr. Marcus Vance',
      createdAt: nowIso(180),
    },
    {
      id: 'not_4',
      title: 'Workshop: Technical Portfolio & System Design Clinic',
      message: 'Hands-on peer review of capstone repositories and architecture diagrams.',
      channel: 'Workshop',
      departmentId: 'dept_cse',
      authorName: 'Dr. Priya Subramanian',
      createdAt: nowIso(310),
    },
  ].map((n) => ({
    ...n,
    channel: (n.channel === ('Placement' as never) ? 'Announcement' : n.channel) as NotificationItem['channel'],
  }));

  store.events = [
    {
      id: 'evt_1',
      title: 'System Design & Production Architecture Clinic',
      category: 'Workshop',
      eventDate: '2026-12-12',
      location: 'Turing Hall 204',
      departmentId: 'dept_cse',
      registrations: 46,
      capacity: 60,
    },
    {
      id: 'evt_2',
      title: 'Winter Engineering & Quant Placement Showcase',
      category: 'Placement',
      eventDate: '2026-12-16',
      location: 'Sterling Commons Atrium',
      registrations: 112,
      capacity: 150,
    },
    {
      id: 'evt_3',
      title: 'Autonomous Robotics & Edge AI Hackathon',
      category: 'Hackathon',
      eventDate: '2026-12-19',
      location: 'Archimedes Lab Complex',
      departmentId: 'dept_mech',
      registrations: 78,
      capacity: 100,
    },
    {
      id: 'evt_4',
      title: 'Academic Success & Study Cadence Workshop',
      category: 'Workshop',
      eventDate: '2026-12-11',
      location: 'Franklin Pavilion 108',
      registrations: 28,
      capacity: 40,
    },
  ];

  // Build interventions for at-risk students
  const atRisk = store.students.filter((s) => s.riskLevel !== 'optimal');
  store.interventions = atRisk.map((s, idx) => ({
    id: `int_${idx + 1}`,
    studentId: s.id,
    recommendedAction: recommendInterventionAction(s),
    actionType: recommendInterventionAction(s),
    notes:
      s.riskLevel === 'critical'
        ? `Health Score dropped to ${s.healthScore} with ${s.attendanceRate}% attendance. Immediate advisor check-in required.`
        : `Monitor GPA (${s.gpa.toFixed(2)}) and boost workshop participation before final evaluations.`,
    status: idx === 0 ? 'scheduled' : 'open',
    assignedBy: 'Dr. Elena Rostova',
    createdAt: nowIso(60 * (idx + 1)),
    updatedAt: nowIso(30 * (idx + 1)),
  }));

  store.activityLogs = [
    { id: 'act_1', actorName: 'Success Engine', category: 'Attendance', summary: 'Attendance alert triggered for Lucas Sterling (58% cumulative attendance in MECH).', createdAt: nowIso(4) },
    { id: 'act_2', actorName: 'Ananya Deshmukh', category: 'Placement', summary: 'Reached 94% Placement Readiness after AWS Architect certification & RaftKV publish.', createdAt: nowIso(11) },
    { id: 'act_3', actorName: 'Zara Al-Mansoor', category: 'Achievement', summary: 'Logged research publication: CRISPR Alignment Speedup (+300 achievement pts).', createdAt: nowIso(19) },
    { id: 'act_4', actorName: 'Dr. Priya Subramanian', category: 'Workshop', summary: '46 students registered for System Design & Production Architecture Clinic.', createdAt: nowIso(32) },
    { id: 'act_5', actorName: 'Dr. Elena Rostova', category: 'Intervention', summary: 'Scheduled advisor meeting for Rohan Kulkarni following GPA dip to 2.68.', createdAt: nowIso(48) },
    { id: 'act_6', actorName: 'Elena Novak', category: 'Academic', summary: 'Completed Semester 8 capstone defense with 94/100 evaluation score.', createdAt: nowIso(65) },
  ];
}

initSeedData();

export function addActivityLog(actorName: string, category: ActivityCategory, summary: string) {
  store.activityLogs.unshift({
    id: `act_${crypto.randomBytes(4).toString('hex')}`,
    actorName,
    category,
    summary,
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 60) {
    store.activityLogs.length = 60;
  }
}

export function getDepartmentAnalytics(): DepartmentAnalytics[] {
  return store.departments.map((dept) => {
    const deptStudents = store.students.filter((s) => s.departmentId === dept.id);
    const deptFaculty = store.faculty.filter((f) => f.departmentId === dept.id);
    const deptAchievements = store.achievements.filter((a) =>
      deptStudents.some((s) => s.id === a.studentId)
    );
    const deptProjects = store.projects.filter((p) =>
      deptStudents.some((s) => s.id === p.studentId)
    );

    const count = deptStudents.length || 1;
    const avgAttendance = Math.round(
      deptStudents.reduce((sum, s) => sum + s.attendanceRate, 0) / count
    );
    const avgGpa = Number(
      (deptStudents.reduce((sum, s) => sum + s.gpa, 0) / count).toFixed(2)
    );
    const avgHealthScore = Math.round(
      deptStudents.reduce((sum, s) => sum + s.healthScore, 0) / count
    );
    const avgPlacementReadiness = Math.round(
      deptStudents.reduce((sum, s) => sum + s.placementReadiness, 0) / count
    );
    const atRiskCount = deptStudents.filter((s) => s.riskLevel !== 'optimal').length;

    return {
      ...dept,
      studentCount: deptStudents.length,
      facultyCount: deptFaculty.length,
      avgAttendance,
      avgGpa,
      avgHealthScore,
      avgPlacementReadiness,
      achievementsCount: deptAchievements.length,
      projectsCount: deptProjects.length,
      atRiskCount,
    };
  });
}

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash?: string): boolean {
  if (!hash) return false;
  return bcrypt.compareSync(password, hash);
}
