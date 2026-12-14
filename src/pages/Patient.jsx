import { useState } from 'react';
import { Field, AppointmentTable, Updates, toOptions, asOptions } from '../components.jsx';
import { SLOTS, today, slotError, isFuture } from '../data.js';

const mine = (app) => app.db.appointments.filter((a) => a.patientId === app.user.id);
const isUpcoming = (a) => a.status === 'Booked' && isFuture(a.date, a.time);

export function PatientDashboard({ app }) {
  return (
    <>
      <h1>Welcome, {app.user.name}</h1>
      <a className="button" href="#/patient/book">Book an appointment</a>
      <h2>Upcoming appointments</h2>
      <AppointmentTable db={app.db} list={mine(app).filter(isUpcoming)} />
      <Updates items={app.db.updates.filter((u) => u.patientId === app.user.id)} />
    </>
  );
}

export function BookAppointment({ app, param }) {
  const old = mine(app).find((a) => a.id === param && isUpcoming(a));
  const [form, setForm] = useState(old || { serviceId: '', dentistId: '', date: '', time: '', note: '', visitNote: '' });
  const [error, setError] = useState('');

  // Changing the service, dentist or date clears the chosen time
  const set = (key) => (e) =>
    setForm({ ...form, [key]: e.target.value, ...(key === 'note' ? {} : { time: '' }) });

  const candidate = (time) => ({ ...form, time, patientId: app.user.id, status: 'Booked' });
  const ready = form.serviceId && form.dentistId && form.date;
  const free = ready
    ? SLOTS.filter((t) => isFuture(form.date, t) && !slotError(app.db, candidate(t)))
    : [];

    const submit = async (e) => {
    e.preventDefault();
    if (!free.includes(form.time)) return setError('Please choose a free time.');
    const problem = await app.save('appointments', candidate(form.time));
    if (problem) return setError(problem);
    app.go('/patient/appointments');
  };

  return (
    <form className="card" onSubmit={submit}>
      <h1>{old ? 'Reschedule appointment' : 'Book an appointment'}</h1>
      <Field label="1. Service" required options={toOptions(app.db.services)} value={form.serviceId} onChange={set('serviceId')} />
      <Field label="2. Dentist" required options={toOptions(app.db.users.filter((u) => u.role === 'dentist'))}
        value={form.dentistId} onChange={set('dentistId')} />
      <Field label="3. Date" type="date" required min={today} value={form.date} onChange={set('date')} />
      {ready && (free.length ? (
        <Field label="4. Free time" required options={asOptions(free)} value={form.time}
          onChange={(e) => setForm({ ...form, time: e.target.value })} />
      ) : <p>No free times on this date. The clinic is closed on Sundays.</p>)}
      <Field label="Note for the dentist (optional)" maxLength={200} value={form.note} onChange={set('note')} />
      {error && <p className="error" role="alert">{error}</p>}
      <button>{old ? 'Save new time' : 'Confirm booking'}</button>
    </form>
  );
}

export function MyAppointments({ app }) {
  const cancel = (a) => {
    if (window.confirm('Cancel this appointment?')) app.save('appointments', { ...a, status: 'Cancelled' });
  };
  return (
    <>
      <h1>My appointments</h1>
      <h2>Upcoming</h2>
      <AppointmentTable db={app.db} list={mine(app).filter(isUpcoming)} actions={(a) => (
        <>
          <button className="secondary" onClick={() => app.go(`/patient/book?${a.id}`)}>Reschedule</button>
          <button className="danger" onClick={() => cancel(a)}>Cancel</button>
        </>
      )} />
      <h2>History and other visits</h2>
      <AppointmentTable db={app.db} list={mine(app).filter((a) => !isUpcoming(a))} />
    </>
  );
}

export function Profile({ app }) {
  const [form, setForm] = useState(app.user);
  const [saved, setSaved] = useState(false);
  const bind = (key) => ({
    value: form[key],
    onChange: (e) => { setForm({ ...form, [key]: e.target.value }); setSaved(false); },
  });
  return (
        <form className="card narrow" onSubmit={async (e) => { e.preventDefault(); setSaved(!(await app.save('users', form))); }}>
      <h1>My profile</h1>
      <Field label="Full name" required {...bind('name')} />
      <Field label="Phone" type="tel" required {...bind('phone')} />
      <Field label="Email" value={form.email} disabled />
      <button>Save changes</button>
      {saved && <p className="success" role="status">Profile saved.</p>}
    </form>
  );
}