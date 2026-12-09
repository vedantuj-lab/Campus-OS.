import { useCallback, useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Mail, ShieldAlert, Sparkles } from 'lucide-react';
import { RiskStatusLabel, SkeletonCard } from '../../components/ui/Primitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiClient } from '../../lib/api.ts';
import type { Intervention, InterventionAction, Student } from '../../types/campus.ts';

interface InterventionsPayload {
  interventions: Intervention[];
  needsAttention: Array<Student & { recommendedAction: InterventionAction }>;
}

export default function InterventionsPage() {
  const { user } = useAuth();
  const canAct = user?.role === 'admin' || user?.role === 'faculty';

  const [data, setData] = useState<InterventionsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<InterventionsPayload>('/interventions');
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTriggerAction = async (
    student: Student,
    actionType: InterventionAction
  ) => {
    setFeedback('');
    try {
      await apiClient.post('/interventions', {
        studentId: student.id,
        actionType,
        notes: `${actionType} initiated for ${student.fullName} (Health Score ${student.healthScore}, Attendance ${student.attendanceRate}%).`,
      });
      setFeedback(`${actionType} scheduled for ${student.fullName}.`);
      await load();
    } catch {
      setFeedback('Unable to create intervention. Faculty or Admin role required.');
    }
  };

  const handleUpdateStatus = async (id: string, status: 'open' | 'scheduled' | 'resolved') => {
    setFeedback('');
    await apiClient.patch(`/interventions/${id}`, { status });
    setFeedback(`Intervention marked as ${status}.`);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#F8FAFC]">Intervention Center</h1>
        <p className="text-sm text-[#CBD5E1] mt-1">
          Students flagged by the Student Success Engine with actionable advisor workflows.
        </p>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-[#10B981]/15 border border-[#34D399]/30 text-xs text-[#34D399] inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusPrefix(feedback)}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-6">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* Students Needing Attention (Pink = Alerts & Attention Items) */}
          <div className="bg-[#161F33] border border-[#FB7185]/30 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-[#FB7185]" />
                <h2 className="text-base font-semibold text-[#F8FAFC]">
                  Students Requiring Advisor Attention
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums font-semibold text-[#FB7185]">
                {data?.needsAttention.length ?? 0} flagged
              </span>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {(data?.needsAttention || []).map((stu) => (
                <div
                  key={stu.id}
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F43F5E]/[0.05] transition-colors"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="font-semibold text-[#F8FAFC]">{stu.fullName}</span>
                      <span className="text-xs font-mono text-slate-400">
                        {stu.rollNumber} · {stu.departmentId.replace('dept_', '').toUpperCase()}
                      </span>
                      <RiskStatusLabel risk={stu.riskLevel} />
                    </div>
                    <div className="text-xs text-[#CBD5E1] font-mono tabular-nums">
                      Health Score: <strong className="text-[#FB7185]">{stu.healthScore}/100</strong> ·
                      Attendance: <strong className="text-[#F8FAFC]">{stu.attendanceRate}%</strong> ·
                      GPA: <strong className="text-[#F8FAFC]">{stu.gpa.toFixed(2)}</strong> · Recommended:{' '}
                      <span className="text-[#A78BFA] font-sans font-semibold">
                        {stu.recommendedAction}
                      </span>
                    </div>
                  </div>

                  {canAct && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTriggerAction(stu, 'Schedule Meeting')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#8B5CF6] text-white text-xs font-semibold hover:bg-[#7C3AED] transition-colors"
                      >
                        <Calendar className="w-3.5 h-3.5" />
                        <span>Schedule Meeting</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerAction(stu, 'Recommend Workshop')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#A78BFA]/30 bg-[#111827] text-xs font-medium text-[#A78BFA] hover:bg-[#8B5CF6]/15 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-[#A78BFA]" />
                        <span>Recommend Workshop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTriggerAction(stu, 'Contact Student')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#FB7185]/35 bg-[#111827] text-xs font-medium text-[#FB7185] hover:bg-[#F43F5E]/15 transition-colors"
                      >
                        <Mail className="w-3.5 h-3.5 text-[#FB7185]" />
                        <span>Contact Student</span>
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Active Intervention Queue */}
          <div className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70">
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Active Intervention Workflows
              </h2>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {(data?.interventions || []).map((item) => (
                <div
                  key={item.id}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
                      <span className="font-semibold text-[#A78BFA]">{item.actionType}</span>
                      <span>·</span>
                      <span>Assigned by {item.assignedBy}</span>
                      <span>·</span>
                      <span className="capitalize font-medium text-[#F8FAFC]">
                        Status: {item.status}
                      </span>
                    </div>
                    <div className="mt-1 font-medium text-sm text-[#F8FAFC]">
                      {item.studentName}
                    </div>
                    <p className="mt-0.5 text-xs text-[#CBD5E1]">{item.notes}</p>
                  </div>

                  {canAct && item.status !== 'resolved' && (
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'open' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(item.id, 'scheduled')}
                          className="px-3 py-1.5 rounded-lg border border-[#8B5CF6]/35 bg-[#111827] text-xs font-medium text-[#A78BFA] hover:bg-[#8B5CF6]/15 transition-colors"
                        >
                          Mark Scheduled
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUpdateStatus(item.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg bg-[#10B981] text-[#0A0F1C] text-xs font-semibold hover:bg-[#34D399] transition-colors"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function statusPrefix(msg: string) {
  return msg;
}
