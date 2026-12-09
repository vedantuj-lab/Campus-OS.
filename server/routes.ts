import crypto from 'node:crypto';
import express from 'express';
import { body, query } from 'express-validator';
import jwt from 'jsonwebtoken';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import {
  addActivityLog,
  computeHealthScore,
  computePlacementReadiness,
  getDepartmentAnalytics,
  hashPassword,
  recommendInterventionAction,
  store,
  verifyPassword,
} from './store.ts';
import {
  type AuthenticatedRequest,
  requireAuth,
  requireRole,
  signToken,
  validateRequest,
} from './middleware/auth.ts';
import type {
  DashboardOverview,
  PaginatedResponse,
  Student,
  UserRole,
} from '../src/types/campus.ts';

export const apiRouter = express.Router();

let cachedGoogleCerts: { certs: Record<string, string>; expiresAt: number } | null = null;

async function getGoogleCerts(): Promise<Record<string, string>> {
  if (cachedGoogleCerts && Date.now() < cachedGoogleCerts.expiresAt) {
    return cachedGoogleCerts.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Google verification certificates');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/.exec(cacheControl);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600_000;
  cachedGoogleCerts = { certs, expiresAt: Date.now() + ttlMs };
  return certs;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}> {
  const decodedHeader = jwt.decode(idToken, { complete: true });
  if (!decodedHeader || typeof decodedHeader === 'string' || !decodedHeader.header.kid) {
    throw new Error('Malformed Firebase ID token');
  }
  const certs = await getGoogleCerts();
  const cert = certs[decodedHeader.header.kid];
  if (!cert) {
    throw new Error('Unknown token signing key');
  }
  const projectId = firebaseConfig.projectId;
  const payload = jwt.verify(idToken, cert, {
    algorithms: ['RS256'],
    audience: projectId,
    issuer: `https://securetoken.google.com/${projectId}`,
  }) as jwt.JwtPayload;

  if (!payload.sub || typeof payload.email !== 'string') {
    throw new Error('Firebase token missing subject or email');
  }
  return {
    uid: payload.sub,
    email: payload.email.toLowerCase(),
    emailVerified: Boolean(payload.email_verified),
    name: typeof payload.name === 'string' ? payload.name : undefined,
  };
}

// ---------- PUBLIC PULSE (Landing Page Command Center) ----------

apiRouter.get('/public/pulse', (_req, res) => {
  const departments = getDepartmentAnalytics();
  const totalStudents = store.students.length;
  const avgAttendance = Math.round(
    store.students.reduce((acc, s) => acc + s.attendanceRate, 0) / (totalStudents || 1)
  );
  const avgHealthScore = Math.round(
    store.students.reduce((acc, s) => acc + s.healthScore, 0) / (totalStudents || 1)
  );
  const internshipsActive = store.students.filter(
    (s) => s.journeyStage === 'Internships' || s.journeyStage === 'Graduation'
  ).length;

  res.json({
    pulse: {
      students: totalStudents,
      faculty: store.faculty.length,
      departments: store.departments.length,
      projects: store.projects.length,
      internships: internshipsActive,
      achievements: store.achievements.length,
      avgAttendance,
      avgHealthScore,
    },
    liveFeed: store.activityLogs.slice(0, 8),
    attendanceAlerts: store.students
      .filter((s) => s.attendanceRate < 72)
      .map((s) => ({
        id: s.id,
        label: `${s.departmentId.replace('dept_', '').toUpperCase()} Cohort · Sem ${s.semester}`,
        attendanceRate: s.attendanceRate,
        healthScore: s.healthScore,
      })),
    upcomingEvents: store.events.slice(0, 4),
    departmentSnapshot: departments.map((d) => ({
      code: d.code,
      name: d.name,
      avgAttendance: d.avgAttendance,
      avgHealthScore: d.avgHealthScore,
      avgPlacementReadiness: d.avgPlacementReadiness,
      studentCount: d.studentCount,
    })),
  });
});

// ---------- AUTHENTICATION ----------

apiRouter.get('/auth/bootstrap-status', (_req, res) => {
  res.json({
    adminClaimed: store.adminClaimed,
    hasEnvPasscode: Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.length >= 6),
  });
});

apiRouter.post(
  '/auth/register',
  [
    body('name').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Name must be 2-120 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isString().isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters'),
    body('role').isIn(['admin', 'faculty', 'student']).withMessage('Role must be admin, faculty, or student'),
    body('departmentId').optional().isString(),
    body('adminPasscode').optional().isString(),
  ],
  validateRequest,
  (req: express.Request, res: express.Response) => {
    const email = String(req.body.email).toLowerCase();
    const name = String(req.body.name).trim();
    const password = String(req.body.password);
    const requestedRole = req.body.role as UserRole;
    const departmentId = req.body.departmentId ? String(req.body.departmentId) : 'dept_cse';

    if (store.users.some((u) => u.email === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    let finalRole: UserRole = requestedRole;
    if (requestedRole === 'admin') {
      const envPasscode = process.env.ADMIN_PASSCODE;
      if (envPasscode && envPasscode.trim().length > 0) {
        if (req.body.adminPasscode !== envPasscode) {
          res.status(403).json({ error: 'Invalid institutional administrator passcode.' });
          return;
        }
      } else if (store.adminClaimed) {
        res.status(403).json({
          error: 'Administrator workspace is already claimed. Register as Faculty or Student, or contact your CampusOS Admin.',
        });
        return;
      }
      store.adminClaimed = true;
      finalRole = 'admin';
    }

    const user = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      email,
      passwordHash: hashPassword(password),
      role: finalRole,
      departmentId,
      authProvider: 'local' as const,
      createdAt: new Date().toISOString(),
    };

    store.users.push(user);
    addActivityLog(name, 'Academic', `Registered new ${finalRole} account for ${name}.`);

    const token = signToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
      },
    });
  }
);

