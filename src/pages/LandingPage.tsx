import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Briefcase,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  Compass,
  FolderGit2,
  GraduationCap,
  HeartPulse,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter, AnimatedProgressBar } from '../components/ui/Primitives.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiClient } from '../lib/api.ts';
import type { ActivityLog, CampusEvent } from '../types/campus.ts';

interface PublicPulseResponse {
  pulse: {
    students: number;
    faculty: number;
    departments: number;
    projects: number;
    internships: number;
    achievements: number;
    avgAttendance: number;
    avgHealthScore: number;
  };
  liveFeed: ActivityLog[];
  attendanceAlerts: Array<{
    id: string;
    label: string;
    attendanceRate: number;
    healthScore: number;
  }>;
  upcomingEvents: CampusEvent[];
  departmentSnapshot: Array<{
    code: string;
    name: string;
    avgAttendance: number;
    avgHealthScore: number;
    avgPlacementReadiness: number;
    studentCount: number;
  }>;
}

const JOURNEY_STAGES = [
  {
    id: 'Admission',
    step: '01',
    title: 'Admission',
    color: '#38BDF8',
    borderClass: 'border-[#38BDF8]/40 bg-[#161F33]',
    icon: UserCheck,
    summary: 'Cohort intake, verified academic dossiers, and baseline faculty advisor assignment.',
    signals: ['Verified academic dossier', 'Department cohort mapping', 'Initial advisor pairing'],
  },
  {
    id: 'Registration',
    step: '02',
    title: 'Registration',
    color: '#A78BFA',
    borderClass: 'border-[#A78BFA]/40 bg-[#161F33]',
    icon: Compass,
    summary: 'Semester course enrollment, credit load balance, and laboratory capacity allocation.',
    signals: ['Course load validation', 'Lab section sync', 'Attendance baseline active'],
  },
  {
    id: 'Learning',
    step: '03',
    title: 'Learning',
    color: '#10B981',
    borderClass: 'border-[#10B981]/40 bg-[#161F33]',
    icon: BookOpen,
    summary: 'Daily attendance monitoring, continuous assessments, and early risk intervention triggers.',
    signals: ['Daily attendance heatmaps', 'Mid-term GPA tracking', 'Automated risk alerts'],
  },
  {
    id: 'Projects',
    step: '04',
    title: 'Projects',
    color: '#22D3EE',
    borderClass: 'border-[#22D3EE]/40 bg-[#161F33]',
    icon: FolderGit2,
    summary: 'Capstone engineering prototypes, faculty code reviews, and documented technical stacks.',
    signals: ['Repository & stack tagging', 'Faculty review milestones', 'Portfolio verification'],
  },
  {
    id: 'Achievements',
    step: '05',
    title: 'Achievements',
    color: '#FACC15',
    borderClass: 'border-[#FACC15]/40 bg-[#161F33]',
    icon: Award,
    summary: 'Hackathons, research publications, competitive distinctions, and industry certifications.',
    signals: ['Verified issuer ledger', 'Health Score weighting', 'Cross-department showcase'],
  },
  {
    id: 'Internships',
    step: '06',
    title: 'Internships',
    color: '#FB7185',
    borderClass: 'border-[#FB7185]/40 bg-[#161F33]',
    icon: Briefcase,
    summary: 'Placement Readiness scoring combining projects, verified skills, GPA, and certifications.',
    signals: ['Readiness score benchmark', 'Skill gap diagnostics', 'Recruiter cohort matching'],
  },
  {
    id: 'Graduation',
    step: '07',
    title: 'Graduation',
    color: '#34D399',
    borderClass: 'border-[#34D399]/40 bg-[#161F33]',
    icon: GraduationCap,
    summary: 'Audited transcripts, outcome attribution, and alumni placement intelligence.',
    signals: ['Final credit clearance', 'Portfolio transcript export', 'Institutional outcomes'],
  },
] as const;

