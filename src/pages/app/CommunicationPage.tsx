import { useCallback, useEffect, useState } from 'react';
import { Bell, Calendar, CheckCircle2, Plus } from 'lucide-react';
import { AnimatedProgressBar, SkeletonCard } from '../../components/ui/Primitives.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { apiClient } from '../../lib/api.ts';
import type { CampusEvent, NotificationChannel, NotificationItem } from '../../types/campus.ts';

export default function CommunicationPage() {
  const { user } = useAuth();
  const canPublish = user?.role === 'admin' || user?.role === 'faculty';

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [channelFilter, setChannelFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<NotificationChannel>('Announcement');
  const [statusMsg, setStatusMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [notRes, evtRes] = await Promise.all([
        apiClient.get<{ items: NotificationItem[] }>('/notifications', {
          params: { channel: channelFilter },
        }),
        apiClient.get<{ items: CampusEvent[] }>('/events'),
      ]);
      setNotifications(notRes.data.items);
      setEvents(evtRes.data.items);
    } finally {
      setLoading(false);
    }
  }, [channelFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg('');
    await apiClient.post('/notifications', { title, message, channel });
    setTitle('');
    setMessage('');
    setStatusMsg('Broadcast published across CampusOS.');
    await load();
  };

  const handleRegisterEvent = async (id: string) => {
    setStatusMsg('');
    try {
      await apiClient.post(`/events/${id}/register`);
      setStatusMsg('Workshop registration confirmed.');
      await load();
    } catch {
      setStatusMsg('Event registration closed or at capacity.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#F8FAFC]">Communication Center</h1>
          <p className="text-sm text-[#CBD5E1] mt-1">
            Institutional announcements, department messages, workshop notifications, and event registration.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#111827] border border-white/10 rounded-lg">
          {(['all', 'Announcement', 'Department', 'Workshop', 'Alert'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setChannelFilter(c)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                channelFilter === c
                  ? 'bg-[#8B5CF6] text-white'
                  : 'text-[#CBD5E1] hover:text-[#F8FAFC]'
              }`}
            >
              {c === 'all' ? 'All Channels' : c}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-lg bg-[#10B981]/15 border border-[#34D399]/30 text-xs text-[#34D399] inline-flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {canPublish && (
        <form
          onSubmit={handlePublish}
          className="bg-[#161F33] border border-[#8B5CF6]/25 rounded-xl p-5 space-y-3.5"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F8FAFC]">
            <Plus className="w-4 h-4 text-[#8B5CF6]" />
            <span>Publish Broadcast Message</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Announcement subject"
              className="md:col-span-2 px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
            />
            <select
              value={channel}
              onChange={(e) => setChannel(e.target.value as NotificationChannel)}
              className="px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC] focus:outline-none focus:border-[#38BDF8]"
            >
              <option value="Announcement">Announcement</option>
              <option value="Department">Department Message</option>
              <option value="Workshop">Workshop Notification</option>
              <option value="Alert">Alert</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-semibold hover:bg-[#7C3AED] transition-colors"
            >
              Publish
            </button>
          </div>
          <textarea
            required
            rows={2}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write announcement details, deadlines, or workshop instructions..."
            className="w-full px-3 py-2 text-sm border border-white/15 rounded-lg bg-[#111827] text-[#F8FAFC] placeholder:text-slate-400 focus:outline-none focus:border-[#38BDF8]"
          />
        </form>
      )}

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <SkeletonCard />
          </div>
          <div className="lg:col-span-5">
            <SkeletonCard />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Announcements & Messages (Blue = Student Operations) */}
          <div className="lg:col-span-7 bg-[#161F33] border border-[#38BDF8]/25 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#38BDF8]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">
                Announcements & Department Messages
              </h2>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {notifications.length === 0 ? (
                <div className="p-6 text-sm text-[#CBD5E1]">
                  No messages found for this channel.
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="p-5 hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
                      <span
                        className={`font-semibold ${
                          n.channel === 'Alert'
                            ? 'text-[#FB7185]'
                            : n.channel === 'Workshop'
                              ? 'text-[#34D399]'
                              : n.channel === 'Department'
                                ? 'text-[#A78BFA]'
                                : 'text-[#38BDF8]'
                        }`}
                      >
                        {n.channel} · {n.authorName}
                      </span>
                      <span className="font-mono tabular-nums text-slate-400">
                        {new Date(n.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#F8FAFC]">{n.title}</h3>
                    <p className="mt-1 text-sm text-[#CBD5E1] leading-relaxed">{n.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Upcoming Events & Workshops */}
          <div className="lg:col-span-5 bg-[#161F33] border border-[#A78BFA]/25 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-white/[0.08] bg-[#111827]/70 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#22D3EE]" />
              <h2 className="text-base font-semibold text-[#F8FAFC]">Events & Workshops</h2>
            </div>
            <div className="divide-y divide-white/[0.06]">
              {events.map((evt) => {
                const pct = Math.round((evt.registrations / evt.capacity) * 100);
                return (
                  <div
                    key={evt.id}
                    className="p-5 space-y-2.5 hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
                      <span className="font-semibold text-[#22D3EE]">{evt.category}</span>
                      <span className="font-mono tabular-nums text-slate-400">{evt.eventDate}</span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">{evt.title}</h3>
                    <div className="flex items-center justify-between text-xs text-[#CBD5E1]">
                      <span>{evt.location}</span>
                      <span className="font-mono tabular-nums">
                        {evt.registrations}/{evt.capacity} seats
                      </span>
                    </div>
                    <AnimatedProgressBar
                      value={pct}
                      barClass="bg-[#38BDF8]"
                      trackClass="bg-white/10"
                      heightClass="h-1.5"
                    />
                    <button
                      type="button"
                      onClick={() => handleRegisterEvent(evt.id)}
                      disabled={evt.registrations >= evt.capacity}
                      className="w-full py-2 rounded-lg border border-[#38BDF8]/30 bg-[#111827] text-xs font-semibold text-[#38BDF8] hover:bg-[#38BDF8]/10 disabled:opacity-50 transition-colors"
                    >
                      {evt.registrations >= evt.capacity ? 'At Capacity' : 'Register Seat'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