apiRouter.post(
  '/auth/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').isString().isLength({ min: 1 }).withMessage('Password is required'),
  ],
  validateRequest,
  (req: express.Request, res: express.Response) => {
    const email = String(req.body.email).toLowerCase();
    const password = String(req.body.password);

    const user = store.users.find((u) => u.email === email && u.authProvider === 'local');
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      departmentId: user.departmentId,
    });

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        departmentId: user.departmentId,
      },
    });
  }
);

apiRouter.post(
  '/auth/firebase-exchange',
  [
    body('idToken').isString().isLength({ min: 20 }).withMessage('Firebase ID token is required'),
    body('requestedRole').optional().isIn(['admin', 'faculty', 'student']),
  ],
  validateRequest,
  async (req: express.Request, res: express.Response) => {
    try {
      const verified = await verifyFirebaseIdToken(String(req.body.idToken));
      if (!verified.emailVerified) {
        res.status(403).json({ error: 'Google account email must be verified.' });
        return;
      }

      let existing = store.users.find((u) => u.email === verified.email);
      if (!existing) {
        const isBootstrappedAdmin = verified.email === 'vedantuj@gmail.com';
        const role: UserRole = isBootstrappedAdmin
          ? 'admin'
          : req.body.requestedRole === 'faculty'
            ? 'faculty'
            : 'student';

        if (isBootstrappedAdmin) {
          store.adminClaimed = true;
        }

        existing = {
          id: verified.uid,
          name: verified.name || verified.email.split('@')[0],
          email: verified.email,
          role,
          departmentId: 'dept_cse',
          authProvider: 'google',
          createdAt: new Date().toISOString(),
        };
        store.users.push(existing);
      }

      const token = signToken({
        sub: existing.id,
        email: existing.email,
        name: existing.name,
        role: existing.role,
        departmentId: existing.departmentId,
      });

      res.json({
        token,
        user: {
          id: existing.id,
          name: existing.name,
          email: existing.email,
          role: existing.role,
          departmentId: existing.departmentId,
        },
      });
    } catch {
      res.status(401).json({ error: 'Could not verify Google authentication token.' });
    }
  }
);

apiRouter.post(
  '/auth/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required')],
  validateRequest,
  (req: express.Request, res: express.Response) => {
    const email = String(req.body.email).toLowerCase();
    const user = store.users.find((u) => u.email === email && u.authProvider === 'local');

    if (user) {
      const resetCode = crypto.randomBytes(3).toString('hex').toUpperCase();
      user.resetTokenHash = crypto.createHash('sha256').update(resetCode).digest('hex');
      user.resetTokenExpiresAt = Date.now() + 15 * 60_000;
      res.json({
        message: 'If a matching local account exists, a verification code has been issued.',
        verificationReady: true,
        previewResetCode: process.env.NODE_ENV === 'production' ? undefined : resetCode,
      });
      return;
    }

    res.json({
      message: 'If a matching local account exists, password reset instructions have been issued.',
      verificationReady: true,
    });
  }
);

apiRouter.post(
  '/auth/reset-password',
  [
    body('email').isEmail().normalizeEmail(),
    body('code').isString().trim().isLength({ min: 4, max: 16 }),
    body('newPassword').isString().isLength({ min: 8, max: 128 }),
  ],
  validateRequest,
  (req: express.Request, res: express.Response) => {
    const email = String(req.body.email).toLowerCase();
    const code = String(req.body.code).trim().toUpperCase();
    const newPassword = String(req.body.newPassword);

    const user = store.users.find((u) => u.email === email && u.authProvider === 'local');
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');

    if (
      !user ||
      !user.resetTokenHash ||
      !user.resetTokenExpiresAt ||
      user.resetTokenExpiresAt < Date.now() ||
      user.resetTokenHash !== codeHash
    ) {
      res.status(400).json({ error: 'Invalid or expired reset verification code.' });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    user.resetTokenHash = undefined;
    user.resetTokenExpiresAt = undefined;

    res.json({ message: 'Password updated successfully. You may now sign in.' });
  }
);

apiRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({
    user: {
      id: req.user!.sub,
      name: req.user!.name,
      email: req.user!.email,
      role: req.user!.role,
      departmentId: req.user!.departmentId,
    },
  });
});

// ---------- DASHBOARD OVERVIEW ----------

apiRouter.get('/dashboard/overview', requireAuth, (_req, res) => {
  const totalStudents = store.students.length;
  const count = totalStudents || 1;
  const attendanceRate = Math.round(
    store.students.reduce((sum, s) => sum + s.attendanceRate, 0) / count
  );
  const avgHealthScore = Math.round(
    store.students.reduce((sum, s) => sum + s.healthScore, 0) / count
  );
  const avgPlacementReadiness = Math.round(
    store.students.reduce((sum, s) => sum + s.placementReadiness, 0) / count
  );

  const healthDistribution = {
    optimal: store.students.filter((s) => s.riskLevel === 'optimal').length,
    watch: store.students.filter((s) => s.riskLevel === 'watch').length,
    critical: store.students.filter((s) => s.riskLevel === 'critical').length,
  };

  const placementDistribution = {
    ready: store.students.filter((s) => s.placementReadiness >= 75).length,
    developing: store.students.filter((s) => s.placementReadiness >= 50 && s.placementReadiness < 75).length,
    early: store.students.filter((s) => s.placementReadiness < 50).length,
  };

  const criticalAlerts = store.students
    .filter((s) => s.riskLevel !== 'optimal')
    .sort((a, b) => a.healthScore - b.healthScore)
    .map((s) => ({
      studentId: s.id,
      fullName: s.fullName,
      rollNumber: s.rollNumber,
      departmentId: s.departmentId,
      healthScore: s.healthScore,
      attendanceRate: s.attendanceRate,
      gpa: s.gpa,
      reason:
        s.attendanceRate < 70
          ? `Attendance fell to ${s.attendanceRate}% (below 75% institutional floor)`
          : `GPA ${s.gpa.toFixed(2)} and activity cadence lowered Health Score to ${s.healthScore}`,
    }));

  const payload: DashboardOverview = {
    totals: {
      students: totalStudents,
      faculty: store.faculty.length,
      departments: store.departments.length,
      attendanceRate,
      avgHealthScore,
      avgPlacementReadiness,
      criticalAlertsCount: criticalAlerts.length,
      projectsCount: store.projects.length,
      achievementsCount: store.achievements.length,
    },
    healthDistribution,
    placementDistribution,
    criticalAlerts,
    recentActivities: store.activityLogs.slice(0, 10),
    departmentComparison: getDepartmentAnalytics(),
  };

  res.json(payload);
});

