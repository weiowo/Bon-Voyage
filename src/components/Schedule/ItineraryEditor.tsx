'use client';

import React, { useState } from 'react';
import {
  DndContext, DragOverlay, KeyboardSensor, PointerSensor, closestCenter, pointerWithin, useSensor,
  useSensors, type CollisionDetection, type DragEndEvent, type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, horizontalListSortingStrategy, sortableKeyboardCoordinates,
  useSortable, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
  Car, Clock, GripVertical, MapPin, Plus, Trash2, X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useI18n } from '@/lib/i18n';
import googleMapsUrl from '@/lib/google-maps-url';
import type { RouteInfo, SchedulePlace, TripDay } from '@/types';

const DAY_MS = 86400000;
const dayId = (day: TripDay) => `day-${day.key}`;
const isDay = (id: unknown) => String(id).startsWith('day-');

/**
 * Days only collide with days. A dragged stop targets the day tab under the
 * pointer (to move it there); otherwise the nearest stop. The dragged card is
 * wide, so its center is a poor guide for the small tabs.
 */
const collisionDetection: CollisionDetection = (args) => {
  if (isDay(args.active.id)) {
    return closestCenter({
      ...args,
      droppableContainers: args.droppableContainers.filter((c) => isDay(c.id)),
    });
  }
  const dayUnderPointer = pointerWithin(args).find((c) => isDay(c.id));
  if (dayUnderPointer) return [dayUnderPointer];
  return closestCenter({
    ...args,
    droppableContainers: args.droppableContainers.filter((c) => !isDay(c.id)),
  });
};

interface ItineraryEditorProps {
  /** Viewing only: no dragging, adding, deleting or editing text and times. */
  readOnly?: boolean;
  days: TripDay[];
  embarkDate: string;
  selectedDay: number;
  distance: RouteInfo;
  duration: RouteInfo;
  onSelectDay: (index: number) => void;
  onAddDay: () => void;
  onDeleteDay: (index: number) => void;
  /** Replaces the whole list of days (reorder or moving places between days). */
  onChangeDays: (days: TripDay[], nextSelectedDay?: number) => void;
  onUpdatePlace: (dayIndex: number, placeIndex: number, patch: Partial<SchedulePlace>) => void;
  onDeletePlace: (dayIndex: number, placeIndex: number) => void;
}

function useDayLabel(embarkDate: string) {
  const { locale } = useI18n();
  return (index: number) => {
    const date = new Date(Date.parse(embarkDate) + index * DAY_MS);
    return {
      date: date.toLocaleDateString(locale, { month: 'numeric', day: 'numeric', timeZone: 'UTC' }),
      weekday: date.toLocaleDateString(locale, { weekday: 'short', timeZone: 'UTC' }),
    };
  };
}

function DayTab({
  day, index, active, label, onSelect, onDelete, deleteLabel, readOnly = false,
}: {
  day: TripDay; index: number; active: boolean; label: { date: string; weekday: string };
  onSelect: () => void; onDelete: () => void; deleteLabel: string; readOnly?: boolean;
}) {
  const {
    attributes, listeners, setNodeRef, transform, transition, isDragging, isOver,
  } = useSortable({ id: dayId(day), disabled: readOnly });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group relative shrink-0 touch-none',
        isDragging && 'z-[2] opacity-60',
      )}
    >
      <button
        type="button"
        onClick={onSelect}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...(readOnly ? {} : attributes)}
        // eslint-disable-next-line react/jsx-props-no-spreading
        {...(readOnly ? {} : listeners)}
        className={cn(
          `flex h-[64px] w-[88px] flex-col items-center justify-center rounded-[16px] border
          border-solid text-center transition-all active:cursor-grabbing`,
          active
            ? 'border-transparent bg-holo text-white shadow-glow'
            : 'border-border bg-card text-foreground hover:border-primary',
          isOver && !active && 'border-primary bg-primary/15 scale-[1.04]',
        )}
      >
        <span className={cn('text-[11px] font-bold uppercase tracking-[0.08em]', active ? 'text-white/85' : 'text-brand')}>
          {`Day ${index + 1}`}
        </span>
        <span className="text-[15px] font-bold leading-tight">{label.date}</span>
        <span className={cn('text-[11px]', active ? 'text-white/80' : 'text-muted-foreground')}>{label.weekday}</span>
      </button>
      {!readOnly && (
        <button
          type="button"
          aria-label={deleteLabel}
          title={deleteLabel}
          onClick={onDelete}
          className={`absolute -right-[6px] -top-[6px] hidden h-[22px] w-[22px] items-center justify-center rounded-full
            border-0 bg-pink text-white cursor-pointer shadow-card group-hover:inline-flex`}
        >
          <X className="size-[13px]" />
        </button>
      )}
    </div>
  );
}

