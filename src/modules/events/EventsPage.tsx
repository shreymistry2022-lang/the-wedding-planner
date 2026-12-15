import React, { useState } from 'react';
import {
  Plus,
  CalendarDays,
  Clock,
  MapPin,
  Edit2,
  Trash2,
  ArrowUp,
  ArrowDown,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { useWorkspaceBundle } from '@/hooks/useWorkspaceData';
import {
  Card,
  PageHeader,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  Input,
  Select,
  Textarea,
  EmptyState,
} from '@/components/common/UI';
import { formatLocalDate, nowIso } from '@/utils/date';
import { formatCurrency } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { EventTimelineItem, WeddingEvent } from '@/types/wedding';

const EVENT_TYPES = [
  'Engagement',
  'Bridal Shower',
  'Rehearsal Dinner',
  'Bachelor Party',
  'Bachelorette Party',
  'Wedding Ceremony',
  'Cocktail Hour',
  'Reception',
  'After-Party',
  'Other',
];

export function EventsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, events } = useWorkspaceBundle(activeWorkspaceId);

  const [viewMode, setViewMode] = useState<'cards' | 'timeline' | 'calendar'>('cards');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<WeddingEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WeddingEvent | null>(null);

  const [form, setForm] = useState({
    title: '',
    eventType: 'Wedding Ceremony',
    date: '',
    startTime: '',
    endTime: '',
    venue: '',
    address: '',
    description: '',
    guestCount: 0,
    budget: 0,
    notes: '',
    timelineItems: [] as EventTimelineItem[],
  });

  const [tlTime, setTlTime] = useState('');
  const [tlTitle, setTlTitle] = useState('');
  const [tlResp, setTlResp] = useState('');

  if (!workspace) return null;

  const openAdd = () => {
    setEditingEvent(null);
    setForm({
      title: '',
      eventType: 'Wedding Ceremony',
      date: workspace.weddingDate || '',
      startTime: '',
      endTime: '',
      venue: workspace.venue || '',
      address: workspace.location || '',
      description: '',
      guestCount: workspace.guestTarget || 0,
      budget: 0,
      notes: '',
      timelineItems: [],
    });
    setModalOpen(true);
  };

  const openEdit = (ev: WeddingEvent) => {
    setEditingEvent(ev);
    setForm({
      title: ev.title,
      eventType: ev.eventType,
      date: ev.date,
      startTime: ev.startTime || '',
      endTime: ev.endTime || '',
      venue: ev.venue || '',
      address: ev.address || '',
      description: ev.description || '',
      guestCount: ev.guestCount || 0,
      budget: ev.budget || 0,
      notes: ev.notes || '',
      timelineItems: [...(ev.timelineItems || [])].sort((a, b) => a.sortOrder - b.sortOrder),
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: WeddingEvent = {
      id: editingEvent?.id || generateId('evt'),
      workspaceId: workspace.id,
      title: form.title.trim(),
      eventType: form.eventType,
      date: form.date,
      startTime: form.startTime || undefined,
      endTime: form.endTime || undefined,
      venue: form.venue.trim() || undefined,
      address: form.address.trim() || undefined,
      description: form.description.trim() || undefined,
      guestCount: Number(form.guestCount) || undefined,
      budget: Number(form.budget) || undefined,
      vendorIds: editingEvent?.vendorIds || [],
      timelineItems: form.timelineItems.map((item, i) => ({ ...item, sortOrder: i + 1 })),
      notes: form.notes.trim() || undefined,
      createdAt: editingEvent?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.events.put(record));
    setModalOpen(false);
  };

  const addTimelineItem = () => {
    if (!tlTitle.trim()) return;
    setForm({
      ...form,
      timelineItems: [
        ...form.timelineItems,
        {
          id: generateId('tl'),
          time: tlTime || '12:00',
          title: tlTitle.trim(),
          responsible: tlResp.trim() || undefined,
          sortOrder: form.timelineItems.length + 1,
        },
      ],
    });
    setTlTime('');
    setTlTitle('');
    setTlResp('');
  };

  const moveTimelineItem = (idx: number, dir: -1 | 1) => {
    const next = [...form.timelineItems];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setForm({ ...form, timelineItems: next });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Events & Wedding Timeline"
        subtitle="Organize pre-wedding celebrations, ceremony, reception, and minute-by-minute schedules."
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="w-3.5 h-3.5" /> Add Event
          </Button>
        }
      />

      <div className="inline-flex rounded-xl bg-cream border border-champagne/50 p-1">
        {(
          [
            { id: 'cards', label: 'Event Cards' },
            { id: 'timeline', label: 'Wedding-Day Schedule' },
            { id: 'calendar', label: 'Calendar List' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewMode(tab.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
              viewMode === tab.id ? 'bg-espresso text-cream' : 'text-espresso/80 hover:bg-ivory'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {events.length === 0 ? (
        <EmptyState
          icon={<CalendarDays className="w-6 h-6" />}
          title="No events scheduled yet"
          description="Add your ceremony, reception, rehearsal dinner, or engagement party."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Event
            </Button>
          }
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <Card key={ev.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant="champagne">{ev.eventType}</Badge>
                  <h3 className="font-serif text-lg font-semibold text-espresso mt-1.5">
                    {ev.title}
                  </h3>
                </div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-3 text-xs text-warm-grey">
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="w-3.5 h-3.5" />
                  {formatLocalDate(ev.date, dateFormat)}
                </span>
                {(ev.startTime || ev.endTime) && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {ev.startTime || ''}
                    {ev.endTime ? ` – ${ev.endTime}` : ''}
                  </span>
                )}
                {ev.venue && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {ev.venue}
                  </span>
                )}
              </div>
              {ev.description && <p className="text-sm text-espresso/80">{ev.description}</p>}
              {ev.timelineItems.length > 0 && (
                <div className="pt-2 border-t border-champagne/30">
                  <p className="text-xs font-semibold text-espresso mb-1.5">
                    Schedule ({ev.timelineItems.length} items)
                  </p>
                  <ul className="space-y-1 text-xs text-warm-grey">
                    {ev.timelineItems.slice(0, 3).map((item) => (
                      <li key={item.id}>
                        <span className="font-medium text-espresso">{item.time}</span> — {item.title}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : viewMode === 'timeline' ? (
        <div className="space-y-4">
          {events.map((ev) => (
            <Card key={ev.id}>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-serif text-lg font-semibold">{ev.title}</h3>
                  <p className="text-xs text-warm-grey">
                    {formatLocalDate(ev.date, dateFormat)} · {ev.venue || 'Venue TBD'}
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={() => openEdit(ev)}>
                  Edit Schedule
                </Button>
              </div>
              {ev.timelineItems.length === 0 ? (
                <p className="text-xs text-warm-grey">
                  No timeline activities added yet. Click "Edit Schedule" to add activities.
                </p>
              ) : (
                <div className="space-y-2 border-l-2 border-champagne pl-4 ml-2">
                  {[...ev.timelineItems]
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((item) => (
                      <div key={item.id} className="text-sm">
                        <span className="font-semibold text-espresso">{item.time}</span>
                        <span className="mx-2 text-champagne">•</span>
                        <span>{item.title}</span>
                        {item.responsible && (
                          <span className="text-xs text-warm-grey ml-2">
                            ({item.responsible})
                          </span>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      ) : (
        <Card padding={false} className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3 text-right">Est. Budget</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-champagne/30">
              {events.map((ev) => (
                <tr key={ev.id}>
                  <td className="px-4 py-3 font-medium">{formatLocalDate(ev.date, dateFormat)}</td>
                  <td className="px-4 py-3 text-xs text-warm-grey">
                    {ev.startTime || '—'} {ev.endTime ? `– ${ev.endTime}` : ''}
                  </td>
                  <td className="px-4 py-3 font-medium">{ev.title}</td>
                  <td className="px-4 py-3 text-xs text-warm-grey">{ev.venue || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    {ev.budget ? formatCurrency(ev.budget, workspace.currency) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit Event' : 'Add Event'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Event Title *"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <Select
              label="Event Type"
              value={form.eventType}
              onChange={(e) => setForm({ ...form, eventType: e.target.value })}
            >
              {EVENT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Date *"
              type="date"
              required
              value={form.date}
              onChange={(e) => setForm({ ...form, date: e.target.value })}
            />
            <Input
              label="Start Time"
              type="time"
              value={form.startTime}
              onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            />
            <Input
              label="End Time"
              type="time"
              value={form.endTime}
              onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Venue"
              value={form.venue}
              onChange={(e) => setForm({ ...form, venue: e.target.value })}
            />
            <Input
              label="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </div>
          <Textarea
            label="Description"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />

          {/* Schedule Builder */}
          <div className="space-y-2 pt-2 border-t border-champagne/30">
            <label className="block text-xs font-semibold text-espresso">
              Event Schedule / Timeline Activities
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
              <input
                type="time"
                value={tlTime}
                onChange={(e) => setTlTime(e.target.value)}
                className="rounded-lg border border-champagne/70 px-2.5 py-1.5 text-sm"
              />
              <input
                type="text"
                placeholder="Activity title"
                value={tlTitle}
                onChange={(e) => setTlTitle(e.target.value)}
                className="sm:col-span-2 rounded-lg border border-champagne/70 px-2.5 py-1.5 text-sm"
              />
              <div className="flex gap-1.5">
                <input
                  type="text"
                  placeholder="Lead"
                  value={tlResp}
                  onChange={(e) => setTlResp(e.target.value)}
                  className="w-full rounded-lg border border-champagne/70 px-2.5 py-1.5 text-sm"
                />
                <Button type="button" variant="outline" size="sm" onClick={addTimelineItem}>
                  Add
                </Button>
              </div>
            </div>

            {form.timelineItems.map((item, idx) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 bg-ivory px-3 py-1.5 rounded-lg text-xs"
              >
                <div>
                  <span className="font-semibold">{item.time}</span> — {item.title}
                  {item.responsible && <span className="text-warm-grey"> ({item.responsible})</span>}
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => moveTimelineItem(idx, -1)} className="p-1">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => moveTimelineItem(idx, 1)} className="p-1">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        timelineItems: form.timelineItems.filter((i) => i.id !== item.id),
                      })
                    }
                    className="text-red-700 px-1.5"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Event</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() =>
          deleteTarget ? runMutation(() => db.events.delete(deleteTarget.id)) : undefined
        }
        title="Delete Event"
        message={`Delete event "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
