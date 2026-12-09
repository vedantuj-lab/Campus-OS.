import { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { RiskStatusLabel, SkeletonRow } from '../../components/ui/Primitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiClient } from '../../lib/api.ts';
import type { PaginatedResponse, Student } from '../../types/campus.ts';

const studentFormSchema = z.object({
  rollNumber: z.string().min(3, 'Roll number is required'),
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Valid email required'),
  departmentId: z.string().min(1),
  semester: z.coerce.number().int().min(1).max(12),
  gpa: z.coerce.number().min(0).max(4.0),
  attendanceRate: z.coerce.number().min(0).max(100),
  participationScore: z.coerce.number().min(0).max(100),
  activitiesCount: z.coerce.number().int().min(0).max(50),
  journeyStage: z.enum([
    'Admission',
    'Registration',
    'Learning',
    'Projects',
    'Achievements',
    'Internships',
    'Graduation',
  ]),
  skillsText: z.string(),
});

type StudentFormValues = z.infer<typeof studentFormSchema>;

export default function StudentsPage() {
  const { user } = useAuth();
  const canEdit = user?.role === 'admin' || user?.role === 'faculty';
  const canDelete = user?.role === 'admin';

  const [students, setStudents] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [search, setSearch] = useState('');
  const [departmentId, setDepartmentId] = useState('all');
  const [riskLevel, setRiskLevel] = useState('all');
  const [sortBy, setSortBy] = useState('healthScore');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const { data } = await apiClient.get<PaginatedResponse<Student>>('/students', {
        params: {
          search: search || undefined,
          departmentId,
          riskLevel,
          sortBy,
          sortOrder,
          page,
          limit: 8,
        },
      });
      setStudents(data.items);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch {
      setErrorMsg('Failed to load student directory.');
    } finally {
      setLoading(false);
    }
  }, [search, departmentId, riskLevel, sortBy, sortOrder, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void fetchStudents();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentFormSchema) as never,
    defaultValues: {
      rollNumber: '',
      fullName: '',
      email: '',
      departmentId: 'dept_cse',
      semester: 5,
      gpa: 3.4,
      attendanceRate: 85,
      participationScore: 80,
      activitiesCount: 2,
      journeyStage: 'Learning',
      skillsText: 'TypeScript, SQL, Python',
    },
  });

  const openCreateModal = () => {
    setEditingStudent(null);
    form.reset({
      rollNumber: '',
      fullName: '',
      email: '',
      departmentId: 'dept_cse',
      semester: 5,
      gpa: 3.4,
      attendanceRate: 85,
      participationScore: 80,
      activitiesCount: 2,
      journeyStage: 'Learning',
      skillsText: 'TypeScript, SQL, Python',
    });
    setModalOpen(true);
  };

  const openEditModal = (stu: Student) => {
    setEditingStudent(stu);
    form.reset({
      rollNumber: stu.rollNumber,
      fullName: stu.fullName,
      email: stu.email,
      departmentId: stu.departmentId,
      semester: stu.semester,
      gpa: stu.gpa,
      attendanceRate: stu.attendanceRate,
      participationScore: stu.participationScore,
      activitiesCount: stu.activitiesCount,
      journeyStage: stu.journeyStage,
      skillsText: stu.skills.join(', '),
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: StudentFormValues) => {
    setErrorMsg('');
    const skills = values.skillsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editingStudent) {
        const { data } = await apiClient.put<Student>(`/students/${editingStudent.id}`, {
          fullName: values.fullName,
          departmentId: values.departmentId,
          semester: values.semester,
          gpa: values.gpa,
          attendanceRate: values.attendanceRate,
          participationScore: values.participationScore,
          activitiesCount: values.activitiesCount,
          journeyStage: values.journeyStage,
          skills,
        });
        if (selectedStudent?.id === data.id) {
          setSelectedStudent(data);
        }
      } else {
        await apiClient.post('/students', {
          rollNumber: values.rollNumber,
          fullName: values.fullName,
          email: values.email,
          departmentId: values.departmentId,
          semester: values.semester,
          gpa: values.gpa,
          attendanceRate: values.attendanceRate,
          participationScore: values.participationScore,
          activitiesCount: values.activitiesCount,
          journeyStage: values.journeyStage,
          skills,
        });
      }
      setModalOpen(false);
      await fetchStudents();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Unable to save student record.';
      setErrorMsg(msg);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await apiClient.delete(`/students/${id}`);
      setConfirmDeleteId(null);
      if (selectedStudent?.id === id) setSelectedStudent(null);
      await fetchStudents();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { error?: string } } })?.response?.data?.error ||
        'Delete failed.';
      setErrorMsg(msg);
    }
  };

  const toggleSort = (field: string) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(field);
      setSortOrder('desc');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">
            Student Management & Success Engine
          </h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Search, filter, sort, and audit composite Student Health Scores across departments.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0A0F1C] text-sm font-semibold hover:bg-[#22D3EE] transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Student</span>
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-[#F43F5E]/15 border border-[#F43F5E]/35 text-xs text-[#FB7185]">
          {errorMsg}
        </div>
      )}

      {/* Search, Filters & Sorting Toolbar */}
      <div className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#38BDF8] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search by name, roll number, email, or skill..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#38BDF8]/25 focus:border-[#38BDF8]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-xs font-medium bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg"
          >
            <option value="all">All Departments</option>
            <option value="dept_cse">CSE</option>
            <option value="dept_ece">ECE</option>
            <option value="dept_mech">MECH</option>
            <option value="dept_bio">BIO</option>
            <option value="dept_fin">FIN</option>
          </select>

          <div className="flex items-center gap-1 p-1 bg-[#111827] border border-white/[0.08] rounded-lg">
            {(['all', 'optimal', 'watch', 'critical'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRiskLevel(r);
                  setPage(1);
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                  riskLevel === r
                    ? 'bg-[#38BDF8] text-[#0A0F1C] font-semibold'
                    : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
                }`}
              >
                {r === 'all' ? 'All Tiers' : r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] bg-[#111827]/70 text-xs font-medium text-[#CBD5E1]">
                <th className="py-3 px-4">
                  <button
                    type="button"
                    onClick={() => toggleSort('fullName')}
                    className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                  >
                    <span>Student</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Dept · Sem</th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('gpa')}
                    className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                  >
                    <span>GPA</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('attendanceRate')}
                    className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                  >
                    <span>Attendance</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('healthScore')}
                    className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                  >
                    <span>Health Score</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('placementReadiness')}
                    className="inline-flex items-center gap-1 hover:text-[#F8FAFC]"
                  >
                    <span>Placement</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3 px-4">Standing</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-sm">
              {loading ? (
                <>
                  <SkeletonRow cols={8} />
                  <SkeletonRow cols={8} />
                  <SkeletonRow cols={8} />
                  <SkeletonRow cols={8} />
                </>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#CBD5E1]">
                    No students match the current search and filter criteria.
                  </td>
                </tr>
              ) : (
                students.map((stu) => (
                  <tr
                    key={stu.id}
                    onClick={() => setSelectedStudent(stu)}
                    className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4">
                      <div className="font-medium text-[#F8FAFC]">{stu.fullName}</div>
                      <div className="text-xs font-mono text-slate-400">
                        {stu.rollNumber} · {stu.journeyStage}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#CBD5E1] font-mono">
                      {stu.departmentId.replace('dept_', '').toUpperCase()} · Sem {stu.semester}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#F8FAFC]">
                      {stu.gpa.toFixed(2)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#34D399]">
                      {stu.attendanceRate}%
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#A78BFA]">
                      {stu.healthScore}/100
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#38BDF8] font-medium">
                      {stu.placementReadiness}%
                    </td>
                    <td className="py-3 px-4">
                      <RiskStatusLabel risk={stu.riskLevel} />
                    </td>
                    <td
                      className="py-3 px-4 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(stu)}
                            className="p-1.5 rounded-md text-[#CBD5E1] hover:text-[#38BDF8] hover:bg-white/[0.06] transition-colors"
                            aria-label={`Edit ${stu.fullName}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <>
                            {confirmDeleteId === stu.id ? (
                              <button
                                type="button"
                                onClick={() => handleDelete(stu.id)}
                                className="px-2 py-1 rounded text-xs font-medium bg-[#F43F5E] text-white hover:bg-rose-600"
                              >
                                Confirm
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(stu.id)}
                                className="p-1.5 rounded-md text-[#CBD5E1] hover:text-[#FB7185] hover:bg-[#F43F5E]/10 transition-colors"
                                aria-label={`Delete ${stu.fullName}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-white/[0.08] bg-[#111827]/70 flex items-center justify-between text-xs text-[#CBD5E1]">
          <span className="font-mono tabular-nums">
            Showing {students.length} of {total} students · Page {page} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-md border border-white/15 bg-[#161F33] disabled:opacity-40 hover:bg-white/10"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="p-1.5 rounded-md border border-white/15 bg-[#161F33] disabled:opacity-40 hover:bg-white/10"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Selected Student Success Engine Breakdown Drawer */}
      {selectedStudent && (
        <div className="bg-[#161F33] border border-[#8B5CF6]/30 rounded-xl p-6">
          <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div>
              <div className="text-xs font-mono text-[#CBD5E1]">
                {selectedStudent.rollNumber} · {selectedStudent.email}
              </div>
              <h2 className="mt-1 text-xl font-bold text-[#F8FAFC]">
                {selectedStudent.fullName}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedStudent(null)}
              className="p-1.5 rounded-lg text-[#CBD5E1] hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-5 grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="p-3.5 rounded-lg bg-[#111827] border border-[#8B5CF6]/30">
              <div className="text-xs text-[#CBD5E1]">Health Score</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#A78BFA]">
                {selectedStudent.healthScore}/100
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#111827] border border-[#10B981]/30">
              <div className="text-xs text-[#CBD5E1]">Attendance (30%)</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#34D399]">
                {selectedStudent.attendanceRate}%
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#111827] border border-[#38BDF8]/30">
              <div className="text-xs text-[#CBD5E1]">Academic GPA (30%)</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#38BDF8]">
                {selectedStudent.gpa.toFixed(2)}
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#111827] border border-[#22D3EE]/30">
              <div className="text-xs text-[#CBD5E1]">Participation (15%)</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#22D3EE]">
                {selectedStudent.participationScore}%
              </div>
            </div>
            <div className="p-3.5 rounded-lg bg-[#111827] border border-[#FACC15]/30">
              <div className="text-xs text-[#CBD5E1]">Placement Readiness</div>
              <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#FACC15]">
                {selectedStudent.placementReadiness}%
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs text-[#CBD5E1]">
            <div>
              Verified Skills:{' '}
              <span className="text-[#F8FAFC] font-medium">
                {selectedStudent.skills.join(' · ') || 'None logged'}
              </span>
            </div>
            <div className="font-mono tabular-nums">
              {selectedStudent.projectsCount} Projects · {selectedStudent.achievementsCount}{' '}
              Achievements · {selectedStudent.activitiesCount} Activities
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Student Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#161F33] border border-white/15 rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto text-[#F8FAFC]">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <h2 className="text-lg font-bold text-[#F8FAFC]">
                {editingStudent ? 'Edit Student Record' : 'Enroll New Student'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-[#CBD5E1] hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={form.handleSubmit(onSubmit)} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Roll Number
                  </label>
                  <input
                    {...form.register('rollNumber')}
                    disabled={Boolean(editingStudent)}
                    placeholder="CSE-2026-042"
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Full Name
                  </label>
                  <input
                    {...form.register('fullName')}
                    placeholder="Aria Verma"
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Email</label>
                  <input
                    type="email"
                    {...form.register('email')}
                    disabled={Boolean(editingStudent)}
                    placeholder="aria.v@campusos.edu"
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg disabled:opacity-50"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Department
                  </label>
                  <select
                    {...form.register('departmentId')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg"
                  >
                    <option value="dept_cse">Computer Science (CSE)</option>
                    <option value="dept_ece">Electrical (ECE)</option>
                    <option value="dept_mech">Mechanical (MECH)</option>
                    <option value="dept_bio">Biomedical (BIO)</option>
                    <option value="dept_fin">Quant Finance (FIN)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">Semester</label>
                  <input
                    type="number"
                    {...form.register('semester')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">GPA (0-4)</label>
                  <input
                    type="number"
                    step="0.01"
                    {...form.register('gpa')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Attendance %
                  </label>
                  <input
                    type="number"
                    {...form.register('attendanceRate')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Participation %
                  </label>
                  <input
                    type="number"
                    {...form.register('participationScore')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Activities
                  </label>
                  <input
                    type="number"
                    {...form.register('activitiesCount')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                    Journey Stage
                  </label>
                  <select
                    {...form.register('journeyStage')}
                    className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg"
                  >
                    <option value="Admission">Admission</option>
                    <option value="Registration">Registration</option>
                    <option value="Learning">Learning</option>
                    <option value="Projects">Projects</option>
                    <option value="Achievements">Achievements</option>
                    <option value="Internships">Internships</option>
                    <option value="Graduation">Graduation</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#CBD5E1] mb-1">
                  Skills (comma separated)
                </label>
                <input
                  {...form.register('skillsText')}
                  className="w-full px-3 py-2 text-sm bg-[#111827] text-[#F8FAFC] border border-white/15 rounded-lg"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-white/15 text-sm font-medium text-[#CBD5E1] hover:bg-white/[0.06]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#38BDF8] text-[#0A0F1C] text-sm font-semibold hover:bg-[#22D3EE]"
                >
                  {editingStudent ? 'Save Changes' : 'Create Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