// ---------- STUDENT MANAGEMENT (CRUD + Search + Filter + Pagination + Sorting) ----------

apiRouter.get(
  '/students',
  requireAuth,
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const search = String(req.query.search || '').trim().toLowerCase();
    const departmentId = String(req.query.departmentId || '').trim();
    const riskLevel = String(req.query.riskLevel || '').trim();
    const journeyStage = String(req.query.journeyStage || '').trim();
    const sortBy = String(req.query.sortBy || 'healthScore');
    const sortOrder = String(req.query.sortOrder || 'desc') === 'asc' ? 1 : -1;
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 8);

    let list = [...store.students];

    if (search) {
      list = list.filter(
        (s) =>
          s.fullName.toLowerCase().includes(search) ||
          s.rollNumber.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search) ||
          s.skills.some((sk) => sk.toLowerCase().includes(search))
      );
    }

    if (departmentId && departmentId !== 'all') {
      list = list.filter((s) => s.departmentId === departmentId);
    }

    if (riskLevel && riskLevel !== 'all') {
      list = list.filter((s) => s.riskLevel === riskLevel);
    }

    if (journeyStage && journeyStage !== 'all') {
      list = list.filter((s) => s.journeyStage === journeyStage);
    }

    const allowedSortKeys = new Set([
      'fullName',
      'gpa',
      'attendanceRate',
      'healthScore',
      'placementReadiness',
      'semester',
    ]);
    const key = allowedSortKeys.has(sortBy) ? (sortBy as keyof Student) : 'healthScore';

    list.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (typeof av === 'string' && typeof bv === 'string') {
        return av.localeCompare(bv) * sortOrder;
      }
      return (Number(av) - Number(bv)) * sortOrder;
    });

    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;
    const items = list.slice(start, start + limit);

    const response: PaginatedResponse<Student> = {
      items,
      total,
      page: safePage,
      limit,
      totalPages,
    };

    res.json(response);
  }
);

apiRouter.get('/students/:id', requireAuth, (req, res) => {
  const student = store.students.find((s) => s.id === req.params.id);
  if (!student) {
    res.status(404).json({ error: 'Student record not found.' });
    return;
  }

  res.json({
    student,
    attendance: store.attendance.filter((a) => a.studentId === student.id).slice(0, 14),
    marks: store.courseMarks.filter((m) => m.studentId === student.id),
    achievements: store.achievements.filter((a) => a.studentId === student.id),
    projects: store.projects.filter((p) => p.studentId === student.id),
    interventions: store.interventions.filter((i) => i.studentId === student.id),
  });
});

apiRouter.post(
  '/students',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('rollNumber').isString().trim().isLength({ min: 3, max: 32 }),
    body('fullName').isString().trim().isLength({ min: 2, max: 120 }),
    body('email').isEmail().normalizeEmail(),
    body('departmentId').isString().trim().notEmpty(),
    body('semester').isInt({ min: 1, max: 12 }).toInt(),
    body('gpa').isFloat({ min: 0, max: 4.0 }).toFloat(),
    body('attendanceRate').isFloat({ min: 0, max: 100 }).toFloat(),
    body('participationScore').optional().isFloat({ min: 0, max: 100 }).toFloat(),
    body('activitiesCount').optional().isInt({ min: 0, max: 50 }).toInt(),
    body('journeyStage')
      .optional()
      .isIn(['Admission', 'Registration', 'Learning', 'Projects', 'Achievements', 'Internships', 'Graduation']),
    body('skills').optional().isArray({ max: 20 }),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const deptExists = store.departments.some((d) => d.id === req.body.departmentId);
    if (!deptExists) {
      res.status(400).json({ error: 'Invalid departmentId.' });
      return;
    }

    const rollNumber = String(req.body.rollNumber).trim();
    if (store.students.some((s) => s.rollNumber.toLowerCase() === rollNumber.toLowerCase())) {
      res.status(409).json({ error: 'A student with this roll number already exists.' });
      return;
    }

    const participationScore = Number(req.body.participationScore ?? 75);
    const activitiesCount = Number(req.body.activitiesCount ?? 2);
    const skills = Array.isArray(req.body.skills)
      ? req.body.skills.map((s: unknown) => String(s).trim()).filter(Boolean)
      : ['Problem Solving', 'Git'];

    const { healthScore, riskLevel } = computeHealthScore({
      attendanceRate: Number(req.body.attendanceRate),
      gpa: Number(req.body.gpa),
      achievementsCount: 0,
      participationScore,
      activitiesCount,
    });

    const placementReadiness = computePlacementReadiness({
      gpa: Number(req.body.gpa),
      projectsCount: 0,
      skillsCount: skills.length,
      certificationsCount: 0,
      achievementsCount: 0,
    });

    const now = new Date().toISOString();
    const created: Student = {
      id: `stu_${crypto.randomBytes(4).toString('hex')}`,
      rollNumber,
      fullName: String(req.body.fullName).trim(),
      email: String(req.body.email).toLowerCase(),
      departmentId: String(req.body.departmentId),
      semester: Number(req.body.semester),
      gpa: Number(req.body.gpa),
      attendanceRate: Number(req.body.attendanceRate),
      participationScore,
      activitiesCount,
      achievementsCount: 0,
      projectsCount: 0,
      certificationsCount: 0,
      healthScore,
      placementReadiness,
      riskLevel,
      journeyStage: req.body.journeyStage || 'Registration',
      skills,
      semesterHistory: [
        {
          semester: Number(req.body.semester),
          gpa: Number(req.body.gpa),
          credits: 20,
          avgMarks: Math.round((Number(req.body.gpa) / 4) * 100),
        },
      ],
      createdAt: now,
      updatedAt: now,
    };

    store.students.unshift(created);
    addActivityLog(
      req.user!.name,
      'Academic',
      `Enrolled ${created.fullName} (${created.rollNumber}) with Health Score ${created.healthScore}.`
    );

    if (riskLevel !== 'optimal') {
      store.interventions.unshift({
        id: `int_${crypto.randomBytes(4).toString('hex')}`,
        studentId: created.id,
        recommendedAction: recommendInterventionAction(created),
        actionType: recommendInterventionAction(created),
        notes: `Automatic alert generated upon enrollment (Health Score: ${healthScore}).`,
        status: 'open',
        assignedBy: req.user!.name,
        createdAt: now,
        updatedAt: now,
      });
    }

    res.status(201).json(created);
  }
);

