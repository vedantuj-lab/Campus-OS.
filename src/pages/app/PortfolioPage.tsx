import { useCallback, useEffect, useState } from 'react';
import { Award, FolderGit2, Plus, X } from 'lucide-react';
import { apiClient } from '../../lib/api.ts';
import type {
  Achievement,
  AchievementCategory,
  PaginatedResponse,
  Project,
  ProjectStatus,
  Student,
} from '../../types/campus.ts';

export default function PortfolioPage() {
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [tab, setTab] = useState<'achievements' | 'projects'>('achievements');

  const [achModal, setAchModal] = useState(false);
  const [projModal, setProjModal] = useState(false);

  const [achStudentId, setAchStudentId] = useState('');
  const [achTitle, setAchTitle] = useState('');
  const [achCategory, setAchCategory] = useState<AchievementCategory>('Hackathon');
  const [achIssuer, setAchIssuer] = useState('');
  const [achDate, setAchDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [achPoints, setAchPoints] = useState('150');

  const [projStudentId, setProjStudentId] = useState('');
  const [projTitle, setProjTitle] = useState('');
  const [projSummary, setProjSummary] = useState('');
  const [projStack, setProjStack] = useState('TypeScript, React, PostgreSQL');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('In Progress');

  const load = useCallback(async () => {
    const [achRes, projRes, stuRes] = await Promise.all([
      apiClient.get<{ items: Achievement[] }>('/achievements', {
        params: { category: categoryFilter },
      }),
      apiClient.get<{ items: Project[] }>('/projects'),
      apiClient.get<PaginatedResponse<Student>>('/students', { params: { limit: 50 } }),
    ]);
    setAchievements(achRes.data.items);
    setProjects(projRes.data.items);
    setStudents(stuRes.data.items);
    if (stuRes.data.items.length > 0) {
      if (!achStudentId) setAchStudentId(stuRes.data.items[0].id);
      if (!projStudentId) setProjStudentId(stuRes.data.items[0].id);
    }
  }, [categoryFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleAddAchievement = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/achievements', {
      studentId: achStudentId,
      title: achTitle,
      category: achCategory,
      issuer: achIssuer,
      awardedDate: achDate,
      points: Number(achPoints),
    });
    setAchTitle('');
    setAchIssuer('');
    setAchModal(false);
    await load();
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiClient.post('/projects', {
      studentId: projStudentId,
      title: projTitle,
      summary: projSummary,
      techStack: projStack
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
      status: projStatus,
    });
    setProjTitle('');
    setProjSummary('');
    setProjModal(false);
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Achievement Portfolio</h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Verified projects, hackathons, competitions, certifications, and research outputs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setAchModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#FACC15] text-[#0A0F1C] text-xs font-semibold hover:bg-[#F59E0B] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Achievement</span>
          </button>
          <button
            type="button"
            onClick={() => setProjModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#38BDF8] text-[#0A0F1C] text-xs font-semibold hover:bg-[#22D3EE] transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Submit Project</span>
          </button>
        </div>
      </div>

      {/* Mode Switch + Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#111827] border border-white/[0.08] rounded-lg">
          <button
            type="button"
            onClick={() => setTab('achievements')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'achievements'
                ? 'bg-[#FACC15] text-[#0A0F1C] font-semibold'
                : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
            }`}
          >
            Achievements & Certifications ({achievements.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('projects')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              tab === 'projects'
                ? 'bg-[#38BDF8] text-[#0A0F1C] font-semibold'
                : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
            }`}
          >
            Engineering & Research Projects ({projects.length})
          </button>
        </div>

        {tab === 'achievements' && (
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium border border-white/15 rounded-lg bg-[#161F33] text-[#F8FAFC]"
          >
            <option value="all">All Categories</option>
            <option value="Hackathon">Hackathons</option>
            <option value="Competition">Competitions</option>
            <option value="Certification">Certifications</option>
            <option value="Research">Research</option>
            <option value="Leadership">Leadership</option>
          </select>
        )}
      </div>

      {tab === 'achievements' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className="bg-[#161F33] border border-[#FACC15]/25 rounded-xl p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FACC15]/50 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
                  <span className="font-semibold text-[#FACC15]">{ach.category}</span>
                  <span className="font-mono tabular-nums">{ach.awardedDate}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold text-[#F8FAFC] leading-snug">
                  {ach.title}
                </h3>
                <p className="mt-1 text-xs text-[#CBD5E1]">
                  {ach.studentName} · {ach.issuer}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs">
                <span className="text-[#CBD5E1]">Portfolio Credit</span>
                <span className="font-mono tabular-nums font-semibold text-[#FACC15] inline-flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-[#FACC15]" />+{ach.points} pts
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((proj) => (
            <div
              key={proj.id}
              className="bg-[#161F33] border border-[#38BDF8]/25 rounded-xl p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#38BDF8]/50 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
                  <span className="font-semibold text-[#38BDF8] inline-flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5" />
                    {proj.status}
                  </span>
                  <span className="font-mono">{proj.studentName}</span>
                </div>
                <h3 className="mt-2 text-base font-semibold text-[#F8FAFC]">{proj.title}</h3>
                <p className="mt-1.5 text-sm text-[#CBD5E1] leading-relaxed">{proj.summary}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-white/[0.08] text-xs text-[#22D3EE] font-mono">
                {proj.techStack.join(' · ')}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Log Achievement Modal */}
      {achModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#161F33] border border-[#FACC15]/30 rounded-xl max-w-md w-full p-6 text-[#F8FAFC]">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2 className="text-base font-bold text-[#F8FAFC]">Log Student Achievement</h2>
              <button
                type="button"
                onClick={() => setAchModal(false)}
                className="p-1 text-[#CBD5E1] hover:bg-white/10 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddAchievement} className="mt-4 space-y-3.5">
              <select
                value={achStudentId}
                onChange={(e) => setAchStudentId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.rollNumber})
                  </option>
                ))}
              </select>
              <input
                required
                value={achTitle}
                onChange={(e) => setAchTitle(e.target.value)}
                placeholder="Achievement title (e.g. Regional AI Hackathon Winner)"
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={achCategory}
                  onChange={(e) => setAchCategory(e.target.value as AchievementCategory)}
                  className="px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
                >
                  <option value="Hackathon">Hackathon</option>
                  <option value="Competition">Competition</option>
                  <option value="Certification">Certification</option>
                  <option value="Research">Research</option>
                  <option value="Leadership">Leadership</option>
                </select>
                <input
                  type="number"
                  required
                  value={achPoints}
                  onChange={(e) => setAchPoints(e.target.value)}
                  placeholder="Points"
                  className="px-3 py-2 text-sm border border-white/15 rounded-lg font-mono bg-[#111827] text-[#F8FAFC]"
                />
              </div>
              <input
                required
                value={achIssuer}
                onChange={(e) => setAchIssuer(e.target.value)}
                placeholder="Issuer (e.g. IEEE, AWS, ACM)"
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              />
              <input
                type="date"
                required
                value={achDate}
                onChange={(e) => setAchDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg font-mono bg-[#111827] text-[#F8FAFC]"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#FACC15] text-[#0A0F1C] text-sm font-semibold hover:bg-[#F59E0B]"
              >
                Save Achievement
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Submit Project Modal */}
      {projModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-[#161F33] border border-[#38BDF8]/30 rounded-xl max-w-md w-full p-6 text-[#F8FAFC]">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <h2 className="text-base font-bold text-[#F8FAFC]">Submit Student Project</h2>
              <button
                type="button"
                onClick={() => setProjModal(false)}
                className="p-1 text-[#CBD5E1] hover:bg-white/10 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddProject} className="mt-4 space-y-3.5">
              <select
                value={projStudentId}
                onChange={(e) => setProjStudentId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.rollNumber})
                  </option>
                ))}
              </select>
              <input
                required
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="Project title"
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              />
              <textarea
                required
                rows={3}
                value={projSummary}
                onChange={(e) => setProjSummary(e.target.value)}
                placeholder="Technical summary and measurable outcome"
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              />
              <input
                required
                value={projStack}
                onChange={(e) => setProjStack(e.target.value)}
                placeholder="Tech stack (comma separated)"
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              />
              <select
                value={projStatus}
                onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC]"
              >
                <option value="In Progress">In Progress</option>
                <option value="Under Review">Under Review</option>
                <option value="Published">Published</option>
              </select>
              <button
                type="submit"
                className="w-full py-2.5 rounded-lg bg-[#38BDF8] text-[#0A0F1C] text-sm font-semibold hover:bg-[#22D3EE]"
              >
                Save Project
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
