import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  FolderHeart,
  Stethoscope,
  Building2,
  Calendar,
  HelpCircle,
  Bell,
  FileText,
  MapPin,
  Baby,
  CheckCircle2,
  ClipboardList,
} from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';
import { apiGet } from '../api';

export default function HomePage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    if (!user) {
      setSummary(null);
      return;
    }

    async function loadPersonalizedData() {
      try {
        if (user.role === 'patient') {
          const [appts, rxs, surgeries] = await Promise.all([
            apiGet(`/appointments?patientId=${user.id}&status=scheduled`),
            apiGet(`/prescriptions?patientId=${user.id}`),
            apiGet(`/surgeries?patientId=${user.id}`),
          ]);
          const pendingSurgery = surgeries.find(
            (s) => s.status === 'Σε αναμονή προγραμματισμού' && s.notificationSent && s.patientResponse === 'pending'
          );
          const approvedRx = rxs.filter((r) => r.status === 'approved').length;
          const pendingRx = rxs.filter((r) => r.status === 'pending').length;
          setSummary({
            upcomingAppointments: appts.length,
            approvedRx,
            pendingRx,
            pendingSurgery,
          });
        } else {
          const [appts, rxs, surgeries] = await Promise.all([
            apiGet(`/appointments?doctorId=${user.id}&status=scheduled`),
            apiGet(`/prescriptions?doctorId=${user.id}&status=pending`),
            user.isSurgeon ? apiGet(`/surgeries?surgeonId=${user.id}`) : Promise.resolve([]),
          ]);
          const waitingSurgeries = surgeries.filter((s) => s.status === 'Σε αναμονή προγραμματισμού').length;
          const scheduledSurgeries = surgeries.filter((s) => s.status === 'Προγραμματισμένο Χειρουργείο').length;
          setSummary({
            scheduledAppointments: appts.length,
            pendingRx: rxs.length,
            waitingSurgeries,
            scheduledSurgeries,
          });
        }
      } catch {
        setSummary(null);
      }
    }

    loadPersonalizedData();
  }, [user]);

  return (
    <Layout showDutyBanner={true}>
      {/* Hero Section */}
      <section className="hero-box">
        <h1>
          {user
            ? `Καλώς ήρθατε, ${user.fullName}`
            : 'Καλώς ήρθατε στην Ψηφιακή Πύλη Φροντίδας του Γ.Ν. Νίκαιας'}
        </h1>
        <p>
          {!user &&
            'Αναζητήστε ιατρούς, κλείστε ραντεβού στα Εξωτερικά Ιατρεία, παρακολουθήστε τον Ιατρικό σας Φάκελο και τη Λίστα Χειρουργείων.'}
          {user?.role === 'patient' &&
            'Η σελίδα έχει προσαρμοστεί στον λογαριασμό Ασθενούς σας. Δείτε άμεσα τα ραντεβού, τις συνταγές με Barcode και τη θέση σας στη Λίστα Χειρουργείων.'}
          {user?.role === 'doctor' &&
            `Η σελίδα έχει προσαρμοστεί στον λογαριασμό ${user.isSurgeon ? 'Ιατρού-Χειρουργού' : 'Ιατρού'} (${user.department}). Διαχειριστείτε διαθεσιμότητες, φακέλους ασθενών και συνταγές.`}
        </p>

        <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
          {!user && (
            <>
              <Link to="/doctors" className="btn btn-primary">
                <Calendar size={16} /> Κλείστε Ραντεβού Online →
              </Link>
              <Link to="/auth#faq" className="btn btn-outline-primary">
                <HelpCircle size={16} /> Πώς να κλείσετε Ραντεβού (Οδηγίες)
              </Link>
            </>
          )}

          {user?.role === 'patient' && (
            <>
              <Link to="/doctors" className="btn btn-primary">
                <Search size={16} /> Νέο Ραντεβού σε Ιατρό →
              </Link>
              <Link to="/patient" className="btn btn-green">
                <FolderHeart size={16} /> Ο Ιατρικός Φάκελος & Ραντεβού μου →
              </Link>
              <Link to="/patient?tab=prescriptions" className="btn btn-outline-primary">
                <ClipboardList size={16} /> Συνταγογράφηση & Λίστα Χειρουργείου
              </Link>
            </>
          )}

          {user?.role === 'doctor' && (
            <>
              <Link to="/doctor" className="btn btn-dark">
                <Stethoscope size={16} /> Προφίλ & Δήλωση Διαθεσιμότητας →
              </Link>
              <Link to="/doctor?tab=appointments" className="btn btn-primary">
                <FileText size={16} /> Ραντεβού, Φάκελοι & Συνταγές →
              </Link>
              {user.isSurgeon && (
                <Link to="/doctor?tab=surgeries" className="btn btn-purple">
                  <Building2 size={16} /> Ενιαία Λίστα Χειρουργείων →
                </Link>
              )}
            </>
          )}
        </div>
      </section>

      {/* Προσωποποιημένη Πληροφόρηση & Διαδικασίες ανά Ομάδα Χρηστών (Απαίτηση Α3) */}
      <section className="personalized-panel">
        <div className="personalized-header">
          <div>
            <h2 style={{ fontSize: '1.08rem', color: '#0f172a' }}>
              {user
                ? 'Προσωποποιημένη Ενημέρωση & Οδηγίες Διαδικασιών'
                : 'Πληροφόρηση & Διαδικασίες ανά Ομάδα Χρηστών'}
            </h2>
            <p className="text-sm text-muted">
              {user
                ? 'Οι παρακάτω πληροφορίες και οδηγίες προσαρμόζονται δυναμικά στα δεδομένα του λογαριασμού σας.'
                : 'Συνδεθείτε ως Ασθενής ή Ιατρός/Χειρουργός για να δείτε προσωποποιημένες ειδοποιήσεις και εξατομικευμένες υπηρεσίες.'}
            </p>
          </div>
          <span
            className={`role-badge ${
              !user
                ? 'badge-gray'
                : user.role === 'patient'
                ? 'badge-green'
                : user.isSurgeon
                ? 'badge-purple'
                : 'badge-blue'
            }`}
          >
            {!user && 'Επισκέπτης (Μη Συνδεδεμένος)'}
            {user?.role === 'patient' && `Ασθενής • ΑΜΚΑ: ${user.amka}`}
            {user?.role === 'doctor' && (user.isSurgeon ? 'Ιατρός & Καταχωρημένος Χειρουργός' : 'Ιατρός Εξωτερικών Ιατρείων')}
          </span>
        </div>

        {/* Επισκέπτης */}
        {!user && (
          <div className="grid-3">
            <div className="card card-blue">
              <div className="fw-700 mb-8">1. Για Ασθενείς & Συνοδούς</div>
              <p className="text-sm text-muted">
                Δημιουργήστε προφίλ (εκτός gov.gr), αναζητήστε ιατρό με φίλτρα, κλείστε ή ακυρώστε ραντεβού, δείτε τον Ιατρικό Φάκελο, ζητήστε συνταγή με Barcode και παρακολουθήστε τη Λίστα Χειρουργείου.
              </p>
            </div>
            <div className="card card-purple">
              <div className="fw-700 mb-8">2. Για Ιατρούς & Χειρουργούς</div>
              <p className="text-sm text-muted">
                Δηλώστε διαθεσιμότητα Εξωτερικών Ιατρείων (και Χειρουργείων για χειρουργούς), ενημερώστε φακέλους ασθενών, εγκρίνετε/απορρίψτε συνταγές και διαχειριστείτε την Ενιαία Λίστα Χειρουργείων.
              </p>
            </div>
            <div className="card">
              <div className="fw-700 mb-8">3. Για Προμηθευτές (B2B) & Πολίτες</div>
              <p className="text-sm text-muted">
                Ενημερωθείτε άμεσα από το πράσινο banner αν το νοσοκομείο εφημερεύει, βρείτε τηλέφωνα κλινικών με 1 κλικ και κατεβάστε προκηρύξεις διαγωνισμών από την Πύλη Προμηθευτών.
              </p>
            </div>
          </div>
        )}

        {/* Συνδεδεμένος Ασθενής */}
        {user?.role === 'patient' && summary && (
          <div className="grid-3">
            <div className="card card-green">
              <div className="flex gap-8 fw-700 mb-8" style={{ alignItems: 'center', color: '#166534' }}>
                <CheckCircle2 size={17} /> Κατάσταση Ραντεβού & Συνταγών
              </div>
              <p className="text-sm">
                Έχετε <strong>{summary.upcomingAppointments}</strong> επερχόμενο/α ραντεβού,{' '}
                <strong>{summary.approvedRx}</strong> εκδοθείσα/ες συνταγή/ές με Barcode και{' '}
                <strong>{summary.pendingRx}</strong> αίτημα/τα σε επεξεργασία.
              </p>
              <Link to="/patient" className="text-sm fw-700 mt-8" style={{ display: 'inline-block' }}>
                Προβολή Ιατρικού Φακέλου →
              </Link>
            </div>

            <div className={`card ${summary.pendingSurgery ? 'card-amber' : 'card-blue'}`}>
              <div className="flex gap-8 fw-700 mb-8" style={{ alignItems: 'center' }}>
                <Bell size={17} /> Ειδοποίηση Λίστας Χειρουργείου
              </div>
              {summary.pendingSurgery ? (
                <>
                  <p className="text-sm">
                    <strong>Εκκρεμεί απάντησή σας!</strong> Προτεινόμενη ημερομηνία:{' '}
                    <strong>{summary.pendingSurgery.proposedDate}</strong> ({summary.pendingSurgery.surgeonName}).
                  </p>
                  <Link
                    to="/patient?tab=prescriptions"
                    className="btn btn-amber btn-sm mt-8"
                  >
                    Αποδοχή ή Αίτημα άλλης ημερομηνίας →
                  </Link>
                </>
              ) : (
                <p className="text-sm text-muted">
                  Δεν έχετε εκκρεμή ειδοποίηση προγραμματισμού χειρουργείου. Μπορείτε να ελέγχετε τη λίστα ανά πάσα στιγμή.
                </p>
              )}
            </div>

            <div className="card">
              <div className="fw-700 mb-8">Διαδικασία Ασθενούς & Ιατρικά Στοιχεία</div>
              <p className="text-xs text-muted">
                Ομ. Αίματος: <strong>{user.bloodType}</strong> | Αλλεργίες: <strong>{user.allergies}</strong>
              </p>
              <p className="text-xs text-muted mt-8">
                1) Κλείστε ραντεβού από την Αναζήτηση Ιατρών → 2) Μετά το ραντεβού δείτε τη διάγνωση στον Φάκελο & αξιολογήστε προαιρετικά τον ιατρό → 3) Αιτηθείτε συνταγογράφηση online.
              </p>
            </div>
          </div>
        )}

        {/* Συνδεδεμένος Ιατρός / Χειρουργός */}
        {user?.role === 'doctor' && summary && (
          <div className="grid-3">
            <div className="card card-blue">
              <div className="flex gap-8 fw-700 mb-8" style={{ alignItems: 'center', color: '#1e40af' }}>
                <Calendar size={17} /> Προγραμματισμένα Ραντεβού
              </div>
              <p className="text-sm">
                Έχετε <strong>{summary.scheduledAppointments}</strong> δηλωμένο/α ραντεβού ασθενών στα Εξωτερικά Ιατρεία και{' '}
                <strong>{summary.pendingRx}</strong> εκκρεμές/ή αίτημα/τα συνταγογράφησης προς έγκριση ή απόρριψη.
              </p>
              <Link to="/doctor?tab=appointments" className="text-sm fw-700 mt-8" style={{ display: 'inline-block' }}>
                Άνοιγμα Φακέλων & Συνταγών →
              </Link>
            </div>

            {user.isSurgeon ? (
              <div className="card card-purple">
                <div className="flex gap-8 fw-700 mb-8" style={{ alignItems: 'center', color: '#5b21b6' }}>
                  <Building2 size={17} /> Ενιαία Λίστα Χειρουργείων
                </div>
                <p className="text-sm">
                  Ασθενείς σε αναμονή προγραμματισμού: <strong>{summary.waitingSurgeries}</strong> | Προγραμματισμένα χειρουργεία:{' '}
                  <strong>{summary.scheduledSurgeries}</strong>.
                </p>
                <Link to="/doctor?tab=surgeries" className="btn btn-purple btn-sm mt-8">
                  Διαχείριση Λίστας & Πρακτικών →
                </Link>
              </div>
            ) : (
              <div className="card">
                <div className="fw-700 mb-8">Ρόλος: Ιατρός Εξωτερικών Ιατρείων</div>
                <p className="text-sm text-muted">
                  Δεν είστε καταχωρημένος ως χειρουργός, επομένως η ενότητα διαθεσιμότητας χειρουργείων και η Ενιαία Λίστα Χειρουργείων αποκρύπτονται αυτόματα από το μενού σας.
                </p>
              </div>
            )}

            <div className="card">
              <div className="fw-700 mb-8">Διαδικασία Ιατρού</div>
              <p className="text-xs text-muted">
                Γραφείο: <strong>{user.office}</strong> | Τηλ: <strong>{user.phone}</strong>
              </p>
              <p className="text-xs text-muted mt-8">
                1) Δηλώστε ημέρες/ώρες διαθεσιμότητας → 2) Την ημέρα του ραντεβού δημιουργήστε/ενημερώστε τον φάκελο → 3) Εγκρίνετε συνταγές (αυτόματο Barcode) ή απορρίψτε με αιτιολογία.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* 4 Κάρτες Γρήγορης Πρόσβασης ανά Ομάδα Χρηστών (Frame 01) */}
      <h2 className="section-title">Κάρτες Γρήγορης Πρόσβασης ανά Ομάδα Χρηστών</h2>
      <div className="grid-4 mb-16">
        <div className="card quick-card">
          <div>
            <div className="quick-icon" style={{ background: '#dbeafe', color: '#1d4ed8' }}>
              <Search size={22} />
            </div>
            <h3 style={{ fontSize: '1.02rem', marginBottom: 6 }}>Αναζήτηση Ιατρών & Ραντεβού</h3>
            <p className="text-sm text-muted mb-16">
              Αναζητήστε ιατρό ανά κλινική, ημέρα, ώρα και εμπειρία. Κλείστε ραντεβού στα Τακτικά Εξωτερικά Ιατρεία.
            </p>
          </div>
          <Link to="/doctors" className="btn btn-primary btn-full">
            Αναζήτηση Ιατρού →
          </Link>
        </div>

        <div className="card quick-card">
          <div>
            <div className="quick-icon" style={{ background: '#dcfce7', color: '#16a34a' }}>
              <FolderHeart size={22} />
            </div>
            <h3 style={{ fontSize: '1.02rem', marginBottom: 6 }}>Ηλεκτρονικός Φάκελος Ασθενούς</h3>
            <p className="text-sm text-muted mb-16">
              Δείτε το Ιστορικό σας, υποβάλετε αίτημα συνταγογράφησης (Barcode) & ελέγξτε τη θέση σας στη Λίστα Χειρουργείου.
            </p>
          </div>
          <Link to={user?.role === 'patient' ? '/patient' : '/auth?role=patient'} className="btn btn-green btn-full">
            {user?.role === 'patient' ? 'Μετάβαση στον Φάκελο →' : 'Είσοδος Ασθενούς →'}
          </Link>
        </div>

        <div className="card quick-card">
          <div>
            <div className="quick-icon" style={{ background: '#e0e7ff', color: '#3730a3' }}>
              <Stethoscope size={22} />
            </div>
            <h3 style={{ fontSize: '1.02rem', marginBottom: 6 }}>Πύλη Ιατρών & Χειρουργών</h3>
            <p className="text-sm text-muted mb-16">
              Δήλωση διαθεσιμότητας Ιατρείων & Χειρουργείων, ενημέρωση φακέλων, έγκριση συνταγών & Ενιαία Λίστα.
            </p>
          </div>
          <Link to={user?.role === 'doctor' ? '/doctor' : '/auth?role=doctor'} className="btn btn-dark btn-full">
            {user?.role === 'doctor' ? 'Μετάβαση στην Πύλη →' : 'Είσοδος Ιατρού →'}
          </Link>
        </div>

        <div className="card quick-card">
          <div>
            <div className="quick-icon" style={{ background: '#fef3c7', color: '#b45309' }}>
              <Building2 size={22} />
            </div>
            <h3 style={{ fontSize: '1.02rem', marginBottom: 6 }}>Κλινικές & Διαγωνισμοί (B2B)</h3>
            <p className="text-sm text-muted mb-16">
              Τηλεφωνικός κατάλογος κλινικών (Παιδιατρική, Παθολογική κ.ά.) και Ανοιχτοί Διαγωνισμοί Προμηθευτών.
            </p>
          </div>
          <Link to="/info" className="btn btn-outline btn-full" style={{ borderColor: '#334155', color: '#0f172a' }}>
            Κατάλογος & Διαγωνισμοί →
          </Link>
        </div>
      </div>

      {/* Κάτω Πλαίσιο: Άμεση Επικοινωνία Κλινικών (Χωρίς Διοικητικό Θόρυβο - Κανόνας 8) */}
      <section className="card mt-20">
        <h3 style={{ fontSize: '1.02rem', marginBottom: 14 }}>
          Άμεση Επικοινωνία Κλινικών & Οδηγίες Πρόσβασης
        </h3>
        <div className="grid-3">
          <div className="card" style={{ background: '#f8fafc', padding: 14 }}>
            <div className="flex gap-8 fw-700 text-sm mb-8" style={{ alignItems: 'center' }}>
              <Baby size={16} color="#d97706" /> Παιδιατρική Κλινική & Επείγοντα
            </div>
            <div className="text-xs text-muted">Τηλέφωνο: 213-2077150 | Κτίριο Β, 2ος Όροφος</div>
            <div className="text-xs fw-700 mt-8" style={{ color: '#16a34a' }}>
              ● Εφημερεύει Σήμερα (Ανοιχτά 24 ώρες)
            </div>
          </div>

          <div className="card" style={{ background: '#f8fafc', padding: 14 }}>
            <div className="flex gap-8 fw-700 text-sm mb-8" style={{ alignItems: 'center' }}>
              <MapPin size={16} color="#dc2626" /> Διεύθυνση & Πρόσβαση
            </div>
            <div className="text-xs text-muted">Δ. Μαντούβαλου 3, Νίκαια 184 54</div>
            <div className="text-xs fw-700 mt-8" style={{ color: '#1d4ed8' }}>
              Μετρό: Σταθμός «Νίκαια» (Γραμμή 3) | Λεωφορεία 830, 843, 703
            </div>
          </div>

          <div className="card" style={{ background: '#f8fafc', padding: 14 }}>
            <div className="flex gap-8 fw-700 text-sm mb-8" style={{ alignItems: 'center' }}>
              <FileText size={16} color="#475569" /> Τελευταίοι Διαγωνισμοί (Προμηθευτές)
            </div>
            <div className="text-xs text-muted">Διαγωνισμός 196/2026: Ιατρικά Αναλώσιμα (PDF)</div>
            <Link to="/info#suppliers" className="text-xs fw-700 mt-8" style={{ display: 'inline-block' }}>
              Προβολή όλων των Διαγωνισμών (Χρονολογικά) →
            </Link>
          </div>
        </div>
      </section>
    </Layout>
  );
}