apiRouter.put(
  '/students/:id',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('fullName').optional().isString().trim().isLength({ min: 2, max: 120 }),
    body('departmentId').optional().isString().trim(),
    body('semester').optional().isInt({ min: 1, max: 12 }).toInt(),
    body('gpa').optional().isFloat({ min: 0, max: 4.0 }).toFloat(),
    body('attendanceRate').optional().isFloat({ min: 0, max: 100 }).toFloat(),
    body('participationScore').optional().isFloat({ min: 0, max: 100 }).toFloat(),
    body('activitiesCount').optional().isInt({ min: 0, max: 50 }).toInt(),
    body('journeyStage')
      .optional()
      .isIn(['Admission', 'Registration', 'Learning', 'Projects', 'Achievements', 'Internships', 'Graduation']),
    body('skills').optional().isArray({ max: 20 }),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const idx = store.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }

    const current = store.students[idx];
    const updated: Student = {
      ...current,
      fullName: req.body.fullName !== undefined ? String(req.body.fullName).trim() : current.fullName,
      departmentId: req.body.departmentId !== undefined ? String(req.body.departmentId) : current.departmentId,
      semester: req.body.semester !== undefined ? Number(req.body.semester) : current.semester,
      gpa: req.body.gpa !== undefined ? Number(req.body.gpa) : current.gpa,
      attendanceRate:
        req.body.attendanceRate !== undefined ? Number(req.body.attendanceRate) : current.attendanceRate,
      participationScore:
        req.body.participationScore !== undefined
          ? Number(req.body.participationScore)
          : current.participationScore,
      activitiesCount:
        req.body.activitiesCount !== undefined ? Number(req.body.activitiesCount) : current.activitiesCount,
      journeyStage: req.body.journeyStage !== undefined ? req.body.journeyStage : current.journeyStage,
      skills: Array.isArray(req.body.skills)
        ? req.body.skills.map((s: unknown) => String(s).trim()).filter(Boolean)
        : current.skills,
      updatedAt: new Date().toISOString(),
    };

    const { healthScore, riskLevel } = computeHealthScore({
      attendanceRate: updated.attendanceRate,
      gpa: updated.gpa,
      achievementsCount: updated.achievementsCount,
      participationScore: updated.participationScore,
      activitiesCount: updated.activitiesCount,
    });
    updated.healthScore = healthScore;
    updated.riskLevel = riskLevel;
    updated.placementReadiness = computePlacementReadiness({
      gpa: updated.gpa,
      projectsCount: updated.projectsCount,
      skillsCount: updated.skills.length,
      certificationsCount: updated.certificationsCount,
      achievementsCount: updated.achievementsCount,
    });

    store.students[idx] = updated;

    if (current.riskLevel === 'optimal' && updated.riskLevel !== 'optimal') {
      const now = new Date().toISOString();
      store.interventions.unshift({
        id: `int_${crypto.randomBytes(4).toString('hex')}`,
        studentId: updated.id,
        recommendedAction: recommendInterventionAction(updated),
        actionType: recommendInterventionAction(updated),
        notes: `Score dropped from ${current.healthScore} to ${updated.healthScore}. Intervention flagged by Success Engine.`,
        status: 'open',
        assignedBy: 'Success Engine',
        createdAt: now,
        updatedAt: now,
      });
      store.notifications.unshift({
        id: `not_${crypto.randomBytes(4).toString('hex')}`,
        title: `Risk Alert: ${updated.fullName}`,
        message: `Student Health Score dropped to ${updated.healthScore} (${updated.riskLevel}). Recommended: ${recommendInterventionAction(updated)}.`,
        channel: 'Alert',
        departmentId: updated.departmentId,
        authorName: 'Student Success Engine',
        createdAt: now,
      });
    }

    addActivityLog(
      req.user!.name,
      'Academic',
      `Updated profile for ${updated.fullName} (Health Score ${updated.healthScore}).`
    );

    res.json(updated);
  }
);

