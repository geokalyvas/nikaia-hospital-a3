import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiGet, apiPatch, apiPost } from '../api';

function formatDateGr(isoDate) {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

export default function PatientDashboard() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') === 'prescriptions' ? 'prescriptions' : 'overview';

  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [medicalRecord, setMedicalRecord] = useState(null);
  const [prescriptions, setPrescriptions] = useState([]);
  const [surgeries, setSurgeries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Κατάσταση Αξιολόγησης ανά ολοκληρωμένο ραντεβού
  const [ratingInputs, setRatingInputs] = useState({});

  // Φόρμα νέας Αίτησης Συνταγογράφησης
  const [rxForm, setRxForm] = useState({
    doctorId: '',
    medication: '',
    otherMedications: '',
    examNotes: '',
  });

  // Modal επιβεβαίωσης ενεργειών
  const [feedbackModal, setFeedbackModal] = useState(null);

  const loadPatientData = async () => {
    if (!user || user.role !== 'patient') {
      setLoading(false);
      return;
    }
    try {
      const [docs, appts, recs, rxs, surgs, revs] = await Promise.all([
        apiGet('/users?role=doctor'),
        apiGet(`/appointments?patientId=${user.id}`),
        apiGet(`/medicalRecords?patientId=${user.id}`),
        apiGet(`/prescriptions?patientId=${user.id}`),
        apiGet(`/surgeries?patientId=${user.id}`),
        apiGet(`/reviews?patientId=${user.id}`),
      ]);
      setDoctors(docs);
      setAppointments(appts);
      setMedicalRecord(recs[0] || null);
      setPrescriptions(rxs.sort((a, b) => b.id - a.id));
      setSurgeries(surgs);
      setReviews(revs);
      if (docs.length > 0 && !rxForm.doctorId) {
        setRxForm((prev) => ({ ...prev, doctorId: String(docs[0].id) }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPatientData();
  }, [user]);

  const setTab = (tab) => {
    if (tab === 'prescriptions') setSearchParams({ tab: 'prescriptions' });
    else setSearchParams({});
  };

  const getDoctor = (id) => doctors.find((d) => String(d.id) === String(id));

  // Ακύρωση ραντεβού -> η ώρα γίνεται ξανά διαθέσιμη!
  const handleCancelAppointment = async (appt) => {
    await apiPatch(`/appointments/${appt.id}`, { status: 'cancelled' });
    setFeedbackModal({
      type: 'success',
      title: 'Επιβεβαίωση Ακύρωσης Ραντεβού',
      message: `Το ραντεβού σας στις ${formatDateGr(appt.date)} (${appt.time}) ακυρώθηκε. Η συγκεκριμένη χρονική θυρίδα έγινε αυτόματα ξανά διαθέσιμη στο σύστημα κρατήσεων.`,
    });
    await loadPatientData();
  };

  // Υποβολή προαιρετικής αξιολόγησης ιατρού
  const handleSubmitReview = async (appt) => {
    const input = ratingInputs[appt.id] || { rating: 5, comment: '' };
    await apiPost('/reviews', {
      appointmentId: appt.id,
      patientId: user.id,
      patientName: user.fullName,
      doctorId: appt.doctorId,
      rating: Number(input.rating || 5),
      comment: input.comment?.trim() || 'Θετική εμπειρία εξυπηρέτησης.',
      date: new Date().toISOString().slice(0, 10),
    });
    await apiPatch(`/appointments/${appt.id}`, { reviewed: true });
    setFeedbackModal({
      type: 'success',
      title: 'Ευχαριστούμε για την Αξιολόγηση',
      message: `Η αξιολόγησή σας (${input.rating || 5}/5) αποθηκεύτηκε και εμφανίζεται πλέον στο προφίλ του ιατρού.`,
    });
    await loadPatientData();
  };

  // Υποβολή νέας αίτησης συνταγογράφησης
  const handleCreatePrescriptionRequest = async (e) => {
    e.preventDefault();
    if (!rxForm.doctorId || !rxForm.medication.trim()) return;
    const selectedDoc = getDoctor(rxForm.doctorId);

    await apiPost('/prescriptions', {
      patientId: user.id,
      doctorId: Number(rxForm.doctorId),
      doctorName: selectedDoc?.fullName || 'Θεράπων Ιατρός',
      medication: rxForm.medication.trim(),
      otherMedications: rxForm.otherMedications.trim() || 'Κανένα άλλο φάρμακο',
      examNotes: rxForm.examNotes.trim() || 'Χωρίς επισυναπτόμενες εξετάσεις',
      status: 'pending',
      barcode: '',
      rejectionReason: '',
      createdAt: new Date().toISOString().slice(0, 10),
    });

    setRxForm((prev) => ({ ...prev, medication: '', otherMedications: '', examNotes: '' }));
    setFeedbackModal({
      type: 'success',
      title: 'Υποβολή Αιτήματος Συνταγογράφησης',
      message: `Το αίτημά σας στάλθηκε στον/στην ${selectedDoc?.fullName} με κατάσταση «Σε επεξεργασία από ιατρό».`,
    });
    await loadPatientData();
  };

  // Απάντηση σε ειδοποίηση Χειρουργείου: Αποδοχή ή Αίτημα άλλης ημερομηνίας
  const handleSurgeryResponse = async (surgery, accept) => {
    if (accept) {
      await apiPatch(`/surgeries/${surgery.id}`, {
        status: 'Προγραμματισμένο Χειρουργείο',
        patientResponse: 'accepted',
        estimatedWait: 'Προγραμματισμένο',
      });
      setFeedbackModal({
        type: 'success',
        title: 'Αποδοχή Ημερομηνίας Χειρουργείου',
        message: `Το status της επέμβασής σας άλλαξε σε «Προγραμματισμένο Χειρουργείο» για τις ${surgery.proposedDate}.`,
      });
    } else {
      await apiPatch(`/surgeries/${surgery.id}`, {
        status: 'Σε αναμονή προγραμματισμού',
        patientResponse: 'reschedule_requested',
        notificationSent: false,
      });
      setFeedbackModal({
        type: 'info',
        title: 'Αίτημα για Άλλη Ημερομηνία',
        message: 'Το αίτημά σας καταχωρήθηκε. Το status παραμένει «Σε αναμονή προγραμματισμού» και ο χειρουργός ενημερώθηκε για να ορίσει νέα ημερομηνία.',
      });
    }
    await loadPatientData();
  };

  if (!user || user.role !== 'patient') {
    return (
      <Layout>
        <div className="card" style={{ maxWidth: 540, margin: '24px auto', textAlign: 'center' }}>
          <h2 className="mb-8">Πύλη Ασθενούς</h2>
          <p className="text-sm text-muted mb-16">
            Για να δείτε τα ραντεβού, τον ιατρικό σας φάκελο, τις συνταγές και τη λίστα χειρουργείου, πρέπει να συνδεθείτε με λογαριασμό Ασθενούς.
          </p>
          <Link to="/auth?role=patient" className="btn btn-green">
            Σύνδεση / Εγγραφή Ασθενούς
          </Link>
        </div>
      </Layout>
    );
  }

  const upcomingAppointments = appointments.filter((a) => a.status === 'scheduled');
  const completedAppointments = appointments.filter((a) => a.status === 'completed');
  const activeSurgeries = surgeries.filter((s) => s.status !== 'Ολοκληρωμένο');
  const completedSurgeries = surgeries.filter((s) => s.status === 'Ολοκληρωμένο');
  const approvedPrescriptions = prescriptions.filter((p) => p.status === 'approved');

  return (
    <Layout>
      {/* Μπάρα Καρτελών Πύλης Ασθενούς */}
      <div className="flex-between mb-16">
        <div className="tabs-bar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            onClick={() => setTab('overview')}
            className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          >
            1. Τα Ραντεβού μου, Αξιολόγηση & Ιατρικός Φάκελος
          </button>
          <button
            type="button"
            onClick={() => setTab('prescriptions')}
            className={`tab-btn ${activeTab === 'prescriptions' ? 'active' : ''}`}
          >
            2. Αίτηση Συνταγογράφησης & Λίστα Χειρουργείου
          </button>
        </div>

        <div className="card text-xs" style={{ padding: '8px 14px' }}>
          <strong>ΑΜΚΑ:</strong> {user.amka} | <strong>Ομ. Αίματος:</strong> {user.bloodType} |{' '}
          <strong>Αλλεργίες:</strong> <span style={{ color: '#dc2626', fontWeight: 700 }}>{user.allergies}</span>
        </div>
      </div>

      {loading ? (
        <div className="card text-muted">Φόρτωση δεδομένων ασθενούς...</div>
      ) : activeTab === 'overview' ? (
        /* ==================== TAB 1: FRAME 04 ==================== */
        <div className="grid-2">
          {/* Αριστερή Στήλη: Παρακολούθηση Ραντεβού & Αξιολόγηση */}
          <section className="card">
            <div className="flex-between mb-12">
              <h2 style={{ fontSize: '1.12rem' }}>Παρακολούθηση Ραντεβού Ασθενούς</h2>
              <Link to="/doctors" className="btn btn-primary btn-sm">
                + Νέο Ραντεβού
              </Link>
            </div>

            {/* Επερχόμενα Ραντεβού */}
            <h3 className="text-sm fw-700 mb-8" style={{ color: '#166534' }}>
              Επερχόμενα Ραντεβού ({upcomingAppointments.length})
            </h3>
            {upcomingAppointments.length === 0 ? (
              <div className="card mb-16 text-sm text-muted" style={{ background: '#f8fafc' }}>
                Δεν έχετε προγραμματισμένα ραντεβού.{' '}
                <Link to="/doctors" className="fw-700">Κλείστε νέο ραντεβού</Link>
              </div>
            ) : (
              <div className="flex mb-16" style={{ flexDirection: 'column', gap: 12 }}>
                {upcomingAppointments.map((appt) => {
                  const doc = getDoctor(appt.doctorId);
                  return (
                    <div key={appt.id} className="card card-green" style={{ padding: 14 }}>
                      <span className="role-badge badge-green mb-8">ΕΠΕΡΧΟΜΕΝΟ ΡΑΝΤΕΒΟΥ</span>
                      <div className="fw-700 text-sm">
                        {doc?.fullName || 'Ιατρός'} — {doc?.department}
                      </div>
                      <div className="text-xs mt-8">
                        <strong>{appt.dayOfWeek} {formatDateGr(appt.date)}</strong>, Ώρα: <strong>{appt.time}</strong> | {doc?.office}
                      </div>
                      <div className="text-xs text-muted mt-8">Λόγος: {appt.reason}</div>
                      <div className="text-xs text-muted mt-8">
                        - Αν ακυρώσετε, η ώρα {appt.time} γίνεται αυτόματα διαθέσιμη για άλλον ασθενή.
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCancelAppointment(appt)}
                        className="btn btn-outline-red btn-sm mt-12"
                      >
                        Ακύρωση Ραντεβού
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Ολοκληρωμένα Ραντεβού & Προαιρετική Αξιολόγηση */}
            <h3 className="text-sm fw-700 mb-8" style={{ color: '#334155' }}>
              Ολοκληρωμένα Ραντεβού & Προαιρετική Αξιολόγηση ({completedAppointments.length})
            </h3>
            {completedAppointments.length === 0 ? (
              <div className="card text-sm text-muted" style={{ background: '#f8fafc' }}>
                Δεν υπάρχουν ακόμη ολοκληρωμένα ραντεβού.
              </div>
            ) : (
              <div className="flex" style={{ flexDirection: 'column', gap: 12 }}>
                {completedAppointments.map((appt) => {
                  const doc = getDoctor(appt.doctorId);
                  const existingRev = reviews.find((r) => String(r.appointmentId) === String(appt.id));
                  const formVal = ratingInputs[appt.id] || { rating: 5, comment: '' };

                  return (
                    <div key={appt.id} className="card" style={{ padding: 14 }}>
                      <div className="flex-between mb-8">
                        <span className="role-badge badge-gray">ΟΛΟΚΛΗΡΩΜΕΝΟ ΡΑΝΤΕΒΟΥ</span>
                        <span className="text-xs text-muted">{formatDateGr(appt.date)} ({appt.time})</span>
                      </div>
                      <div className="fw-700 text-sm mb-8">
                        {doc?.fullName} — {doc?.department}
                      </div>

                      {appt.reviewed || existingRev ? (
                        <div className="card card-amber" style={{ padding: 10 }}>
                          <div className="text-xs fw-700" style={{ color: '#92400e' }}>
                            Η αξιολόγησή σας: {existingRev?.rating || 5}/5
                          </div>
                          {existingRev?.comment && (
                            <div className="text-xs text-muted mt-8">«{existingRev.comment}»</div>
                          )}
                        </div>
                      ) : (
                        <div className="card card-amber" style={{ padding: 12 }}>
                          <div className="fw-700 text-xs mb-8" style={{ color: '#92400e' }}>
                            Προαιρετική Αξιολόγηση Ιατρού μετά το Ραντεβού
                          </div>
                          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setRatingInputs((prev) => ({
                                    ...prev,
                                    [appt.id]: { ...formVal, rating: star },
                                  }))
                                }
                                className={`btn btn-sm ${star <= formVal.rating ? 'btn-amber' : 'btn-outline'}`}
                              >
                                {star}
                              </button>
                            ))}
                            <span className="text-xs fw-700">({formVal.rating}/5)</span>
                          </div>
                          <textarea
                            rows={2}
                            className="form-control mb-8"
                            placeholder="Σχόλια ασθενούς (προαιρετικό)..."
                            value={formVal.comment}
                            onChange={(e) =>
                              setRatingInputs((prev) => ({
                                ...prev,
                                [appt.id]: { ...formVal, comment: e.target.value },
                              }))
                            }
                          />
                          <button
                            type="button"
                            onClick={() => handleSubmitReview(appt)}
                            className="btn btn-amber btn-sm btn-full"
                          >
                            Υποβολή Αξιολόγησης Ιατρού
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Δεξιά Στήλη: Πλήρης Ιατρικός Φάκελος (Ιστορικό) */}
          <section className="card">
            <h2 style={{ fontSize: '1.12rem', marginBottom: 4 }}>
              Ιατρικός Φάκελος Ασθενούς (Πλήρες Ιστορικό)
            </h2>
            <p className="text-xs text-muted mb-16">
              {medicalRecord
                ? `Δημιουργήθηκε αρχικά στις ${formatDateGr(medicalRecord.createdAt)} από τον/την ${medicalRecord.createdByDoctorName} και ενημερώνεται από όλους τους θεράποντες ιατρούς του νοσοκομείου.`
                : 'Δεν έχει δημιουργηθεί ακόμη ιατρικός φάκελος. Δημιουργείται από τον ιατρό την ημέρα του ραντεβού.'}
            </p>

            {/* 1. Ιστορικό Ραντεβού & Διαγνώσεων */}
            <div className="card mb-12" style={{ padding: 14, background: '#f8fafc' }}>
              <div className="fw-700 text-sm mb-8">
                1. Ιστορικό Ραντεβού & Διαγνώσεων (Ενημέρωση από Πολλαπλούς Ιατρούς)
              </div>
              {!medicalRecord || medicalRecord.entries.length === 0 ? (
                <div className="text-xs text-muted">Καμία καταχωρημένη διάγνωση μέχρι στιγμής.</div>
              ) : (
                <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                  {[...medicalRecord.entries].reverse().map((entry) => (
                    <div key={entry.id} className="card" style={{ padding: 10 }}>
                      <div className="fw-700 text-xs">
                        {formatDateGr(entry.date)} — {entry.department} ({entry.doctorName})
                      </div>
                      <div className="text-xs mt-8">
                        <strong>Διάγνωση:</strong> {entry.diagnosis}
                      </div>
                      {entry.notes && (
                        <div className="text-xs text-muted mt-8">{entry.notes}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Ιστορικό Συνταγών Φαρμάκων */}
            <div className="card mb-12" style={{ padding: 14, background: '#f8fafc' }}>
              <div className="flex-between mb-8">
                <div className="fw-700 text-sm">
                  2. Ιστορικό Εκδοθεισών Συνταγών
                </div>
                <button
                  type="button"
                  onClick={() => setTab('prescriptions')}
                  className="btn btn-primary btn-sm"
                >
                  + Νέο Αίτημα Συνταγής
                </button>
              </div>
              {approvedPrescriptions.length === 0 ? (
                <div className="text-xs text-muted">Δεν υπάρχουν εκδοθείσες συνταγές.</div>
              ) : (
                <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                  {approvedPrescriptions.map((rx) => (
                    <div key={rx.id} className="card" style={{ padding: 10 }}>
                      <div className="fw-700 text-xs">
                        {formatDateGr(rx.createdAt)} — {rx.medication} ({rx.doctorName})
                      </div>
                      <div className="text-xs fw-700 mt-8" style={{ color: '#166534' }}>
                        ΕΚΔΟΘΗΚΕ — BARCODE: {rx.barcode}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 3. Προγραμματισμένα & Ολοκληρωμένα Χειρουργεία (Πρακτικά) */}
            <div className="card" style={{ padding: 14, background: '#f8fafc' }}>
              <div className="fw-700 text-sm mb-8">
                3. Προγραμματισμένα & Ολοκληρωμένα Χειρουργεία (Πρακτικά)
              </div>

              {surgeries.length === 0 ? (
                <div className="text-xs text-muted">Δεν υπάρχουν καταχωρημένα χειρουργεία.</div>
              ) : (
                <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                  {activeSurgeries.map((s) => (
                    <div
                      key={s.id}
                      className={`card ${s.status === 'Προγραμματισμένο Χειρουργείο' ? 'card-green' : 'card-amber'}`}
                      style={{ padding: 10 }}
                    >
                      <div className="fw-700 text-xs">
                        {s.status.toUpperCase()}: {s.condition} ({s.surgeonName})
                      </div>
                      <div className="text-xs mt-8">
                        {s.status === 'Προγραμματισμένο Χειρουργείο'
                          ? `Επιβεβαιωμένη Ημερομηνία: ${s.proposedDate}`
                          : `Θέση #${s.queuePosition} | Μέσος χρόνος: ${s.estimatedWait}`}
                      </div>
                      <button
                        type="button"
                        onClick={() => setTab('prescriptions')}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#1d4ed8',
                          fontWeight: 700,
                          fontSize: '0.78rem',
                          cursor: 'pointer',
                          padding: 0,
                          marginTop: 6,
                        }}
                      >
                        Μετάβαση στη Λίστα Αναμονής Χειρουργείου
                      </button>
                    </div>
                  ))}

                  {completedSurgeries.map((s) => (
                    <div key={s.id} className="card" style={{ padding: 10, borderColor: '#86efac' }}>
                      <div className="fw-700 text-xs" style={{ color: '#166534' }}>
                        ΟΛΟΚΛΗΡΩΜΕΝΟ ({formatDateGr(s.completedDate)}): {s.condition} — {s.surgeonName}
                      </div>
                      <div className="text-xs text-muted mt-8">
                        <strong>Πρακτικό Χειρουργείου & Πορεία:</strong> {s.surgicalReport}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : (
        /* ==================== TAB 2: FRAME 05 ==================== */
        <div className="grid-2">
          {/* Αριστερή Στήλη: Αίτηση & Παρακολούθηση Συνταγογράφησης */}
          <section className="card">
            <h2 style={{ fontSize: '1.12rem', marginBottom: 12 }}>
              Αίτηση για Συνταγογράφηση
            </h2>

            <form onSubmit={handleCreatePrescriptionRequest} className="card mb-16" style={{ background: '#f8fafc', padding: 14 }}>
              <div className="form-group">
                <label className="form-label">Επιλογή Θεράποντος Ιατρού που σας παρακολουθεί *</label>
                <select
                  className="form-control"
                  value={rxForm.doctorId}
                  onChange={(e) => setRxForm({ ...rxForm, doctorId: e.target.value })}
                  required
                >
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName} ({d.department})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Φάρμακο / Θεραπεία προς Συνταγογράφηση *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="π.χ. Ανανέωση Levothyroxine 100mcg"
                  value={rxForm.medication}
                  onChange={(e) => setRxForm({ ...rxForm, medication: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Άλλα φάρμακα που λαμβάνετε</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="π.χ. Βιταμίνη D3 2000 IU"
                  value={rxForm.otherMedications}
                  onChange={(e) => setRxForm({ ...rxForm, otherMedications: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Τελευταίες Εξετάσεις (Όνομα αρχείου ή Σημειώσεις)</label>
                <input
                  type="text"
                  className="form-control mb-8"
                  placeholder="π.χ. Εξετάσεις_Θυρεοειδούς_TSH.pdf"
                  value={rxForm.examNotes}
                  onChange={(e) => setRxForm({ ...rxForm, examNotes: e.target.value })}
                />
                <input
                  type="file"
                  className="text-xs text-muted"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      setRxForm((prev) => ({ ...prev, examNotes: e.target.files[0].name }));
                    }
                  }}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-full">
                Υποβολή Αιτήματος Συνταγογράφησης
              </button>
            </form>

            <h3 className="text-sm fw-700 mb-12">
              Παρακολούθηση Αιτημάτων Συνταγογράφησης ({prescriptions.length})
            </h3>

            {prescriptions.length === 0 ? (
              <div className="text-sm text-muted">Δεν έχετε υποβάλει αιτήματα συνταγογράφησης.</div>
            ) : (
              <div className="flex" style={{ flexDirection: 'column', gap: 12 }}>
                {prescriptions.map((rx) => (
                  <div
                    key={rx.id}
                    className={`card ${
                      rx.status === 'approved'
                        ? 'card-green'
                        : rx.status === 'rejected'
                        ? 'card-red'
                        : 'card-amber'
                    }`}
                    style={{ padding: 14 }}
                  >
                    <div className="flex-between mb-8">
                      <span
                        className={`role-badge ${
                          rx.status === 'approved'
                            ? 'badge-green'
                            : rx.status === 'rejected'
                            ? 'badge-red'
                            : 'badge-amber'
                        }`}
                      >
                        {rx.status === 'approved' && 'ΕΚΔΟΘΗΚΕ'}
                        {rx.status === 'pending' && 'ΣΕ ΕΠΕΞΕΡΓΑΣΙΑ ΑΠΟ ΙΑΤΡΟ'}
                        {rx.status === 'rejected' && 'ΑΠΟΡΡΙΦΘΗΚΕ'}
                      </span>
                      <span className="text-xs text-muted">{formatDateGr(rx.createdAt)}</span>
                    </div>

                    <div className="fw-700 text-sm">
                      {rx.medication} — {rx.doctorName}
                    </div>
                    <div className="text-xs text-muted mt-8">
                      Άλλα φάρμακα: {rx.otherMedications} | Εξετάσεις: {rx.examNotes}
                    </div>

                    {rx.status === 'approved' && (
                      <div className="barcode-box">
                        <div className="barcode-bars" />
                        <div className="barcode-code">BARCODE: {rx.barcode}</div>
                      </div>
                    )}

                    {rx.status === 'pending' && (
                      <div className="text-xs mt-8" style={{ color: '#92400e' }}>
                        Το αίτημά σας έχει σταλεί στον ιατρό και αναμένεται έγκριση ή αιτιολογημένη απάντηση.
                      </div>
                    )}

                    {rx.status === 'rejected' && (
                      <div className="text-xs mt-8" style={{ color: '#991b1b' }}>
                        <strong>Λόγος Απόρριψης από Ιατρό:</strong> «{rx.rejectionReason}»
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Δεξιά Στήλη: Παρακολούθηση Λίστας Αναμονής Χειρουργείου */}
          <section className="card">
            <h2 style={{ fontSize: '1.12rem', marginBottom: 4 }}>
              Παρακολούθηση Λίστας Αναμονής Χειρουργείου
            </h2>
            <p className="text-xs text-muted mb-16">
              Ενιαία Λίστα Χειρουργείων Γ.Ν. Νίκαιας — Διαφάνεια & Άμεση Ενημέρωση Ασθενούς
            </p>

            {activeSurgeries.length === 0 ? (
              <div className="card mb-16 text-sm text-muted" style={{ background: '#f8fafc' }}>
                Δεν είστε εγγεγραμμένος/η σε ενεργή λίστα αναμονής χειρουργείου.
              </div>
            ) : (
              <div className="flex mb-16" style={{ flexDirection: 'column', gap: 16 }}>
                {activeSurgeries.map((s) => (
                  <div key={s.id}>
                    <div className="card card-blue mb-12" style={{ padding: 14 }}>
                      <div className="fw-700 text-sm" style={{ color: '#1e3a8a' }}>
                        Επέμβαση: {s.condition}
                      </div>
                      <div className="text-xs text-muted mt-8">
                        Χειρουργός: <strong>{s.surgeonName}</strong> ({s.department}) | Βαρύτητα: <strong>{s.severity} Προτεραιότητα</strong> | Διάρκεια: {s.estimatedDuration}
                      </div>

                      <div className="form-row-2 mt-12">
                        <div className="card" style={{ padding: 10 }}>
                          <div className="text-xs text-muted">ΘΕΣΗ ΣΤΗ ΛΙΣΤΑ ΑΝΑΜΟΝΗΣ:</div>
                          <div className="fw-700 text-sm" style={{ color: '#1d4ed8' }}>
                            {s.status === 'Προγραμματισμένο Χειρουργείο'
                              ? 'Προγραμματισμένο'
                              : `Θέση #${s.queuePosition} (Σειρά Προτεραιότητας)`}
                          </div>
                        </div>
                        <div className="card" style={{ padding: 10 }}>
                          <div className="text-xs text-muted">ΕΚΤΙΜΩΜΕΝΟΣ ΧΡΟΝΟΣ:</div>
                          <div className="fw-700 text-sm">
                            {s.status === 'Προγραμματισμένο Χειρουργείο'
                              ? s.proposedDate
                              : `Μέσος χρόνος αναμονής: ${s.estimatedWait}`}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Ειδοποίηση ημερομηνίας από Χειρουργό */}
                    {s.status === 'Σε αναμονή προγραμματισμού' && s.notificationSent && s.patientResponse === 'pending' && (
                      <div className="card card-amber" style={{ padding: 16 }}>
                        <span className="role-badge badge-amber mb-8">
                          ΝΕΑ ΕΙΔΟΠΟΙΗΣΗ ΠΡΟΓΡΑΜΜΑΤΙΣΜΟΥ ΧΕΙΡΟΥΡΓΕΙΟΥ
                        </span>
                        <div className="fw-700 text-sm mb-8">
                          Η σειρά σας έφτασε! Ο/Η χειρουργός {s.surgeonName} όρισε ημερομηνία:
                        </div>
                        <div className="card mb-12" style={{ padding: 10, borderColor: '#f59e0b' }}>
                          <strong style={{ color: '#92400e' }}>
                            Προτεινόμενη Ημερομηνία Χειρουργείου: {s.proposedDate}
                          </strong>
                        </div>
                        <div className="form-row-2">
                          <button
                            type="button"
                            onClick={() => handleSurgeryResponse(s, true)}
                            className="btn btn-green"
                          >
                            Αποδοχή Ημερομηνίας
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSurgeryResponse(s, false)}
                            className="btn btn-outline"
                          >
                            Αίτημα για άλλη ημερομηνία
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Αν ο ασθενής ζήτησε άλλη ημερομηνία */}
                    {s.status === 'Σε αναμονή προγραμματισμού' && s.patientResponse === 'reschedule_requested' && (
                      <div className="alert alert-info">
                        Ζητήσατε νέα ημερομηνία. Το status παραμένει <strong>«Σε αναμονή προγραμματισμού»</strong> ώστε ο χειρουργός να προτείνει νέα διαθεσιμότητα.
                      </div>
                    )}

                    {/* Αν έγινε αποδοχή */}
                    {s.status === 'Προγραμματισμένο Χειρουργείο' && (
                      <div className="card card-green" style={{ padding: 14 }}>
                        <div className="fw-700 text-sm" style={{ color: '#166534' }}>
                          STATUS: ΠΡΟΓΡΑΜΜΑΤΙΣΜΕΝΟ ΧΕΙΡΟΥΡΓΕΙΟ
                        </div>
                        <div className="text-xs mt-8">
                          Έχετε αποδεχθεί την ημερομηνία <strong>{s.proposedDate}</strong>. Μετά την ολοκλήρωση της επέμβασης, όλη η πορεία και το πρακτικό θα αποθηκευτούν μόνιμα στο Ιστορικό σας.
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Επεξήγηση Καταστάσεων */}
            <div className="card card-green" style={{ padding: 14 }}>
              <div className="fw-700 text-xs mb-8" style={{ color: '#166534' }}>
                Ενημέρωση Κατάστασης (Status) Επέμβασης:
              </div>
              <ul className="text-xs text-muted" style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 4 }}>
                <li>Με <strong>«Αποδοχή»</strong>: Το status αλλάζει σε <strong>«Προγραμματισμένο Χειρουργείο»</strong>.</li>
                <li>Με <strong>«Αίτημα για άλλη ημερομηνία»</strong>: Παραμένει <strong>«Σε αναμονή προγραμματισμού»</strong> για νέα πρόταση από τον χειρουργό.</li>
                <li>Μετά την ολοκλήρωση: Το πρακτικό χειρουργείου αποθηκεύεται μόνιμα στον Ιατρικό σας Φάκελο.</li>
              </ul>
            </div>
          </section>
        </div>
      )}

      {/* Modal Επιβεβαίωσης Ενέργειας Ασθενούς */}
      {feedbackModal && (
        <div className="modal-backdrop" onClick={() => setFeedbackModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className={`alert ${feedbackModal.type === 'info' ? 'alert-info' : 'alert-success'}`}>
              {feedbackModal.title}
            </div>
            <p className="text-sm mb-16">{feedbackModal.message}</p>
            <button
              type="button"
              onClick={() => setFeedbackModal(null)}
              className="btn btn-primary btn-full"
            >
              Εντάξει / Κλείσιμο
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}