function PlaceCard({
  place, index, onUpdate, onDelete, overlay = false, readOnly = false,
}: {
  place: SchedulePlace; index: number; overlay?: boolean; readOnly?: boolean;
  onUpdate?: (patch: Partial<SchedulePlace>) => void; onDelete?: () => void;
}) {
  const { t } = useI18n();
  const {
    attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging,
  } = useSortable({ id: place.localKey ?? `place-${index}`, disabled: overlay || readOnly });
  const mapsUrl = googleMapsUrl(place);

  return (
    <div
      ref={overlay ? undefined : setNodeRef}
      style={overlay ? undefined : { transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex items-stretch gap-[10px] rounded-[20px] bg-card p-[12px] pl-[6px] shadow-card outline outline-border transition-shadow',
        isDragging && 'opacity-30',
        overlay && 'rotate-[1.5deg] shadow-glow outline-primary',
      )}
    >
      {readOnly ? (
        <span className="w-[10px] shrink-0" aria-hidden="true" />
      ) : (
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={t('planner.dragHandle')}
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...attributes}
          // eslint-disable-next-line react/jsx-props-no-spreading
          {...listeners}
          className="flex w-[26px] shrink-0 cursor-grab touch-none items-center justify-center rounded-[8px] border-0 bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground active:cursor-grabbing"
        >
          <GripVertical className="size-[22px]" />
        </button>
      )}
      <span className="mt-[2px] inline-flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-full bg-holo text-[14px] font-bold text-white">
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <input
          value={place.place_title}
          readOnly={readOnly}
          placeholder={t('planner.namePlaceholder')}
          onChange={(e) => onUpdate?.({ place_title: e.target.value })}
          className="w-full rounded-[8px] border-0 bg-transparent px-[6px] py-[3px] text-[16px] font-bold text-foreground outline-none hover:bg-muted focus:bg-muted"
        />
        <input
          value={place.place_address}
          readOnly={readOnly}
          placeholder={t('planner.addressPlaceholder')}
          onChange={(e) => onUpdate?.({ place_address: e.target.value })}
          className="w-full truncate rounded-[8px] border-0 bg-transparent px-[6px] py-[2px] text-[13px] text-muted-foreground outline-none hover:bg-muted focus:bg-muted"
        />
        <div className="ml-[4px] mt-[6px] inline-flex items-center gap-[6px] rounded-full bg-muted px-[10px] py-[4px] text-[13px] font-semibold text-foreground">
          <Clock className="size-[13px] text-brand" />
          <input
            type="number"
            min={0}
            max={1440}
            step={15}
            readOnly={readOnly}
            value={place.stay_time}
            aria-label={t('planner.minUnit')}
            onChange={(e) => onUpdate?.({ stay_time: Math.min(1440, Number(e.target.value) || 0) })}
            className="w-[44px] border-0 bg-transparent p-0 text-right font-semibold text-foreground outline-none"
          />
          {t('planner.minUnit')}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-center justify-between gap-[6px]">
        {mapsUrl && (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title={t('planner.openInMaps')}
            aria-label={`${t('planner.openInMaps')}: ${place.place_title}`}
            className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full text-brand hover:bg-muted"
          >
            <MapPin className="size-[17px]" />
          </a>
        )}
        {!readOnly && (
          <button
            type="button"
            aria-label={t('planner.deletePlace')}
            title={t('planner.deletePlace')}
            onClick={onDelete}
            className="inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border-0 bg-transparent text-muted-foreground cursor-pointer hover:bg-pink hover:text-white"
          >
            <Trash2 className="size-[16px]" />
          </button>
        )}
      </div>
    </div>
  );
}

function Leg({ distance, duration }: { distance?: string; duration?: string }) {
  if (!distance && !duration) return <div className="mx-auto h-[14px] w-[2px] bg-border" />;
  return (
    <div className="flex items-center gap-[10px] py-[2px] pl-[48px] text-[13px] font-semibold text-muted-foreground">
      <span className="h-[22px] w-[2px] rounded-full bg-border" />
      <Car className="size-[17px]" />
      <span>{distance}</span>
      <span>·</span>
      <span>{duration}</span>
    </div>
  );
}

