"use client";

import { useEffect, useState } from "react";
import {
  DayRecord,
  PRAYERS,
  PrayerName,
  WATER_GOAL_ML,
  calcStreak,
  completionPercent,
  emptyDay,
  isDayComplete,
  loadAllDays,
  loadDay,
  saveDay,
  todayKey,
} from "@/lib/storage";
import {
  Droplets,
  Dumbbell,
  Moon,
  ShowerHead,
  AlarmClock,
  BookOpen,
  Code2,
  Pill,
  Ban,
  Flame,
  CalendarDays,
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronRight,
  Trophy,
} from "lucide-react";

// ─── Ring progress ────────────────────────────────────────────────────────────
function Ring({ pct }: { pct: number }) {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;
  const color = pct === 100 ? "#10b981" : pct >= 60 ? "#f59e0b" : "#6b7280";
  return (
    <svg width={136} height={136} className="rotate-[-90deg]">
      <circle cx={68} cy={68} r={r} fill="none" stroke="#2a2a3a" strokeWidth={10} />
      <circle
        cx={68} cy={68} r={r} fill="none"
        stroke={color} strokeWidth={10}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.5s ease" }}
      />
    </svg>
  );
}

// ─── Habit card ───────────────────────────────────────────────────────────────
function HabitCard({
  icon,
  label,
  checked,
  onClick,
  accent = "#f59e0b",
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  checked: boolean;
  onClick: () => void;
  accent?: string;
  sub?: React.ReactNode;
}) {
  return (
    <div
      onClick={onClick}
      className="flex items-start gap-3 p-4 rounded-2xl cursor-pointer select-none transition-all duration-200 active:scale-95"
      style={{
        background: checked ? `${accent}15` : "#1a1a26",
        border: `1.5px solid ${checked ? accent : "#2a2a3a"}`,
      }}
    >
      <div
        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5"
        style={{ background: checked ? `${accent}25` : "#12121a", color: checked ? accent : "#6b7280" }}
      >
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-sm" style={{ color: checked ? "#f0f0f5" : "#9ca3af" }}>
            {label}
          </span>
          {checked ? (
            <CheckCircle2 size={18} style={{ color: accent, flexShrink: 0 }} />
          ) : (
            <Circle size={18} style={{ color: "#3a3a4a", flexShrink: 0 }} />
          )}
        </div>
        {sub}
      </div>
    </div>
  );
}

// ─── Water tracker ────────────────────────────────────────────────────────────
function WaterTracker({ ml, onChange }: { ml: number; onChange: (ml: number) => void }) {
  const steps = [250, 500, 750, 1000, 1250, 1500, 1750, 2000, 2250, 2500, 2750, 3000];
  const pct = Math.min((ml / WATER_GOAL_ML) * 100, 100);
  const color = pct >= 100 ? "#10b981" : "#3b82f6";

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium" style={{ color: "#6b7280" }}>
          {ml} ml / {WATER_GOAL_ML} ml
        </span>
        <span className="text-xs font-bold" style={{ color }}>
          {Math.round(pct)}%
        </span>
      </div>
      <div className="w-full h-2 rounded-full mb-3" style={{ background: "#2a2a3a" }}>
        <div
          className="h-2 rounded-full transition-all duration-300"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {steps.map((s) => (
          <button
            key={s}
            onClick={() => onChange(s)}
            className="px-2 py-1 rounded-lg text-xs font-medium transition-all"
            style={{
              background: ml >= s ? `${color}25` : "#12121a",
              border: `1px solid ${ml >= s ? color : "#2a2a3a"}`,
              color: ml >= s ? color : "#6b7280",
            }}
          >
            {s >= 1000 ? `${s / 1000}L` : `${s}ml`}
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Prayer row ───────────────────────────────────────────────────────────────
function PrayerRow({
  prayers,
  onChange,
}: {
  prayers: Record<PrayerName, boolean>;
  onChange: (p: PrayerName, val: boolean) => void;
}) {
  return (
    <div className="flex gap-2 flex-wrap" onClick={(e) => e.stopPropagation()}>
      {PRAYERS.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p, !prayers[p])}
          className="flex-1 min-w-[60px] py-2 rounded-xl text-xs font-bold transition-all"
          style={{
            background: prayers[p] ? "#f59e0b20" : "#12121a",
            border: `1.5px solid ${prayers[p] ? "#f59e0b" : "#2a2a3a"}`,
            color: prayers[p] ? "#f59e0b" : "#6b7280",
          }}
        >
          {prayers[p] ? "✓" : ""} {p}
        </button>
      ))}
    </div>
  );
}

