import { useCallback, useEffect, useState } from 'react';
import { CalendarCheck, CheckCircle2 } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiClient } from '../../lib/api.ts';
import type { AttendanceRecord, AttendanceStatus, PaginatedResponse, Student } from '../../types/campus.ts';

interface AttendancePayload {
  records: AttendanceRecord[];
  dailySeries: Array<{
    date: string;
    label: string;
    rate: number;
    present: number;
    absent: number;
    excused: number;
  }>;
  monthlyTrend: Array<{ month: string; rate: number; target: number }>;
  departmentAttendance: Array<{
    departmentId: string;
    code: string;
    name: string;
    avgAttendance: number;
    targetAttendance: number;
  }>;
  heatmap: Array<{ date: string; label: string; rate: number }>;
}

const DARK_TOOLTIP = {
  backgroundColor: '#111827',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export default function AttendancePage() {
  const { user } = useAuth();
  const canMark = user?.role === 'admin' || user?.role === 'faculty';

  const [data, setData] = useState<AttendancePayload | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [departmentId, setDepartmentId] = useState('all');
  const [studentId, setStudentId] = useState('');
  const [courseCode, setCourseCode] = useState('CS-401');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<AttendanceStatus>('present');
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    const [attRes, stuRes] = await Promise.all([
      apiClient.get<AttendancePayload>('/attendance', { params: { departmentId } }),
      apiClient.get<PaginatedResponse<Student>>('/students', { params: { limit: 50 } }),
    ]);
    setData(attRes.data);
    setStudents(stuRes.data.items);
    if (!studentId && stuRes.data.items.length > 0) {
      setStudentId(stuRes.data.items[0].id);
    }
  }, [departmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleMarkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    setFeedback('');
    try {
      const res = await apiClient.post<{ updatedAttendanceRate: number; healthScore: number }>(
        '/attendance',
        { studentId, courseCode, date, status }
      );
      setFeedback(
        `Attendance recorded. Student cumulative rate is now ${res.data.updatedAttendanceRate}% (Health Score ${res.data.healthScore}).`
      );
      await load();
    } catch {
      setFeedback('Unable to record attendance.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Attendance Hub</h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Daily session capture, monthly attendance velocity, heatmaps, and department comparisons.
          </p>
        </div>

        <select
          value={departmentId}
          onChange={(e) => setDepartmentId(e.target.value)}
          className="px-3 py-2 text-xs font-medium border border-white/15 rounded-lg bg-[#161F33] text-[#F8FAFC]"
        >
          <option value="all">All Departments</option>
          <option value="dept_cse">CSE</option>
          <option value="dept_ece">ECE</option>
          <option value="dept_mech">MECH</option>
          <option value="dept_bio">BIO</option>
          <option value="dept_fin">FIN</option>
        </select>
      </div>

      {/* Daily Attendance Capture Form (Green = Attendance & Success) */}
      {canMark && (
        <form
          onSubmit={handleMarkAttendance}
          className="bg-[#161F33] border border-[#10B981]/25 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-[#10B981]" />
              <h2 className="text-sm font-semibold text-[#F8FAFC]">Mark Daily Attendance</h2>
            </div>
            {feedback && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{feedback}</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
            >
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.rollNumber})
                </option>
              ))}
            </select>

            <input
              type="text"
              value={courseCode}
              onChange={(e) => setCourseCode(e.target.value)}
              placeholder="Course Code"
              className="px-3 py-2 text-sm border border-white/15 rounded-lg font-mono bg-[#111827] text-[#F8FAFC]"
            />

            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="px-3 py-2 text-sm border border-white/15 rounded-lg font-mono bg-[#111827] text-[#F8FAFC]"
            />

            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
              className="px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="excused">Excused</option>
            </select>

            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#10B981] text-[#0A0F1C] text-sm font-semibold hover:bg-[#34D399] transition-colors"
            >
              Record Entry
            </button>
          </div>
        </form>
      )}

      {/* Attendance Heatmap (14-Day Intensity Matrix) */}
      <div className="bg-[#161F33] border border-[#10B981]/25 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">14-Day Attendance Heatmap</h2>
            <p className="text-xs text-[#CBD5E1] mt-0.5">
              Daily campus-wide attendance intensity across recorded sessions
            </p>
          </div>
          <div className="text-xs text-[#CBD5E1] font-mono">Floor: 75% · Target: 85%</div>
        </div>

        <div className="mt-4 grid grid-cols-2 sm:grid-cols-7 lg:grid-cols-14 gap-2">
          {(data?.heatmap || []).map((cell) => {
            const bg =
              cell.rate >= 85
                ? 'bg-[#10B981]/25 text-[#34D399] border-[#10B981]/40'
                : cell.rate >= 75
                  ? 'bg-[#10B981]/10 text-[#F8FAFC] border-white/15'
                  : cell.rate >= 65
                    ? 'bg-[#F59E0B]/15 text-[#FACC15] border-[#F59E0B]/35'
                    : 'bg-[#F43F5E]/20 text-[#FB7185] border-[#F43F5E]/40';
            return (
              <div
                key={cell.date}
                className={`p-2.5 rounded-lg border text-center transition-transform duration-150 hover:-translate-y-0.5 ${bg}`}
              >
                <div className="text-[11px] font-mono opacity-85">{cell.label}</div>
                <div className="mt-1 text-sm font-bold font-mono tabular-nums">{cell.rate}%</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Monthly Trend + Department Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#161F33] border border-[#10B981]/25 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Monthly Attendance Trend</h2>
          <p className="text-xs text-[#CBD5E1] mt-0.5">Six-month institutional attendance rate</p>
          <div className="h-60 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthlyTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <YAxis domain={[60, 100]} tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
                <Area
                  type="monotone"
                  dataKey="rate"
                  name="Attendance %"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.18}
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-6">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Department Attendance Comparison</h2>
          <p className="text-xs text-[#CBD5E1] mt-0.5">Actual attendance (Green) vs target (Purple)</p>
          <div className="h-60 mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.departmentAttendance || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <YAxis domain={[50, 100]} tick={{ fontSize: 12, fill: '#CBD5E1' }} />
                <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
                <Bar dataKey="avgAttendance" name="Actual %" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="targetAttendance" name="Target %" fill="#A78BFA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Attendance Ledger */}
      <div className="bg-[#161F33] border border-[#10B981]/25 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Recent Daily Attendance Log</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#111827]/50 text-xs font-medium text-[#CBD5E1]">
                <th className="py-2.5 px-4">Date</th>
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Course</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Recorded By</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {(data?.records || []).slice(0, 12).map((rec) => (
                <tr key={rec.id} className="hover:bg-white/[0.03]">
                  <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-[#CBD5E1]">
                    {rec.date}
                  </td>
                  <td className="py-2.5 px-4 font-medium text-[#F8FAFC]">
                    {rec.studentName || rec.studentId}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#CBD5E1]">
                    {rec.courseCode}
                  </td>
                  <td className="py-2.5 px-4 text-xs font-semibold capitalize">
                    <span
                      className={
                        rec.status === 'present'
                          ? 'text-[#34D399]'
                          : rec.status === 'excused'
                            ? 'text-[#FACC15]'
                            : 'text-[#FB7185]'
                      }
                    >
                      {rec.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-xs text-[#CBD5E1]">{rec.markedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
