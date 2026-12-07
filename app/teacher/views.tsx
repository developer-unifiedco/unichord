"use client";
import { useState } from "react";
import { Choice, Modal } from "../controls";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  GraduationCap,
  Music2,
} from "../icons";
import { Badge } from "../overview";
import { dateLabel, demoDate, errorMessage } from "../school-data";
import { Facts, Filter, Table } from "../school-admin/tables";
import {
  updateCampus,
  weekdays,
  type Lesson,
  type Student,
  type Teacher,
} from "../school-admin/records";
import {
  changeAvailability,
  completeLesson,
  mondayOf,
  offsetDay,
  teachingLoad,
  type Assignments,
} from "./teaching";
const formatShort = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const short = (iso: string) => formatShort.format(new Date(iso + "T12:00:00Z"));
const thisMonday = mondayOf(demoDate);
export function WeeklyTimetable({
  data,
  compact = false,
  open,
}: {
  data: Assignments;
  compact?: boolean;
  open: (l: Lesson) => void;
}) {
  const [week, setWeek] = useState(thisMonday);
  const days = weekdays.map((day, i) => ({ day, date: offsetDay(week, i) }));
  const lessons = data.lessons.filter(
    (l) => l.status !== "Cancelled" && l.date >= week && l.date <= days[6].date,
  );
  return (
    <section className="panel teacher-week">
      <div className="table-head">
        <div>
          <h2>Weekly timetable</h2>
          <small aria-live="polite">
            {short(week)} – {dateLabel(days[6].date)}
          </small>
        </div>
        <div className="teacher-week-nav">
          <button
            className="round"
            aria-label="Previous week"
            onClick={() => setWeek(offsetDay(week, -7))}
          >
            <ChevronLeft size={16} />
          </button>
          <button className="secondary" onClick={() => setWeek(thisMonday)}>
            This week
          </button>
          <button
            className="round"
            aria-label="Next week"
            onClick={() => setWeek(offsetDay(week, 7))}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      {lessons.length ? (
        <div className="teacher-days">
          {days.map(({ day, date }) => {
            const slots = lessons.filter((l) => l.date === date);
            return (
              <div
                className="teacher-day"
                key={day}
                data-today={date === demoDate || undefined}
              >
                <div className="teacher-date">
                  <span>{day}</span>
                  <b>{Number(date.slice(-2))}</b>
                </div>
                <div className="teacher-slots">
                  {slots.length ? (
                    slots.map((l) => (
                      <button
                        key={l.id}
                        onClick={() => open(l)}
                        className="teacher-slot"
                      >
                        <time>
                          {l.start}–{l.end}
                        </time>
                        <strong>{l.name}</strong>
                        <small>{l.room}</small>
                        {l.status === "Completed" && <small>Completed</small>}
                      </button>
                    ))
                  ) : (
                    <small className="teacher-free">No classes</small>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="empty">No classes scheduled this week.</p>
      )}
      <div className="teacher-week-foot">
        <small>
          {lessons.length} classes · {teachingLoad(lessons)} timetabled
        </small>
        {compact && (
          <a href="#classes" className="text-button">
            All assigned classes <ArrowRight size={14} />
          </a>
        )}
      </div>
    </section>
  );
}
type ViewProps = {
  data: Assignments;
  teacher: Teacher;
  open: (l: Lesson) => void;
};
export function TeacherOverview({ data, teacher, open }: ViewProps) {
  const week = data.lessons.filter(
    (l) =>
      l.date >= thisMonday &&
      l.date <= offsetDay(thisMonday, 6) &&
      l.status !== "Cancelled",
  );
  const next = data.lessons.find(
    (l) => l.status === "Scheduled" && l.date >= demoDate,
  );
  const done = week.filter((l) => l.status === "Completed");
  return (
    <div className="teacher-overview">
      <section className="panel teacher-next">
        <div className="row">
          <span>Next class</span>
          <i className="teacher-medallion">
            <Music2 size={20} />
          </i>
        </div>
        <h2>{next?.name ?? "No upcoming classes"}</h2>
        <p>
          {next
            ? dateLabel(next.date) + " · " + next.start + "–" + next.end
            : "Your assigned classes will appear here."}
        </p>
        {next && (
          <div className="teacher-next-foot">
            <small>{next.room}</small>
            <button className="secondary" onClick={() => open(next)}>
              Open class <ArrowUpRight size={14} />
            </button>
          </div>
        )}
      </section>
      <section className="panel teacher-figures" aria-label="Teaching totals">
        {[
          {
            label: "Classes this week",
            value: week.length,
            Icon: CalendarDays,
            target: "timetable",
          },
          {
            label: "Assigned students",
            value: data.students.length,
            Icon: GraduationCap,
            target: "students",
          },
          {
            label: "Timetabled hours",
            value: teachingLoad(week),
            Icon: CalendarClock,
            target: "hours",
          },
          {
            label: "Hours completed",
            value: teachingLoad(done),
            Icon: Clock3,
            target: "hours",
          },
        ].map(({ label, value, Icon, target }) => (
          <a key={label} className="metric" href={"#" + target}>
            <span className="metric-title">
              {label}
              <i>
                <Icon size={15} />
              </i>
            </span>
            <strong>{value}</strong>
          </a>
        ))}
      </section>
      <section className="panel teacher-availability-summary">
        <h2>Teaching availability</h2>
        <p className="teacher-time">
          {teacher.start} – {teacher.end}
        </p>
        <div
          className="teacher-day-dots"
          role="group"
          aria-label="Available teaching days"
        >
          {weekdays
            .filter((d) => teacher.days.includes(d))
            .map((d) => (
              <span key={d}>{d}</span>
            ))}
        </div>
        <a className="text-button" href="#availability">
          Manage availability <ArrowRight size={15} />
        </a>
      </section>
      <WeeklyTimetable data={data} compact open={open} />
    </div>
  );
}
export function ClassList({
  data,
  open,
}: {
  data: Assignments;
  open: (l: Lesson) => void;
}) {
  const [filter, set] = useState("All classes");
  return (
    <Table
      title="Assigned classes"
      rows={data.lessons.filter(
        (l) => filter === "All classes" || l.status === filter,
      )}
      tools={
        <Filter
          label="Class status"
          items={["All classes", "Scheduled", "Completed", "Cancelled"]}
          value={filter}
          set={set}
        />
      }
      search={(l) => [l.name, l.date, l.room, l.status].join(" ")}
      cols={[
        [
          "Class",
          (l) => (
            <button className="campus-link" onClick={() => open(l)}>
              {l.name}
            </button>
          ),
        ],
        ["Date", (l) => dateLabel(l.date)],
        ["Time", (l) => l.start + "–" + l.end],
        ["Room", (l) => l.room],
        ["Status", (l) => <Badge value={l.status} />],
      ]}
      empty="No assigned classes in this view."
    />
  );
}
export function StudentList({
  data,
  students = data.students,
}: {
  data: Assignments;
  students?: Student[];
}) {
  return (
    <Table
      title="Class roster"
      rows={students}
      search={(st) =>
        [
          st.name,
          ...data.courses
            .filter((c) => st.courseIds.includes(c.id))
            .map((c) => c.name),
        ].join(" ")
      }
      cols={[
        [
          "Student",
          (st) => (
            <a className="campus-link" href={"#students/" + st.id}>
              {st.name}
            </a>
          ),
        ],
        [
          "Assigned courses",
          (st) =>
            data.courses
              .filter((c) => st.courseIds.includes(c.id))
              .map((c) => c.name)
              .join(", "),
        ],
      ]}
      empty="No active students enrolled in your assigned courses."
    />
  );
}
export function StudentView({
  student,
  data,
  open,
}: {
  student: Student;
  data: Assignments;
  open: (l: Lesson) => void;
}) {
  const courses = data.courses.filter((c) => student.courseIds.includes(c.id));
  return (
    <>
      <Facts
        title="Student record"
        values={[
          ["Student", student.name],
          ["Enrollment", student.status],
          ["Courses with you", courses.map((c) => c.name).join(", ")],
        ]}
      />
      <ClassList
        data={{
          ...data,
          lessons: data.lessons.filter((l) =>
            student.courseIds.includes(l.courseId),
          ),
        }}
        open={open}
      />
    </>
  );
}
export function WorkingHours({ data }: { data: Assignments }) {
  const periods = Array.from(
    new Set([thisMonday, ...data.lessons.map((l) => mondayOf(l.date))]),
  )
    .sort()
    .reverse();
  const [week, set] = useState(thisMonday);
  const scheduled = data.lessons.filter(
    (l) => l.status !== "Cancelled" && mondayOf(l.date) === week,
  );
  const completed = scheduled.filter((l) => l.status === "Completed");
  return (
    <>
      <div className="campus-period">
        <Choice
          label="Teaching week"
          items={periods}
          searchable={periods.length > 7}
          value={week}
          getLabel={(d) => short(d) + " – " + dateLabel(offsetDay(d, 6))}
          onChange={set}
        />
      </div>
      <div className="campus-numbers">
        {[
          ["Timetabled", teachingLoad(scheduled)],
          ["Completed", teachingLoad(completed)],
          [
            "Remaining",
            teachingLoad(scheduled.filter((l) => l.status === "Scheduled")),
          ],
        ].map(([k, v]) => (
          <div className="panel" key={k}>
            <small>{k}</small>
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <section className="panel">
        <h2>Daily teaching hours</h2>
        <div className="table-scroll teacher-hours">
          <table>
            <thead>
              <tr>
                {["Day", "Classes", "Timetabled", "Completed"].map((t) => (
                  <th key={t} scope="col">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weekdays.map((day, i) => {
                const date = offsetDay(week, i),
                  ls = scheduled.filter((l) => l.date === date);
                return (
                  <tr key={date}>
                    <th scope="row">
                      {day} · {short(date)}
                    </th>
                    <td>{ls.length}</td>
                    <td>{teachingLoad(ls)}</td>
                    <td>
                      {teachingLoad(ls.filter((l) => l.status === "Completed"))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
export function Availability({
  teacher,
  edit,
}: {
  teacher: Teacher;
  edit: () => void;
}) {
  return (
    <section className="panel">
      <div className="table-head">
        <h2>Weekly availability</h2>
        <button className="primary" onClick={edit}>
          Edit availability
        </button>
      </div>
      <dl className="fact-list">
        {weekdays.map((day) => (
          <div key={day}>
            <dt>{day}</dt>
            <dd>
              {teacher.days.includes(day)
                ? teacher.start + "–" + teacher.end
                : "Unavailable"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
export function EditAvailability({
  schoolId,
  original,
  close,
  done,
}: {
  schoolId: string;
  original: Teacher;
  close: () => void;
  done: () => void;
}) {
  const [days, setDays] = useState(original.days),
    [start, setStart] = useState(original.start),
    [end, setEnd] = useState(original.end),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal title="Edit availability" close={close}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          try {
            await updateCampus(schoolId, (s) =>
              changeAvailability(s, original, days, start, end),
            );
            done();
          } catch (e) {
            setError(errorMessage(e));
            setBusy(false);
          }
        }}
      >
        <div className="field">
          <span>Available days</span>
          <div className="campus-chips">
            {weekdays
              .filter((d) => days.includes(d))
              .map((d) => (
                <button
                  key={d}
                  type="button"
                  className="secondary"
                  aria-label={"Remove " + d}
                  onClick={() => setDays(days.filter((day) => day !== d))}
                >
                  {d} ×
                </button>
              ))}
          </div>
          {days.length < 7 && (
            <Choice
              label="Add available day"
              value=""
              items={weekdays.filter((d) => !days.includes(d))}
              getLabel={(v) => v || "Add day"}
              onChange={(d) => setDays([...days, d])}
            />
          )}
        </div>
        <div className="form-pair">
          <label>
            Start time
            <input
              name="start"
              type="time"
              required
              value={start}
              onChange={(e) => setStart(e.target.value)}
            />
          </label>
          <label>
            End time
            <input
              name="end"
              type="time"
              required
              value={end}
              onChange={(e) => setEnd(e.target.value)}
            />
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save availability"}
        </button>
      </form>
    </Modal>
  );
}
export function ClassDetail({
  lesson,
  courseName,
  enrolled,
  schoolId,
  teacher,
  close,
  done,
}: {
  lesson: Lesson;
  courseName: string;
  enrolled: number;
  schoolId: string;
  teacher: Teacher;
  close: () => void;
  done: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <Modal title={lesson.name} close={close}>
      <div className="info">
        <dl className="fact-list">
          {[
            ["Course", courseName],
            ["Date", dateLabel(lesson.date)],
            ["Time", lesson.start + "–" + lesson.end],
            ["Room", lesson.room],
            ["Status", lesson.status],
            ["Enrolled students", enrolled],
          ].map(([key, v]) => (
            <div key={key}>
              <dt>{key}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="profile-actions">
          {lesson.status !== "Cancelled" && (
            <a
              className="secondary"
              href={"#roster/" + lesson.id}
              onClick={close}
            >
              View class roster <ArrowRight size={14} />
            </a>
          )}
          {lesson.status === "Scheduled" && lesson.date <= demoDate && (
            <button
              disabled={busy}
              className="primary"
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await updateCampus(schoolId, (s) =>
                    completeLesson(s, teacher.id, lesson),
                  );
                  done();
                } catch (e) {
                  setError(errorMessage(e));
                  setBusy(false);
                }
              }}
            >
              Mark completed
            </button>
          )}
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    </Modal>
  );
}