// ─── Calendar day cell ────────────────────────────────────────────────────────
function CalCell({
  day, isToday, isSelected, onClick,
}: {
  day: DayRecord; isToday: boolean; isSelected: boolean; onClick: () => void;
}) {
  const pct = completionPercent(day);
  const done = isDayComplete(day);
  const color = done ? "#10b981" : pct > 0 ? "#f59e0b" : "#3a3a4a";
  const [, mm, dd] = day.date.split("-");

  return (
    <div
      onClick={onClick}
      className="flex flex-col items-center gap-1 p-2 rounded-xl cursor-pointer transition-all active:scale-90"
      style={{
        background: isSelected ? "#f59e0b20" : isToday ? "#1a1a26" : "transparent",
        border: isSelected ? "1.5px solid #f59e0b" : isToday ? "1.5px solid #2a2a3a" : "1.5px solid transparent",
      }}
    >
      <span className="text-[10px]" style={{ color: "#6b7280" }}>
        {mm}/{dd}
      </span>
      <div
        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold"
        style={{ background: `${color}25`, color }}
      >
        {done ? "✓" : pct > 0 ? `${pct}` : "—"}
      </div>
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function Home() {
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [day, setDay] = useState<DayRecord>(emptyDay(todayKey()));
  const [allDays, setAllDays] = useState<DayRecord[]>([]);
  const [view, setView] = useState<"today" | "history">("today");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDay(loadDay(selectedDate));
    setAllDays(loadAllDays());
  }, [selectedDate]);

  function shiftDate(delta: number) {
    const d = new Date(selectedDate + "T12:00:00");
    d.setDate(d.getDate() + delta);
    const next = d.toISOString().slice(0, 10);
    if (next <= todayKey()) setSelectedDate(next);
  }

  function update(patch: Partial<DayRecord>) {
    const next = { ...day, ...patch };
    setDay(next);
    saveDay(next);
    setAllDays(loadAllDays());
  }

  function toggleBool(field: keyof DayRecord) {
    if (typeof day[field] !== "boolean") return;
    update({ [field]: !day[field] } as Partial<DayRecord>);
  }

  function setPrayer(p: PrayerName, val: boolean) {
    update({ prayers: { ...day.prayers, [p]: val } });
  }

  if (!mounted) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Flame size={32} className="text-amber-500 animate-pulse" />
      </div>
    );
  }

  const pct = completionPercent(day);
  const streak = calcStreak(allDays);
  const allPrayersDone = PRAYERS.every((p) => day.prayers[p]);
  const prayerCount = PRAYERS.filter((p) => day.prayers[p]).length;
  const complete = isDayComplete(day);

  // Calendar: last 30 days
  const calDays: string[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    calDays.push(d.toISOString().slice(0, 10));
  }

  return (
    <div className="min-h-screen" style={{ background: "#0a0a0f" }}>
      <div className="max-w-md mx-auto px-4 pb-20 pt-6">

        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black tracking-tight" style={{ color: "#f0f0f5" }}>
              75 Hard 🔥
            </h1>
            <p className="text-xs mt-0.5" style={{ color: "#6b7280" }}>
              {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </p>
          </div>
          <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "#1a1a26" }}>
            <Flame size={16} style={{ color: streak > 0 ? "#f59e0b" : "#3a3a4a" }} />
            <span className="font-black text-lg" style={{ color: streak > 0 ? "#f59e0b" : "#6b7280" }}>
              {streak}
            </span>
            <span className="text-xs" style={{ color: "#6b7280" }}>day streak</span>
          </div>
        </div>

        {/* Date navigation (shown in today view) */}
        {view === "today" && (
          <div className="flex items-center justify-between mb-5 px-1">
            <button
              onClick={() => shiftDate(-1)}
              className="w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-90"
              style={{ background: "#1a1a26", color: "#9ca3af" }}
            >
              <ChevronLeft size={18} />
            </button>
            <div className="text-center">
              <p className="text-sm font-bold" style={{ color: "#f0f0f5" }}>
                {new Date(selectedDate + "T12:00:00").toLocaleDateString("en-US", {
                  weekday: "long", month: "short", day: "numeric",
                })}
              </p>
              {selectedDate !== todayKey() && (
                <button
                  onClick={() => setSelectedDate(todayKey())}
                  className="text-xs mt-0.5 underline"
                  style={{ color: "#f59e0b" }}
                >
                  Back to today
                </button>
              )}
              {selectedDate === todayKey() && (
                <span className="text-xs" style={{ color: "#6b7280" }}>Today</span>
              )}
            </div>
            <button
              onClick={() => shiftDate(1)}
              className="w-9 h-9 flex items-center justify-center rounded-xl transition-all active:scale-90"
              style={{
                background: selectedDate < todayKey() ? "#1a1a26" : "#12121a",
                color: selectedDate < todayKey() ? "#9ca3af" : "#3a3a4a",
                cursor: selectedDate < todayKey() ? "pointer" : "not-allowed",
              }}
              disabled={selectedDate >= todayKey()}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}

        {/* Nav */}
        <div className="flex gap-2 mb-6 p-1 rounded-2xl" style={{ background: "#12121a" }}>
          {(["today", "history"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className="flex-1 py-2.5 rounded-xl text-sm font-semibold capitalize transition-all flex items-center justify-center gap-2"
              style={{
                background: view === v ? "#f59e0b" : "transparent",
                color: view === v ? "#0a0a0f" : "#6b7280",
              }}
            >
              {v === "today" ? <CalendarDays size={15} /> : <Trophy size={15} />}
              {v}
            </button>
          ))}
        </div>

        {/* ── TODAY VIEW ── */}
        {view === "today" && (
          <>
            {/* Ring */}
            <div className="flex flex-col items-center mb-6">
              <div className="relative">
                <Ring pct={pct} />
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="text-3xl font-black"
                    style={{ color: pct === 100 ? "#10b981" : "#f0f0f5" }}
                  >
                    {pct}%
                  </span>
                  <span className="text-xs mt-0.5" style={{ color: "#6b7280" }}>
                    {selectedDate === todayKey() ? "today" : "that day"}
                  </span>
                </div>
              </div>
              {complete && (
                <div
                  className="mt-2 px-4 py-1.5 rounded-full text-sm font-bold"
                  style={{ background: "#10b98120", color: "#10b981", border: "1px solid #10b981" }}
                >
                  Day Complete! 🎉
                </div>
              )}
            </div>

            {/* Habits */}
            <div className="flex flex-col gap-3">

              {/* Wake up */}
              <HabitCard
                icon={<AlarmClock size={18} />}
                label="Wake up at 6 AM"
                checked={day.wakeUp6am}
                onClick={() => toggleBool("wakeUp6am")}
                accent="#f59e0b"
              />

              {/* Cold shower */}
              <HabitCard
                icon={<ShowerHead size={18} />}
                label="Cold Shower"
                checked={day.coldShower}
                onClick={() => toggleBool("coldShower")}
                accent="#3b82f6"
              />

              {/* Prayers */}
              <HabitCard
                icon={<Moon size={18} />}
                label={`Pray 5 Times — ${prayerCount}/5`}
                checked={allPrayersDone}
                onClick={() => {}}
                accent="#a78bfa"
                sub={
                  <div className="mt-2">
                    <PrayerRow prayers={day.prayers} onChange={setPrayer} />
                  </div>
                }
              />

              {/* Water */}
              <HabitCard
                icon={<Droplets size={18} />}
                label={`3L Water — ${day.waterMl}ml`}
                checked={day.waterMl >= WATER_GOAL_ML}
                onClick={() => {}}
                accent="#3b82f6"
                sub={
                  <div className="mt-2">
                    <WaterTracker ml={day.waterMl} onChange={(ml) => update({ waterMl: ml })} />
                  </div>
                }
              />

              {/* Creatine */}
              <HabitCard
                icon={<Pill size={18} />}
                label="Take Creatine"
                checked={day.creatine}
                onClick={() => toggleBool("creatine")}
                accent="#10b981"
              />

              {/* No alcohol */}
              <HabitCard
                icon={<Ban size={18} />}
                label="No Alcohol"
                checked={day.noAlcohol}
                onClick={() => toggleBool("noAlcohol")}
                accent="#ef4444"
              />

              {/* No porn */}
              <HabitCard
                icon={<Ban size={18} />}
                label="No Porn"
                checked={day.noPorn}
                onClick={() => toggleBool("noPorn")}
                accent="#ef4444"
              />

              {/* Workout */}
              <HabitCard
                icon={<Dumbbell size={18} />}
                label="Workout"
                checked={day.workout}
                onClick={() => toggleBool("workout")}
                accent="#f59e0b"
              />

              {/* French */}
              <HabitCard
                icon={<BookOpen size={18} />}
                label="Study French 🇫🇷"
                checked={day.studyFrench}
                onClick={() => toggleBool("studyFrench")}
                accent="#ef4444"
              />

              {/* Coding */}
              <HabitCard
                icon={<Code2 size={18} />}
                label="Study Coding 💻"
                checked={day.studyCoding}
                onClick={() => toggleBool("studyCoding")}
                accent="#8b5cf6"
              />
            </div>
          </>
        )}

        {/* ── HISTORY VIEW ── */}
        {view === "history" && (
          <>
            <div
              className="p-4 rounded-2xl mb-4"
              style={{ background: "#12121a", border: "1.5px solid #2a2a3a" }}
            >
              <p className="text-xs mb-3 font-semibold uppercase tracking-widest" style={{ color: "#6b7280" }}>
                Last 30 Days
              </p>
              <div className="grid grid-cols-7 gap-1">
                {calDays.map((date) => {
                  const record = allDays.find((d) => d.date === date) ?? emptyDay(date);
                  return (
                    <CalCell
                      key={date}
                      day={record}
                      isToday={date === todayKey()}
                      isSelected={date === selectedDate}
                      onClick={() => { setSelectedDate(date); setView("today"); }}
                    />
                  );
                })}
              </div>
              <p className="text-xs mt-3 text-center" style={{ color: "#6b7280" }}>
                Tap any day to edit it
              </p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-3">
              {[
                {
                  label: "Total Days Tracked",
                  value: allDays.filter((d) => completionPercent(d) > 0).length,
                  icon: <CalendarDays size={18} />,
                  color: "#f59e0b",
                },
                {
                  label: "Perfect Days",
                  value: allDays.filter(isDayComplete).length,
                  icon: <Trophy size={18} />,
                  color: "#10b981",
                },
                {
                  label: "Current Streak",
                  value: `${streak}d`,
                  icon: <Flame size={18} />,
                  color: streak > 0 ? "#f59e0b" : "#6b7280",
                },
                {
                  label: "Avg Completion",
                  value: allDays.length
                    ? `${Math.round(allDays.reduce((a, d) => a + completionPercent(d), 0) / allDays.length)}%`
                    : "—",
                  icon: <CheckCircle2 size={18} />,
                  color: "#a78bfa",
                },
              ].map(({ label, value, icon, color }) => (
                <div
                  key={label}
                  className="p-4 rounded-2xl"
                  style={{ background: "#1a1a26", border: "1.5px solid #2a2a3a" }}
                >
                  <div className="flex items-center gap-2 mb-2" style={{ color }}>
                    {icon}
                    <span className="text-xs font-medium" style={{ color: "#6b7280" }}>
                      {label}
                    </span>
                  </div>
                  <p className="text-2xl font-black" style={{ color: "#f0f0f5" }}>
                    {value}
                  </p>
                </div>
              ))}
            </div>

            {/* Recent days list */}
            <div className="mt-4 flex flex-col gap-2">
              <p className="text-xs font-semibold uppercase tracking-widest mb-1" style={{ color: "#6b7280" }}>
                Recent Days
              </p>
              {[...allDays].reverse().slice(0, 14).map((d) => {
                const pct = completionPercent(d);
                const done = isDayComplete(d);
                const color = done ? "#10b981" : pct > 0 ? "#f59e0b" : "#6b7280";
                return (
                  <div
                    key={d.date}
                    className="flex items-center justify-between px-4 py-3 rounded-xl"
                    style={{ background: "#1a1a26", border: "1.5px solid #2a2a3a" }}
                  >
                    <span className="text-sm" style={{ color: "#9ca3af" }}>
                      {new Date(d.date + "T12:00:00").toLocaleDateString("en-US", {
                        weekday: "short", month: "short", day: "numeric",
                      })}
                    </span>
                    <div className="flex items-center gap-2">
                      <div className="w-20 h-1.5 rounded-full" style={{ background: "#2a2a3a" }}>
                        <div
                          className="h-1.5 rounded-full"
                          style={{ width: `${pct}%`, background: color }}
                        />
                      </div>
                      <span className="text-xs font-bold w-8 text-right" style={{ color }}>
                        {done ? "✓" : `${pct}%`}
                      </span>
                    </div>
                  </div>
                );
              })}
              {allDays.length === 0 && (
                <p className="text-center text-sm py-8" style={{ color: "#6b7280" }}>
                  No history yet. Start tracking today! 💪
                </p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
