import { useEffect, useState } from 'react';
import { Building2, Users } from 'lucide-react';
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
import { SkeletonCard } from '../../components/ui/Primitives.tsx';
import { apiClient } from '../../lib/api.ts';
import type { DepartmentAnalytics, FacultyMember } from '../../types/campus.ts';

// Academic Violet, Deep Lavender, Campus Blue, Emerald, Gold
const DEPT_COLORS = ['#8B5CF6', '#A78BFA', '#38BDF8', '#10B981', '#FACC15'];

const DARK_TOOLTIP = {
  backgroundColor: '#111827',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<DepartmentAnalytics[]>([]);
  const [faculty, setFaculty] = useState<FacultyMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    Promise.all([
      apiClient.get<{ items: DepartmentAnalytics[] }>('/departments'),
      apiClient.get<{ items: FacultyMember[] }>('/faculty'),
    ])
      .then(([dRes, fRes]) => {
        if (!active) return;
        setDepartments(dRes.data.items);
        setFaculty(fRes.data.items);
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <SkeletonCard />
          <SkeletonCard />
        </div>
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Department Intelligence</h1>
        <p className="text-sm text-[#CBD5E1] mt-1">
          Cross-department comparison of attendance rates, achievement outputs, GPA, and cohort distribution.
        </p>
      </div>

      {/* Analytics Charts (Purple = Academic Intelligence, Green = Attendance) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Attendance & Health Score Analytics by Department
          </h2>
          <p className="text-xs text-[#CBD5E1] mt-0.5">
            Mean attendance percentage (Emerald) vs student health score (Academic Violet)
          </p>
          <div className="h-64 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={departments}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148,163,184,0.12)"
                  vertical={false}
                />
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <YAxis tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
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
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#161F33] border border-[#A78BFA]/25 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Student Distribution</h2>
          <p className="text-xs text-[#CBD5E1] mt-0.5">Active cohort share across schools</p>
          <div className="h-56 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={departments}
                  dataKey="studentCount"
                  nameKey="code"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                  stroke="#161F33"
                >
                  {departments.map((d, idx) => (
                    <Cell key={d.id} fill={DEPT_COLORS[idx % DEPT_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-4 text-xs text-[#CBD5E1]">
            {departments.map((d, idx) => (
              <span key={d.id} className="font-mono tabular-nums inline-flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: DEPT_COLORS[idx % DEPT_COLORS.length] }}
                />
                {d.code}: <strong className="text-[#F8FAFC]">{d.studentCount}</strong>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Department Comparison Table */}
      <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-[#A78BFA]" />
          <h2 className="text-base font-semibold text-[#F8FAFC]">Department Benchmark Matrix</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#111827]/50 text-xs font-medium text-[#CBD5E1]">
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Chair</th>
                <th className="py-3 px-4 text-right">Students</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4 text-right">Mean GPA</th>
                <th className="py-3 px-4 text-right">Achievements</th>
                <th className="py-3 px-4 text-right">Health Score</th>
                <th className="py-3 px-4 text-right">Placement</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {departments.map((dept) => (
                <tr key={dept.id} className="hover:bg-white/[0.03] transition-colors">
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#F8FAFC]">{dept.name}</div>
                    <div className="text-xs font-mono text-[#A78BFA]">{dept.code}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-[#CBD5E1]">{dept.headName}</td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {dept.studentCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#34D399] font-medium">
                    {dept.avgAttendance}%
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {dept.avgGpa.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#FACC15] font-medium">
                    {dept.achievementsCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#A78BFA]">
                    {dept.avgHealthScore}/100
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#38BDF8] font-semibold">
                    {dept.avgPlacementReadiness}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Faculty Roster */}
      <div className="bg-[#161F33] border border-[#A78BFA]/25 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center gap-2">
          <Users className="w-4 h-4 text-[#8B5CF6]" />
          <h2 className="text-base font-semibold text-[#F8FAFC]">Academic Faculty Directory</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-white/[0.08]">
          {faculty.map((fac) => (
            <div key={fac.id} className="p-5 hover:bg-white/[0.03] transition-colors">
              <div className="text-xs font-mono text-[#A78BFA]">
                {fac.departmentId.replace('dept_', '').toUpperCase()} · {fac.designation}
              </div>
              <div className="mt-1 font-semibold text-[#F8FAFC]">{fac.name}</div>
              <div className="mt-1 text-xs text-[#CBD5E1]">{fac.specialization}</div>
              <div className="mt-3 text-xs font-mono tabular-nums text-slate-400">
                {fac.menteesCount} assigned advisees
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
