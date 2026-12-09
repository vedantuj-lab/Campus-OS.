import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Briefcase,
  Building2,
  CalendarCheck,
  HeartPulse,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AnimatedCounter,
  AnimatedProgressBar,
  SkeletonCard,
} from '../../components/ui/Primitives.tsx';
import { apiClient } from '../../lib/api.ts';
import type { DashboardOverview } from '../../types/campus.ts';

const DARK_TOOLTIP = {
  backgroundColor: '#111827',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export default function DashboardPage() {
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .get<DashboardOverview>('/dashboard/overview')
      .then((res) => {
        if (active) setData(res.data);
      })
      .catch(() => {
        if (active) setError('Unable to load institutional overview.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-[#161F33] border border-[#FB7185]/35 rounded-xl p-6 text-sm text-[#FB7185]">
        {error || 'Dashboard telemetry unavailable.'}
      </div>
    );
  }

  const healthPie = [
    { name: 'On Track (>=78)', value: data.healthDistribution.optimal, color: '#10B981' },
    { name: 'Watchlist (65-77)', value: data.healthDistribution.watch, color: '#FACC15' },
    { name: 'Critical (<65)', value: data.healthDistribution.critical, color: '#FB7185' },
  ];

  const placementData = [
    { tier: 'Interview Ready', count: data.placementDistribution.ready },
    { tier: 'Developing', count: data.placementDistribution.developing },
    { tier: 'Early Stage', count: data.placementDistribution.early },
  ];

  // Semantic Meaning: Blue = Student Operations, Purple = Academic Intelligence, Green = Attendance & Success
  const kpis = [
    {
      label: 'Total Students',
      value: data.totals.students,
      sub: `${data.totals.departments} Academic Departments`,
      icon: Users,
      borderClass: 'border-[#38BDF8]/25',
      iconClass: 'text-[#38BDF8]',
      valClass: 'text-[#F8FAFC]',
      barPct: 100,
      barClass: 'bg-[#38BDF8]',
    },
    {
      label: 'Faculty Mentors',
      value: data.totals.faculty,
      sub: `${data.totals.projectsCount} Active Student Projects`,
      icon: Building2,
      borderClass: 'border-[#A78BFA]/25',
      iconClass: 'text-[#A78BFA]',
      valClass: 'text-[#F8FAFC]',
      barPct: 84,
      barClass: 'bg-[#A78BFA]',
    },
    {
      label: 'Attendance Rate',
      value: data.totals.attendanceRate,
      suffix: '%',
      sub: `${data.totals.criticalAlertsCount} Critical Alerts Open`,
      icon: CalendarCheck,
      borderClass: 'border-[#10B981]/25',
      iconClass: 'text-[#10B981]',
      valClass: 'text-[#34D399]',
      barPct: data.totals.attendanceRate,
      barClass: 'bg-[#10B981]',
    },
    {
      label: 'Mean Health Score',
      value: data.totals.avgHealthScore,
      suffix: '/100',
      sub: `${data.totals.avgPlacementReadiness}% Placement Readiness`,
      icon: HeartPulse,
      borderClass: 'border-[#8B5CF6]/25',
      iconClass: 'text-[#8B5CF6]',
      valClass: 'text-[#A78BFA]',
      barPct: data.totals.avgHealthScore,
      barClass: 'bg-[#8B5CF6]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            Institutional Command Center
          </h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Real-time operational overview across student success, attendance, and career readiness.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/app/students"
            className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-xs font-semibold hover:bg-[#7C3AED] transition-colors whitespace-nowrap"
          >
            Manage Students
          </Link>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className={`bg-[#161F33] border rounded-xl p-5 transition-all duration-200 hover:-translate-y-0.5 ${kpi.borderClass}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[#CBD5E1]">{kpi.label}</span>
                <Icon className={`w-4 h-4 ${kpi.iconClass}`} />
              </div>
              <div className={`mt-2 text-3xl font-bold font-mono tabular-nums ${kpi.valClass}`}>
                <AnimatedCounter value={kpi.value} suffix={kpi.suffix || ''} />
              </div>
              <div className="mt-3">
                <AnimatedProgressBar
                  value={kpi.barPct}
                  barClass={kpi.barClass}
                  trackClass="bg-white/10"
                  heightClass="h-1.5"
                />
              </div>
              <div className="mt-2 text-xs text-[#CBD5E1]">{kpi.sub}</div>
            </div>
          );
        })}
      </div>

      {/* Health Score & Placement Readiness Overview Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Health Score Overview
              </h2>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                Student Success Engine cohort risk distribution
              </p>
            </div>
            <HeartPulse className="w-4 h-4 text-[#8B5CF6]" />
          </div>

          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={healthPie}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={56}
                  outerRadius={84}
                  paddingAngle={3}
                  stroke="#161F33"
                >
                  {healthPie.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-3 gap-2 pt-4 border-t border-white/[0.08] text-xs">
            {healthPie.map((item) => (
              <div key={item.name}>
                <div className="text-[#CBD5E1] truncate">{item.name}</div>
                <div className="font-mono tabular-nums font-semibold text-[#F8FAFC] mt-0.5">
                  {item.value} students
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Placement Readiness & Department Benchmarks
              </h2>
              <p className="text-xs text-[#CBD5E1] mt-0.5">
                Average Health Score (Purple) vs Placement Readiness (Blue) by Department
              </p>
            </div>
            <Briefcase className="w-4 h-4 text-[#38BDF8]" />
          </div>

          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.departmentComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
                <Bar dataKey="avgHealthScore" name="Health Score" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="avgPlacementReadiness" name="Placement Readiness" fill="#38BDF8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 pt-3 border-t border-white/[0.08] flex flex-wrap items-center gap-6 text-xs text-[#CBD5E1]">
            {placementData.map((p) => (
              <span key={p.tier} className="font-mono tabular-nums">
                {p.tier}: <strong className="text-[#F8FAFC]">{p.count}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Critical Alerts (Pink) + Recent Activities (Gold) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#161F33] border border-[#FB7185]/25 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-[#FB7185]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Critical Risk Alerts</h2>
            </div>
            <Link
              to="/app/interventions"
              className="text-xs font-semibold text-[#FB7185] hover:underline flex items-center gap-1"
            >
              <span>Open Intervention Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {data.criticalAlerts.length === 0 ? (
              <div className="p-6 text-sm text-[#CBD5E1]">No students currently flagged at risk.</div>
            ) : (
              data.criticalAlerts.map((alert) => (
                <div
                  key={alert.studentId}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F43F5E]/[0.05] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
                      <span className="truncate">{alert.fullName}</span>
                      <span className="text-xs font-mono font-normal text-slate-400">
                        {alert.rollNumber}
                      </span>
                    </div>
                    <p className="text-xs text-[#CBD5E1] mt-0.5 truncate">{alert.reason}</p>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-sm font-bold text-[#FB7185]">
                      {alert.healthScore}/100
                    </div>
                    <div className="text-xs text-[#CBD5E1]">{alert.attendanceRate}% Att.</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#161F33] border border-[#FACC15]/25 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-[#FACC15]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Institutional Activities</h2>
            </div>
            <span className="text-xs text-[#CBD5E1] font-mono tabular-nums">
              {data.recentActivities.length} events
            </span>
          </div>
          <div className="divide-y divide-white/[0.06]">
            {data.recentActivities.slice(0, 6).map((act) => (
              <div
                key={act.id}
                className="px-6 py-3.5 flex items-start justify-between gap-4 hover:bg-white/[0.03] transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs text-[#CBD5E1]">
                    <span className="font-semibold text-[#FACC15]">{act.category}</span>
                    <span className="mx-1.5">·</span>
                    <span>{act.actorName}</span>
                  </div>
                  <p className="text-sm text-[#F8FAFC] mt-0.5">{act.summary}</p>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                  {new Date(act.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