/** Day tabs plus the selected day's stops, all reorderable by drag and drop. */
export default function ItineraryEditor({
  readOnly = false, days, embarkDate, selectedDay, distance, duration, onSelectDay, onAddDay,
  onDeleteDay, onChangeDays, onUpdatePlace, onDeletePlace,
}: ItineraryEditorProps) {
  const { t } = useI18n();
  const dayLabel = useDayLabel(embarkDate);
  const [activeId, setActiveId] = useState<string>();
  // Always the same sensors (dnd-kit warns if their number changes). In read-only mode
  // no drag handle is rendered, so nothing can start a drag.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const places = days[selectedDay]?.places ?? [];
  const activePlaceIndex = places.findIndex((p) => p.localKey === activeId);

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveId(undefined);
    if (!over || active.id === over.id) return;
    const activeKey = String(active.id);
    const overKey = String(over.id);

    // Reordering days; keep the same day selected.
    if (activeKey.startsWith('day-')) {
      const from = days.findIndex((d) => dayId(d) === activeKey);
      const to = days.findIndex((d) => dayId(d) === overKey);
      if (from < 0 || to < 0) return;
      const selectedKey = days[selectedDay]?.key;
      const next = arrayMove(days, from, to);
      onChangeDays(next, next.findIndex((d) => d.key === selectedKey));
      return;
    }

    const from = places.findIndex((p) => p.localKey === activeKey);
    if (from < 0) return;

    // A stop dropped onto another day's tab moves to the end of that day.
    if (overKey.startsWith('day-')) {
      const target = days.findIndex((d) => dayId(d) === overKey);
      if (target < 0 || target === selectedDay) return;
      const moved = places[from];
      onChangeDays(days.map((day, i) => {
        if (i === selectedDay) return { ...day, places: places.filter((_, j) => j !== from) };
        if (i === target) return { ...day, places: [...day.places, moved] };
        return day;
      }));
      return;
    }

    const to = places.findIndex((p) => p.localKey === overKey);
    if (to < 0) return;
    onChangeDays(days.map((day, i) => (
      i === selectedDay ? { ...day, places: arrayMove(places, from, to) } : day
    )));
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={(event) => handleDragStart(event)}
      onDragEnd={(event) => handleDragEnd(event)}
      onDragCancel={() => setActiveId(undefined)}
    >
      <div className="flex items-center gap-[10px] overflow-x-auto px-[20px] py-[10px] [scrollbar-width:thin]">
        <SortableContext items={days.map(dayId)} strategy={horizontalListSortingStrategy}>
          {days.map((day, index) => (
            <DayTab
              key={dayId(day)}
              day={day}
              index={index}
              active={index === selectedDay}
              label={dayLabel(index)}
              onSelect={() => onSelectDay(index)}
              onDelete={() => onDeleteDay(index)}
              deleteLabel={t('planner.deleteDay')}
              readOnly={readOnly}
            />
          ))}
        </SortableContext>
        {!readOnly && (
          <button
            type="button"
            onClick={onAddDay}
            aria-label={t('planner.addDay')}
            title={t('planner.addDay')}
            className="inline-flex h-[64px] w-[52px] shrink-0 items-center justify-center rounded-[16px] border border-dashed border-border bg-transparent text-muted-foreground cursor-pointer hover:border-primary hover:text-brand"
          >
            <Plus className="size-[20px]" />
          </button>
        )}
      </div>

      {!readOnly && (
        <p className="m-0 px-[22px] pb-[6px] text-left text-[12px] text-muted-foreground">{t('planner.dragHint')}</p>
      )}

      <div className="flex flex-col px-[16px] pb-[16px]">
        {places.length === 0 && (
          <p className="m-0 rounded-[18px] border border-dashed border-border px-[16px] py-[28px] text-center text-[14px] text-muted-foreground">
            {t('planner.emptyDay')}
          </p>
        )}
        <SortableContext items={places.map((p, i) => p.localKey ?? `place-${i}`)} strategy={verticalListSortingStrategy}>
          {places.map((place, index) => (
            <React.Fragment key={place.localKey ?? `place-${index}`}>
              {index > 0 && (
                <Leg
                  distance={distance[selectedDay]?.[index - 1]}
                  duration={duration[selectedDay]?.[index - 1]}
                />
              )}
              <PlaceCard
                place={place}
                index={index}
                readOnly={readOnly}
                onUpdate={(patch) => onUpdatePlace(selectedDay, index, patch)}
                onDelete={() => onDeletePlace(selectedDay, index)}
              />
            </React.Fragment>
          ))}
        </SortableContext>
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: 'cubic-bezier(0.2, 0, 0, 1)' }}>
        {activePlaceIndex >= 0 ? (
          <PlaceCard place={places[activePlaceIndex]} index={activePlaceIndex} overlay />
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
