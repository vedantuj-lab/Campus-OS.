import { useEffect, useState } from 'react';
import { Briefcase, CheckCircle2 } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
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

interface PlacementPayload {
  summary: {
    avgReadiness: number;
    interviewReadyCount: number;
    developingCount: number;
    needsAccelerationCount: number;
  };
  candidates: Array<{
    id: string;
    rollNumber: string;
    fullName: string;
    departmentId: string;
    semester: number;
    gpa: number;
    projectsCount: number;
    skillsCount: number;
    certificationsCount: number;
    achievementsCount: number;
    placementReadiness: number;
    tier: string;
    skills: string[];
  }>;
  topSkills: Array<{ skill: string; count: number }>;
}

const DARK_TOOLTIP = {
  backgroundColor: '#111827',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export default function PlacementPage() {
  const [data, setData] = useState<PlacementPayload | null>(null);
  const [departmentId, setDepartmentId] = useState('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiClient
      .get<PlacementPayload>('/placement-readiness', { params: { departmentId } })
      .then((res) => {
        if (active) setData(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [departmentId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Placement Readiness Dashboard</h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Tracks Projects, Skills, Certifications, Achievements, and GPA to compute career readiness scores.
          </p>
        </div>

        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
        >
          <option value="all">All Departments</option>
          <option value="dept_cse">CSE</option>
          <option value="dept_ece">ECE</option>
          <option value="dept_mech">MECH</option>
          <option value="dept_bio">BIO</option>
          <option value="dept_fin">FIN</option>
        </select>
      </div>

      {loading ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="text-xs font-medium text-[#CBD5E1]">Mean Readiness Score</div>
              <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#38BDF8]">
                <AnimatedCounter value={data?.summary.avgReadiness ?? 0} suffix="%" />
              </div>
            </div>
            <div className="bg-[#161F33] border border-[#10B981]/25 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="text-xs font-medium text-[#CBD5E1]">Interview Ready (&gt;= 75%)</div>
              <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#34D399]">
                <AnimatedCounter value={data?.summary.interviewReadyCount ?? 0} />
              </div>
            </div>
            <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="text-xs font-medium text-[#CBD5E1]">Developing (50–74%)</div>
              <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#A78BFA]">
                <AnimatedCounter value={data?.summary.developingCount ?? 0} />
              </div>
            </div>
            <div className="bg-[#161F33] border border-[#FB7185]/25 rounded-xl p-5 hover:-translate-y-0.5 transition-all duration-200">
              <div className="text-xs font-medium text-[#CBD5E1]">Needs Acceleration (&lt; 50%)</div>
              <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#FB7185]">
                <AnimatedCounter value={data?.summary.needsAccelerationCount ?? 0} />
              </div>
            </div>
          </div>

          {/* Top Skills Chart (Blue = Student Operations) */}
          <div className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Verified Cohort Skill Coverage
                </h2>
                <p className="text-xs text-[#CBD5E1] mt-0.5">
                  Most prevalent technical competencies across candidates
                </p>
              </div>
              <Briefcase className="w-4 h-4 text-[#22D3EE]" />
            </div>
            <div className="h-56 mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data?.topSkills || []}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.12)"
                    vertical={false}
                  />
                  <XAxis dataKey="skill" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#CBD5E1' }} allowDecimals={false} />
                  <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
                  <Bar dataKey="count" name="Students" fill="#38BDF8" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Candidate Readiness Table */}
          <div className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70">
              <h2 className="text-base font-semibold text-[#F8FAFC]">Candidate Readiness Matrix</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-[#111827]/50 text-xs font-medium text-[#CBD5E1]">
                    <th className="py-3 px-4">Candidate</th>
                    <th className="py-3 px-4 text-right">GPA</th>
                    <th className="py-3 px-4 text-right">Projects</th>
                    <th className="py-3 px-4 text-right">Certifications</th>
                    <th className="py-3 px-4 text-right">Achievements</th>
                    <th className="py-3 px-4 text-right">Skills</th>
                    <th className="py-3 px-4 w-44">Readiness</th>
                    <th className="py-3 px-4">Classification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06] text-sm">
                  {(data?.candidates || []).map((c) => (
                    <tr key={c.id} className="hover:bg-white/[0.03] transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#F8FAFC]">{c.fullName}</div>
                        <div className="text-xs font-mono text-slate-400">
                          {c.rollNumber} · {c.departmentId.replace('dept_', '').toUpperCase()}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                        {c.gpa.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {c.projectsCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {c.certificationsCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#FACC15] font-medium">
                        {c.achievementsCount}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#CBD5E1]">
                        {c.skillsCount}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <div className="flex-1">
                            <AnimatedProgressBar
                              value={c.placementReadiness}
                              barClass={
                                c.tier === 'Interview Ready'
                                  ? 'bg-[#10B981]'
                                  : c.tier === 'Developing'
                                    ? 'bg-[#8B5CF6]'
                                    : 'bg-[#FB7185]'
                              }
                              trackClass="bg-white/10"
                              heightClass="h-1.5"
                            />
                          </div>
                          <span className="font-mono tabular-nums text-xs font-bold text-[#F8FAFC] w-9 text-right">
                            {c.placementReadiness}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-xs font-semibold">
                        <span
                          className={`inline-flex items-center gap-1 ${
                            c.tier === 'Interview Ready'
                              ? 'text-[#34D399]'
                              : c.tier === 'Developing'
                                ? 'text-[#A78BFA]'
                                : 'text-[#FB7185]'
                          }`}
                        >
                          {c.tier === 'Interview Ready' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          <span>{c.tier}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
