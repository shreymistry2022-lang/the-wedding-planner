import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Upload,
  Download,
  Users,
  Edit2,
  Trash2,
  Home,
  AlertCircle,
} from 'lucide-react';
import * as XLSX from 'xlsx';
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
import { calculateGuestSummary } from '@/services/calculations/guests';
import { generateId } from '@/utils/id';
import { nowIso } from '@/utils/date';
import { IS_DEMO_SITE } from '@/config/appMode';
import type { Guest, GuestGroup, Household, RsvpStatus } from '@/types/wedding';

const EMPTY_GUEST = {
  firstName: '',
  lastName: '',
  email: '',
  phone: '',
  householdId: '',
  group: 'mutual' as GuestGroup,
  ageGroup: 'adult' as 'adult' | 'child',
  invitationStatus: 'not_sent' as 'not_sent' | 'sent',
  rsvpStatus: 'not_invited' as RsvpStatus,
  plusOneAllowed: false,
  plusOneName: '',
  plusOneRsvpStatus: 'awaiting_response' as 'attending' | 'declined' | 'awaiting_response',
  mealPreference: '',
  dietaryRestrictions: '',
  accessibilityNotes: '',
  vip: false,
  notes: '',
};

export function GuestsPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const runMutation = useAppStore((s) => s.runMutation);
  const openDemoUpgradeModal = useAppStore((s) => s.openDemoUpgradeModal);
  const { workspace, guests, households, seatingTables } = useWorkspaceBundle(activeWorkspaceId);

  const [search, setSearch] = useState('');
  const [filterRsvp, setFilterRsvp] = useState('all');
  const [filterGroup, setFilterGroup] = useState('all');
  const [groupByHousehold, setGroupByHousehold] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<Guest | null>(null);
  const [form, setForm] = useState(EMPTY_GUEST);
  const [deleteTarget, setDeleteTarget] = useState<Guest | null>(null);

  const [hhModalOpen, setHhModalOpen] = useState(false);
  const [hhName, setHhName] = useState('');
  const [hhAddress, setHhAddress] = useState('');

  const summary = useMemo(() => calculateGuestSummary(guests), [guests]);

  const duplicates = useMemo(() => {
    const seen = new Map<string, number>();
    const dupNames: string[] = [];
    for (const g of guests) {
      const key = `${g.firstName.trim().toLowerCase()} ${g.lastName.trim().toLowerCase()}`;
      const count = (seen.get(key) || 0) + 1;
      seen.set(key, count);
      if (count === 2) dupNames.push(`${g.firstName} ${g.lastName}`);
    }
    return dupNames;
  }, [guests]);

  const filteredGuests = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests
      .filter((g) => {
        if (filterRsvp !== 'all' && g.rsvpStatus !== filterRsvp) return false;
        if (filterGroup !== 'all' && g.group !== filterGroup) return false;
        if (q) {
          const full = `${g.firstName} ${g.lastName} ${g.email || ''}`.toLowerCase();
          if (!full.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName));
  }, [guests, search, filterRsvp, filterGroup]);

  if (!workspace) return null;

  const tableName = (id?: string) => seatingTables.find((t) => t.id === id)?.name || 'Unassigned';
  const householdName = (id?: string) => households.find((h) => h.id === id)?.name || 'No Household';

  const openAdd = () => {
    setEditingGuest(null);
    setForm(EMPTY_GUEST);
    setModalOpen(true);
  };

  const openEdit = (g: Guest) => {
    setEditingGuest(g);
    setForm({
      firstName: g.firstName,
      lastName: g.lastName,
      email: g.email || '',
      phone: g.phone || '',
      householdId: g.householdId || '',
      group: g.group,
      ageGroup: g.ageGroup,
      invitationStatus: g.invitationStatus,
      rsvpStatus: g.rsvpStatus,
      plusOneAllowed: g.plusOneAllowed,
      plusOneName: g.plusOneName || '',
      plusOneRsvpStatus: g.plusOneRsvpStatus || 'awaiting_response',
      mealPreference: g.mealPreference || '',
      dietaryRestrictions: g.dietaryRestrictions || '',
      accessibilityNotes: g.accessibilityNotes || '',
      vip: g.vip,
      notes: g.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = nowIso();
    const record: Guest = {
      id: editingGuest?.id || generateId('gst'),
      workspaceId: workspace.id,
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim() || undefined,
      phone: form.phone.trim() || undefined,
      householdId: form.householdId || undefined,
      group: form.group,
      ageGroup: form.ageGroup,
      invitationStatus: form.invitationStatus,
      rsvpStatus: form.rsvpStatus,
      plusOneAllowed: form.plusOneAllowed,
      plusOneName: form.plusOneAllowed ? form.plusOneName.trim() || undefined : undefined,
      plusOneRsvpStatus: form.plusOneAllowed ? form.plusOneRsvpStatus : undefined,
      mealPreference: form.mealPreference.trim() || undefined,
      dietaryRestrictions: form.dietaryRestrictions.trim() || undefined,
      accessibilityNotes: form.accessibilityNotes.trim() || undefined,
      tableId: editingGuest?.tableId,
      seatNumber: editingGuest?.seatNumber,
      vip: form.vip,
      notes: form.notes.trim() || undefined,
      createdAt: editingGuest?.createdAt || now,
      updatedAt: now,
    };
    await runMutation(() => db.guests.put(record));
    setModalOpen(false);
  };

  const handleCreateHousehold = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hhName.trim()) return;
    const hh: Household = {
      id: generateId('hh'),
      workspaceId: workspace.id,
      name: hhName.trim(),
      address: hhAddress.trim() || undefined,
      createdAt: nowIso(),
    };
    await runMutation(() => db.households.put(hh));
    setHhName('');
    setHhAddress('');
    setHhModalOpen(false);
  };

  const handleCsvExport = () => {
    if (IS_DEMO_SITE) {
      openDemoUpgradeModal('Guest List CSV Export');
      return;
    }
    const rows = guests.map((g) => ({
      FirstName: g.firstName,
      LastName: g.lastName,
      Email: g.email || '',
      Phone: g.phone || '',
      Household: householdName(g.householdId),
      Group: g.group,
      AgeGroup: g.ageGroup,
      RSVP: g.rsvpStatus,
      PlusOneAllowed: g.plusOneAllowed ? 'Yes' : 'No',
      PlusOneName: g.plusOneName || '',
      PlusOneRSVP: g.plusOneRsvpStatus || '',
      Meal: g.mealPreference || '',
      Dietary: g.dietaryRestrictions || '',
      Table: tableName(g.tableId),
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Guests');
    XLSX.writeFile(wb, `Wedding-Guests-${workspace.coupleFirstName}-${workspace.partnerFirstName}.csv`);
  };

  const handleCsvImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const data = await file.arrayBuffer();
    const wb = XLSX.read(data);
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
    const now = nowIso();
    const toInsert: Guest[] = rows
      .filter((r) => r.FirstName || r.firstName || r['First Name'])
      .map((r) => ({
        id: generateId('gst'),
        workspaceId: workspace.id,
        firstName: String(r.FirstName || r.firstName || r['First Name'] || '').trim(),
        lastName: String(r.LastName || r.lastName || r['Last Name'] || '').trim(),
        email: r.Email ? String(r.Email).trim() : undefined,
        phone: r.Phone ? String(r.Phone).trim() : undefined,
        group: 'mutual',
        ageGroup: 'adult',
        invitationStatus: 'not_sent',
        rsvpStatus: 'not_invited',
        plusOneAllowed: false,
        mealPreference: r.Meal ? String(r.Meal).trim() : undefined,
        dietaryRestrictions: r.Dietary ? String(r.Dietary).trim() : undefined,
        vip: false,
        createdAt: now,
        updatedAt: now,
      }));
    if (toInsert.length > 0) {
      await runMutation(() => db.guests.bulkPut(toInsert));
    }
    e.target.value = '';
  };

  const rsvpBadge = (status: RsvpStatus) => {
    switch (status) {
      case 'attending':
        return <Badge variant="sage">Attending</Badge>;
      case 'declined':
        return <Badge variant="danger">Declined</Badge>;
      case 'awaiting_response':
      case 'invitation_sent':
        return <Badge variant="champagne">Awaiting</Badge>;
      case 'maybe':
        return <Badge variant="rose">Maybe</Badge>;
      default:
        return <Badge variant="ivory">Not Invited</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Guest List & RSVP"
        subtitle="Manage households, RSVPs, plus-ones, dietary requirements, and meal counts."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setHhModalOpen(true)}>
              <Home className="w-3.5 h-3.5" /> Add Household
            </Button>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-champagne bg-cream text-xs font-medium text-espresso hover:bg-ivory cursor-pointer">
              <Upload className="w-3.5 h-3.5" /> Import CSV
              <input type="file" accept=".csv,.xlsx,.xls" onChange={handleCsvImport} className="hidden" />
            </label>
            <Button variant="outline" size="sm" onClick={handleCsvExport}>
              <Download className="w-3.5 h-3.5" /> Export CSV
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="w-3.5 h-3.5" /> Add Guest
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
        <StatCard label="Named Guests" value={summary.totalNamedGuests} />
        <StatCard
          label="Total Attending"
          value={summary.totalAttending}
          subtext={`${summary.attendingNamed} guests + ${summary.attendingPlusOnes} plus-ones`}
          accent="sage"
        />
        <StatCard label="Awaiting / Maybe" value={summary.awaitingOrMaybeCount} accent="champagne" />
        <StatCard label="Declined" value={summary.declinedCount} accent="rose" />
        <StatCard label="Response Rate" value={`${summary.responseRatePercent}%`} />
      </div>

      {duplicates.length > 0 && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-champagne/25 border border-champagne text-xs text-espresso">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Possible duplicate guests detected:</strong> {duplicates.join(', ')}
          </span>
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-4 h-4 text-warm-grey absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search guests..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-3 py-1.5 rounded-lg border border-champagne/60 bg-white text-sm"
            />
          </div>
          <select
            value={filterRsvp}
            onChange={(e) => setFilterRsvp(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
          >
            <option value="all">All RSVPs</option>
            <option value="attending">Attending</option>
            <option value="awaiting_response">Awaiting Response</option>
            <option value="invitation_sent">Invitation Sent</option>
            <option value="maybe">Maybe</option>
            <option value="declined">Declined</option>
            <option value="not_invited">Not Invited</option>
          </select>
          <select
            value={filterGroup}
            onChange={(e) => setFilterGroup(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-champagne/60 bg-white text-xs"
          >
            <option value="all">All Sides</option>
            <option value="bride_side">Bride's Side</option>
            <option value="groom_side">Groom's Side</option>
            <option value="mutual">Mutual</option>
            <option value="other">Other</option>
          </select>
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-medium text-espresso cursor-pointer">
          <input
            type="checkbox"
            checked={groupByHousehold}
            onChange={(e) => setGroupByHousehold(e.target.checked)}
            className="rounded border-champagne"
          />
          Group by Household
        </label>
      </div>

      {filteredGuests.length === 0 ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="No guests match your filter"
          description="Add guests individually or import a CSV spreadsheet to build your wedding guest list."
          action={
            <Button onClick={openAdd}>
              <Plus className="w-4 h-4" /> Add Guest
            </Button>
          }
        />
      ) : groupByHousehold ? (
        <div className="space-y-4">
          {[...households, { id: '', name: 'Individual / No Household' }].map((hh) => {
            const members = filteredGuests.filter((g) => (g.householdId || '') === hh.id);
            if (members.length === 0) return null;
            return (
              <Card key={hh.id || 'none'}>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-serif text-base font-semibold">{hh.name}</h3>
                  <Badge variant="ivory">{members.length} guests</Badge>
                </div>
                <div className="divide-y divide-champagne/30">
                  {members.map((g) => (
                    <div key={g.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium">
                          {g.firstName} {g.lastName}
                          {g.vip && <Badge variant="champagne" className="ml-2">VIP</Badge>}
                        </p>
                        <p className="text-xs text-warm-grey">
                          {g.mealPreference || 'No meal selected'} · Table: {tableName(g.tableId)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        {rsvpBadge(g.rsvpStatus)}
                        <Button variant="ghost" size="sm" onClick={() => openEdit(g)}>
                          Edit
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card padding={false} className="overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-ivory/80 border-b border-champagne/40 text-xs uppercase text-warm-grey">
                <tr>
                  <th className="px-4 py-3">Guest</th>
                  <th className="px-4 py-3">Household / Side</th>
                  <th className="px-4 py-3">RSVP</th>
                  <th className="px-4 py-3">Plus-One</th>
                  <th className="px-4 py-3">Meal & Dietary</th>
                  <th className="px-4 py-3">Table</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-champagne/30">
                {filteredGuests.map((g) => (
                  <tr key={g.id} className="hover:bg-ivory/40">
                    <td className="px-4 py-3">
                      <p className="font-medium text-espresso">
                        {g.firstName} {g.lastName}
                        {g.vip && <Badge variant="champagne" className="ml-2">VIP</Badge>}
                      </p>
                      {g.email && <p className="text-xs text-warm-grey">{g.email}</p>}
                    </td>
                    <td className="px-4 py-3 text-xs text-warm-grey">
                      <p>{householdName(g.householdId)}</p>
                      <p className="capitalize">{g.group.replace('_', ' ')}</p>
                    </td>
                    <td className="px-4 py-3">{rsvpBadge(g.rsvpStatus)}</td>
                    <td className="px-4 py-3 text-xs">
                      {g.plusOneAllowed ? (
                        <span>
                          {g.plusOneName || 'Allowed'}{' '}
                          {g.plusOneRsvpStatus === 'attending' ? '(Attending)' : ''}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <p>{g.mealPreference || '—'}</p>
                      {g.dietaryRestrictions && (
                        <p className="text-warm-grey">{g.dietaryRestrictions}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">{tableName(g.tableId)}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(g)}
                          className="p-1.5 rounded-lg hover:bg-ivory text-warm-grey hover:text-espresso"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(g)}
                          className="p-1.5 rounded-lg hover:bg-red-50 text-warm-grey hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-champagne/30">
            {filteredGuests.map((g) => (
              <div key={g.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">
                      {g.firstName} {g.lastName}
                    </p>
                    <p className="text-xs text-warm-grey">{householdName(g.householdId)}</p>
                  </div>
                  {rsvpBadge(g.rsvpStatus)}
                </div>
                <div className="flex items-center justify-between text-xs text-warm-grey">
                  <span>{g.mealPreference || 'No meal'} · {tableName(g.tableId)}</span>
                  <div className="flex gap-2">
                    <Button variant="ghost" size="sm" onClick={() => openEdit(g)}>
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteTarget(g)}>
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Add/Edit Guest Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingGuest ? 'Edit Guest' : 'Add Guest'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="First Name *"
              required
              value={form.firstName}
              onChange={(e) => setForm({ ...form, firstName: e.target.value })}
            />
            <Input
              label="Last Name *"
              required
              value={form.lastName}
              onChange={(e) => setForm({ ...form, lastName: e.target.value })}
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <Input
              label="Phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Household"
              value={form.householdId}
              onChange={(e) => setForm({ ...form, householdId: e.target.value })}
            >
              <option value="">No Household</option>
              {households.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
            <Select
              label="Side / Group"
              value={form.group}
              onChange={(e) => setForm({ ...form, group: e.target.value as GuestGroup })}
            >
              <option value="bride_side">Bride's Side</option>
              <option value="groom_side">Groom's Side</option>
              <option value="mutual">Mutual</option>
              <option value="other">Other</option>
            </Select>
            <Select
              label="RSVP Status"
              value={form.rsvpStatus}
              onChange={(e) => setForm({ ...form, rsvpStatus: e.target.value as RsvpStatus })}
            >
              <option value="not_invited">Not Invited</option>
              <option value="invitation_sent">Invitation Sent</option>
              <option value="awaiting_response">Awaiting Response</option>
              <option value="attending">Attending</option>
              <option value="maybe">Maybe</option>
              <option value="declined">Declined</option>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Age Group"
              value={form.ageGroup}
              onChange={(e) => setForm({ ...form, ageGroup: e.target.value as 'adult' | 'child' })}
            >
              <option value="adult">Adult</option>
              <option value="child">Child</option>
            </Select>
            <Input
              label="Meal Preference"
              value={form.mealPreference}
              onChange={(e) => setForm({ ...form, mealPreference: e.target.value })}
              placeholder="e.g., Salmon, Risotto"
            />
            <Input
              label="Dietary Restrictions"
              value={form.dietaryRestrictions}
              onChange={(e) => setForm({ ...form, dietaryRestrictions: e.target.value })}
              placeholder="e.g., Gluten-free"
            />
          </div>

          <div className="flex flex-wrap items-center gap-6 py-1">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.plusOneAllowed}
                onChange={(e) => setForm({ ...form, plusOneAllowed: e.target.checked })}
              />
              Plus-One Allowed
            </label>
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={form.vip}
                onChange={(e) => setForm({ ...form, vip: e.target.checked })}
              />
              VIP Guest
            </label>
          </div>

          {form.plusOneAllowed && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-ivory border border-champagne/40">
              <Input
                label="Plus-One Name"
                value={form.plusOneName}
                onChange={(e) => setForm({ ...form, plusOneName: e.target.value })}
              />
              <Select
                label="Plus-One RSVP"
                value={form.plusOneRsvpStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    plusOneRsvpStatus: e.target.value as
                      | 'attending'
                      | 'declined'
                      | 'awaiting_response',
                  })
                }
              >
                <option value="awaiting_response">Awaiting Response</option>
                <option value="attending">Attending</option>
                <option value="declined">Declined</option>
              </Select>
            </div>
          )}

          <Textarea
            label="Accessibility & Special Notes"
            rows={2}
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Guest</Button>
          </div>
        </form>
      </Modal>

      {/* Household Modal */}
      <Modal
        open={hhModalOpen}
        onClose={() => setHhModalOpen(false)}
        title="Add Household"
        size="sm"
      >
        <form onSubmit={handleCreateHousehold} className="space-y-4">
          <Input
            label="Household Name *"
            required
            placeholder="e.g., The Bennett Family"
            value={hhName}
            onChange={(e) => setHhName(e.target.value)}
          />
          <Input
            label="Mailing Address (optional)"
            value={hhAddress}
            onChange={(e) => setHhAddress(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setHhModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Household</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => (deleteTarget ? runMutation(() => db.guests.delete(deleteTarget.id)) : undefined)}
        title="Delete Guest"
        message={`Remove ${deleteTarget?.firstName} ${deleteTarget?.lastName} from the guest list?`}
        confirmLabel="Delete"
      />
    </div>
  );
}