apiRouter.delete(
  '/students/:id',
  requireAuth,
  requireRole('admin'),
  (req: AuthenticatedRequest, res: express.Response) => {
    const idx = store.students.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }
    const [removed] = store.students.splice(idx, 1);
    store.interventions = store.interventions.filter((i) => i.studentId !== removed.id);
    addActivityLog(req.user!.name, 'Academic', `Removed student record ${removed.fullName} (${removed.rollNumber}).`);
    res.json({ deleted: true, id: removed.id });
  }
);

// ---------- ATTENDANCE HUB ----------

apiRouter.get('/attendance', requireAuth, (req, res) => {
  const departmentId = String(req.query.departmentId || '').trim();
  const dateFilter = String(req.query.date || '').trim();

  let records = [...store.attendance];
  if (departmentId && departmentId !== 'all') {
    records = records.filter((r) => r.departmentId === departmentId);
  }
  if (dateFilter) {
    records = records.filter((r) => r.date === dateFilter);
  }

  // Daily breakdown by date (last 14 days)
  const byDateMap = new Map<string, { present: number; absent: number; excused: number; total: number }>();
  for (const r of records) {
    const cur = byDateMap.get(r.date) || { present: 0, absent: 0, excused: 0, total: 0 };
    cur[r.status] += 1;
    cur.total += 1;
    byDateMap.set(r.date, cur);
  }

  const dailySeries = Array.from(byDateMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, stats]) => ({
      date,
      label: date.slice(5),
      rate: Math.round(((stats.present + stats.excused * 0.5) / (stats.total || 1)) * 100),
      present: stats.present,
      absent: stats.absent,
      excused: stats.excused,
    }));

  const monthlyTrend = [
    { month: 'Jul', rate: 84, target: 85 },
    { month: 'Aug', rate: 86, target: 85 },
    { month: 'Sep', rate: 83, target: 85 },
    { month: 'Oct', rate: 81, target: 85 },
    { month: 'Nov', rate: 79, target: 85 },
    {
      month: 'Dec',
      rate: Math.round(
        dailySeries.reduce((s, d) => s + d.rate, 0) / (dailySeries.length || 1)
      ),
      target: 85,
    },
  ];

  const departmentAttendance = getDepartmentAnalytics().map((d) => ({
    departmentId: d.id,
    code: d.code,
    name: d.name,
    avgAttendance: d.avgAttendance,
    targetAttendance: d.targetAttendance,
  }));

  res.json({
    records: records.slice(0, 60),
    dailySeries,
    monthlyTrend,
    departmentAttendance,
    heatmap: dailySeries,
  });
});

apiRouter.post(
  '/attendance',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('studentId').isString().trim().notEmpty(),
    body('courseCode').isString().trim().isLength({ min: 2, max: 24 }),
    body('date').isString().isLength({ min: 10, max: 10 }),
    body('status').isIn(['present', 'absent', 'excused']),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const student = store.students.find((s) => s.id === req.body.studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const record = {
      id: `att_${crypto.randomBytes(4).toString('hex')}`,
      studentId: student.id,
      studentName: student.fullName,
      departmentId: student.departmentId,
      courseCode: String(req.body.courseCode).trim(),
      date: String(req.body.date),
      status: req.body.status as 'present' | 'absent' | 'excused',
      markedBy: req.user!.name,
    };

    store.attendance.unshift(record);

    const studentAtt = store.attendance.filter((a) => a.studentId === student.id);
    const presentCount = studentAtt.filter((a) => a.status === 'present').length;
    const excusedCount = studentAtt.filter((a) => a.status === 'excused').length;
    student.attendanceRate = Math.round(
      ((presentCount + excusedCount * 0.5) / (studentAtt.length || 1)) * 100
    );

    const { healthScore, riskLevel } = computeHealthScore({
      attendanceRate: student.attendanceRate,
      gpa: student.gpa,
      achievementsCount: student.achievementsCount,
      participationScore: student.participationScore,
      activitiesCount: student.activitiesCount,
    });
    student.healthScore = healthScore;
    student.riskLevel = riskLevel;
    student.updatedAt = new Date().toISOString();

    addActivityLog(
      req.user!.name,
      'Attendance',
      `Marked ${student.fullName} ${record.status} in ${record.courseCode} (${record.date}).`
    );

    res.status(201).json({ record, updatedAttendanceRate: student.attendanceRate, healthScore });
  }
);

// ---------- ACADEMIC PERFORMANCE ----------

apiRouter.get('/academics', requireAuth, (req, res) => {
  const departmentId = String(req.query.departmentId || '').trim();
  const students =
    departmentId && departmentId !== 'all'
      ? store.students.filter((s) => s.departmentId === departmentId)
      : store.students;

  const marks = store.courseMarks
    .filter((m) => students.some((s) => s.id === m.studentId))
    .map((m) => ({
      ...m,
      studentName: store.students.find((s) => s.id === m.studentId)?.fullName || m.studentId,
    }));

  const semesterMap = new Map<number, { gpaSum: number; marksSum: number; count: number }>();
  for (const s of students) {
    for (const h of s.semesterHistory) {
      const cur = semesterMap.get(h.semester) || { gpaSum: 0, marksSum: 0, count: 0 };
      cur.gpaSum += h.gpa;
      cur.marksSum += h.avgMarks;
      cur.count += 1;
      semesterMap.set(h.semester, cur);
    }
  }

  const semesterTrend = Array.from(semesterMap.entries())
    .sort(([a], [b]) => a - b)
    .map(([semester, agg]) => ({
      semester: `Sem ${semester}`,
      avgGpa: Number((agg.gpaSum / agg.count).toFixed(2)),
      avgMarks: Math.round(agg.marksSum / agg.count),
    }));

  res.json({
    marks,
    semesterTrend,
    gpaSummary: {
      avgGpa: Number((students.reduce((sum, s) => sum + s.gpa, 0) / (students.length || 1)).toFixed(2)),
      honorsCount: students.filter((s) => s.gpa >= 3.5).length,
      probationRiskCount: students.filter((s) => s.gpa < 2.75).length,
    },
    students: students.map((s) => ({
      id: s.id,
      rollNumber: s.rollNumber,
      fullName: s.fullName,
      departmentId: s.departmentId,
      semester: s.semester,
      gpa: s.gpa,
      semesterHistory: s.semesterHistory,
    })),
  });
});

