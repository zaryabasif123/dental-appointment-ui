import { useState } from 'react';
import { Field } from '../components.jsx';

function ServiceCards({ services }) {
  return (
    <div className="grid">
      {services.map((s) => (
        <article className="card service" key={s.id}>
          <span className="pill">{s.minutes} min</span>
          <h3>{s.name}</h3>
          <p>{s.description}</p>
          <div className="service-foot">
            <strong>PKR {Number(s.price).toLocaleString()}</strong>
            <a href="#/patient/book">Book now →</a>
          </div>
        </article>
      ))}
    </div>
  );
}

const STEPS = [
  ['Choose a service', 'See the length and price of each treatment before you book.'],
  ['Pick a time', 'Select your dentist, a date and one of the free times.'],
  ['Manage your visit', 'Reschedule or cancel online if your plans change.'],
];

const PORTALS = [
  ['Patients', 'Book visits and keep track of your appointments.'],
  ['Dentists', 'See your daily schedule and record visit notes.'],
  ['Reception', 'Manage bookings, services and dentists in one place.'],
];

export function Home({ app }) {
  return (
    <>
      <section className="hero">
        <div>
          <p className="eyebrow">Online dental appointments</p>
          <h1>Your best smile starts with an <em>easy booking.</em></h1>
          <p className="lead">Choose a treatment, pick your dentist and find a time that fits your day.</p>
          <div className="row">
            <a className="button large" href="#/patient/book">Book an appointment</a>
            <a className="button large outline" href="#/services">View services</a>
          </div>
          <ul className="ticks">
            <li>Clear prices</li>
            <li>Choose your dentist</li>
            <li>Reschedule online</li>
          </ul>
        </div>

        {/* Decorative picture of the booking screen */}
        <div className="hero-art" aria-hidden="true">
          <div className="preview">
            <small>Book your visit</small>
            <h3>Check-up</h3>
            <div className="doctor">
              <span className="avatar">AM</span>
              <div><strong>Dr. Ayesha Malik</strong><span>General Dentistry</span></div>
            </div>
            <div className="slots">
              {['09:30', '10:00', '11:30', '13:00', '14:30', '15:00'].map((t) => (
                <span key={t} className={t === '11:30' ? 'chosen' : ''}>{t}</span>
              ))}
            </div>
            <div className="fake-button">Confirm booking</div>
          </div>
        </div>
      </section>

      <section className="section">
        <p className="eyebrow">Treatments</p>
        <h2>Care for every smile</h2>
        <ServiceCards services={app.db.services.slice(0, 3)} />
      </section>

      <section className="section">
        <p className="eyebrow">How it works</p>
        <h2>Book in three steps</h2>
        <ol className="grid steps">
          {STEPS.map(([title, text], i) => (
            <li className="card" key={title}>
              <span className="number">{i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="band">
        <h2>One studio, three simple workspaces</h2>
        <div className="grid">
          {PORTALS.map(([title, text]) => (
            <div key={title}>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
        <a className="button large light" href="#/login">Log in to Dental Studio</a>
      </section>
    </>
  );
}

export function Services({ app }) {
  return (
    <section className="section">
      <p className="eyebrow">Treatments</p>
      <h1>Our services</h1>
      <ServiceCards services={app.db.services} />
    </section>
  );
}


export function Login({ app }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(await app.login(email.trim().toLowerCase(), password));
    setBusy(false);
  };

  return (
    <div className="card narrow">
      <h1>Welcome back</h1>
      <form onSubmit={submit}>
        <Field label="Email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Password" type="password" required minLength={8} autoComplete="current-password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="error" role="alert">{error}</p>}
        <button className="full" disabled={busy}>{busy ? 'Please wait...' : 'Log in'}</button>
      </form>
      <p><a href="#/register">New patient? Register</a></p>
    </div>
  );
}

export function Register({ app }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const bind = (key) => ({ required: true, value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });

  const submit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('The passwords do not match.');
    setError(await app.register({
      name: form.name,
      email: form.email.trim().toLowerCase(),
      phone: form.phone,
      password: form.password,
    }));
  };

  return (
    <form className="card narrow" onSubmit={submit}>
      <h1>Patient registration</h1>
      <Field label="Full name" {...bind('name')} />
      <Field label="Email" type="email" {...bind('email')} />
      <Field label="Phone" type="tel" {...bind('phone')} />
      <Field label="Password" type="password" minLength={8} autoComplete="new-password" {...bind('password')} />
      <Field label="Confirm password" type="password" autoComplete="new-password" {...bind('confirm')} />
      {error && <p className="error" role="alert">{error}</p>}
      <button className="full">Create account</button>
    </form>
  );
}