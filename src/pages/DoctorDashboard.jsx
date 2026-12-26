import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  UserCog,
  FileText,
  Activity,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Bell,
  Save,
  AlertTriangle,
  Stethoscope,
  ClipboardCheck,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiDelete, apiGet, apiPatch, apiPost } from '../api';

const DAYS = ['Δευτέρα', 'Τρίτη', 'Τετάρτη', 'Πέμπτη', 'Παρασκευή'];

function formatDateGr(isoDate) {
  if (!isoDate || !isoDate.includes('-')) return isoDate || '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function generateBarcode() {
  const num = Math.floor(10000 + Math.random() * 90000);
  return `2027-RX-${num}`;
}

export default function DoctorDashboard() {
  const { user, updateCurrentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const tabParam = searchParams.get('tab');
  const activeTab =
    tabParam === 'surgeries' && user?.isSurgeon
      ? 'surgeries'
      : tabParam === 'appointments'
      ? 'appointments'
      : 'profile';

  const [patients, setPatients] = useState([]);
  const [availabilities, setAvailabilities] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [medicalRecords, setMedicalRecords] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [surgeries, setSurgeries] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  // Φόρμα Επεξεργασίας Προφίλ Ιατρού (Tab 1)
  const [profileForm, setProfileForm] = useState({
    specialty: '',
    department: '',
    office: '',
    phone: '',
    education: '',
    specialization: '',
    experienceYears: '',
    bio: '',
  });

  // Φόρμα Νέας Διαθεσιμότητας Εξωτερικών Ιατρείων (Tab 1)
  const [outpatientForm, setOutpatientForm] = useState({
    dayOfWeek: 'Τρίτη',
    date: '2027-01-19',
    period: 'Πρωί',
    slotsText: '09:00, 09:30, 10:00, 10:30, 11:00',
  });

  // Φόρμα Νέας Διαθεσιμότητας Χειρουργείων — μόνο Χειρουργοί (Tab 1)
  const [surgeryAvForm, setSurgeryAvForm] = useState({
    dayOfWeek: 'Παρασκευή',
    date: '2027-01-22',
    period: 'Πρωί',
    hours: '08:00 - 14:30',
  });

  // Επιλεγμένος Ασθενής & Φόρμες Φακέλου / Συνταγής (Tab 2)
  const [selectedPatientId, setSelectedPatientId] = useState('');
  const [recordForm, setRecordForm] = useState({
    diagnosis: '',
    notes: '',
    directMedication: '',
  });
  const [rejectionReasons, setRejectionReasons] = useState({});

  // Φόρμες Ενιαίας Λίστας Χειρουργείων (Tab 3)
  const [newSurgeryForm, setNewSurgeryForm] = useState({
    patientId: '',
    condition: '',
    severity: 'Μεσαία',
    estimatedDuration: '90 λεπτά',
    estimatedWait: '2-3 μήνες',
  });
  const [proposedDates, setProposedDates] = useState({});
  const [reportTexts, setReportTexts] = useState({});

  // Modal επιβεβαίωσης ενεργειών ιατρού
  const [feedbackModal, setFeedbackModal] = useState(null);

  const loadDoctorData = async () => {
    if (!user || user.role !== 'doctor') {
      setLoading(false);
      return;
    }
    try {
      const [pts, avs, appts, recs, rxs, surgs, revs] = await Promise.all([
        apiGet('/users?role=patient'),
        apiGet(`/availabilities?doctorId=${user.id}`),
        apiGet(`/appointments?doctorId=${user.id}`),
        apiGet('/medicalRecords'),
        apiGet(`/prescriptions?doctorId=${user.id}`),
        apiGet('/surgeries'),
        apiGet(`/reviews?doctorId=${user.id}`),
      ]);

      setPatients(pts);
      setAvailabilities(avs);
      setAppointments(appts);
      setMedicalRecords(recs);
      setPrescriptions(rxs.sort((a, b) => b.id - a.id));
      setSurgeries(surgs);
      setReviews(revs.sort((a, b) => b.id - a.id));

      setProfileForm({
        specialty: user.specialty || '',
        department: user.department || '',
        office: user.office || '',
        phone: user.phone || '',
        education: user.education || '',
        specialization: user.specialization || '',
        experienceYears: user.experienceYears || '',
        bio: user.bio || '',
      });

      if (!selectedPatientId && pts.length > 0) {
        const firstApptPatient = appts.find((a) => a.status === 'scheduled')?.patientId;
        setSelectedPatientId(String(firstApptPatient || pts[0].id));
      }
      if (!newSurgeryForm.patientId && pts.length > 0) {
        setNewSurgeryForm((prev) => ({ ...prev, patientId: String(pts[0].id) }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoctorData();
  }, [user]);

  const setTab = (tab) => {
    if (tab === 'profile') setSearchParams({});
    else setSearchParams({ tab });
  };

  const getPatient = (id) => patients.find((p) => String(p.id) === String(id));
  const getPatientRecord = (pid) => medicalRecords.find((r) => String(r.patientId) === String(pid));

  // ==================== HANDLERS TAB 1 ====================
  const handleSaveProfile = async (e) => {
    e.preventDefault();
    await updateCurrentUser({
      ...profileForm,
      experienceYears: Number(profileForm.experienceYears) || 0,
    });
    setFeedbackModal({
      title: 'Ενημέρωση Προφίλ Ιατρού',
      message: 'Τα στοιχεία του προφίλ σας ενημερώθηκαν στον JSON Server και εμφανίζονται πλέον στην Αναζήτηση Ιατρών.',
    });
  };

  const handleAddOutpatientAvailability = async (e) => {
    e.preventDefault();
    const slots = Array.from(
      new Set(
        outpatientForm.slotsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );
    if (slots.length === 0) return;

    const duplicate = availabilities.find(
      (av) =>
        av.type === 'outpatient' &&
        av.date === outpatientForm.date &&
        av.period === outpatientForm.period
    );
    if (duplicate) {
      setFeedbackModal({
        title: 'Διπλότυπη Διαθεσιμότητα',
        message: `Υπάρχει ήδη διαθεσιμότητα εξωτερικών ιατρείων για ${formatDateGr(outpatientForm.date)} (${outpatientForm.period}). Διαγράψτε την πρώτα ή επιλέξτε άλλη ημερομηνία/ζώνη.`,
      });
      return;
    }

    await apiPost('/availabilities', {
      doctorId: user.id,
      type: 'outpatient',
      dayOfWeek: outpatientForm.dayOfWeek,
      date: outpatientForm.date,
      period: outpatientForm.period,
      slots,
    });

    setFeedbackModal({
      title: 'Καταχώρηση Διαθεσιμότητας Εξωτερικών Ιατρείων',
      message: `Οι διαθέσιμες ώρες για ${outpatientForm.dayOfWeek} (${formatDateGr(outpatientForm.date)}) καταχωρήθηκαν και είναι πλέον διαθέσιμες για κράτηση από τους ασθενείς.`,
    });
    await loadDoctorData();
  };

  const handleAddSurgeryAvailability = async (e) => {
    e.preventDefault();
    const hours = surgeryAvForm.hours.trim() || '08:00 - 14:30';

    const duplicate = availabilities.find(
      (av) =>
        av.type === 'surgery' &&
        av.date === surgeryAvForm.date &&
        av.period === surgeryAvForm.period
    );
    if (duplicate) {
      setFeedbackModal({
        title: 'Διπλότυπη Διαθεσιμότητα Χειρουργείου',
        message: `Υπάρχει ήδη διαθεσιμότητα χειρουργείου για ${formatDateGr(surgeryAvForm.date)} (${surgeryAvForm.period}). Διαγράψτε την πρώτα ή επιλέξτε άλλη ημερομηνία/ζώνη.`,
      });
      return;
    }

    await apiPost('/availabilities', {
      doctorId: user.id,
      type: 'surgery',
      dayOfWeek: surgeryAvForm.dayOfWeek,
      date: surgeryAvForm.date,
      period: surgeryAvForm.period,
      slots: [hours],
    });

    setFeedbackModal({
      title: 'Καταχώρηση Διαθεσιμότητας Χειρουργείων',
      message: `Το ωράριο χειρουργείου (${surgeryAvForm.dayOfWeek} ${formatDateGr(surgeryAvForm.date)}, ${hours}) αποθηκεύτηκε.`,
    });
    await loadDoctorData();
  };

  const handleDeleteAvailability = async (id) => {
    await apiDelete(`/availabilities/${id}`);
    await loadDoctorData();
  };

  // ==================== HANDLERS TAB 2 ====================
  const handleCompleteAppointment = async (appt) => {
    await apiPatch(`/appointments/${appt.id}`, { status: 'completed' });
    setFeedbackModal({
      title: 'Ολοκλήρωση Ραντεβού',
      message: 'Το ραντεβού σημειώθηκε ως ολοκληρωμένο. Ο ασθενής μπορεί πλέον να υποβάλει προαιρετική αξιολόγηση.',
    });
    await loadDoctorData();
  };

  const handleSaveMedicalRecord = async (e) => {
    e.preventDefault();
    if (!selectedPatientId || !recordForm.diagnosis.trim()) return;

    const pid = Number(selectedPatientId);
    const today = new Date().toISOString().slice(0, 10);
    const existingRecord = getPatientRecord(pid);

    const newEntry = {
      id: Date.now(),
      date: today,
      doctorId: user.id,
      doctorName: user.fullName,
      department: user.department,
      diagnosis: recordForm.diagnosis.trim(),
      notes: recordForm.notes.trim(),
    };

    if (existingRecord) {
      await apiPatch(`/medicalRecords/${existingRecord.id}`, {
        entries: [...existingRecord.entries, newEntry],
      });
    } else {
      await apiPost('/medicalRecords', {
        patientId: pid,
        createdAt: today,
        createdByDoctorId: user.id,
        createdByDoctorName: user.fullName,
        entries: [newEntry],
      });
    }

    let barcodeNote = '';
    if (recordForm.directMedication.trim()) {
      const code = generateBarcode();
      await apiPost('/prescriptions', {
        patientId: pid,
        doctorId: user.id,
        doctorName: user.fullName,
        medication: recordForm.directMedication.trim(),
        otherMedications: 'Άμεση συνταγογράφηση κατά το ραντεβού',
        examNotes: 'Κλινική εξέταση ραντεβού',
        status: 'approved',
        barcode: code,
        rejectionReason: '',
        createdAt: today,
      });
      barcodeNote = ` Επιπλέον εκδόθηκε άμεση συνταγή με Barcode: ${code}.`;
    }

    setRecordForm({ diagnosis: '', notes: '', directMedication: '' });
    setFeedbackModal({
      title: existingRecord ? 'Ενημέρωση Ιατρικού Φακέλου' : 'Δημιουργία Νέου Ιατρικού Φακέλου',
      message: `${
        existingRecord
          ? 'Η νέα διάγνωση προστέθηκε στον υπάρχοντα φάκελο του ασθενούς.'
          : 'Δημιουργήθηκε νέος ιατρικός φάκελος για τον ασθενή.'
      }${barcodeNote}`,
    });
    await loadDoctorData();
  };

  const handleApprovePrescription = async (rx) => {
    const code = generateBarcode();
    await apiPatch(`/prescriptions/${rx.id}`, {
      status: 'approved',
      barcode: code,
      rejectionReason: '',
    });
    setFeedbackModal({
      title: 'Έγκριση Συνταγής & Αποστολή Barcode',
      message: `Η συνταγή εγκρίθηκε και το Barcode (${code}) στάλθηκε στον φάκελο του ασθενούς.`,
    });
    await loadDoctorData();
  };

  const handleRejectPrescription = async (rx) => {
    const reason = (rejectionReasons[rx.id] || '').trim();
    if (!reason) {
      alert('Συμπληρώστε υποχρεωτικά την αιτιολογία απόρριψης για να ενημερωθεί ο ασθενής.');
      return;
    }
    await apiPatch(`/prescriptions/${rx.id}`, {
      status: 'rejected',
      barcode: '',
      rejectionReason: reason,
    });
    setFeedbackModal({
      title: 'Απόρριψη Αιτήματος Συνταγογράφησης',
      message: `Το αίτημα απορρίφθηκε και ο ασθενής ενημερώθηκε με την αιτιολογία: «${reason}».`,
    });
    await loadDoctorData();
  };

  // ==================== HANDLERS TAB 3 (ΧΕΙΡΟΥΡΓΟΙ) ====================
  const handleRegisterSurgery = async (e) => {
    e.preventDefault();
    if (!newSurgeryForm.patientId || !newSurgeryForm.condition.trim()) return;
    const pt = getPatient(newSurgeryForm.patientId);
    const waitingCount = surgeries.filter((s) => s.status === 'Σε αναμονή προγραμματισμού').length;

    await apiPost('/surgeries', {
      patientId: Number(newSurgeryForm.patientId),
      patientName: pt?.fullName || 'Ασθενής',
      patientAmka: pt?.amka || '',
      surgeonId: user.id,
      surgeonName: user.fullName,
      department: user.department,
      condition: newSurgeryForm.condition.trim(),
      severity: newSurgeryForm.severity,
      estimatedDuration: newSurgeryForm.estimatedDuration.trim() || '60 λεπτά',
      status: 'Σε αναμονή προγραμματισμού',
      queuePosition: waitingCount + 1,
      estimatedWait: newSurgeryForm.estimatedWait.trim() || '2-3 μήνες',
      proposedDate: '',
      notificationSent: false,
      patientResponse: 'none',
      surgicalReport: '',
      completedDate: '',
    });

    setNewSurgeryForm((prev) => ({ ...prev, condition: '' }));
    setFeedbackModal({
      title: 'Εγγραφή στην Ενιαία Λίστα Χειρουργείων',
      message: `Ο/Η ασθενής ${pt?.fullName} καταχωρήθηκε αυτόματα στην Ενιαία Λίστα Χειρουργείων με status «Σε αναμονή προγραμματισμού».`,
    });
    await loadDoctorData();
  };

  const handleSendSurgeryNotification = async (surgery) => {
    const dt = (proposedDates[surgery.id] || surgery.proposedDate || '').trim();
    if (!dt) {
      alert('Ορίστε ημερομηνία & ώρα επέμβασης πριν την αποστολή ειδοποίησης.');
      return;
    }
    await apiPatch(`/surgeries/${surgery.id}`, {
      proposedDate: dt,
      notificationSent: true,
      patientResponse: 'pending',
      status: 'Σε αναμονή προγραμματισμού',
    });
    setFeedbackModal({
      title: 'Αποστολή Ειδοποίησης Χειρουργείου στον Ασθενή',
      message: `Εστάλη ειδοποίηση στον/στην ${surgery.patientName} για τις ${dt}. Μόλις γίνει Αποδοχή, το status θα αλλάξει σε «Προγραμματισμένο Χειρουργείο».`,
    });
    await loadDoctorData();
  };

  const handleCompleteSurgery = async (surgery) => {
    const report = (reportTexts[surgery.id] || '').trim();
    if (!report) {
      alert('Συμπληρώστε την πορεία και το Πρακτικό Χειρουργείου πριν την ολοκλήρωση.');
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    // 1. Ενημέρωση κατάστασης χειρουργείου σε Ολοκληρωμένο
    await apiPatch(`/surgeries/${surgery.id}`, {
      status: 'Ολοκληρωμένο',
      surgicalReport: report,
      completedDate: today,
      queuePosition: 0,
      estimatedWait: 'Ολοκληρωμένο',
    });

    // 2. Μόνιμη αποθήκευση του Πρακτικού & Πορείας στον Ιατρικό Φάκελο (Ιστορικό) του ασθενούς
    const existingRecord = getPatientRecord(surgery.patientId);
    const surgeryEntry = {
      id: Date.now(),
      date: today,
      doctorId: user.id,
      doctorName: user.fullName,
      department: user.department,
      diagnosis: `Ολοκληρωμένη Χειρουργική Επέμβαση: ${surgery.condition}`,
      notes: `Πρακτικό Χειρουργείου & Πορεία: ${report}`,
    };

    if (existingRecord) {
      await apiPatch(`/medicalRecords/${existingRecord.id}`, {
        entries: [...existingRecord.entries, surgeryEntry],
      });
    } else {
      await apiPost('/medicalRecords', {
        patientId: surgery.patientId,
        createdAt: today,
        createdByDoctorId: user.id,
        createdByDoctorName: user.fullName,
        entries: [surgeryEntry],
      });
    }

    setFeedbackModal({
      title: 'Ολοκλήρωση Επέμβασης & Αποθήκευση Πρακτικού',
      message: `Η επέμβαση ολοκληρώθηκε και όλη η πορεία μαζί με το Πρακτικό Χειρουργείου αποθηκεύτηκαν μόνιμα στο Ιστορικό του ασθενούς ${surgery.patientName}.`,
    });
    await loadDoctorData();
  };

  if (!user || user.role !== 'doctor') {
    return (
      <Layout>
        <div className="card" style={{ maxWidth: 540, margin: '24px auto', textAlign: 'center' }}>
          <h2 className="mb-8">Πύλη Ιατρών & Χειρουργών</h2>
          <p className="text-sm text-muted mb-16">
            Για πρόσβαση στις διαθεσιμότητες, στους ιατρικούς φακέλους, στις συνταγές και στην Ενιαία Λίστα Χειρουργείων, συνδεθείτε με λογαριασμό Ιατρού.
          </p>
          <Link to="/auth?role=doctor" className="btn btn-dark">
            Είσοδος Ιατρού / Χειρουργού
          </Link>
        </div>
      </Layout>
    );
  }

  const outpatientAvs = availabilities.filter((a) => a.type === 'outpatient');
  const surgeryAvs = availabilities.filter((a) => a.type === 'surgery');
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + Number(r.rating), 0) / reviews.length).toFixed(1)
      : '—';

  const selectedPatient = getPatient(selectedPatientId);
  const selectedPatientRecord = getPatientRecord(selectedPatientId);
  const pendingPrescriptions = prescriptions.filter((p) => p.status === 'pending');
  const processedPrescriptions = prescriptions.filter((p) => p.status !== 'pending');

  const waitingSurgeries = surgeries.filter((s) => s.status === 'Σε αναμονή προγραμματισμού');
  const scheduledSurgeries = surgeries.filter((s) => s.status === 'Προγραμματισμένο Χειρουργείο');
  const completedSurgeries = surgeries.filter((s) => s.status === 'Ολοκληρωμένο');

  return (
    <Layout>
      {/* Μπάρα Καρτελών Ιατρού / Χειρουργού */}
      <div className="flex-between mb-16">
        <div className="tabs-bar" style={{ marginBottom: 0 }}>
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`tab-btn ${activeTab === 'profile' ? 'active-dark' : ''}`}
          >
            <UserCog size={16} /> 1. Προφίλ, Αξιολογήσεις & Διαθεσιμότητα
          </button>
          <button
            type="button"
            onClick={() => setTab('appointments')}
            className={`tab-btn ${activeTab === 'appointments' ? 'active-dark' : ''}`}
          >
            <FileText size={16} /> 2. Ραντεβού, Φάκελοι Ασθενών & Συνταγές
            {pendingPrescriptions.length > 0 && (
              <span className="role-badge badge-red">{pendingPrescriptions.length}</span>
            )}
          </button>
          {user.isSurgeon && (
            <button
              type="button"
              onClick={() => setTab('surgeries')}
              className={`tab-btn ${activeTab === 'surgeries' ? 'active-purple' : ''}`}
            >
              <Activity size={16} /> 3. Ενιαία Λίστα Χειρουργείων & Πρακτικά
            </button>
          )}
        </div>

        <span className={`role-badge ${user.isSurgeon ? 'badge-purple' : 'badge-blue'}`}>
          <Stethoscope size={13} /> {user.fullName} — {user.isSurgeon ? 'Καταχωρημένος Χειρουργός' : 'Ιατρός Εξωτερικών Ιατρείων'}
        </span>
      </div>

      {loading ? (
        <div className="card text-muted">Φόρτωση δεδομένων ιατρού...</div>
      ) : activeTab === 'profile' ? (
        /* ==================== TAB 1: FRAME 06 ==================== */
        <div className="grid-2">
          {/* Αριστερή Στήλη: Επεξεργασία Προφίλ & Αξιολογήσεις Ασθενών */}
          <div className="flex" style={{ flexDirection: 'column', gap: 20 }}>
            <section className="card">
              <div className="flex-between mb-12">
                <h2 style={{ fontSize: '1.1rem' }}>Προφίλ Ιατρού (Επεξεργασία & Ενημέρωση)</h2>
                {user.isSurgeon && (
                  <span className="role-badge badge-purple">Καταχωρημένος Χειρουργός</span>
                )}
              </div>

              <form onSubmit={handleSaveProfile}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Ειδικότητα</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.specialty}
                      onChange={(e) => setProfileForm({ ...profileForm, specialty: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Τμήμα / Κλινική</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.department}
                      onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Γραφείο</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.office}
                      onChange={(e) => setProfileForm({ ...profileForm, office: e.target.value })}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Τηλέφωνο Επικοινωνίας</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Ειδίκευση</label>
                    <input
                      type="text"
                      className="form-control"
                      value={profileForm.specialization}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, specialization: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Έτη Εμπειρίας</label>
                    <input
                      type="number"
                      min={0}
                      className="form-control"
                      value={profileForm.experienceYears}
                      onChange={(e) =>
                        setProfileForm({ ...profileForm, experienceYears: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Σπουδές & Μετεκπαίδευση</label>
                  <input
                    type="text"
                    className="form-control"
                    value={profileForm.education}
                    onChange={(e) => setProfileForm({ ...profileForm, education: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Σύντομο Βιογραφικό</label>
                  <textarea
                    rows={2}
                    className="form-control"
                    value={profileForm.bio}
                    onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                  />
                </div>

                <button type="submit" className="btn btn-primary btn-full">
                  <Save size={15} /> Αποθήκευση Αλλαγών Προφίλ
                </button>
              </form>
            </section>

            {/* Προβολή Αξιολογήσεων από Ασθενείς */}
            <section className="card">
              <div className="flex-between mb-12">
                <h2 style={{ fontSize: '1.1rem' }}>Αξιολογήσεις από Ασθενείς</h2>
                <span className="role-badge badge-amber">
                  Μέσος Όρος: {avgRating} / 5.0 ({reviews.length})
                </span>
              </div>

              {reviews.length === 0 ? (
                <div className="text-sm text-muted">Δεν έχουν υποβληθεί ακόμη αξιολογήσεις.</div>
              ) : (
                <div className="flex" style={{ flexDirection: 'column', gap: 10 }}>
                  {reviews.map((rev) => (
                    <div key={rev.id} className="card card-amber" style={{ padding: 12 }}>
                      <div className="flex-between mb-8">
                        <span className="fw-700 text-xs" style={{ color: '#92400e' }}>
                          {rev.rating}/5 — {rev.patientName}
                        </span>
                        <span className="text-xs text-muted">{formatDateGr(rev.date)}</span>
                      </div>
                      <div className="text-xs">«{rev.comment}»</div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Δεξιά Στήλη: Δημιουργία Διαθεσιμότητας Εξωτερικών Ιατρείων & Χειρουργείων */}
          <div className="flex" style={{ flexDirection: 'column', gap: 20 }}>
            {/* 1. Εξωτερικά Ιατρεία */}
            <section className="card">
              <h2 style={{ fontSize: '1.1rem', marginBottom: 4 }}>
                Δημιουργία Διαθεσιμότητας Εξωτερικών Ιατρείων
              </h2>
              <p className="text-xs text-muted mb-12">
                Προσδιορίστε τις ημέρες & ώρες για ραντεβού ασθενών. Κάθε ώρα αντιστοιχεί σε 1 ραντεβού.
              </p>

              <form onSubmit={handleAddOutpatientAvailability} className="card mb-16" style={{ background: '#f8fafc', padding: 14 }}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Ημέρα Εβδομάδας</label>
                    <select
                      className="form-control"
                      value={outpatientForm.dayOfWeek}
                      onChange={(e) => setOutpatientForm({ ...outpatientForm, dayOfWeek: e.target.value })}
                    >
                      {DAYS.map((d) => (
                        <option key={d} value={d}>{d}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ημερομηνία</label>
                    <input
                      type="date"
                      className="form-control"
                      value={outpatientForm.date}
                      onChange={(e) => setOutpatientForm({ ...outpatientForm, date: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Ζώνη Ώρας</label>
                    <select
                      className="form-control"
                      value={outpatientForm.period}
                      onChange={(e) => setOutpatientForm({ ...outpatientForm, period: e.target.value })}
                    >
                      <option value="Πρωί">Πρωί</option>
                      <option value="Απόγευμα">Απόγευμα</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ώρες Ραντεβού (με κόμμα)</label>
                    <input
                      type="text"
                      className="form-control"
                      value={outpatientForm.slotsText}
                      onChange={(e) => setOutpatientForm({ ...outpatientForm, slotsText: e.target.value })}
                      placeholder="09:00, 09:30, 10:00"
                      required
                    />
                  </div>
                </div>

                <button type="submit" className="btn btn-green btn-full">
                  <Plus size={15} /> Καταχώρηση Διαθεσιμότητας Εξωτερικών Ιατρείων
                </button>
              </form>

              <div className="text-xs fw-700 mb-8">Ενεργές Διαθεσιμότητες Εξωτερικών Ιατρείων ({outpatientAvs.length}):</div>
              <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                {outpatientAvs.map((av) => (
                  <div key={av.id} className="card card-green flex-between" style={{ padding: 10 }}>
                    <div>
                      <div className="fw-700 text-xs" style={{ color: '#166534' }}>
                        {av.dayOfWeek} {formatDateGr(av.date)} ({av.period})
                      </div>
                      <div className="text-xs text-muted mt-8">Ώρες: {av.slots.join(' | ')}</div>
                    </div>
                    <button
  type="button"
  onClick={() => handleDeleteAvailability(av.id)}
  className="btn btn-outline btn-sm"
  style={{ flexShrink: 0 }}
>
  Διαγραφή
</button>
                  </div>
                ))}
              </div>
            </section>

            {/* 2. Χειρουργεία — ΑΠΟΚΛΕΙΣΤΙΚΑ για Ιατρούς-Χειρουργούς */}
            {user.isSurgeon ? (
              <section className="card card-purple">
                <div className="flex-between mb-8">
                  <h2 style={{ fontSize: '1.1rem', color: '#5b21b6' }}>
                    Δημιουργία Διαθεσιμότητας για Χειρουργεία
                  </h2>
                  <span className="role-badge badge-purple">ΜΟΝΟ ΓΙΑ ΧΕΙΡΟΥΡΓΟΥΣ</span>
                </div>
                <p className="text-xs text-muted mb-12">
                  Προσδιορίστε τις ημέρες και ώρες που χειρουργείτε. Ορατό μόνο για καταχωρημένους ιατρούς-χειρουργούς.
                </p>

                <form onSubmit={handleAddSurgeryAvailability} className="card mb-12" style={{ padding: 14 }}>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label className="form-label">Ημέρα Χειρουργείου</label>
                      <select
                        className="form-control"
                        value={surgeryAvForm.dayOfWeek}
                        onChange={(e) => setSurgeryAvForm({ ...surgeryAvForm, dayOfWeek: e.target.value })}
                      >
                        {DAYS.map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Ημερομηνία</label>
                      <input
                        type="date"
                        className="form-control"
                        value={surgeryAvForm.date}
                        onChange={(e) => setSurgeryAvForm({ ...surgeryAvForm, date: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Ωράριο Χειρουργικής Αίθουσας</label>
                    <input
                      type="text"
                      className="form-control"
                      value={surgeryAvForm.hours}
                      onChange={(e) => setSurgeryAvForm({ ...surgeryAvForm, hours: e.target.value })}
                      placeholder="π.χ. 08:00 - 14:30"
                      required
                    />
                  </div>
                  <button type="submit" className="btn btn-purple btn-full">
                    <Plus size={15} /> Καταχώρηση Διαθεσιμότητας Χειρουργείων
                  </button>
                </form>

                <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
                  {surgeryAvs.map((av) => (
                    <div key={av.id} className="card flex-between" style={{ padding: 10 }}>
                      <div className="text-xs">
                        <strong style={{ color: '#5b21b6' }}>
                          {av.dayOfWeek} {formatDateGr(av.date)}
                        </strong>{' '}
                        — Ώρες: {av.slots.join(', ')}
                      </div>
                      <button
  type="button"
  onClick={() => handleDeleteAvailability(av.id)}
  className="btn btn-outline btn-sm"
  style={{ flexShrink: 0 }}
>
  Διαγραφή
</button>
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <section className="card" style={{ background: '#f8fafc' }}>
                <div className="fw-700 text-sm mb-8">Διαθεσιμότητα Χειρουργείων</div>
                <p className="text-xs text-muted">
                  Η ενότητα διαθεσιμότητας χειρουργείων είναι διαθέσιμη αποκλειστικά σε ιατρούς που είναι καταχωρημένοι στο σύστημα και ως χειρουργοί (π.χ. Δρ. Ελένη Μακρή).
                </p>
              </section>
            )}
          </div>
        </div>
      ) : activeTab === 'appointments' ? (
        /* ==================== TAB 2: FRAME 07 ==================== */
        <div className="grid-3">
          {/* Στήλη 1: Δηλωμένα Ραντεβού Ασθενών */}
          <section className="card">
            <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>Δηλωμένα Ραντεβού Ασθενών</h2>
            <p className="text-xs text-muted mb-12">
              Επιλέξτε ασθενή για άνοιγμα/δημιουργία φακέλου την ημέρα του ραντεβού.
            </p>

            {appointments.length === 0 ? (
              <div className="text-sm text-muted mb-16">Δεν υπάρχουν δηλωμένα ραντεβού.</div>
            ) : (
              <div className="flex mb-16" style={{ flexDirection: 'column', gap: 10 }}>
                {appointments
                  .filter((a) => a.status !== 'cancelled')
                  .map((appt) => {
                    const pt = getPatient(appt.patientId);
                    const hasRec = Boolean(getPatientRecord(appt.patientId));
                    const isSelected = String(selectedPatientId) === String(appt.patientId);

                    return (
                      <div
                        key={appt.id}
                        className={`card ${isSelected ? 'card-blue' : ''}`}
                        style={{ padding: 12, cursor: 'pointer' }}
                        onClick={() => setSelectedPatientId(String(appt.patientId))}
                      >
                        <div className="flex-between mb-8">
                          <span
                            className={`role-badge ${
                              appt.status === 'scheduled' ? 'badge-blue' : 'badge-gray'
                            }`}
                          >
                            {appt.status === 'scheduled'
                              ? `${formatDateGr(appt.date)} • ${appt.time}`
                              : `ΟΛΟΚΛΗΡΩΘΗΚΕ (${formatDateGr(appt.date)})`}
                          </span>
                        </div>
                        <div className="fw-700 text-sm">{pt?.fullName || 'Ασθενής'}</div>
                        <div className="text-xs text-muted">
                          ΑΜΚΑ: {pt?.amka} | Αλλεργίες: <strong>{pt?.allergies}</strong>
                        </div>
                        <div className="text-xs mt-8" style={{ color: hasRec ? '#166534' : '#1d4ed8', fontWeight: 700 }}>
                          {hasRec
                            ? 'Φάκελος: Υπάρχει (Επιλέξτε για ενημέρωση)'
                            : '+ Νέος Ασθενής: Δημιουργία Νέου Φακέλου'}
                        </div>
                        {appt.status === 'scheduled' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCompleteAppointment(appt);
                            }}
                            className="btn btn-outline btn-sm mt-8 btn-full"
                          >
                            <ClipboardCheck size={14} /> Σημείωση ως Ολοκληρωμένο
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Άμεση επιλογή οποιουδήποτε ασθενούς */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Ή επιλέξτε οποιονδήποτε εγγεγραμμένο ασθενή:</label>
              <select
                className="form-control"
                value={selectedPatientId}
                onChange={(e) => setSelectedPatientId(e.target.value)}
              >
                {patients.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    {pt.fullName} (ΑΜΚΑ: {pt.amka})
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Στήλη 2: Δημιουργία / Ενημέρωση Φακέλου Ασθενούς & Άμεση Συνταγογράφηση */}
          <section className="card">
            <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>
              Φάκελος Ασθενούς (Ημέρα Ραντεβού)
            </h2>
            {selectedPatient && (
              <div className="alert alert-info" style={{ padding: '8px 12px', fontSize: '0.8rem' }}>
                <strong>Ασθενής:</strong> {selectedPatient.fullName} (ΑΜΚΑ: {selectedPatient.amka})<br />
                <strong>Ομ. Αίματος:</strong> {selectedPatient.bloodType} |{' '}
                <strong>Αλλεργίες:</strong>{' '}
                <span style={{ color: '#dc2626', fontWeight: 700 }}>{selectedPatient.allergies}</span>
              </div>
            )}

            {/* Ιστορικό υπάρχοντος φακέλου */}
            {selectedPatientRecord ? (
              <div className="card mb-12" style={{ background: '#f8fafc', padding: 10, maxHeight: 160, overflowY: 'auto' }}>
                <div className="text-xs fw-700 mb-8">
                  Ιστορικό Φακέλου (Αρχική δημιουργία: {selectedPatientRecord.createdByDoctorName}):
                </div>
                {[...selectedPatientRecord.entries].reverse().map((en) => (
                  <div key={en.id} className="text-xs mb-8" style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: 6 }}>
                    <strong>{formatDateGr(en.date)} ({en.doctorName}):</strong> {en.diagnosis}
                    {en.notes && <div className="text-muted">{en.notes}</div>}
                  </div>
                ))}
              </div>
            ) : (
              <div className="alert alert-info text-xs">
                Ο ασθενής δεν διαθέτει ακόμη φάκελο. Με την αποθήκευση θα <strong>δημιουργηθεί νέος Ιατρικός Φάκελος</strong>.
              </div>
            )}

            <form onSubmit={handleSaveMedicalRecord}>
              <div className="form-group">
                <label className="form-label">1. Καταγραφή Κλινικής Εξέτασης & Διάγνωσης *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="π.χ. Κλινική εικόνα χολολιθίασης / Ιογενής λοίμωξη"
                  value={recordForm.diagnosis}
                  onChange={(e) => setRecordForm({ ...recordForm, diagnosis: e.target.value })}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Σημειώσεις & Οδηγίες Φακέλου</label>
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="π.χ. Υπερηχογράφημα θετικό, σύσταση για επανεξέταση..."
                  value={recordForm.notes}
                  onChange={(e) => setRecordForm({ ...recordForm, notes: e.target.value })}
                />
              </div>

              <div className="form-group">
                <label className="form-label">2. Άμεση Συνταγογράφηση Ιατρού (Προαιρετικά)</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="π.χ. Paracetamol 1000mg — 1x3 επί πόνου (αυτόματο Barcode)"
                  value={recordForm.directMedication}
                  onChange={(e) =>
                    setRecordForm({ ...recordForm, directMedication: e.target.value })
                  }
                />
              </div>

              <button type="submit" className="btn btn-green btn-full mb-12">
                <Save size={15} />{' '}
                {selectedPatientRecord
                  ? 'Ενημέρωση Φακέλου & Έκδοση Συνταγής'
                  : 'Δημιουργία Νέου Φακέλου Ασθενούς'}
              </button>
            </form>

            {user.isSurgeon && selectedPatient && (
              <div className="card card-purple" style={{ padding: 12 }}>
                <div className="fw-700 text-xs mb-8" style={{ color: '#5b21b6' }}>
                  Χρειάζεται ο ασθενής χειρουργική επέμβαση;
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNewSurgeryForm((prev) => ({ ...prev, patientId: String(selectedPatient.id) }));
                    setTab('surgeries');
                  }}
                  className="btn btn-purple btn-sm btn-full"
                >
                  + Εγγραφή {selectedPatient.fullName} στη Λίστα Χειρουργείου
                </button>
              </div>
            )}
          </section>

          {/* Στήλη 3: Αιτήματα Συνταγογράφησης Ασθενών (Έγκριση / Απόρριψη) */}
          <section className="card">
            <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>
              Αιτήματα Συνταγογράφησης ({pendingPrescriptions.length} Εκκρεμή)
            </h2>
            <p className="text-xs text-muted mb-12">
              Εγκρίνετε (αποστολή Barcode) ή απορρίψτε (με αιτιολογία) τα αιτήματα των ασθενών.
            </p>

            {pendingPrescriptions.length === 0 ? (
              <div className="card mb-12 text-xs text-muted" style={{ background: '#f8fafc' }}>
                Δεν υπάρχουν εκκρεμή αιτήματα συνταγογράφησης προς επεξεργασία.
              </div>
            ) : (
              <div className="flex mb-16" style={{ flexDirection: 'column', gap: 12 }}>
                {pendingPrescriptions.map((rx) => {
                  const pt = getPatient(rx.patientId);
                  const hasAllergy = pt?.allergies && pt.allergies !== 'Καμία γνωστή';

                  return (
                    <div
                      key={rx.id}
                      className={`card ${hasAllergy ? 'card-red' : 'card-green'}`}
                      style={{ padding: 12 }}
                    >
                      <div className="fw-700 text-sm">{pt?.fullName || 'Ασθενής'}</div>
                      <div className="text-xs fw-700 mt-8">Αιτούμενο: {rx.medication}</div>
                      <div className="text-xs text-muted mt-8">
                        Άλλα φάρμακα: {rx.otherMedications} | Εξετάσεις: {rx.examNotes}
                      </div>

                      {hasAllergy && (
                        <div
                          className="text-xs fw-700 mt-8 flex gap-8"
                          style={{ color: '#991b1b', alignItems: 'center' }}
                        >
                          <AlertTriangle size={14} /> Προειδοποίηση Φακέλου: {pt.allergies}!
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => handleApprovePrescription(rx)}
                        className="btn btn-green btn-sm btn-full mt-12"
                      >
                        <CheckCircle2 size={14} /> Έγκριση & Αποστολή Barcode
                      </button>

                      <div className="mt-8">
                        <input
                          type="text"
                          className="form-control mb-8"
                          style={{ fontSize: '0.78rem', padding: '6px 8px' }}
                          placeholder="Αιτιολογία απόρριψης (π.χ. αλλεργία στην Πενικιλίνη)..."
                          value={rejectionReasons[rx.id] || ''}
                          onChange={(e) =>
                            setRejectionReasons((prev) => ({ ...prev, [rx.id]: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          onClick={() => handleRejectPrescription(rx)}
                          className="btn btn-red btn-sm btn-full"
                        >
                          <XCircle size={14} /> Απόρριψη & Ενημέρωση Ασθενούς
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {processedPrescriptions.length > 0 && (
              <div>
                <div className="text-xs fw-700 mb-8 text-muted">Πρόσφατα Διεκπεραιωμένα:</div>
                <div className="flex" style={{ flexDirection: 'column', gap: 6 }}>
                  {processedPrescriptions.slice(0, 4).map((rx) => {
                    const pt = getPatient(rx.patientId);
                    return (
                      <div key={rx.id} className="card text-xs" style={{ padding: 8, background: '#f8fafc' }}>
                        <strong>{pt?.fullName}</strong>: {rx.medication} —{' '}
                        {rx.status === 'approved' ? (
                          <span style={{ color: '#166534', fontWeight: 700 }}>{rx.barcode}</span>
                        ) : (
                          <span style={{ color: '#991b1b', fontWeight: 700 }}>Απορρίφθηκε</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* ==================== TAB 3: FRAME 08 (ΜΟΝΟ ΧΕΙΡΟΥΡΓΟΙ) ==================== */
        <div className="grid-sidebar-left">
          {/* Αριστερή Στήλη: Εγγραφή Ασθενούς για Χειρουργείο */}
          <section className="card">
            <h2 style={{ fontSize: '1.08rem', marginBottom: 4 }}>+ Εγγραφή Ασθενούς για Χειρουργείο</h2>
            <p className="text-xs text-muted mb-12">
              Η εγγραφή περνάει αυτόματα στην Ενιαία Λίστα Χειρουργείων με status «Σε αναμονή προγραμματισμού».
            </p>

            <form onSubmit={handleRegisterSurgery}>
              <div className="form-group">
                <label className="form-label">1. Επιλογή Ασθενούς *</label>
                <select
                  className="form-control"
                  value={newSurgeryForm.patientId}
                  onChange={(e) =>
                    setNewSurgeryForm({ ...newSurgeryForm, patientId: e.target.value })
                  }
                  required
                >
                  {patients.map((pt) => (
                    <option key={pt.id} value={pt.id}>
                      {pt.fullName} (ΑΜΚΑ: {pt.amka})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">2. Πάθηση & Προτεινόμενη Επέμβαση *</label>
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="π.χ. Χολολιθίαση (ICD-10: K80) — Λαπαροσκοπική Χολοκυστεκτομή"
                  value={newSurgeryForm.condition}
                  onChange={(e) =>
                    setNewSurgeryForm({ ...newSurgeryForm, condition: e.target.value })
                  }
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">3. Βαρύτητα / Προτεραιότητα Περιστατικού</label>
                <div className="grid-3" style={{ gap: 6 }}>
                  {['Χαμηλή', 'Μεσαία', 'Υψηλή'].map((sev) => (
                    <button
                      key={sev}
                      type="button"
                      onClick={() => setNewSurgeryForm({ ...newSurgeryForm, severity: sev })}
                      className={`btn btn-sm ${
                        newSurgeryForm.severity === sev
                          ? sev === 'Υψηλή'
                            ? 'btn-red'
                            : sev === 'Μεσαία'
                            ? 'btn-amber'
                            : 'btn-green'
                          : 'btn-outline'
                      }`}
                    >
                      {sev}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">4. Εκτιμώμενη Διάρκεια Επέμβασης</label>
                <input
                  type="text"
                  className="form-control"
                  value={newSurgeryForm.estimatedDuration}
                  onChange={(e) =>
                    setNewSurgeryForm({ ...newSurgeryForm, estimatedDuration: e.target.value })
                  }
                  placeholder="π.χ. 90 λεπτά"
                />
              </div>

              <div className="form-group">
                <label className="form-label">5. Μέσος Χρόνος Αναμονής</label>
                <input
                  type="text"
                  className="form-control"
                  value={newSurgeryForm.estimatedWait}
                  onChange={(e) =>
                    setNewSurgeryForm({ ...newSurgeryForm, estimatedWait: e.target.value })
                  }
                  placeholder="π.χ. 2-3 μήνες"
                />
              </div>

              <button type="submit" className="btn btn-purple btn-full">
                <Plus size={15} /> Εγγραφή στην Ενιαία Λίστα Χειρουργείων
              </button>
            </form>
          </section>

          {/* Δεξιά Στήλη: Ενιαία Λίστα Χειρουργείων — Διαχείριση & Πρακτικά */}
          <section className="card">
            <h2 style={{ fontSize: '1.12rem', marginBottom: 14 }}>
              Ενιαία Λίστα Χειρουργείων Νοσοκομείου — Διαχείριση & Πρακτικά
            </h2>

            {/* 1. Σε αναμονή προγραμματισμού */}
            <h3 className="text-sm fw-700 mb-8" style={{ color: '#92400e' }}>
              Σε Αναμονή Προγραμματισμού ({waitingSurgeries.length})
            </h3>
            {waitingSurgeries.length === 0 ? (
              <div className="card mb-16 text-xs text-muted" style={{ background: '#f8fafc' }}>
                Δεν υπάρχουν ασθενείς σε αναμονή προγραμματισμού.
              </div>
            ) : (
              <div className="flex mb-16" style={{ flexDirection: 'column', gap: 12 }}>
                {waitingSurgeries.map((s) => (
                  <div key={s.id} className="card card-amber" style={{ padding: 14 }}>
                    <div className="flex-between mb-8">
                      <span className="role-badge badge-amber">STATUS: ΣΕ ΑΝΑΜΟΝΗ ΠΡΟΓΡΑΜΜΑΤΙΣΜΟΥ</span>
                      <span className="text-xs fw-700">
                        Βαρύτητα: {s.severity} | Διάρκεια: {s.estimatedDuration} | Θέση #{s.queuePosition}
                      </span>
                    </div>

                    <div className="fw-700 text-sm">
                      Ασθενής: {s.patientName} (ΑΜΚΑ: {s.patientAmka}) — {s.condition}
                    </div>

                    {s.patientResponse === 'reschedule_requested' && (
                      <div className="text-xs fw-700 mt-8" style={{ color: '#dc2626' }}>
                        Ο ασθενής υπέβαλε «Αίτημα για άλλη ημερομηνία». Ορίστε νέα ημερομηνία παρακάτω.
                      </div>
                    )}

                    {s.notificationSent && s.patientResponse === 'pending' && (
                      <div className="text-xs mt-8" style={{ color: '#1e40af' }}>
                        Έχει σταλεί ειδοποίηση για <strong>{s.proposedDate}</strong> (Αναμονή απάντησης ασθενούς).
                      </div>
                    )}

                    <div className="form-row-2 mt-12" style={{ alignItems: 'center' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="π.χ. 2027-01-25 09:00"
                        value={proposedDates[s.id] ?? s.proposedDate ?? ''}
                        onChange={(e) =>
                          setProposedDates((prev) => ({ ...prev, [s.id]: e.target.value }))
                        }
                      />
                      <button
                        type="button"
                        onClick={() => handleSendSurgeryNotification(s)}
                        className="btn btn-primary btn-sm"
                      >
                        <Bell size={14} /> Αποστολή Ειδοποίησης στον Ασθενή
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* 2. Προγραμματισμένα Χειρουργεία (με Αποδοχή Ασθενούς) -> Καταχώρηση Πρακτικού */}
            <h3 className="text-sm fw-700 mb-8" style={{ color: '#166534' }}>
              Προγραμματισμένα Χειρουργεία — Καταχώρηση Πρακτικού & Ολοκλήρωση ({scheduledSurgeries.length})
            </h3>
            {scheduledSurgeries.length === 0 ? (
              <div className="card mb-16 text-xs text-muted" style={{ background: '#f8fafc' }}>
                Δεν υπάρχουν προγραμματισμένα χειρουργεία προς ολοκλήρωση.
              </div>
            ) : (
              <div className="flex mb-16" style={{ flexDirection: 'column', gap: 12 }}>
                {scheduledSurgeries.map((s) => (
                  <div key={s.id} className="card card-green" style={{ padding: 14 }}>
                    <div className="flex-between mb-8">
                      <span className="role-badge badge-green">
                        STATUS: ΠΡΟΓΡΑΜΜΑΤΙΣΜΕΝΟ ΧΕΙΡΟΥΡΓΕΙΟ
                      </span>
                      <span className="text-xs fw-700" style={{ color: '#166534' }}>
                        Έγινε Αποδοχή Ημερομηνίας ({s.proposedDate})
                      </span>
                    </div>

                    <div className="fw-700 text-sm mb-8">
                      Ασθενής: {s.patientName} — {s.condition} (Βαρύτητα: {s.severity}, {s.estimatedDuration})
                    </div>

                    <label className="form-label">
                      Καταχώρηση Πορείας & Πρακτικού Χειρουργείου (Αποθηκεύεται μόνιμα στο Ιστορικό του ασθενούς):
                    </label>
                    <textarea
                      rows={2}
                      className="form-control mb-8"
                      placeholder="π.χ. Επιτυχής επέμβαση υπό γενική αναισθησία χωρίς επιπλοκές. Ομαλή μετεγχειρητική πορεία..."
                      value={reportTexts[s.id] || ''}
                      onChange={(e) =>
                        setReportTexts((prev) => ({ ...prev, [s.id]: e.target.value }))
                      }
                    />
                    <button
                      type="button"
                      onClick={() => handleCompleteSurgery(s)}
                      className="btn btn-green btn-full"
                    >
                      <CheckCircle2 size={15} /> Ολοκλήρωση Επέμβασης & Μόνιμη Αποθήκευση στο Ιστορικό Ασθενούς
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* 3. Ολοκληρωμένα Χειρουργεία */}
            <h3 className="text-sm fw-700 mb-8 text-muted">
              Ολοκληρωμένα Χειρουργεία & Αποθηκευμένα Πρακτικά ({completedSurgeries.length})
            </h3>
            <div className="flex" style={{ flexDirection: 'column', gap: 8 }}>
              {completedSurgeries.map((s) => (
                <div key={s.id} className="card text-xs" style={{ padding: 12, background: '#f8fafc' }}>
                  <div className="fw-700">
                    {formatDateGr(s.completedDate)} — {s.patientName}: {s.condition}
                  </div>
                  <div className="text-muted mt-8">
                    <strong>Πρακτικό:</strong> {s.surgicalReport}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Modal Επιβεβαίωσης Ενέργειας Ιατρού / Χειρουργού */}
      {feedbackModal && (
        <div className="modal-backdrop" onClick={() => setFeedbackModal(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="alert alert-success">{feedbackModal.title}</div>
            <p className="text-sm mb-16">{feedbackModal.message}</p>
            <button
              type="button"
              onClick={() => setFeedbackModal(null)}
              className="btn btn-purple btn-full"
            >
              Εντάξει / Κλείσιμο
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}