apiRouter.post(
  '/academics/marks',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('studentId').isString().trim().notEmpty(),
    body('courseCode').isString().trim().isLength({ min: 2, max: 20 }),
    body('courseTitle').isString().trim().isLength({ min: 2, max: 120 }),
    body('marks').isFloat({ min: 0, max: 100 }).toFloat(),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const student = store.students.find((s) => s.id === req.body.studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const marks = Number(req.body.marks);
    const grade =
      marks >= 90
        ? 'A+'
        : marks >= 85
          ? 'A'
          : marks >= 80
            ? 'B+'
            : marks >= 72
              ? 'B'
              : marks >= 65
                ? 'C+'
                : marks >= 55
                  ? 'C'
                  : 'D';

    const entry = {
      id: `mk_${crypto.randomBytes(4).toString('hex')}`,
      studentId: student.id,
      courseCode: String(req.body.courseCode).trim(),
      courseTitle: String(req.body.courseTitle).trim(),
      semester: student.semester,
      marks,
      maxMarks: 100,
      grade,
    };

    store.courseMarks.unshift(entry);

    // Update student GPA gently from latest mark
    const studentMarks = store.courseMarks.filter((m) => m.studentId === student.id);
    const avgMark =
      studentMarks.reduce((sum, m) => sum + m.marks, 0) / (studentMarks.length || 1);
    const blendedGpa = Number(((student.gpa * 0.65) + ((avgMark / 25) * 0.35)).toFixed(2));
    student.gpa = Math.min(4.0, Math.max(0, blendedGpa));

    const { healthScore, riskLevel } = computeHealthScore({
      attendanceRate: student.attendanceRate,
      gpa: student.gpa,
      achievementsCount: student.achievementsCount,
      participationScore: student.participationScore,
      activitiesCount: student.activitiesCount,
    });
    student.healthScore = healthScore;
    student.riskLevel = riskLevel;
    student.placementReadiness = computePlacementReadiness({
      gpa: student.gpa,
      projectsCount: student.projectsCount,
      skillsCount: student.skills.length,
      certificationsCount: student.certificationsCount,
      achievementsCount: student.achievementsCount,
    });
    student.updatedAt = new Date().toISOString();

    addActivityLog(
      req.user!.name,
      'Academic',
      `Recorded ${marks}/100 (${grade}) in ${entry.courseCode} for ${student.fullName}.`
    );

    res.status(201).json({ entry, updatedStudent: student });
  }
);

// ---------- ACHIEVEMENT PORTFOLIO & PROJECTS ----------

apiRouter.get('/achievements', requireAuth, (req, res) => {
  const category = String(req.query.category || '').trim();
  let items = store.achievements.map((a) => {
    const stu = store.students.find((s) => s.id === a.studentId);
    return {
      ...a,
      studentName: stu?.fullName || 'Unknown Student',
      departmentId: stu?.departmentId,
    };
  });
  if (category && category !== 'all') {
    items = items.filter((a) => a.category === category);
  }
  res.json({ items });
});

