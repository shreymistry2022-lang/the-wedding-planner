import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  Plus,
  ZoomIn,
  ZoomOut,
  Printer,
  Trash2,
  Users,
  AlertTriangle,
  Star,
  UserMinus,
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
  Input,
  Select,
  EmptyState,
} from '@/components/common/UI';
import { generateId } from '@/utils/id';
import { nowIso } from '@/utils/date';
import type { Guest, SeatingRoom, SeatingTable, TableShape } from '@/types/wedding';

function DraggableGuestChip({
  guest,
  selected,
  onSelect,
}: {
  guest: Guest;
  selected: boolean;
  onSelect: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `guest:${guest.id}`,
    data: { type: 'guest', guestId: guest.id },
  });

  const style = transform
    ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)` }
    : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      onClick={onSelect}
      className={`px-2.5 py-1.5 rounded-lg border text-xs cursor-grab active:cursor-grabbing select-none flex items-center justify-between gap-2 transition-colors ${
        selected
          ? 'bg-espresso text-cream border-espresso'
          : 'bg-white border-champagne/70 text-espresso hover:bg-ivory'
      } ${isDragging ? 'opacity-60 shadow-lg z-50' : ''}`}
    >
      <span className="truncate font-medium">
        {guest.firstName} {guest.lastName}
        {guest.plusOneAllowed && guest.plusOneRsvpStatus === 'attending' ? ' (+1)' : ''}
      </span>
      {guest.vip && <Star className="w-3 h-3 shrink-0 text-amber-600" />}
    </div>
  );
}

function FloorTable({
  table,
  assignedGuests,
  zoom,
  selectedGuestId,
  onAssignSelected,
  onUnassignGuest,
  onDeleteTable,
}: {
  table: SeatingTable;
  assignedGuests: Guest[];
  zoom: number;
  selectedGuestId: string | null;
  onAssignSelected: (tableId: string) => void;
  onUnassignGuest: (guestId: string) => void;
  onDeleteTable: (tableId: string) => void;
}) {
  const { attributes, listeners, setNodeRef: setDragRef, transform, isDragging } = useDraggable({
    id: `table:${table.id}`,
    data: { type: 'table', tableId: table.id },
  });
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: `drop-table:${table.id}`,
    data: { type: 'table-drop', tableId: table.id },
  });

  const seatCount = assignedGuests.reduce(
    (s, g) => s + 1 + (g.plusOneAllowed && g.plusOneRsvpStatus === 'attending' ? 1 : 0),
    0
  );
  const overCapacity = seatCount > table.capacity;
  const full = seatCount >= table.capacity;

  const isRound = table.shape === 'round';
  const style: React.CSSProperties = {
    position: 'absolute',
    left: table.x,
    top: table.y,
    width: table.width,
    minHeight: table.height,
    transform: transform
      ? `translate3d(${transform.x / zoom}px, ${transform.y / zoom}px, 0)`
      : undefined,
  };

  return (
    <div
      ref={(node) => {
        setDragRef(node);
        setDropRef(node);
      }}
      style={style}
      onClick={() => {
        if (selectedGuestId) onAssignSelected(table.id);
      }}
      className={`p-2.5 border-2 transition-shadow select-none ${
        isRound ? 'rounded-full flex flex-col items-center justify-center text-center' : 'rounded-xl'
      } ${
        overCapacity
          ? 'border-red-500 bg-red-50'
          : isOver
          ? 'border-espresso bg-dusty-rose/50 shadow-editorial-lg'
          : table.isVip || table.shape === 'head' || table.shape === 'sweetheart'
          ? 'border-champagne bg-cream shadow-editorial'
          : 'border-champagne/80 bg-white shadow-editorial'
      } ${isDragging ? 'opacity-80 z-40' : 'z-10'}`}
    >
      <div
        {...listeners}
        {...attributes}
        className="w-full cursor-move flex items-center justify-between gap-1 text-xs font-semibold text-espresso"
      >
        <span className="truncate mx-auto">{table.name}</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDeleteTable(table.id);
          }}
          title="Delete table"
          className="text-warm-grey hover:text-red-700 no-print"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>

      <p className={`text-[10px] mt-0.5 ${overCapacity ? 'text-red-700 font-bold' : 'text-warm-grey'}`}>
        {seatCount}/{table.capacity} seats {full && !overCapacity ? '· Full' : ''}
      </p>

      <div className="mt-1.5 flex flex-wrap gap-1 justify-center">
        {assignedGuests.map((g) => (
          <span
            key={g.id}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-ivory border border-champagne/50 text-[10px] text-espresso"
          >
            {g.firstName} {g.lastName[0]}.
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onUnassignGuest(g.id);
              }}
              title="Unassign"
              className="text-warm-grey hover:text-red-700 no-print"
            >
              <UserMinus className="w-2.5 h-2.5" />
            </button>
          </span>
        ))}
      </div>
    </div>
  );
}

export function SeatingPage() {
  const activeWorkspaceId = useAppStore((s) => s.preferences.activeWorkspaceId);
  const runMutation = useAppStore((s) => s.runMutation);
  const { workspace, seatingRooms, seatingTables, guests } =
    useWorkspaceBundle(activeWorkspaceId);

  const [activeRoomId, setActiveRoomId] = useState<string>('');
  const [zoom, setZoom] = useState(1);
  const [selectedGuestId, setSelectedGuestId] = useState<string | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const [roomModalOpen, setRoomModalOpen] = useState(false);
  const [roomName, setRoomName] = useState('');

  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [tableName, setTableName] = useState('');
  const [tableShape, setTableShape] = useState<TableShape>('round');
  const [tableCapacity, setTableCapacity] = useState(8);
  const [tableVip, setTableVip] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } })
  );

  const currentRoom = useMemo(
    () => seatingRooms.find((r) => r.id === activeRoomId) || seatingRooms[0],
    [seatingRooms, activeRoomId]
  );

  const roomTables = useMemo(
    () => (currentRoom ? seatingTables.filter((t) => t.roomId === currentRoom.id) : []),
    [seatingTables, currentRoom]
  );

  const unassignedGuests = useMemo(
    () => guests.filter((g) => !g.tableId && g.rsvpStatus !== 'declined'),
    [guests]
  );

  if (!workspace) return null;

  const totalSeats = roomTables.reduce((s, t) => s + t.capacity, 0);
  const assignedCount = guests.filter((g) => Boolean(g.tableId)).length;

  const assignGuestToTable = async (guestId: string, tableId: string) => {
    setErrorBanner(null);
    const table = seatingTables.find((t) => t.id === tableId);
    const guest = guests.find((g) => g.id === guestId);
    if (!table || !guest) return;

    const currentGuests = guests.filter((g) => g.tableId === tableId && g.id !== guestId);
    const currentSeats = currentGuests.reduce(
      (s, g) => s + 1 + (g.plusOneAllowed && g.plusOneRsvpStatus === 'attending' ? 1 : 0),
      0
    );
    const neededSeats =
      1 + (guest.plusOneAllowed && guest.plusOneRsvpStatus === 'attending' ? 1 : 0);

    if (currentSeats + neededSeats > table.capacity) {
      setErrorBanner(
        `Cannot assign ${guest.firstName} ${guest.lastName} to "${table.name}" — table capacity (${table.capacity}) would be exceeded.`
      );
      return;
    }

    await runMutation(() =>
      db.guests.update(guestId, { tableId, updatedAt: nowIso() })
    );
    setSelectedGuestId(null);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over, delta } = event;
    const activeData = active.data.current;
    if (!activeData) return;

    if (activeData.type === 'table') {
      const table = seatingTables.find((t) => t.id === activeData.tableId);
      if (!table) return;
      const newX = Math.max(0, Math.round(table.x + delta.x / zoom));
      const newY = Math.max(0, Math.round(table.y + delta.y / zoom));
      await runMutation(() => db.seatingTables.update(table.id, { x: newX, y: newY }));
    } else if (activeData.type === 'guest' && over?.data.current?.type === 'table-drop') {
      await assignGuestToTable(activeData.guestId, over.data.current.tableId);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomName.trim()) return;
    const now = nowIso();
    const room: SeatingRoom = {
      id: generateId('room'),
      workspaceId: workspace.id,
      name: roomName.trim(),
      width: 960,
      height: 620,
      createdAt: now,
      updatedAt: now,
    };
    await runMutation(() => db.seatingRooms.put(room));
    setActiveRoomId(room.id);
    setRoomName('');
    setRoomModalOpen(false);
  };

  const handleCreateTable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentRoom || !tableName.trim()) return;
    const isRect = tableShape === 'rectangular' || tableShape === 'head' || tableShape === 'sweetheart';
    const tbl: SeatingTable = {
      id: generateId('tbl'),
      workspaceId: workspace.id,
      roomId: currentRoom.id,
      name: tableName.trim(),
      shape: tableShape,
      capacity: Math.max(1, Number(tableCapacity) || 8),
      x: 80 + (roomTables.length % 4) * 180,
      y: 80 + Math.floor(roomTables.length / 4) * 160,
      width: isRect ? 160 : 130,
      height: isRect ? 90 : 130,
      rotation: 0,
      isVip: tableVip || tableShape === 'head' || tableShape === 'sweetheart',
    };
    await runMutation(() => db.seatingTables.put(tbl));
    setTableName('');
    setTableModalOpen(false);
  };

  const handleUnassign = async (guestId: string) => {
    await runMutation(() => db.guests.update(guestId, { tableId: undefined, updatedAt: nowIso() }));
  };

  const handleDeleteTable = async (tableId: string) => {
    await runMutation(async () => {
      await db.transaction('rw', [db.seatingTables, db.guests], async () => {
        const seated = await db.guests.where('tableId').equals(tableId).toArray();
        for (const g of seated) {
          await db.guests.update(g.id, { tableId: undefined });
        }
        await db.seatingTables.delete(tableId);
      });
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interactive Seating Chart"
        subtitle="Drag tables to arrange your floor plan, and drag or tap guests to assign seats."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setRoomModalOpen(true)}>
              <Plus className="w-3.5 h-3.5" /> New Room
            </Button>
            {currentRoom && (
              <Button size="sm" onClick={() => setTableModalOpen(true)}>
                <Plus className="w-3.5 h-3.5" /> Add Table
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="w-3.5 h-3.5" /> Print Chart
            </Button>
          </>
        }
      />

      {errorBanner && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            {errorBanner}
          </span>
          <button type="button" onClick={() => setErrorBanner(null)} className="underline">
            Dismiss
          </button>
        </div>
      )}

      {!currentRoom ? (
        <EmptyState
          icon={<Users className="w-6 h-6" />}
          title="Create your reception room"
          description="Start by naming your reception room or floor plan to place tables and assign guests."
          action={
            <Button onClick={() => setRoomModalOpen(true)}>
              <Plus className="w-4 h-4" /> Create Reception Room
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-5">
          {/* Unassigned Guests Sidebar */}
          <Card className="lg:col-span-1 flex flex-col max-h-[680px] no-print">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-serif text-base font-semibold">Unassigned Guests</h3>
                <p className="text-xs text-warm-grey">
                  {unassignedGuests.length} waiting · {assignedCount} seated
                </p>
              </div>
              <Badge variant="ivory">{totalSeats} seats</Badge>
            </div>
            <p className="text-[11px] text-warm-grey mb-2.5">
              Drag a guest onto a table, or tap a guest then tap a table to assign.
            </p>
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {unassignedGuests.length === 0 ? (
                <p className="text-xs text-warm-grey py-6 text-center">
                  All invited/attending guests are seated!
                </p>
              ) : (
                unassignedGuests.map((g) => (
                  <DraggableGuestChip
                    key={g.id}
                    guest={g}
                    selected={selectedGuestId === g.id}
                    onSelect={() =>
                      setSelectedGuestId((prev) => (prev === g.id ? null : g.id))
                    }
                  />
                ))
              )}
            </div>
          </Card>

          {/* Floor Plan Canvas */}
          <Card className="lg:col-span-3 flex flex-col overflow-hidden" padding={false}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-champagne/40 bg-ivory/70 no-print">
              <div className="flex items-center gap-2">
                <select
                  value={currentRoom.id}
                  onChange={(e) => setActiveRoomId(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-champagne/70 bg-white text-xs font-medium"
                >
                  {seatingRooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <span className="text-xs text-warm-grey">{roomTables.length} tables</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.1).toFixed(1)))}
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </Button>
                <span className="text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(1)))}
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            <div className="overflow-auto bg-ivory/50 p-4 min-h-[520px] max-h-[640px]">
              <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
                <div
                  style={{
                    width: currentRoom.width,
                    height: currentRoom.height,
                    transform: `scale(${zoom})`,
                    transformOrigin: 'top left',
                    backgroundImage:
                      'radial-gradient(circle, rgba(216,195,165,0.45) 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                  }}
                  className="relative bg-cream border border-champagne/60 rounded-2xl shadow-inner"
                >
                  {roomTables.map((tbl) => (
                    <FloorTable
                      key={tbl.id}
                      table={tbl}
                      assignedGuests={guests.filter((g) => g.tableId === tbl.id)}
                      zoom={zoom}
                      selectedGuestId={selectedGuestId}
                      onAssignSelected={(tid) =>
                        selectedGuestId && assignGuestToTable(selectedGuestId, tid)
                      }
                      onUnassignGuest={handleUnassign}
                      onDeleteTable={handleDeleteTable}
                    />
                  ))}
                </div>
              </DndContext>
            </div>
          </Card>
        </div>
      )}

      {/* Room Modal */}
      <Modal
        open={roomModalOpen}
        onClose={() => setRoomModalOpen(false)}
        title="Create Reception Room"
        size="sm"
      >
        <form onSubmit={handleCreateRoom} className="space-y-4">
          <Input
            label="Room Name *"
            required
            placeholder="e.g., Grand Ballroom"
            value={roomName}
            onChange={(e) => setRoomName(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRoomModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Room</Button>
          </div>
        </form>
      </Modal>

      {/* Table Modal */}
      <Modal
        open={tableModalOpen}
        onClose={() => setTableModalOpen(false)}
        title="Add Seating Table"
        size="sm"
      >
        <form onSubmit={handleCreateTable} className="space-y-4">
          <Input
            label="Table Name *"
            required
            placeholder="e.g., Table 3 · Family"
            value={tableName}
            onChange={(e) => setTableName(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Table Shape"
              value={tableShape}
              onChange={(e) => setTableShape(e.target.value as TableShape)}
            >
              <option value="round">Round Table</option>
              <option value="rectangular">Rectangular Table</option>
              <option value="head">Head Table</option>
              <option value="sweetheart">Sweetheart Table</option>
            </Select>
            <Input
              label="Seat Capacity"
              type="number"
              min="1"
              max="30"
              value={tableCapacity}
              onChange={(e) => setTableCapacity(Number(e.target.value))}
            />
          </div>
          <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={tableVip}
              onChange={(e) => setTableVip(e.target.checked)}
            />
            VIP / Priority Table
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTableModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Table</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
