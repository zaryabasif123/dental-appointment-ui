const dateFromNow = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  if (days !== 0 && d.getDay() === 0) d.setDate(d.getDate() + Math.sign(days));
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
};

export const today = dateFromNow(0);
export const STATUSES = ['Booked', 'Checked in', 'Completed', 'Missed', 'Cancelled'];
export const SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '12:30',
  '13:00', '13:30', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30'];

export const nameOf = (list, id) => list.find((x) => x.id === id)?.name || 'Unknown';
export const isFuture = (date, time) => new Date(`${date}T${time}`) > new Date();
const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// Returns a message if the time cannot be used, or '' if it is free
export function slotError(db, a) {
  if (a.status === 'Cancelled') return '';
  const length = (id) => Number(db.services.find((s) => s.id === id)?.minutes || 30);
  const start = minutes(a.time);
  const end = start + length(a.serviceId);
  if (new Date(`${a.date}T12:00`).getDay() === 0) return 'The clinic is closed on Sundays.';
  if (start < minutes('09:00') || end > minutes('17:00')) return 'The visit must fit between 09:00 and 17:00.';
  const clash = db.busy.some((o) =>
    o.id !== a.id && o.status !== 'Cancelled' && o.dentistId === a.dentistId && o.date === a.date &&
    start < minutes(o.time) + length(o.serviceId) && minutes(o.time) < end);
  return clash ? 'That dentist is already booked at this time.' : '';
}

const visit = (id, patientId, dentistId, serviceId, days, time, status, note = '', visitNote = '') =>
  ({ id, patientId, dentistId, serviceId, date: dateFromNow(days), time, status, note, visitNote });

export const seed = {
  users: [
        { id: 'u1', role: 'admin', name: 'Reception Desk', email: 'appadmin@example.com', phone: '0300 0000001' },
    { id: 'd1', role: 'dentist', name: 'Dr. Ayesha Malik', email: 'dentist@demo.com', phone: '0300 0000002', specialty: 'General Dentistry' },
    { id: 'd2', role: 'dentist', name: 'Dr. Bilal Ahmed', email: 'bilal@demo.com', phone: '0300 0000003', specialty: 'Orthodontics' },
    { id: 'p1', role: 'patient', name: 'Sara Ali', email: 'patient@demo.com', phone: '0300 0000004' },
    { id: 'p2', role: 'patient', name: 'Usman Tariq', email: 'usman@demo.com', phone: '0300 0000005' },
  ],
  services: [
    { id: 's1', name: 'Check-up', minutes: 30, price: 2000, description: 'Routine examination and advice.' },
    { id: 's2', name: 'Scaling and Polishing', minutes: 30, price: 5000, description: 'Removes plaque, tartar and stains.' },
    { id: 's3', name: 'Tooth Filling', minutes: 60, price: 6000, description: 'Repairs a decayed or damaged tooth.' },
  ],
  appointments: [
    visit('a1', 'p1', 'd1', 's1', -14, '10:00', 'Completed', '', 'Review in six months.'),
    visit('a2', 'p2', 'd1', 's2', 0, '09:30', 'Checked in'),
    visit('a3', 'p1', 'd1', 's3', 0, '16:00', 'Booked', 'Sensitive lower left tooth.'),
    visit('a4', 'p1', 'd2', 's2', 5, '14:00', 'Booked'),
  ],
  updates: [],
};