const ATTENDANCE_WEEK = [
  { day: 'Mon', rate: 88, tone: 'bg-[#10B981]/20 text-[#34D399] border-[#10B981]/35' },
  { day: 'Tue', rate: 84, tone: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/30' },
  { day: 'Wed', rate: 79, tone: 'bg-[#34D399]/10 text-[#CBD5E1] border-white/10' },
  { day: 'Thu', rate: 86, tone: 'bg-[#10B981]/20 text-[#34D399] border-[#10B981]/35' },
  { day: 'Fri', rate: 74, tone: 'bg-[#F59E0B]/15 text-[#FACC15] border-[#F59E0B]/30' },
  { day: 'Sat', rate: 82, tone: 'bg-[#10B981]/15 text-[#34D399] border-[#10B981]/25' },
  { day: 'Avg', rate: 82, tone: 'bg-[#10B981]/25 text-[#F8FAFC] border-[#34D399]/45' },
];

const DARK_TOOLTIP_STYLE = {
  backgroundColor: '#111827',
  borderColor: 'rgba(255, 255, 255, 0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

function CampusImage({
  src,
  alt,
  fallbackTitle,
  className = '',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`w-full h-full bg-[#161F33] flex items-center justify-center p-6 text-center ${className}`}
      >
        <div className="text-xs font-medium text-[#CBD5E1]">{fallbackTitle}</div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}

function AvatarImage({
  src,
  alt,
  initials,
  accentClass,
}: {
  src: string;
  alt: string;
  initials: string;
  accentClass: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div
        className={`w-14 h-14 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${accentClass}`}
      >
        {initials}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-14 h-14 rounded-full object-cover border border-white/15 shrink-0"
    />
  );
}

export default function LandingPage() {
  const { user } = useAuth();
  const [pulseData, setPulseData] = useState<PublicPulseResponse | null>(null);
  const [loadingPulse, setLoadingPulse] = useState(true);
  const [activeTab, setActiveTab] = useState<'feed' | 'alerts' | 'workshops'>('feed');
  const [selectedStage, setSelectedStage] = useState<string>('Learning');
  const [feedOffset, setFeedOffset] = useState(0);
  const [selectedAlertIdx, setSelectedAlertIdx] = useState(0);

  useEffect(() => {
    let active = true;
    setLoadingPulse(true);
    apiClient
      .get<PublicPulseResponse>('/public/pulse')
      .then((res) => {
        if (active) setPulseData(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingPulse(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setFeedOffset((prev) => prev + 1);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const currentStageIndex = JOURNEY_STAGES.findIndex((s) => s.id === selectedStage);
  const currentStage = JOURNEY_STAGES[currentStageIndex >= 0 ? currentStageIndex : 2];
  const stageProgressPct = Math.round(((currentStageIndex + 1) / JOURNEY_STAGES.length) * 100);

  const avgPlacementReadiness = pulseData?.departmentSnapshot.length
    ? Math.round(
        pulseData.departmentSnapshot.reduce((sum, d) => sum + d.avgPlacementReadiness, 0) /
          pulseData.departmentSnapshot.length
      )
    : 68;

  const pulseMetrics = [
    {
      label: 'Students',
      value: pulseData?.pulse.students ?? 12,
      icon: Users,
      borderClass: 'border-[#38BDF8]/25 hover:border-[#38BDF8]/50',
      iconClass: 'text-[#38BDF8]',
    },
    {
      label: 'Faculty',
      value: pulseData?.pulse.faculty ?? 6,
      icon: ShieldCheck,
      borderClass: 'border-[#8B5CF6]/25 hover:border-[#8B5CF6]/50',
      iconClass: 'text-[#A78BFA]',
    },
    {
      label: 'Departments',
      value: pulseData?.pulse.departments ?? 5,
      icon: Building2,
      borderClass: 'border-[#A78BFA]/25 hover:border-[#A78BFA]/50',
      iconClass: 'text-[#A78BFA]',
    },
    {
      label: 'Projects',
      value: pulseData?.pulse.projects ?? 6,
      icon: FolderGit2,
      borderClass: 'border-[#22D3EE]/25 hover:border-[#22D3EE]/50',
      iconClass: 'text-[#22D3EE]',
    },
    {
      label: 'Internships',
      value: pulseData?.pulse.internships ?? 5,
      icon: Briefcase,
      borderClass: 'border-[#10B981]/25 hover:border-[#10B981]/50',
      iconClass: 'text-[#34D399]',
    },
    {
      label: 'Achievements',
      value: pulseData?.pulse.achievements ?? 8,
      icon: Award,
      borderClass: 'border-[#FACC15]/25 hover:border-[#FACC15]/50',
      iconClass: 'text-[#FACC15]',
    },
  ];

  const feedItems = pulseData?.liveFeed || [];
  const rotatedFeed =
    feedItems.length > 0
      ? feedItems.map((_, idx) => feedItems[(idx + feedOffset) % feedItems.length]).slice(0, 4)
      : [];

  const activeAlerts = pulseData?.attendanceAlerts || [];
  const activeAlert =
    activeAlerts.length > 0 ? activeAlerts[selectedAlertIdx % activeAlerts.length] : null;

  return (
    <div className="min-h-screen dark-command-canvas text-[#F8FAFC]">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-[#0A0F1C]/85 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-[1360px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="text-xl font-bold tracking-tight text-[#F8FAFC] whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            CampusOS
          </Link>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#CBD5E1]">
            <a
              href="#command-center"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Command Center
            </a>
            <a
              href="#operations"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Operations
            </a>
            <a
              href="#journey"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              Student Journey
            </a>
            <a
              href="/api-docs"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0"
            >
              API Docs
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to={user ? '/app' : '/login'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#F8FAFC] text-[#0A0F1C] text-sm font-semibold hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
            >
              <span>{user ? 'Open Workspace' : 'Open Platform'}</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero: Campus Operations Command Center */}
        <section id="command-center" className="max-w-[1360px] mx-auto px-6 pt-8 pb-10">
          {/* Top Command Header + System Health Monitoring Strip */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end mb-7">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="lg:col-span-7"
            >
              <p className="text-xs font-semibold text-[#38BDF8] tracking-wide">
                Campus Operations Command Center
              </p>
              <h1
                className="mt-2 text-3xl sm:text-4xl xl:text-[42px] font-bold text-[#F8FAFC] leading-[1.1]"
                style={{ textWrap: 'balance' }}
              >
                One Platform for Student Success, Academic Operations and Institutional Intelligence.
              </h1>
              <p className="mt-3 text-sm sm:text-[15px] text-[#CBD5E1] leading-relaxed max-w-2xl">
                Monitor live student activity, daily attendance compliance, academic health analytics,
                risk interventions, and placement readiness across every school in real time.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <Link
                  to={user ? '/app' : '/login'}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{user ? 'Enter Workspace' : 'Launch Command Center'}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#161F33] border border-white/10 text-[#F8FAFC] text-sm font-medium hover:bg-[#1E2942] transition-colors whitespace-nowrap shrink-0"
                >
                  Create Institutional Account
                </Link>
              </div>
            </motion.div>

            {/* System Health Monitoring Panel */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.04 }}
              className="lg:col-span-5 bg-[#161F33] border border-[#10B981]/25 rounded-xl p-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                <div className="flex items-center gap-2">
                  <Activity className="w-4 h-4 text-[#10B981]" />
                  <span className="text-xs font-semibold text-[#F8FAFC]">
                    System Health Monitoring
                  </span>
                </div>
                <span className="text-xs font-mono tabular-nums text-[#34D399]">
                  Operational · 5 Schools
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <div className="text-[#CBD5E1]">Success Engine</div>
                  <div className="mt-1 font-mono font-semibold text-[#34D399]">Active</div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Attendance Floor</div>
                  <div className="mt-1 font-mono tabular-nums font-semibold text-[#F8FAFC]">
                    75.0%
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Risk Queue</div>
                  <div className="mt-1 font-mono tabular-nums font-semibold text-[#FB7185]">
                    {activeAlerts.length} Flagged
                  </div>
                </div>
                <div>
                  <div className="text-[#CBD5E1]">Cohort Sync</div>
                  <div className="mt-1 font-mono tabular-nums font-semibold text-[#22D3EE]">
                    {pulseData?.pulse.students ?? 12} Records
                  </div>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 5 Interconnected Operational Command Modules */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Module 1 (Blue = Student Operations): Live Student Activity Feed */}
            <div className="lg:col-span-5 bg-[#161F33] border border-[#38BDF8]/25 rounded-xl overflow-hidden flex flex-col transition-all duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]/45">
              <div className="px-4 py-3 border-b border-white/[0.08] bg-[#111827]/70 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1 p-1 bg-[#0A0F1C] rounded-lg border border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setActiveTab('feed')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'feed'
                        ? 'bg-[#38BDF8] text-[#0A0F1C] font-semibold'
                        : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Live Activity
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('alerts')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'alerts'
                        ? 'bg-[#F43F5E] text-white font-semibold'
                        : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Alerts
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('workshops')}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      activeTab === 'workshops'
                        ? 'bg-[#8B5CF6] text-white font-semibold'
                        : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                    }`}
                  >
                    Workshops
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setFeedOffset((prev) => prev + 1)}
                  aria-label="Cycle live student activity"
                  className="p-1.5 rounded-lg text-[#38BDF8] hover:bg-white/[0.06] transition-colors shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="divide-y divide-white/[0.06] flex-1">
                {loadingPulse ? (
                  <div className="p-4 space-y-3">
                    <div className="h-11 dark-skeleton rounded-lg" />
                    <div className="h-11 dark-skeleton rounded-lg" />
                    <div className="h-11 dark-skeleton rounded-lg" />
                    <div className="h-11 dark-skeleton rounded-lg" />
                  </div>
                ) : (
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${activeTab}-${feedOffset}`}
                      initial={{ opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -4 }}
                      transition={{ duration: 0.16 }}
                      className="divide-y divide-white/[0.06]"
                    >
                      {activeTab === 'feed' &&
                        rotatedFeed.map((item) => {
                          const catColor =
                            item.category === 'Intervention'
                              ? 'text-[#FB7185]'
                              : item.category === 'Achievement'
                                ? 'text-[#FACC15]'
                                : item.category === 'Attendance'
                                  ? 'text-[#34D399]'
                                  : item.category === 'Placement'
                                    ? 'text-[#38BDF8]'
                                    : 'text-[#A78BFA]';
                          return (
                            <div
                              key={item.id}
                              className="px-4 py-3 hover:bg-white/[0.03] transition-colors flex items-start justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px] text-[#CBD5E1]">
                                  <span className={`font-semibold ${catColor}`}>
                                    {item.category}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="truncate">{item.actorName}</span>
                                </div>
                                <p className="mt-0.5 text-xs font-medium text-[#F8FAFC] leading-snug line-clamp-2">
                                  {item.summary}
                                </p>
                              </div>
                              <span className="text-[11px] font-mono tabular-nums text-slate-400 whitespace-nowrap shrink-0">
                                {new Date(item.createdAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                          );
                        })}

                      {activeTab === 'alerts' &&
                        activeAlerts.map((alert) => (
                          <div
                            key={alert.id}
                            className="px-4 py-3 hover:bg-[#F43F5E]/[0.06] transition-colors flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-[#FB7185]">
                                Attention Required
                              </div>
                              <p className="text-xs font-medium text-[#F8FAFC] truncate">
                                {alert.label}
                              </p>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0">
                              <div className="text-xs font-bold text-[#F43F5E]">
                                {alert.attendanceRate}% Att.
                              </div>
                              <div className="text-[11px] text-[#CBD5E1]">
                                Health {alert.healthScore}
                              </div>
                            </div>
                          </div>
                        ))}

                      {activeTab === 'workshops' &&
                        (pulseData?.upcomingEvents || []).map((evt) => (
                          <div
                            key={evt.id}
                            className="px-4 py-3 hover:bg-white/[0.03] transition-colors flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] text-[#CBD5E1]">
                                <span className="font-semibold text-[#22D3EE]">
                                  {evt.category}
                                </span>{' '}
                                · {evt.eventDate}
                              </div>
                              <p className="text-xs font-medium text-[#F8FAFC] truncate">
                                {evt.title}
                              </p>
                            </div>
                            <div className="text-right font-mono tabular-nums shrink-0 text-xs font-semibold text-[#38BDF8]">
                              {evt.registrations}/{evt.capacity}
                            </div>
                          </div>
                        ))}
                    </motion.div>
                  </AnimatePresence>
                )}
              </div>
            </div>

            {/* Right 7 Columns: Attendance Overview + Placement Readiness + Analytics Summary + Attention Alert */}
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-12 gap-4">
              {/* Module 2 (Green = Attendance & Success): Attendance Overview */}
              <div className="md:col-span-6 bg-[#161F33] border border-[#10B981]/25 rounded-xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#10B981]/45">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#34D399]">
                      Attendance Overview
                    </span>
                    <CalendarCheck className="w-4 h-4 text-[#10B981]" />
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <div className="text-3xl font-bold font-mono tabular-nums text-[#F8FAFC]">
                      <AnimatedCounter value={pulseData?.pulse.avgAttendance ?? 80} suffix="%" />
                    </div>
                    <span className="text-xs font-mono text-[#34D399]">Target 85%</span>
                  </div>
                  <div className="mt-2.5">
                    <AnimatedProgressBar
                      value={pulseData?.pulse.avgAttendance ?? 80}
                      barClass="bg-[#10B981]"
                      trackClass="bg-white/10"
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.08]">
                  <div className="text-[11px] font-medium text-[#CBD5E1] mb-2">
                    7-Day Cohort Heatmap
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {ATTENDANCE_WEEK.map((d) => (
                      <div key={d.day} className={`rounded-md border py-1.5 text-center ${d.tone}`}>
                        <div className="text-[10px] font-medium opacity-85">{d.day}</div>
                        <div className="text-[11px] font-bold font-mono tabular-nums">{d.rate}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Module 3 (Blue + Gold): Placement Readiness */}
              <div className="md:col-span-6 bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]/45">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#38BDF8]">
                      Placement Readiness
                    </span>
                    <Briefcase className="w-4 h-4 text-[#22D3EE]" />
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <div className="text-3xl font-bold font-mono tabular-nums text-[#F8FAFC]">
                      <AnimatedCounter value={avgPlacementReadiness} suffix="%" />
                    </div>
                    <span className="text-xs font-mono text-[#FACC15]">
                      {pulseData?.pulse.internships ?? 5} Interview Ready
                    </span>
                  </div>
                  <div className="mt-2.5">
                    <AnimatedProgressBar
                      value={avgPlacementReadiness}
                      barClass="bg-[#38BDF8]"
                      trackClass="bg-white/10"
                    />
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.08] space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#CBD5E1]">
                    <span>Verified Projects</span>
                    <span className="font-mono tabular-nums font-semibold text-[#22D3EE]">
                      {pulseData?.pulse.projects ?? 6} Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[#CBD5E1]">
                    <span>Honors & Certifications</span>
                    <span className="font-mono tabular-nums font-semibold text-[#FACC15]">
                      {pulseData?.pulse.achievements ?? 8} Verified
                    </span>
                  </div>
                </div>
              </div>

              {/* Module 4 (Purple = Academic Intelligence): Analytics Summary */}
              <div className="md:col-span-7 bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#8B5CF6]/45">
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-xs font-semibold text-[#A78BFA]">
                      Analytics Summary · Academic Intelligence
                    </span>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-2xl font-bold font-mono tabular-nums text-[#F8FAFC]">
                        <AnimatedCounter
                          value={pulseData?.pulse.avgHealthScore ?? 72}
                          suffix="/100"
                        />
                      </span>
                      <span className="text-xs text-[#CBD5E1]">Mean Health Score</span>
                    </div>
                  </div>
                  <HeartPulse className="w-4 h-4 text-[#8B5CF6]" />
                </div>

                <div className="h-32 mt-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pulseData?.departmentSnapshot || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                      <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#CBD5E1' }} />
                      <YAxis domain={[0, 100]} hide />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} itemStyle={{ color: '#F8FAFC' }} />
                      <Bar
                        dataKey="avgHealthScore"
                        name="Health Score"
                        fill="#8B5CF6"
                        radius={[3, 3, 0, 0]}
                      />
                      <Bar
                        dataKey="avgAttendance"
                        name="Attendance %"
                        fill="#10B981"
                        radius={[3, 3, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Module 5 (Pink = Alerts & Attention Items): Active Risk Intervention */}
              <div className="md:col-span-5 bg-[#161F33] border border-[#FB7185]/30 rounded-xl p-5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FB7185]/50">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#FB7185]">
                      Attention Queue
                    </span>
                    <AlertTriangle className="w-4 h-4 text-[#F43F5E]" />
                  </div>

                  {activeAlert ? (
                    <div className="mt-3">
                      <div className="text-sm font-semibold text-[#F8FAFC] leading-snug">
                        {activeAlert.label}
                      </div>
                      <div className="mt-2 flex items-center gap-3 font-mono tabular-nums text-xs">
                        <span className="text-[#FB7185] font-semibold">
                          Health {activeAlert.healthScore}/100
                        </span>
                        <span className="text-[#CBD5E1]">
                          {activeAlert.attendanceRate}% Att.
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-3 text-xs text-[#CBD5E1]">All cohorts nominal.</div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedAlertIdx((i) => i + 1)}
                    className="px-2.5 py-1.5 rounded-md bg-white/[0.06] text-xs font-medium text-[#CBD5E1] hover:text-[#F8FAFC] hover:bg-white/[0.1] transition-colors whitespace-nowrap"
                  >
                    Cycle Alert
                  </button>
                  <Link
                    to={user ? '/app/interventions' : '/login'}
                    className="text-xs font-semibold text-[#FB7185] hover:underline whitespace-nowrap"
                  >
                    Intervene →
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* 6-Category Campus Pulse Strip */}
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {pulseMetrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className={`bg-[#161F33] border rounded-xl p-3.5 transition-all duration-200 hover:-translate-y-0.5 ${metric.borderClass}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#CBD5E1]">{metric.label}</span>
                    <Icon className={`w-4 h-4 shrink-0 ${metric.iconClass}`} />
                  </div>
                  <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#F8FAFC]">
                    <AnimatedCounter value={metric.value} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Campus Operations & Workshops Band (#111827 Dark Surface) */}
        <section id="operations" className="dark-surface-band border-y border-white/[0.08] py-12">
          <div className="max-w-[1360px] mx-auto px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-7">
              <div>
                <p className="text-xs font-semibold text-[#A78BFA]">Operational Modules</p>
                <h2 className="mt-1 text-3xl font-bold text-[#F8FAFC]">
                  Connected Intelligence Across Every Campus Workflow
                </h2>
              </div>
              <p className="text-sm text-[#CBD5E1] max-w-md">
                Every metric connects classroom attendance, academic performance, laboratory
                portfolios, and career placement into one operational ledger.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              {/* Department Intelligence Recharts Comparison (Purple) */}
              <div className="lg:col-span-7 bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-[#A78BFA]">
                      01. Academic Intelligence · Department Benchmarks
                    </span>
                    <h3 className="mt-1 text-xl font-bold text-[#F8FAFC]">
                      Attendance, Health Score & Placement Velocity by School
                    </h3>
                  </div>
                  <Link
                    to={user ? '/app/departments' : '/login'}
                    className="text-xs font-semibold text-[#A78BFA] hover:underline whitespace-nowrap shrink-0"
                  >
                    Inspect Departments →
                  </Link>
                </div>

                <div className="h-56 mt-4">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={pulseData?.departmentSnapshot || []}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="rgba(148,163,184,0.12)"
                        vertical={false}
                      />
                      <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                      <Tooltip contentStyle={DARK_TOOLTIP_STYLE} itemStyle={{ color: '#F8FAFC' }} />
                      <Bar
                        dataKey="avgAttendance"
                        name="Attendance %"
                        fill="#10B981"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="avgHealthScore"
                        name="Health Score"
                        fill="#8B5CF6"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="avgPlacementReadiness"
                        name="Placement %"
                        fill="#38BDF8"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-3 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs text-[#CBD5E1]">
                  <span className="inline-flex items-center gap-4 font-medium">
                    <span className="text-[#34D399]">Green: Attendance</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#A78BFA]">Purple: Academic Health</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#38BDF8]">Blue: Placement</span>
                  </span>
                  <span className="font-mono tabular-nums text-slate-400">5 Schools Active</span>
                </div>
              </div>

              {/* Upcoming Workshops Schedule (Blue) */}
              <div className="lg:col-span-5 bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#38BDF8]">
                      02. Communication Center · Campus Events
                    </span>
                    <Calendar className="w-4 h-4 text-[#22D3EE]" />
                  </div>
                  <h3 className="mt-1 text-xl font-bold text-[#F8FAFC]">
                    Upcoming Workshops & Seminars
                  </h3>
                </div>

                <div className="mt-4 space-y-3">
                  {(pulseData?.upcomingEvents || []).map((evt) => {
                    const pct = Math.round((evt.registrations / evt.capacity) * 100);
                    return (
                      <div
                        key={evt.id}
                        className="p-3.5 rounded-lg bg-[#111827] border border-white/[0.08] space-y-2"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#22D3EE]">
                            {evt.category} · {evt.eventDate}
                          </span>
                          <span className="font-mono tabular-nums text-[#CBD5E1]">
                            {evt.registrations}/{evt.capacity} seats
                          </span>
                        </div>
                        <div className="text-sm font-semibold text-[#F8FAFC]">{evt.title}</div>
                        <AnimatedProgressBar
                          value={pct}
                          barClass="bg-[#38BDF8]"
                          trackClass="bg-white/10"
                          heightClass="h-1.5"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Achievement Portfolio (Gold) with Robotics Lab Photo */}
              <div className="lg:col-span-5 bg-[#161F33] border border-[#FACC15]/25 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5">
                <div className="relative h-48">
                  <CampusImage
                    src="/src/assets/images/campus_robotics_lab_1796788888591.jpg"
                    alt="Engineering students testing a robotic arm prototype"
                    fallbackTitle="Engineering Innovation Lab"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#161F33] via-[#0A0F1C]/40 to-transparent" />
                </div>
                <div className="p-6 pt-2 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-[#FACC15]">
                      03. Achievement Portfolio · Gold
                    </span>
                    <h3 className="mt-1.5 text-lg font-bold text-[#F8FAFC]">
                      Projects, Hackathons & Verified Certifications
                    </h3>
                    <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                      Capture engineering prototypes, competition distinctions, and verified
                      industry certifications directly inside each student record.
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs font-medium text-[#FACC15]">
                    <span>Weighted 15% in Health Score</span>
                    <Link to={user ? '/app/portfolio' : '/login'} className="hover:underline">
                      Open Portfolio →
                    </Link>
                  </div>
                </div>
              </div>

              {/* Intervention & Advising Showcase (Pink + Green) */}
              <div className="lg:col-span-7 bg-[#161F33] border border-[#FB7185]/25 rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch transition-all duration-200 hover:-translate-y-0.5">
                <div className="md:col-span-6 p-6 flex flex-col justify-between">
                  <div>
                    <span className="text-xs font-semibold text-[#FB7185]">
                      04. Intervention Center · Alerts & Success
                    </span>
                    <h3 className="mt-1.5 text-xl font-bold text-[#F8FAFC]">
                      Turn Early Alerts Into Advisor Workflows
                    </h3>
                    <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed">
                      When attendance or assessment trajectories dip, advisors immediately Schedule
                      Meetings, Recommend Workshops, or Contact Students.
                    </p>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                    <div className="p-2.5 rounded-lg bg-[#111827] border border-[#FB7185]/30">
                      <div className="text-xs font-semibold text-[#FB7185]">Schedule</div>
                      <div className="text-[11px] text-[#CBD5E1] mt-0.5">Meeting</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#111827] border border-[#8B5CF6]/30">
                      <div className="text-xs font-semibold text-[#A78BFA]">Recommend</div>
                      <div className="text-[11px] text-[#CBD5E1] mt-0.5">Workshop</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-[#111827] border border-[#10B981]/30">
                      <div className="text-xs font-semibold text-[#34D399]">Resolve</div>
                      <div className="text-[11px] text-[#CBD5E1] mt-0.5">On Track</div>
                    </div>
                  </div>
                </div>

                <div className="md:col-span-6 grid grid-rows-2 gap-1.5 bg-[#0A0F1C]/60 p-1.5">
                  <div className="h-36 md:h-auto rounded-lg overflow-hidden">
                    <CampusImage
                      src="/src/assets/images/campus_seminar_hall_1796788889554.jpg"
                      alt="Faculty advisor meeting with students"
                      fallbackTitle="Faculty Advising Session"
                    />
                  </div>
                  <div className="h-36 md:h-auto rounded-lg overflow-hidden">
                    <CampusImage
                      src="/src/assets/images/campus_graduation_cohort_1796788887142.jpg"
                      alt="Graduating university cohort"
                      fallbackTitle="Graduating Cohort Outcomes"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7-Stage Student Journey Timeline */}
        <section id="journey" className="max-w-[1360px] mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-[#38BDF8]">Lifecycle Architecture</p>
              <h2 className="mt-1 text-3xl font-bold text-[#F8FAFC]">
                The Seven-Stage Student Journey
              </h2>
            </div>
            <div className="w-full md:w-72 space-y-1.5">
              <div className="flex items-center justify-between text-xs text-[#CBD5E1] font-mono tabular-nums">
                <span>Lifecycle Progress</span>
                <span>
                  Stage {currentStage.step} / 07 ({stageProgressPct}%)
                </span>
              </div>
              <AnimatedProgressBar
                value={stageProgressPct}
                barClass="bg-gradient-to-r from-[#38BDF8] via-[#8B5CF6] to-[#10B981]"
                trackClass="bg-white/10"
                heightClass="h-2"
              />
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {JOURNEY_STAGES.map((stage) => {
              const Icon = stage.icon;
              const isSelected = stage.id === selectedStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setSelectedStage(stage.id)}
                  className={`text-left p-4 rounded-xl border transition-all duration-200 hover:-translate-y-0.5 ${
                    isSelected
                      ? stage.borderClass
                      : 'bg-[#111827] border-white/[0.08] hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono tabular-nums text-[#CBD5E1]">
                      {stage.step}
                    </span>
                    <Icon className="w-4 h-4" style={{ color: stage.color }} />
                  </div>
                  <div className="mt-3 text-sm font-semibold text-[#F8FAFC] whitespace-nowrap truncate">
                    {stage.title}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 bg-[#161F33] border border-white/[0.08] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 h-52 lg:h-auto min-h-[210px] relative">
              <CampusImage
                src="/src/assets/images/hero_campus_atrium_1796788276818.jpg"
                alt="Students collaborating in university innovation atrium"
                fallbackTitle="Campus Innovation Atrium"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#161F33]/50" />
            </div>
            <div className="lg:col-span-7 p-6 flex flex-col justify-between">
              <div>
                <div
                  className="text-xs font-mono font-semibold"
                  style={{ color: currentStage.color }}
                >
                  Stage {currentStage.step} · {currentStage.title}
                </div>
                <h3 className="mt-1.5 text-2xl font-bold text-[#F8FAFC]">
                  {currentStage.title} Operational Signals
                </h3>
                <p className="mt-2 text-sm text-[#CBD5E1] leading-relaxed max-w-2xl">
                  {currentStage.summary}
                </p>
              </div>

              <div className="mt-5 pt-4 border-t border-white/[0.08] grid grid-cols-1 sm:grid-cols-3 gap-3">
                {currentStage.signals.map((sig) => (
                  <div key={sig} className="flex items-center gap-2 text-sm text-[#F8FAFC]">
                    <CheckCircle2
                      className="w-4 h-4 shrink-0"
                      style={{ color: currentStage.color }}
                    />
                    <span>{sig}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Role Perspectives */}
        <section className="max-w-[1360px] mx-auto px-6 pb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-semibold text-[#A78BFA]">Role-Based Access Control</p>
              <h2 className="mt-1 text-3xl font-bold text-[#F8FAFC]">
                Built for Every Academic Stakeholder
              </h2>
            </div>
            <Link
              to={user ? '/app' : '/register'}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#38BDF8] hover:underline whitespace-nowrap"
            >
              <span>{user ? 'Open your workspace' : 'Register with your campus role'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <AvatarImage
                  src="/src/assets/images/avatar_admin_dean_1796788275252.jpg"
                  alt="University Provost Administrator"
                  initials="AD"
                  accentClass="bg-[#8B5CF6]/20 text-[#A78BFA]"
                />
                <div>
                  <div className="text-xs font-mono font-semibold text-[#A78BFA]">
                    Administrator
                  </div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">Provost & Deans</h3>
                </div>
              </div>
              <p className="mt-4 text-sm text-[#CBD5E1] leading-relaxed">
                Audit cross-department attendance compliance, faculty allocations, cohort retention
                health scores, and placement benchmarks.
              </p>
            </div>

            <div className="bg-[#161F33] border border-[#10B981]/25 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <AvatarImage
                  src="/src/assets/images/avatar_faculty_lead_1796788276561.jpg"
                  alt="Faculty Advisor"
                  initials="FA"
                  accentClass="bg-[#10B981]/20 text-[#34D399]"
                />
                <div>
                  <div className="text-xs font-mono font-semibold text-[#34D399]">Faculty</div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">Advisors & Instructors</h3>
                </div>
              </div>
              <p className="mt-4 text-sm text-[#CBD5E1] leading-relaxed">
                Record daily attendance, log semester assessments, review capstone projects, and
                act on Intervention Center alerts immediately.
              </p>
            </div>

            <div className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5">
              <div className="flex items-center gap-4">
                <AvatarImage
                  src="/src/assets/images/avatar_student_scholar_1796788275275.jpg"
                  alt="University Scholar"
                  initials="ST"
                  accentClass="bg-[#38BDF8]/20 text-[#38BDF8]"
                />
                <div>
                  <div className="text-xs font-mono font-semibold text-[#38BDF8]">Student</div>
                  <h3 className="text-base font-bold text-[#F8FAFC]">Scholars & Graduates</h3>
                </div>
              </div>
              <p className="mt-4 text-sm text-[#CBD5E1] leading-relaxed">
                Monitor GPA progression, log verified hackathons and certifications, register for
                campus workshops, and grow Placement Readiness.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Dark Footer */}
      <footer className="border-t border-white/[0.08] bg-[#111827]">
        <div className="max-w-[1360px] mx-auto px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#CBD5E1]">
          <div className="flex items-center gap-3">
            <span
              className="font-bold text-[#F8FAFC] text-base"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              CampusOS
            </span>
            <span aria-hidden="true">·</span>
            <span>One Platform for Student Success, Academic Operations & Institutional Intelligence</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="/api-docs" target="_blank" rel="noreferrer" className="hover:text-[#F8FAFC]">
              Swagger API Docs
            </a>
            <Link to="/login" className="hover:text-[#F8FAFC]">
              Sign In
            </Link>
            <Link to="/register" className="hover:text-[#F8FAFC]">
              Register
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
