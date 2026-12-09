import { useCallback, useEffect, useState } from 'react';
import { BookOpen, CheckCircle2 } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AnimatedCounter } from '../../components/ui/Primitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiClient } from '../../lib/api.ts';
import type { CourseMark, SemesterRecord } from '../../types/campus.ts';

interface AcademicsPayload {
  marks: Array<CourseMark & { studentName: string }>;
  semesterTrend: Array<{ semester: string; avgGpa: number; avgMarks: number }>;
  gpaSummary: {
    avgGpa: number;
    honorsCount: number;
    probationRiskCount: number;
  };
  students: Array<{
    id: string;
    rollNumber: string;
    fullName: string;
    departmentId: string;
    semester: number;
    gpa: number;
    semesterHistory: SemesterRecord[];
  }>;
}

const DARK_TOOLTIP = {
  backgroundColor: '#111827',
  borderColor: 'rgba(255,255,255,0.12)',
  borderRadius: '8px',
  color: '#F8FAFC',
  fontSize: '12px',
};

export default function AcademicsPage() {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'faculty';

  const [data, setData] = useState<AcademicsPayload | null>(null);
  const [departmentId, setDepartmentId] = useState('all');
  const [studentId, setStudentId] = useState('');
  const [courseCode, setCourseCode] = useState('CS-405');
  const [courseTitle, setCourseTitle] = useState('Cloud & Systems Engineering');
  const [marks, setMarks] = useState('88');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    const res = await apiClient.get<AcademicsPayload>('/academics', {
      params: { departmentId },
    });
    setData(res.data);
    if (!studentId && res.data.students.length > 0) {
      setStudentId(res.data.students[0].id);
    }
  }, [departmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRecordMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    setMessage('');
    try {
      const res = await apiClient.post<{
        updatedStudent: { fullName: string; gpa: number; healthScore: number };
      }>('/academics/marks', {
        studentId,
        courseCode,
        courseTitle,
        marks: Number(marks),
      });
      setMessage(
        `Marks saved for ${res.data.updatedStudent.fullName}. Blended GPA: ${res.data.updatedStudent.gpa.toFixed(2)} · Health Score: ${res.data.updatedStudent.healthScore}`
      );
      await load();
    } catch {
      setMessage('Unable to record course marks.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Academic Performance</h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Cumulative GPA tracking, course marks ledger, and semester-over-semester progression.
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

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">Institutional Mean GPA</div>
          <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#A78BFA]">
            <AnimatedCounter value={data?.gpaSummary.avgGpa ?? 0} decimals={2} />
          </div>
        </div>
        <div className="bg-[#161F33] border border-[#10B981]/25 rounded-xl p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">Dean's List (&gt;= 3.50 GPA)</div>
          <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#34D399]">
            <AnimatedCounter value={data?.gpaSummary.honorsCount ?? 0} />
          </div>
        </div>
        <div className="bg-[#161F33] border border-[#FB7185]/25 rounded-xl p-5">
          <div className="text-xs font-medium text-[#CBD5E1]">Academic Watch (&lt; 2.75 GPA)</div>
          <div className="mt-1 text-3xl font-bold font-mono tabular-nums text-[#FB7185]">
            <AnimatedCounter value={data?.gpaSummary.probationRiskCount ?? 0} />
          </div>
        </div>
      </div>

      {/* Semester Progress Chart */}
      <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[#F8FAFC]">Semester Progress Trajectory</h2>
            <p className="text-xs text-[#CBD5E1] mt-0.5">
              Mean GPA (Purple) and examination marks % (Blue) across semesters 1–8
            </p>
          </div>
          <BookOpen className="w-4 h-4 text-[#8B5CF6]" />
        </div>
        <div className="h-64 mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data?.semesterTrend || []}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
              <XAxis dataKey="semester" tick={{ fontSize: 12, fill: '#CBD5E1' }} />
              <YAxis yAxisId="left" domain={[2.0, 4.0]} tick={{ fontSize: 12, fill: '#CBD5E1' }} />
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[50, 100]}
                tick={{ fontSize: 12, fill: '#CBD5E1' }}
              />
              <Tooltip contentStyle={DARK_TOOLTIP} itemStyle={{ color: '#F8FAFC' }} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="avgGpa"
                name="Mean GPA"
                stroke="#8B5CF6"
                strokeWidth={2.5}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="avgMarks"
                name="Mean Marks %"
                stroke="#38BDF8"
                strokeWidth={2.5}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Record Marks Form */}
      {canEdit && (
        <form
          onSubmit={handleRecordMarks}
          className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">Record Course Assessment Marks</h2>
            {message && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#34D399]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{message}</span>
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <select
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              className="px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
            >
              {(data?.students || []).map((s) => (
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
              type="text"
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="Course Title"
              className="px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
            />
            <input
              type="number"
              min={0}
              max={100}
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
              placeholder="Marks / 100"
              className="px-3 py-2 text-sm border border-white/15 rounded-lg font-mono bg-[#111827] text-[#F8FAFC]"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors"
            >
              Save Assessment
            </button>
          </div>
        </form>
      )}

      {/* Course Marks Table */}
      <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70">
          <h2 className="text-base font-semibold text-[#F8FAFC]">Verified Course Marks Ledger</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#111827]/50 text-xs font-medium text-[#CBD5E1]">
                <th className="py-2.5 px-4">Student</th>
                <th className="py-2.5 px-4">Course</th>
                <th className="py-2.5 px-4">Sem</th>
                <th className="py-2.5 px-4 text-right">Marks</th>
                <th className="py-2.5 px-4 text-right">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {(data?.marks || []).map((m) => (
                <tr key={m.id} className="hover:bg-white/[0.03]">
                  <td className="py-2.5 px-4 font-medium text-[#F8FAFC]">{m.studentName}</td>
                  <td className="py-2.5 px-4 text-[#CBD5E1]">
                    <span className="font-mono text-xs text-[#A78BFA] mr-2">{m.courseCode}</span>
                    {m.courseTitle}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-[#CBD5E1]">
                    Sem {m.semester}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {m.marks}/{m.maxMarks}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-[#34D399]">
                    {m.grade}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
