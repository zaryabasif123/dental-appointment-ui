import { useState } from 'react';
import { nameOf } from './data.js';

export const toOptions = (list) => list.map((x) => ({ value: x.id, label: x.name }));
export const asOptions = (list) => list.map((x) => ({ value: x, label: x }));

export function Field({ label, options, ...props }) {
  return (
    <label className="field">
      {label}
      {options ? (
        <select {...props}>
          <option value="">Choose...</option>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      ) : <input {...props} />}
    </label>
  );
}

export function Table({ headings, rows, empty = 'Nothing to show yet.' }) {
  if (!rows.length) return <p className="card">{empty}</p>;
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{headings.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.key}>{row.cells.map((cell, i) => <td key={i}>{cell}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AppointmentTable({ db, list, actions, showVisitNote }) {
  const sorted = [...list].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  return (
    <Table
      empty="No appointments found."
      headings={['Date', 'Time', 'Patient', 'Dentist', 'Service', 'Status', ...(actions ? ['Actions'] : [])]}
      rows={sorted.map((a) => ({
        key: a.id,
        cells: [
          a.date, a.time, nameOf(db.users, a.patientId), nameOf(db.users, a.dentistId),
          <>
            {nameOf(db.services, a.serviceId)}
            {a.note && <small>Booking note: {a.note}</small>}
            {showVisitNote && a.visitNote && <small>Visit note: {a.visitNote}</small>}
          </>,
          <span className={`badge ${a.status.split(' ')[0]}`}>{a.status}</span>,
          ...(actions ? [<div className="row">{actions(a)}</div>] : []),
        ],
      }))}
    />
  );
}

export function Updates({ items }) {
  return (
    <section className="card" aria-live="polite">
      <h2>Recent updates</h2>
      {items.length
        ? <ul>{items.slice(0, 5).map((u) => <li key={u.id}>{u.text}</li>)}</ul>
        : <p>Booking and status changes will appear here.</p>}
    </section>
  );
}

export function CrudPage({ title, items, fields, columns, blank = {}, onSave, onDelete }) {
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const shown = items.filter((item) =>
    columns.map((c) => c.show(item)).join(' ').toLowerCase().includes(query.toLowerCase()));

  const open = (value) => { setForm(value); setError(''); };

    const submit = async (e) => {
    e.preventDefault();
    const problem = await onSave(form);
    setError(problem || '');
    if (!problem) setForm(null);
  };

  return (
    <>
      <h1>{title}</h1>
      <div className="row">
        <button onClick={() => open({ ...blank })}>Add new</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {form && (
        <form className="card" onSubmit={submit}>
          <h2>{form.id ? 'Edit record' : 'New record'}</h2>
          <div className="grid">
            {fields.map(({ optional, ...f }) => (
              <Field key={f.name} {...f} required={!optional} value={form[f.name] ?? ''}
                onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
            ))}
          </div>
          <div className="row">
            <button>Save</button>
            <button type="button" className="secondary" onClick={() => open(null)}>Close</button>
          </div>
        </form>
      )}
      <Field label="Search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      <Table
        headings={[...columns.map((c) => c.label), 'Actions']}
        rows={shown.map((item) => ({
          key: item.id,
          cells: [
            ...columns.map((c) => c.show(item)),
            <div className="row">
                            <button className="danger" onClick={async () => {
                if (window.confirm('Delete this record?')) setError((await onDelete(item.id)) || '');
              }}>Delete</button>
            </div>,
          ],
        }))}
      />
    </>
  );
}