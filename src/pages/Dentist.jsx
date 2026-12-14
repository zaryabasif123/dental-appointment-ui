import { useState } from 'react';
import { Field, AppointmentTable, Updates } from '../components.jsx';
import { today, nameOf } from '../data.js';

const mine = (app) => app.db.appointments.filter((a) => a.dentistId === app.user.id);

export function DentistSchedule({ app }) {
  const [date, setDate] = useState(today);
  const [editing, setEditing] = useState(null);
  const setStatus = (a, status) => app.save('appointments', { ...a, status });

  return (
    <>
      <h1>{app.user.name}: schedule</h1>
      <Field label="Date" type="date" value={date} onChange={(e) => { setDate(e.target.value); setEditing(null); }} />
      <AppointmentTable db={app.db} showVisitNote list={mine(app).filter((a) => a.date === date)} actions={(a) => (
        <>
          {a.status === 'Booked' && a.date <= today && (
            <>
              <button onClick={() => setStatus(a, 'Checked in')}>Check in</button>
              <button className="secondary" onClick={() => setStatus(a, 'Missed')}>Missed</button>
            </>
          )}
          {a.status === 'Checked in' && <button onClick={() => setStatus(a, 'Completed')}>Complete</button>}
          {a.status !== 'Cancelled' && <button className="secondary" onClick={() => setEditing(a)}>Visit note</button>}
        </>
      )} />
      {editing && (
        <form className="card" onSubmit={(e) => { e.preventDefault(); app.save('appointments', editing); setEditing(null); }}>
          <Field label={`Visit note for ${nameOf(app.db.users, editing.patientId)}`} maxLength={300}
            value={editing.visitNote || ''} onChange={(e) => setEditing({ ...editing, visitNote: e.target.value })} />
          <button>Save note</button>
        </form>
      )}
      <Updates items={app.db.updates.filter((u) => u.dentistId === app.user.id)} />
    </>
  );
}

export function DentistPatients({ app }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const ids = new Set(mine(app).map((a) => a.patientId));
  const patients = app.db.users.filter((u) => ids.has(u.id) && u.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <h1>My patients</h1>
      <Field label="Search by name" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <div className="row">
        {patients.map((p) => <button key={p.id} className="secondary" onClick={() => setSelected(p)}>{p.name}</button>)}
        {!patients.length && <p>No patients found.</p>}
      </div>
      {selected && (
        <>
          <h2>History: {selected.name}</h2>
          <p>Phone: {selected.phone}</p>
          <AppointmentTable db={app.db} showVisitNote list={mine(app).filter((a) => a.patientId === selected.id)} />
        </>
      )}
    </>
  );
}