import { AppointmentTable, Updates, CrudPage, toOptions, asOptions } from '../components.jsx';
import { today, nameOf, slotError, STATUSES, SLOTS } from '../data.js';

const byRole = (app, role) => app.db.users.filter((u) => u.role === role);

export function AdminDashboard({ app }) {
  const todays = app.db.appointments.filter((a) => a.date === today);
  return (
    <>
      <h1>Reception dashboard</h1>
      <div className="grid">
        <div className="card"><span className="stat">{todays.length}</span>Today's appointments</div>
        {STATUSES.map((s) => (
          <div className="card" key={s}>
            <span className="stat">{todays.filter((a) => a.status === s).length}</span>{s} today
          </div>
        ))}
      </div>
      <h2>Today</h2>
      <AppointmentTable db={app.db} list={todays} />
      <Updates items={app.db.updates} />
    </>
  );
}

export function ManageAppointments({ app }) {
  const { db } = app;
  return (
    <CrudPage
      title="Manage appointments"
      items={db.appointments}
      blank={{ status: 'Booked', note: '', visitNote: '' }}
      fields={[
        { name: 'patientId', label: 'Patient', options: toOptions(byRole(app, 'patient')) },
        { name: 'dentistId', label: 'Dentist', options: toOptions(byRole(app, 'dentist')) },
        { name: 'serviceId', label: 'Service', options: toOptions(db.services) },
        { name: 'date', label: 'Date', type: 'date' },
        { name: 'time', label: 'Time', options: asOptions(SLOTS) },
        { name: 'status', label: 'Status', options: asOptions(STATUSES) },
        { name: 'note', label: 'Booking note', optional: true },
      ]}
      columns={[
        { label: 'Date', show: (a) => a.date },
        { label: 'Time', show: (a) => a.time },
        { label: 'Patient', show: (a) => nameOf(db.users, a.patientId) },
        { label: 'Dentist', show: (a) => nameOf(db.users, a.dentistId) },
        { label: 'Service', show: (a) => nameOf(db.services, a.serviceId) },
        { label: 'Status', show: (a) => a.status },
      ]}
                  onSave={(item) => slotError(db, item) || app.save('appointments', item)}
      onDelete={(id) => app.remove('appointments', id)}
    />
  );
}

export function ManageServices({ app }) {
  return (
    <CrudPage
      title="Manage services"
      items={app.db.services}
      fields={[
        { name: 'name', label: 'Service name' },
        { name: 'minutes', label: 'Duration (minutes)', options: asOptions(['30', '60', '90']) },
        { name: 'price', label: 'Price (PKR)', type: 'number', min: 0 },
        { name: 'description', label: 'Description' },
      ]}
      columns={[
        { label: 'Service', show: (s) => s.name },
        { label: 'Minutes', show: (s) => s.minutes },
        { label: 'Price (PKR)', show: (s) => s.price },
      ]}
                 onSave={(item) => app.save('services', item)}
      onDelete={(id) => app.remove('services', id)}
    />
  );
}

export function ManageDentists({ app }) {
  return (
    <CrudPage
      title="Manage dentists"
      items={byRole(app, 'dentist')}
      fields={[{ name: 'password', label: 'Password (required for new dentists)', type: 'password', minLength: 8, autoComplete: 'new-password', optional: true },
        { name: 'name', label: 'Full name' },
        { name: 'email', label: 'Email', type: 'email' },
        { name: 'phone', label: 'Phone', type: 'tel' },
        { name: 'specialty', label: 'Specialty' },
      ]}
      columns={[
        { label: 'Name', show: (d) => d.name },
        { label: 'Email', show: (d) => d.email },
        { label: 'Specialty', show: (d) => d.specialty },
      ]}
            onSave={(item) => app.save('users', { ...item, email: item.email.trim().toLowerCase(), role: 'dentist' })}
      onDelete={(id) => app.remove('users', id)}
    />
  );
}