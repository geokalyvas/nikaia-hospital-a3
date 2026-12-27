import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  Star,
  Calendar,
  MapPin,
  Phone,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  RotateCcw,
  AlertCircle,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiGet, apiPost } from '../api';

const DAYS = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή'];

function formatDateGr(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export default function DoctorsSearchPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [doctors, setDoctors] = useState([]);
  const [availabilities, setAvailabilities] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Φίλτρα αναζήτησης
  const [department, setDepartment] = useState(searchParams.get('dept') || '');
  const [searchText, setSearchText] = useState(searchParams.get('q') || '');
  const [selectedDays, setSelectedDays] = useState([]);
  const [selectedPeriods, setSelectedPeriods] = useState([]);
  const [exp10Plus, setExp10Plus] = useState(false);
  const [onlySurgeons, setOnlySurgeons] = useState(false);
  const [minRating, setMinRating] = useState(0);

  // Επιλεγμένη ημερομηνία ανά ιατρό & επιλεγμένο ραντεβού για Προεπισκόπηση
  const [activeDateByDoc, setActiveDateByDoc] = useState({});
  const [selection, setSelection] = useState(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingModal, setBookingModal] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadData = async () => {
    try {
      const [allUsers, avs, appts, revs] = await Promise.all([
        apiGet('/users?role=doctor'),
        apiGet('/availabilities?type=outpatient'),
        apiGet('/appointments'),
        apiGet('/reviews'),
      ]);
      setDoctors(allUsers);
      setAvailabilities(avs);
      setAppointments(appts);
      setReviews(revs);
    } catch (err) {
      setErrorMsg('Αδυναμία φόρτωσης δεδομένων από τον JSON Server (ελέγξτε ότι τρέχει στο port 3001).');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const departments = useMemo(
    () => [...new Set(doctors.map((d) => d.department).filter(Boolean))],
    [doctors]
  );

  const getDoctorRating = (docId) => {
    const docRevs = reviews.filter((r) => String(r.doctorId) === String(docId));
    if (docRevs.length === 0) return { avg: 0, count: 0 };
    const avg = docRevs.reduce((sum, r) => sum + Number(r.rating), 0) / docRevs.length;
    return { avg: Number(avg.toFixed(1)), count: docRevs.length };
  };

  const toggleDay = (day) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const togglePeriod = (period) => {
    setSelectedPeriods((prev) =>
      prev.includes(period) ? prev.filter((p) => p !== period) : [...prev, period]
    );
  };

  const clearFilters = () => {
    setDepartment('');
    setSearchText('');
    setSelectedDays([]);
    setSelectedPeriods([]);
    setExp10Plus(false);
    setOnlySurgeons(false);
    setMinRating(0);
  };

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const docAvs = availabilities.filter((a) => String(a.doctorId) === String(doc.id));
      const { avg } = getDoctorRating(doc.id);

      if (department && doc.department !== department) return false;

      if (searchText.trim()) {
        const q = searchText.trim().toLowerCase();
        const hay = `${doc.fullName} ${doc.specialty} ${doc.department} ${doc.education} ${doc.specialization}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (selectedDays.length > 0) {
        const hasDay = docAvs.some((a) => selectedDays.includes(a.dayOfWeek));
        if (!hasDay) return false;
      }

      if (selectedPeriods.length > 0) {
        const hasPeriod = docAvs.some((a) => selectedPeriods.includes(a.period));
        if (!hasPeriod) return false;
      }

      if (exp10Plus && Number(doc.experienceYears) < 10) return false;
      if (onlySurgeons && !doc.isSurgeon) return false;
      if (minRating > 0 && avg < minRating) return false;

      return true;
    });
  }, [doctors, availabilities, reviews, department, searchText, selectedDays, selectedPeriods, exp10Plus, onlySurgeons, minRating]);

  const getSlotStatus = (docId, date, time) => {
    const isBooked = appointments.some(
      (a) =>
        String(a.doctorId) === String(docId) &&
        a.date === date &&
        a.time === time &&
        a.status === 'scheduled'
    );
    if (isBooked) return 'booked';

    const wasCancelled = appointments.some(
      (a) =>
        String(a.doctorId) === String(docId) &&
        a.date === date &&
        a.time === time &&
        a.status === 'cancelled'
    );
    if (wasCancelled) return 'released';

    return 'available';
  };

  const handleConfirmBooking = async () => {
    if (!selection) return;
    if (!user || user.role !== 'patient') {
      navigate('/auth?role=patient');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');
    try {
      // Έλεγχος περιορισμού: 1 ραντεβού ανά (ιατρός + ημερομηνία + ώρα)
      const latestAppts = await apiGet('/appointments');
      const alreadyTaken = latestAppts.some(
        (a) =>
          String(a.doctorId) === String(selection.doctor.id) &&
          a.date === selection.availability.date &&
          a.time === selection.time &&
          a.status === 'scheduled'
      );
      if (alreadyTaken) {
        setErrorMsg('Η συγκεκριμένη ώρα μόλις κλείστηκε από άλλον ασθενή. Επιλέξτε άλλη ώρα.');
        setAppointments(latestAppts);
        setSelection(null);
        return;
      }

      const created = await apiPost('/appointments', {
        patientId: user.id,
        doctorId: selection.doctor.id,
        date: selection.availability.date,
        dayOfWeek: selection.availability.dayOfWeek,
        time: selection.time,
        reason: reason.trim() || 'Τακτική εξέταση Εξωτερικών Ιατρείων',
        status: 'scheduled',
        reviewed: false,
      });

      setBookingModal({
        doctorName: selection.doctor.fullName,
        department: selection.doctor.department,
        office: selection.doctor.office,
        dayOfWeek: created.dayOfWeek,
        date: formatDateGr(created.date),
        time: created.time,
      });
      setSelection(null);
      setReason('');
      await loadData();
    } catch (err) {
      setErrorMsg('Σφάλμα κατά την καταχώρηση του ραντεβού.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="text-xs text-muted mb-16">
        <Link to="/">Αρχική Σελίδα</Link> / Τακτικά Εξωτερικά Ιατρεία: <strong>1. Αναζήτηση Ιατρού & Κριτήρια</strong> → <strong>2. Επιλογή Ημέρας/Ώρας</strong> → <strong>3. Προεπισκόπηση & Επιβεβαίωση</strong>
      </div>

      {errorMsg && <div className="alert alert-error">{errorMsg}</div>}

      <div className="grid-3-booking">
        {/* Στήλη 1: Κριτήρια Αναζήτησης Ιατρών */}
        <aside className="card">
          <div className="flex-between mb-12">
            <h2 style={{ fontSize: '1.05rem' }}>Κριτήρια Αναζήτησης</h2>
            <button type="button" onClick={clearFilters} className="btn btn-outline btn-sm" title="Καθαρισμός φίλτρων">
              <RotateCcw size={13} /> Καθαρισμός
            </button>
          </div>

          <div className="form-group">
            <label className="form-label">Αναζήτηση (Όνομα / Σπουδές / Ειδίκευση)</label>
            <input
              type="text"
              className="form-control"
              placeholder="π.χ. Λοιμώξεις, ΕΚΠΑ, Μακρή..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">1. Τμήμα / Ειδικότητα</label>
            <select
              className="form-control"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">Όλα τα Τμήματα</option>
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">2. Προσδιορισμός Χρόνου (Ημέρες)</label>
            <div className="chips-wrap">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`btn btn-sm ${selectedDays.includes(day) ? 'btn-primary' : 'btn-outline'}`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">3. Προσδιορισμός Ώρας</label>
            <div className="form-row-2">
              <button
                type="button"
                onClick={() => togglePeriod('Πρωί')}
                className={`btn btn-sm ${selectedPeriods.includes('Πρωί') ? 'btn-green' : 'btn-outline'}`}
              >
                Πρωί (08-14)
              </button>
              <button
                type="button"
                onClick={() => togglePeriod('Απόγευμα')}
                className={`btn btn-sm ${selectedPeriods.includes('Απόγευμα') ? 'btn-green' : 'btn-outline'}`}
              >
                Απόγευμα
              </button>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">4. Κριτήρια Προφίλ (Εμπειρία / Ρόλος)</label>
            <label className="flex gap-8 text-sm mb-8" style={{ alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={exp10Plus}
                onChange={(e) => setExp10Plus(e.target.checked)}
              />
              Εμπειρία άνω των 10 ετών
            </label>
            <label className="flex gap-8 text-sm" style={{ alignItems: 'center', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={onlySurgeons}
                onChange={(e) => setOnlySurgeons(e.target.checked)}
              />
              Μόνο Ιατροί-Χειρουργοί
            </label>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">5. Ελάχιστη Αξιολόγηση Ασθενών</label>
            <select
              className="form-control"
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
            >
              <option value={0}>Όλες οι αξιολογήσεις</option>
              <option value={4}>★ 4.0+ αστέρια</option>
              <option value={4.5}>★ 4.5+ αστέρια</option>
            </select>
          </div>
        </aside>

        {/* Στήλη 2: Αποτελέσματα Ιατρών & Διαθεσιμότητα */}
        <section>
          <div className="flex-between mb-12">
            <h2 style={{ fontSize: '1.1rem' }}>
              Αποτελέσματα Ιατρών & Διαθεσιμότητα ({filteredDoctors.length})
            </h2>
            <span className="text-xs text-muted">
              Κάθε ώρα αντιστοιχεί σε 1 ραντεβού. Ακυρωμένες ώρες γίνονται ξανά διαθέσιμες.
            </span>
          </div>

          {loading ? (
            <div className="card text-muted">Φόρτωση ιατρών...</div>
          ) : filteredDoctors.length === 0 ? (
            <div className="card">
              <div className="fw-700 mb-8">Δεν βρέθηκαν ιατροί με αυτά τα κριτήρια.</div>
              <button type="button" onClick={clearFilters} className="btn btn-primary btn-sm">
                Εμφάνιση όλων των ιατρών
              </button>
            </div>
          ) : (
            <div className="flex" style={{ flexDirection: 'column', gap: 16 }}>
              {filteredDoctors.map((doc) => {
                const docAvs = availabilities.filter((a) => String(a.doctorId) === String(doc.id));
                const activeAvId = activeDateByDoc[doc.id] || docAvs[0]?.id;
                const activeAv = docAvs.find((a) => a.id === activeAvId) || docAvs[0];
                const { avg, count } = getDoctorRating(doc.id);
                const initials = doc.fullName
                  .replace('Δρ. ', '')
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2);

                return (
                  <div key={doc.id} className="card" style={{ borderColor: '#bfdbfe' }}>
                    <div className="flex gap-12 mb-12" style={{ alignItems: 'flex-start' }}>
                      <div
                        style={{
                          width: 48,
                          height: 48,
                          borderRadius: '50%',
                          background: doc.isSurgeon ? '#ede9fe' : '#dbeafe',
                          color: doc.isSurgeon ? '#5b21b6' : '#1e40af',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          flexShrink: 0,
                        }}
                      >
                        {initials}
                      </div>

                      <div style={{ flex: 1 }}>
                        <div className="flex-between">
                          <div>
                            <h3 style={{ fontSize: '1.05rem', color: '#0f172a' }}>{doc.fullName}</h3>
                            <div className="text-sm fw-700" style={{ color: '#1d4ed8' }}>
                              {doc.specialty} — {doc.department}
                            </div>
                          </div>
                          <div className="flex gap-8" style={{ alignItems: 'center' }}>
                            {doc.isSurgeon && <span className="role-badge badge-purple">Χειρουργός</span>}
                            <span className="role-badge badge-amber">
                              <Star size={12} fill="#d97706" color="#d97706" />{' '}
                              {count > 0 ? `${avg}/5 (${count})` : 'Νέος'}
                            </span>
                          </div>
                        </div>

                        <div
                          className="card mt-8"
                          style={{ background: '#f8fafc', padding: '10px 12px', fontSize: '0.8rem' }}
                        >
                          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
                            <GraduationCap size={14} color="#475569" />
                            <span><strong>Σπουδές:</strong> {doc.education}</span>
                          </div>
                          <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
                            <span className="flex gap-8" style={{ alignItems: 'center' }}>
                              <Briefcase size={14} color="#475569" /> Εμπειρία: <strong>{doc.experienceYears} έτη</strong> ({doc.specialization})
                            </span>
                            <span className="flex gap-8" style={{ alignItems: 'center' }}>
                              <MapPin size={14} color="#dc2626" /> {doc.office}
                            </span>
                            <span className="flex gap-8" style={{ alignItems: 'center' }}>
                              <Phone size={14} color="#16a34a" /> {doc.phone}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Διαθέσιμες Ημερομηνίες & Ώρες */}
                    <div>
                      <div className="text-xs fw-700 mb-8" style={{ color: '#334155' }}>
                        Επιλέξτε Ημερομηνία & Διαθέσιμη Ώρα (βάσει διαθεσιμότητας ιατρού):
                      </div>

                      {docAvs.length === 0 ? (
                        <div className="text-xs text-muted">
                          Ο ιατρός δεν έχει καταχωρήσει ακόμη διαθέσιμες ώρες εξωτερικών ιατρείων.
                        </div>
                      ) : (
                        <>
                          <div className="chips-wrap mb-12">
                            {docAvs.map((av) => (
                              <button
                                key={av.id}
                                type="button"
                                onClick={() =>
                                  setActiveDateByDoc((prev) => ({ ...prev, [doc.id]: av.id }))
                                }
                                className={`btn btn-sm ${
                                  activeAv?.id === av.id ? 'btn-primary' : 'btn-outline'
                                }`}
                              >
                                <Calendar size={13} /> {av.dayOfWeek} {formatDateGr(av.date)} ({av.period})
                              </button>
                            ))}
                          </div>

                          {activeAv && (
                            <div className="chips-wrap">
                              {activeAv.slots.map((time) => {
                                const status = getSlotStatus(doc.id, activeAv.date, time);
                                const isSelected =
                                  selection &&
                                  selection.doctor.id === doc.id &&
                                  selection.availability.id === activeAv.id &&
                                  selection.time === time;

                                return (
                                  <button
                                    key={time}
                                    type="button"
                                    disabled={status === 'booked'}
                                    onClick={() =>
                                      setSelection({ doctor: doc, availability: activeAv, time })
                                    }
                                    className={`slot-btn ${status === 'booked' ? 'booked' : ''} ${
                                      status === 'released' ? 'released' : ''
                                    } ${isSelected ? 'selected' : ''}`}
                                  >
                                    {status === 'booked' && `${time} (Κλεισμένο)`}
                                    {status === 'available' && (isSelected ? `✓ ${time} (Επιλογή)` : `${time} (Διαθέσιμο)`)}
                                    {status === 'released' &&
                                      (isSelected ? `✓ ${time} (Επιλογή)` : `${time} (Διαθέσιμο από ακύρωση!)`)}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Στήλη 3: Προεπισκόπηση & Επιβεβαίωση Ραντεβού */}
        <aside className="card card-blue" style={{ position: 'sticky', top: 88 }}>
          <h2 style={{ fontSize: '1.1rem', color: '#1e3a8a', marginBottom: 4 }}>
            Προεπισκόπηση Ραντεβού
          </h2>
          <p className="text-xs text-muted mb-12">
            Ελέγξτε τα στοιχεία πριν την οριστική επιβεβαίωση.
          </p>

          {!selection ? (
            <div className="card text-sm text-muted" style={{ textAlign: 'center', padding: 20 }}>
              <Search size={24} style={{ margin: '0 auto 8px', display: 'block', color: '#94a3b8' }} />
              Επιλέξτε μια διαθέσιμη ώρα από τη λίστα ιατρών για να δείτε την προεπισκόπηση.
            </div>
          ) : (
            <div className="card">
              <div className="mb-12">
                <div className="text-xs text-muted">ΚΛΙΝΙΚΗ / ΤΜΗΜΑ:</div>
                <div className="fw-700 text-sm">{selection.doctor.department}</div>
              </div>

              <div className="mb-12">
                <div className="text-xs text-muted">ΕΠΙΛΕΓΜΕΝΟΣ ΙΑΤΡΟΣ:</div>
                <div className="fw-700 text-sm">{selection.doctor.fullName}</div>
                <div className="text-xs text-muted">{selection.doctor.office}</div>
              </div>

              <div className="card card-green mb-12" style={{ padding: 10 }}>
                <div className="text-xs text-muted">ΗΜΕΡΟΜΗΝΙΑ & ΩΡΑ:</div>
                <div className="fw-700 text-sm" style={{ color: '#166534' }}>
                  {selection.availability.dayOfWeek} {formatDateGr(selection.availability.date)} — {selection.time}
                </div>
              </div>

              {user?.role === 'patient' ? (
                <>
                  <div className="mb-12 text-xs">
                    <div className="text-muted">ΣΤΟΙΧΕΙΑ ΑΣΘΕΝΟΥΣ:</div>
                    <div className="fw-700">{user.fullName} (ΑΜΚΑ: {user.amka})</div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Λόγος Επίσκεψης (Προαιρετικά)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="π.χ. Παιδιατρική εξέταση / Πυρετός"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                    />
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmBooking}
                    className="btn btn-green btn-full mb-8"
                  >
                    <CheckCircle2 size={16} />{' '}
                    {submitting ? 'Καταχώρηση...' : 'Οριστική Επιβεβαίωση Ραντεβού'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelection(null)}
                    className="btn btn-outline btn-full btn-sm"
                  >
                    Αλλαγή Ώρας / Ακύρωση
                  </button>
                </>
              ) : (
                <div className="alert alert-info" style={{ marginBottom: 0 }}>
                  <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
                    <AlertCircle size={16} />
                    <strong>Απαιτείται σύνδεση Ασθενούς</strong>
                  </div>
                  <p className="text-xs mb-12">
                    Συνδεθείτε ή δημιουργήστε προφίλ ασθενούς για να ολοκληρώσετε την κράτηση.
                  </p>
                  <Link to="/auth?role=patient" className="btn btn-green btn-full btn-sm">
                    Σύνδεση / Εγγραφή Ασθενούς →
                  </Link>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* Modal Επιβεβαίωσης Ραντεβού */}
      {bookingModal && (
        <div className="modal-backdrop" onClick={() => setBookingModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="alert alert-success">
              ✓ Το ραντεβού σας καταχωρήθηκε επιτυχώς στον JSON Server!
            </div>
            <p className="text-sm mb-8">
              <strong>Ιατρός:</strong> {bookingModal.doctorName} ({bookingModal.department})
            </p>
            <p className="text-sm mb-8">
              <strong>Ημερομηνία & Ώρα:</strong> {bookingModal.dayOfWeek} {bookingModal.date}, {bookingModal.time}
            </p>
            <p className="text-sm text-muted mb-16">
              <strong>Τοποθεσία:</strong> {bookingModal.office}
            </p>
            <div className="flex gap-8">
              <Link to="/patient" className="btn btn-green btn-full">
                Μετάβαση στα Ραντεβού & Φάκελό μου →
              </Link>
              <button type="button" onClick={() => setBookingModal(null)} className="btn btn-outline">
                Κλείσιμο
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}