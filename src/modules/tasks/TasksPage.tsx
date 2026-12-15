import React, { useMemo, useState } from 'react';
import {
  Plus,
  CheckSquare,
  Search,
  Edit2,
  Trash2,
  CheckCircle2,
  Circle,
  Clock,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { useWorkspaceBundle } from '@/hooks/useWorkspaceData';
import {
  Card,
  PageHeader,
  StatCard,
  Button,
  Badge,
  Modal,
  ConfirmDialog,
  Input,
  Select,
  Textarea,
  EmptyState,
} from '@/components/common/UI';
import { formatLocalDate, nowIso, parseLocalDate } from '@/utils/date';
import { generateId } from '@/utils/id';
import type {
  SubtaskItem,
  Task,
  TaskPriority,
  TaskStatus,
  TaskTimelineCategory,
} from '@/types/wedding';

const TIMELINE_LABELS: Record<TaskTimelineCategory, string> = {
  '12_months': '12 Months Before',
  '9_months': '9 Months Before',
  '6_months': '6 Months Before',
  '4_months': '4 Months Before',
  '3_months': '3 Months Before',
  '2_months': '2 Months Before',
  '1_month': '1 Month Before',
  '2_weeks': '2 Weeks Before',
  '1_week': '1 Week Before',
  wedding_day: 'Wedding Day',
  after_wedding: 'After Wedding',
  custom: 'Custom',
};

export function TasksPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const dateFormat = useAppStore((s) => s.preferences.dateFormat);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, tasks } = useWorkspaceBundle(activeWorkspaceId);

  const [search, setSearch] = useState('');
  const [filterView, setFilterView] = useState<
    'all' | 'upcoming' | 'overdue' | 'completed' | 'assigned'
  >('all');
  const [filterTimeline, setFilterTimeline] = useState<string>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);

  const [form, setForm] = useState({
    title: '',
    description: '',
    timelineCategory: 'custom' as TaskTimelineCategory,
    dueDate: '',
    priority: 'medium' as TaskPriority,
    assignedTo: '',
    status: 'not_started' as TaskStatus,
    notes: '',
    subtasks: [] as SubtaskItem[],
  });
  const [newSubtask, setNewSubtask] = useState('');

  const today = new Date();
  const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());

  const isOverdue = (t: Task) => {
    if (t.status === 'completed' || !t.dueDate) return false;
    const d = parseLocalDate(t.dueDate);
    return d ? d < todayLocal : false;
  };

  const stats = useMemo(() => {
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const overdue = tasks.filter(isOverdue).length;
    const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
    return { total: tasks.length, completed, overdue, inProgress };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks
      .filter((t) => {
        if (filterView === 'completed' && t.status !== 'completed') return false;
        if (filterView === 'overdue' && !isOverdue(t)) return false;
        if (filterView === 'upcoming' && (t.status === 'completed' || isOverdue(t))) return false;
        if (filterView === 'assigned' && !t.assignedTo?.trim()) return false;
        if (filterTimeline !== 'all' && t.timelineCategory !== filterTimeline) return false;
        if (
          q &&
          !t.title.toLowerCase().includes(q) &&
          !(t.description || '').toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));
  }, [tasks, search, filterView, filterTimeline]);

  if (!workspace) return null;

  const openAdd = () => {
    setEditingTask(null);
    setForm({
      title: '',
      description: '',
      timelineCategory: 'custom',
      dueDate: '',
      priority: 'medium',
      assignedTo: '',
      status: 'not_started',
      notes: '',
      subtasks: [],
    });
    setModalOpen(true);
  };

  const openEdit = (t: Task) => {
    setEditingTask(t);
    setForm({
      title: t.title,
      description: t.description || '',
      timelineCategory: t.timelineCategory,
      dueDate: t.dueDate || '',
      priority: t.priority,
      assignedTo: t.assignedTo || '',
      status: t.status,
      notes: t.notes || '',
      subtasks: t.subtasks || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: Task = {
      id: editingTask?.id || generateId('tsk'),
      workspaceId: workspace.id,
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      timelineCategory: form.timelineCategory,
      dueDate: form.dueDate || undefined,
      priority: form.priority,
      assignedTo: form.assignedTo.trim() || undefined,
      status: form.status,
      subtasks: form.subtasks,
      notes: form.notes.trim() || undefined,
      createdAt: editingTask?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.tasks.put(record));
    setModalOpen(false);
  };

  const toggleStatus = async (t: Task) => {
    const next: TaskStatus = t.status === 'completed' ? 'not_started' : 'completed';
    await runMutation(() => db.tasks.update(t.id, { status: next, updatedAt: nowIso() }));
  };

  const addSubtask = () => {
    if (!newSubtask.trim()) return;
    setForm({
      ...form,
      subtasks: [
        ...form.subtasks,
        { id: generateId('st'), title: newSubtask.trim(), completed: false },
      ],
    });
    setNewSubtask('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Checklist & Tasks"
        subtitle="Milestone-based wedding planning checklist with subtasks, priorities, and due dates."
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="w-3.5 h-3.5" /> Add Task
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Tasks" value={stats.total} />
        <StatCard label="Completed" value={stats.completed} accent="sage" />
        <StatCard label="In Progress" value={stats.inProgress} accent="champagne" />
        <StatCard label="Overdue" value={stats.overdue} accent="rose" />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap rounded-xl bg-cream border border-champagne/50 p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'assigned', label: 'Assigned' },
              { id: 'completed', label: 'Completed' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterView(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium ${
                filterView === tab.id ? 'bg-espresso text-cream' : 'text-espresso/80 hover:bg-ivory'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-warm-grey absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search tasks..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-sm"
            />
          </div>
          <select
            value={filterTimeline}
            onChange={(e) => setFilterTimeline(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
          >
            <option value="all">All Timeline Phases</option>
            {Object.entries(TIMELINE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="w-6 h-6" />}
          title="No tasks found"
          description="Create custom tasks or adjust your filters to view your wedding checklist."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Task
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredTasks.map((t) => {
            const overdue = isOverdue(t);
            const completedSub = t.subtasks.filter((s) => s.completed).length;
            return (
              <Card key={t.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleStatus(t)}
                      aria-label={`Toggle ${t.title}`}
                      className="mt-0.5 text-espresso hover:opacity-75 shrink-0"
                    >
                      {t.status === 'completed' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                      ) : (
                        <Circle className="w-5 h-5 text-warm-grey" />
                      )}
                    </button>
                    <div className="min-w-0">
                      <p
                        className={`font-medium text-sm sm:text-base ${
                          t.status === 'completed'
                            ? 'line-through text-warm-grey'
                            : 'text-espresso'
                        }`}
                      >
                        {t.title}
                      </p>
                      {t.description && (
                        <p className="text-xs text-warm-grey mt-0.5">{t.description}</p>
                      )}
                      <div className="flex flex-wrap items-center gap-2 mt-2 text-xs">
                        <Badge variant="ivory">{TIMELINE_LABELS[t.timelineCategory]}</Badge>
                        <Badge
                          variant={
                            t.priority === 'high'
                              ? 'rose'
                              : t.priority === 'medium'
                              ? 'champagne'
                              : 'ivory'
                          }
                        >
                          {t.priority}
                        </Badge>
                        {overdue && <Badge variant="danger">Overdue</Badge>}
                        {t.dueDate && (
                          <span className="inline-flex items-center gap-1 text-warm-grey">
                            <Clock className="w-3 h-3" />
                            {formatLocalDate(t.dueDate, dateFormat)}
                          </span>
                        )}
                        {t.assignedTo && (
                          <span className="text-warm-grey">· Assigned: {t.assignedTo}</span>
                        )}
                        {t.subtasks.length > 0 && (
                          <span className="text-warm-grey">
                            · Subtasks {completedSub}/{t.subtasks.length}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(t)}
                      className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(t)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingTask ? 'Edit Task' : 'Add Task'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Task Title *"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          <Textarea
            label="Description"
            rows={2}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Timeline Phase"
              value={form.timelineCategory}
              onChange={(e) =>
                setForm({ ...form, timelineCategory: e.target.value as TaskTimelineCategory })
              }
            >
              {Object.entries(TIMELINE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
            <Input
              label="Due Date"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
            />
            <Select
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value as TaskPriority })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Assigned Person"
              value={form.assignedTo}
              onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}
              placeholder="e.g., Emily, Maid of Honor"
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })}
            >
              <option value="not_started">Not Started</option>
              <option value="in_progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="on_hold">On Hold</option>
            </Select>
          </div>

          {/* Subtasks */}
          <div className="space-y-2 pt-1">
            <label className="block text-xs font-medium text-espresso">Subtasks</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                placeholder="Add subtask..."
                className="flex-1 rounded-lg border border-champagne/70 px-3 py-1.5 text-sm"
              />
              <Button type="button" variant="outline" size="sm" onClick={addSubtask}>
                Add
              </Button>
            </div>
            {form.subtasks.length > 0 && (
              <ul className="space-y-1.5">
                {form.subtasks.map((st, idx) => (
                  <li key={st.id} className="flex items-center justify-between text-xs bg-ivory px-2.5 py-1.5 rounded-lg">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={st.completed}
                        onChange={(e) => {
                          const next = [...form.subtasks];
                          next[idx] = { ...st, completed: e.target.checked };
                          setForm({ ...form, subtasks: next });
                        }}
                      />
                      <span className={st.completed ? 'line-through text-warm-grey' : ''}>
                        {st.title}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          subtasks: form.subtasks.filter((s) => s.id !== st.id),
                        })
                      }
                      className="text-warm-grey hover:text-red-700"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Task</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => (deleteTarget ? runMutation(() => db.tasks.delete(deleteTarget.id)) : undefined)}
        title="Delete Task"
        message={`Delete task "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