apiRouter.post(
  '/achievements',
  requireAuth,
  [
    body('studentId').isString().trim().notEmpty(),
    body('title').isString().trim().isLength({ min: 2, max: 160 }),
    body('category').isIn(['Hackathon', 'Competition', 'Certification', 'Research', 'Leadership']),
    body('issuer').isString().trim().isLength({ min: 2, max: 120 }),
    body('awardedDate').isString().trim().isLength({ min: 4, max: 32 }),
    body('points').isInt({ min: 10, max: 1000 }).toInt(),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const student = store.students.find((s) => s.id === req.body.studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const created = {
      id: `ach_${crypto.randomBytes(4).toString('hex')}`,
      studentId: student.id,
      title: String(req.body.title).trim(),
      category: req.body.category,
      issuer: String(req.body.issuer).trim(),
      awardedDate: String(req.body.awardedDate).trim(),
      points: Number(req.body.points),
    };

    store.achievements.unshift(created);
    student.achievementsCount += 1;
    if (created.category === 'Certification') {
      student.certificationsCount += 1;
    }
    const { healthScore, riskLevel } = computeHealthScore({
      attendanceRate: student.attendanceRate,
      gpa: student.gpa,
      achievementsCount: student.achievementsCount,
      participationScore: student.participationScore,
      activitiesCount: student.activitiesCount,
    });
    student.healthScore = healthScore;
    student.riskLevel = riskLevel;
    student.placementReadiness = computePlacementReadiness({
      gpa: student.gpa,
      projectsCount: student.projectsCount,
      skillsCount: student.skills.length,
      certificationsCount: student.certificationsCount,
      achievementsCount: student.achievementsCount,
    });

    addActivityLog(
      req.user!.name,
      'Achievement',
      `${student.fullName} earned "${created.title}" (${created.category}).`
    );

    res.status(201).json({ ...created, studentName: student.fullName });
  }
);

apiRouter.get('/projects', requireAuth, (_req, res) => {
  const items = store.projects.map((p) => {
    const stu = store.students.find((s) => s.id === p.studentId);
    return {
      ...p,
      studentName: stu?.fullName || 'Unknown Student',
      departmentId: stu?.departmentId,
    };
  });
  res.json({ items });
});

apiRouter.post(
  '/projects',
  requireAuth,
  [
    body('studentId').isString().trim().notEmpty(),
    body('title').isString().trim().isLength({ min: 2, max: 160 }),
    body('summary').isString().trim().isLength({ min: 4, max: 500 }),
    body('techStack').isArray({ min: 1, max: 12 }),
    body('status').isIn(['In Progress', 'Under Review', 'Published']),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const student = store.students.find((s) => s.id === req.body.studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const created = {
      id: `prj_${crypto.randomBytes(4).toString('hex')}`,
      studentId: student.id,
      title: String(req.body.title).trim(),
      summary: String(req.body.summary).trim(),
      techStack: (req.body.techStack as unknown[]).map((t) => String(t).trim()).filter(Boolean),
      status: req.body.status,
      updatedAt: new Date().toISOString(),
    };

    store.projects.unshift(created);
    student.projectsCount += 1;
    student.placementReadiness = computePlacementReadiness({
      gpa: student.gpa,
      projectsCount: student.projectsCount,
      skillsCount: student.skills.length,
      certificationsCount: student.certificationsCount,
      achievementsCount: student.achievementsCount,
    });

    addActivityLog(
      req.user!.name,
      'Placement',
      `${student.fullName} submitted project "${created.title}" (${created.status}).`
    );

    res.status(201).json({ ...created, studentName: student.fullName });
  }
);

// ---------- COMMUNICATION CENTER & EVENTS ----------

apiRouter.get('/notifications', requireAuth, (req, res) => {
  const channel = String(req.query.channel || '').trim();
  let items = [...store.notifications];
  if (channel && channel !== 'all') {
    items = items.filter((n) => n.channel === channel);
  }
  res.json({ items });
});

apiRouter.post(
  '/notifications',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('title').isString().trim().isLength({ min: 2, max: 160 }),
    body('message').isString().trim().isLength({ min: 2, max: 800 }),
    body('channel').isIn(['Announcement', 'Department', 'Workshop', 'Alert']),
    body('departmentId').optional().isString(),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const created = {
      id: `not_${crypto.randomBytes(4).toString('hex')}`,
      title: String(req.body.title).trim(),
      message: String(req.body.message).trim(),
      channel: req.body.channel,
      departmentId: req.body.departmentId ? String(req.body.departmentId) : undefined,
      authorName: req.user!.name,
      createdAt: new Date().toISOString(),
    };

    store.notifications.unshift(created);
    addActivityLog(
      req.user!.name,
      created.channel === 'Workshop' ? 'Workshop' : 'Academic',
      `Broadcasted ${created.channel}: ${created.title}`
    );
    res.status(201).json(created);
  }
);

apiRouter.get('/events', requireAuth, (_req, res) => {
  res.json({ items: store.events });
});

apiRouter.post(
  '/events',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('title').isString().trim().isLength({ min: 2, max: 160 }),
    body('category').isIn(['Workshop', 'Placement', 'Hackathon', 'Seminar']),
    body('eventDate').isString().trim().isLength({ min: 4, max: 32 }),
    body('location').isString().trim().isLength({ min: 2, max: 120 }),
    body('capacity').isInt({ min: 5, max: 5000 }).toInt(),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const created = {
      id: `evt_${crypto.randomBytes(4).toString('hex')}`,
      title: String(req.body.title).trim(),
      category: req.body.category,
      eventDate: String(req.body.eventDate).trim(),
      location: String(req.body.location).trim(),
      departmentId: req.body.departmentId ? String(req.body.departmentId) : undefined,
      registrations: 0,
      capacity: Number(req.body.capacity),
    };
    store.events.unshift(created);
    addActivityLog(req.user!.name, 'Workshop', `Scheduled ${created.category}: ${created.title}.`);
    res.status(201).json(created);
  }
);

apiRouter.post('/events/:id/register', requireAuth, (req: AuthenticatedRequest, res) => {
  const evt = store.events.find((e) => e.id === req.params.id);
  if (!evt) {
    res.status(404).json({ error: 'Event not found.' });
    return;
  }
  if (evt.registrations >= evt.capacity) {
    res.status(409).json({ error: 'Event has reached capacity.' });
    return;
  }
  evt.registrations += 1;
  addActivityLog(
    req.user!.name,
    'Workshop',
    `${req.user!.name} registered for ${evt.title} (${evt.registrations}/${evt.capacity}).`
  );
  res.json(evt);
});

// ---------- DEPARTMENT INTELLIGENCE & FACULTY ----------

apiRouter.get('/departments', requireAuth, (_req, res) => {
  res.json({ items: getDepartmentAnalytics() });
});

apiRouter.get('/faculty', requireAuth, (_req, res) => {
  res.json({ items: store.faculty });
});

apiRouter.post(
  '/faculty',
  requireAuth,
  requireRole('admin'),
  [
    body('name').isString().trim().isLength({ min: 2, max: 120 }),
    body('email').isEmail().normalizeEmail(),
    body('departmentId').isString().trim().notEmpty(),
    body('designation').isString().trim().isLength({ min: 2, max: 100 }),
    body('specialization').optional().isString().trim(),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const created = {
      id: `fac_${crypto.randomBytes(4).toString('hex')}`,
      name: String(req.body.name).trim(),
      email: String(req.body.email).toLowerCase(),
      departmentId: String(req.body.departmentId),
      designation: String(req.body.designation).trim(),
      specialization: String(req.body.specialization || 'Academic Advising').trim(),
      menteesCount: 0,
      createdAt: new Date().toISOString(),
    };
    store.faculty.unshift(created);
    addActivityLog(req.user!.name, 'Academic', `Onboarded faculty member ${created.name}.`);
    res.status(201).json(created);
  }
);

// ---------- INTERVENTION CENTER ----------

apiRouter.get('/interventions', requireAuth, (_req, res) => {
  const enriched = store.interventions.map((i) => {
    const stu = store.students.find((s) => s.id === i.studentId);
    return {
      ...i,
      studentName: stu?.fullName || 'Student',
      departmentId: stu?.departmentId,
      healthScore: stu?.healthScore,
      attendanceRate: stu?.attendanceRate,
      gpa: stu?.gpa,
    };
  });

  const needsAttention = store.students
    .filter((s) => s.riskLevel !== 'optimal')
    .sort((a, b) => a.healthScore - b.healthScore)
    .map((s) => ({
      ...s,
      recommendedAction: recommendInterventionAction(s),
    }));

  res.json({
    interventions: enriched,
    needsAttention,
  });
});

apiRouter.post(
  '/interventions',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('studentId').isString().trim().notEmpty(),
    body('actionType').isIn(['Schedule Meeting', 'Recommend Workshop', 'Contact Student']),
    body('notes').isString().trim().isLength({ min: 2, max: 500 }),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const student = store.students.find((s) => s.id === req.body.studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found.' });
      return;
    }

    const now = new Date().toISOString();
    const created = {
      id: `int_${crypto.randomBytes(4).toString('hex')}`,
      studentId: student.id,
      recommendedAction: recommendInterventionAction(student),
      actionType: req.body.actionType,
      notes: String(req.body.notes).trim(),
      status: 'scheduled' as const,
      assignedBy: req.user!.name,
      createdAt: now,
      updatedAt: now,
    };

    store.interventions.unshift(created);
    addActivityLog(
      req.user!.name,
      'Intervention',
      `${created.actionType} initiated for ${student.fullName} (Health Score ${student.healthScore}).`
    );

    res.status(201).json({
      ...created,
      studentName: student.fullName,
      departmentId: student.departmentId,
      healthScore: student.healthScore,
      attendanceRate: student.attendanceRate,
      gpa: student.gpa,
    });
  }
);

apiRouter.patch(
  '/interventions/:id',
  requireAuth,
  requireRole('admin', 'faculty'),
  [
    body('status').optional().isIn(['open', 'scheduled', 'resolved']),
    body('notes').optional().isString().trim().isLength({ min: 2, max: 500 }),
    body('actionType').optional().isIn(['Schedule Meeting', 'Recommend Workshop', 'Contact Student']),
  ],
  validateRequest,
  (req: AuthenticatedRequest, res: express.Response) => {
    const idx = store.interventions.findIndex((i) => i.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Intervention not found.' });
      return;
    }
    const cur = store.interventions[idx];
    const updated = {
      ...cur,
      status: req.body.status || cur.status,
      notes: req.body.notes ? String(req.body.notes).trim() : cur.notes,
      actionType: req.body.actionType || cur.actionType,
      updatedAt: new Date().toISOString(),
    };
    store.interventions[idx] = updated;

    const stu = store.students.find((s) => s.id === updated.studentId);
    addActivityLog(
      req.user!.name,
      'Intervention',
      `Updated intervention for ${stu?.fullName || updated.studentId} to ${updated.status}.`
    );

    res.json({
      ...updated,
      studentName: stu?.fullName || 'Student',
      departmentId: stu?.departmentId,
      healthScore: stu?.healthScore,
      attendanceRate: stu?.attendanceRate,
      gpa: stu?.gpa,
    });
  }
);

// ---------- PLACEMENT READINESS ----------

apiRouter.get('/placement-readiness', requireAuth, (req, res) => {
  const departmentId = String(req.query.departmentId || '').trim();
  const list =
    departmentId && departmentId !== 'all'
      ? store.students.filter((s) => s.departmentId === departmentId)
      : store.students;

  const ranked = [...list]
    .sort((a, b) => b.placementReadiness - a.placementReadiness)
    .map((s) => ({
      id: s.id,
      rollNumber: s.rollNumber,
      fullName: s.fullName,
      departmentId: s.departmentId,
      semester: s.semester,
      gpa: s.gpa,
      projectsCount: s.projectsCount,
      skillsCount: s.skills.length,
      certificationsCount: s.certificationsCount,
      achievementsCount: s.achievementsCount,
      placementReadiness: s.placementReadiness,
      tier:
        s.placementReadiness >= 75
          ? 'Interview Ready'
          : s.placementReadiness >= 50
            ? 'Developing'
            : 'Needs Acceleration',
      skills: s.skills,
    }));

  const skillFreq = new Map<string, number>();
  for (const s of list) {
    for (const sk of s.skills) {
      skillFreq.set(sk, (skillFreq.get(sk) || 0) + 1);
    }
  }
  const topSkills = Array.from(skillFreq.entries())
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8)
    .map(([skill, count]) => ({ skill, count }));

  res.json({
    summary: {
      avgReadiness: Math.round(
        ranked.reduce((sum, s) => sum + s.placementReadiness, 0) / (ranked.length || 1)
      ),
      interviewReadyCount: ranked.filter((s) => s.placementReadiness >= 75).length,
      developingCount: ranked.filter(
        (s) => s.placementReadiness >= 50 && s.placementReadiness < 75
      ).length,
      needsAccelerationCount: ranked.filter((s) => s.placementReadiness < 50).length,
    },
    candidates: ranked,
    topSkills,
  });
});

// ---------- ACTIVITY LOGS ----------

apiRouter.get('/activity-logs', requireAuth, (_req, res) => {
  res.json({ items: store.activityLogs });
});
