import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, KeyRound, UserPlus, HelpCircle, ShieldCheck } from 'lucide-react';
import Layout from '../components/Layout';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, registerPatient } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole = searchParams.get('role') === 'doctor' ? 'doctor' : 'patient';

  const [roleTab, setRoleTab] = useState(initialRole);
  const [username, setUsername] = useState(
    initialRole === 'doctor' ? 'e.makri@nikaia-hosp.gr' : 'm.papadopoulou@email.gr'
  );
  const [password, setPassword] = useState('1234');
  const [loginError, setLoginError] = useState('');

  // Εγγραφή Ασθενούς
  const [regForm, setRegForm] = useState({
    fullName: '',
    amka: '',
    dob: '',
    phone: '',
    username: '',
    bloodType: 'A+',
    allergies: '',
    chronicConditions: '',
    password: '',
  });
  const [regError, setRegError] = useState('');

  // Modal Ανάκτησης Κωδικού (Κανόνας 9)
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);

  const handleQuickFill = (email, role) => {
    setRoleTab(role);
    setUsername(email);
    setPassword('1234');
    setLoginError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoginError('');
    try {
      const loggedUser = await login(username, password);
      navigate(loggedUser.role === 'doctor' ? '/doctor' : '/patient');
    } catch (err) {
      setLoginError(err.message);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setRegError('');
    if (!regForm.fullName || !regForm.amka || !regForm.username || !regForm.password) {
      setRegError('Συμπληρώστε όλα τα υποχρεωτικά πεδία (*).');
      return;
    }
    if (!/^\d{11}$/.test(regForm.amka)) {
      setRegError('Το ΑΜΚΑ πρέπει να αποτελείται από ακριβώς 11 ψηφία.');
      return;
    }
    try {
      await registerPatient({
        ...regForm,
        allergies: regForm.allergies.trim() || 'Καμία γνωστή',
        chronicConditions: regForm.chronicConditions.trim() || 'Κανένα',
      });
      navigate('/doctors');
    } catch (err) {
      setRegError(err.message);
    }
  };

  return (
    <Layout>
      <div className="text-xs text-muted mb-16">
        <Link to="/">Αρχική Σελίδα</Link> / Ταυτοποίηση Χρηστών (Εσωτερικό Σύστημα Νοσοκομείου) & Οδηγίες Ραντεβού
      </div>

      <div className="grid-3">
        {/* Στήλη 1: Είσοδος Μελών (Εκτός gov.gr) */}
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 4 }}>Είσοδος Μελών (Εκτός gov.gr)</h2>
          <p className="text-xs text-muted mb-12">
            Συνδεθείτε με τους προσωπικούς κωδικούς του Νοσοκομείου.
          </p>

          <div className="form-row-2 mb-12">
            <button
              type="button"
              className={`btn btn-sm ${roleTab === 'patient' ? 'btn-green' : 'btn-outline'}`}
              onClick={() => handleQuickFill('m.papadopoulou@email.gr', 'patient')}
            >
              Ασθενής
            </button>
            <button
              type="button"
              className={`btn btn-sm ${roleTab === 'doctor' ? 'btn-dark' : 'btn-outline'}`}
              onClick={() => handleQuickFill('e.makri@nikaia-hosp.gr', 'doctor')}
            >
              Ιατρός / Χειρουργός
            </button>
          </div>

          {loginError && <div className="alert alert-error">{loginError}</div>}

          <form onSubmit={handleLogin}>
            <div className="form-group">
              <label className="form-label">Όνομα Χρήστη (Username) ή Email</label>
              <input
                type="text"
                className="form-control"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Κωδικός Πρόσβασης (Password)</label>
              <input
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setForgotEmail(username);
                setForgotSent(false);
                setShowForgotModal(true);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#1d4ed8',
                cursor: 'pointer',
                fontSize: '0.82rem',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                marginBottom: 14,
              }}
            >
              <KeyRound size={14} /> Ξέχασα τον κωδικό μου (Ανάκτηση μέσω Email/SMS)
            </button>

            <button
              type="submit"
              className={`btn btn-full ${roleTab === 'doctor' ? 'btn-dark' : 'btn-green'}`}
            >
              <Lock size={15} /> Σύνδεση στο Σύστημα →
            </button>
          </form>

          {/* Δοκιμαστικοί λογαριασμοί για εύκολο έλεγχο */}
          <div className="card mt-16" style={{ background: '#f8fafc', padding: 12 }}>
            <div className="text-xs fw-700 mb-8">Δοκιμαστικοί Λογαριασμοί (Κωδικός: 1234):</div>
            <div className="flex" style={{ flexDirection: 'column', gap: 6 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleQuickFill('m.papadopoulou@email.gr', 'patient')}
              >
                Ασθενής: Μαρία Παπαδοπούλου
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleQuickFill('g.nikolaou@email.gr', 'patient')}
              >
                Ασθενής (Νέος Φάκελος): Γ. Νικολάου
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleQuickFill('e.makri@nikaia-hosp.gr', 'doctor')}
              >
                Ιατρός-Χειρουργός: Δρ. Ελένη Μακρή
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => handleQuickFill('n.papadakis@nikaia-hosp.gr', 'doctor')}
              >
                Ιατρός (Μη Χειρουργός): Δρ. Ν. Παπαδάκης
              </button>
            </div>
          </div>

          <div className="text-xs text-muted mt-12 flex gap-8" style={{ alignItems: 'center' }}>
            <ShieldCheck size={16} color="#16a34a" />
            <span>Η ταυτοποίηση γίνεται αποκλειστικά μέσω του εσωτερικού συστήματος του Γ.Ν. Νίκαιας (εκτός gov.gr).</span>
          </div>
        </div>

        {/* Στήλη 2: Δημιουργία Προφίλ Ασθενούς */}
        <div className="card">
          <h2 style={{ fontSize: '1.15rem', marginBottom: 4 }}>Δημιουργία Προφίλ Ασθενούς</h2>
          <p className="text-xs text-muted mb-12">
            Συμπληρώστε τα απαραίτητα στοιχεία για τις ιατρικές πράξεις (αποθηκεύεται στον JSON Server).
          </p>

          {regError && <div className="alert alert-error">{regError}</div>}

          <form onSubmit={handleRegister}>
            <div className="form-group">
              <label className="form-label">Ονοματεπώνυμο *</label>
              <input
                type="text"
                className="form-control"
                placeholder="π.χ. Ελένη Γεωργίου"
                value={regForm.fullName}
                onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                required
              />
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">ΑΜΚΑ (11 ψηφία) *</label>
                <input
                  type="text"
                  maxLength={11}
                  className="form-control"
                  placeholder="14059001234"
                  value={regForm.amka}
                  onChange={(e) => setRegForm({ ...regForm, amka: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ημ. Γέννησης *</label>
                <input
                  type="date"
                  className="form-control"
                  value={regForm.dob}
                  onChange={(e) => setRegForm({ ...regForm, dob: e.target.value })}
                  required
                />
              </div>
            </div>

            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Τηλέφωνο *</label>
                <input
                  type="tel"
                  className="form-control"
                  placeholder="697..."
                  value={regForm.phone}
                  onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Ομάδα Αίματος</label>
                <select
                  className="form-control"
                  value={regForm.bloodType}
                  onChange={(e) => setRegForm({ ...regForm, bloodType: e.target.value })}
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bt) => (
                    <option key={bt} value={bt}>{bt}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email (Όνομα Χρήστη) *</label>
              <input
                type="email"
                className="form-control"
                placeholder="email@example.gr"
                value={regForm.username}
                onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Γνωστές Αλλεργίες / Χρόνια Νοσήματα</label>
              <textarea
                rows={2}
                className="form-control"
                placeholder="π.χ. Αλλεργία στην Πενικιλίνη (ορατά στους ιατρούς)"
                value={regForm.allergies}
                onChange={(e) => setRegForm({ ...regForm, allergies: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Επιλογή Κωδικού Πρόσβασης *</label>
              <input
                type="password"
                className="form-control"
                placeholder="Τουλάχιστον 4 χαρακτήρες"
                value={regForm.password}
                onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-full">
              <UserPlus size={15} /> Δημιουργία Προφίλ Ασθενούς
            </button>
          </form>
        </div>

        {/* Στήλη 3: Πώς να κλείσετε Ραντεβού (FAQ — Κανόνας 10) */}
        <div id="faq" className="card card-blue">
          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
            <HelpCircle size={20} color="#dc2626" />
            <h2 style={{ fontSize: '1.15rem', color: '#1e3a8a' }}>Πώς να κλείσετε Ραντεβού (FAQ)</h2>
          </div>
          <p className="text-xs text-muted mb-16">
            Αναλυτικός οδηγός βήμα-προς-βήμα για Ασθενείς και Ιατρούς.
          </p>

          <div className="card mb-12" style={{ padding: 14 }}>
            <div className="fw-700 text-sm" style={{ color: '#1d4ed8', marginBottom: 4 }}>
              Βήμα 1: Αναζήτηση Ιατρού & Κλινικής
            </div>
            <p className="text-xs text-muted">
              Επιλέξτε Τμήμα/Ειδικότητα, ημέρες και ώρες που σας εξυπηρετούν ή φιλτράρετε με βάση την εμπειρία, τις σπουδές και τις αξιολογήσεις των ασθενών.
            </p>
          </div>

          <div className="card mb-12" style={{ padding: 14 }}>
            <div className="fw-700 text-sm" style={{ color: '#1d4ed8', marginBottom: 4 }}>
              Βήμα 2: Επιλογή Διαθέσιμης Ώρας & Επιβεβαίωση
            </div>
            <p className="text-xs text-muted">
              Κάθε χρονική θυρίδα αντιστοιχεί σε 1 ραντεβού. Αν ακυρώσετε ένα ραντεβού, η ώρα γίνεται αυτόματα ξανά διαθέσιμη. Ελέγξτε την Προεπισκόπηση και πατήστε «Οριστική Επιβεβαίωση».
            </p>
          </div>

          <div className="card mb-16" style={{ padding: 14 }}>
            <div className="fw-700 text-sm" style={{ color: '#1d4ed8', marginBottom: 4 }}>
              Βήμα 3: Ιατρικός Φάκελος, Συνταγές & Χειρουργεία
            </div>
            <p className="text-xs text-muted">
              Μετά το ραντεβού βλέπετε τη διάγνωση στον Ιατρικό σας Φάκελο, αξιολογείτε προαιρετικά τον ιατρό, ζητάτε συνταγή (με έκδοση Barcode) και παρακολουθείτε τη Λίστα Χειρουργείου.
            </p>
          </div>

          <Link to="/doctors" className="btn btn-primary btn-full">
            Μετάβαση στην Αναζήτηση Ιατρών →
          </Link>
        </div>
      </div>

      {/* Modal Ανάκτησης Κωδικού (Modal_04) */}
      {showForgotModal && (
        <div className="modal-backdrop" onClick={() => setShowForgotModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 8 }}>🔑 Ανάκτηση Κωδικού Πρόσβασης</h3>
            <p className="text-sm text-muted mb-12">
              Εισάγετε το Email ή το ΑΜΚΑ σας για αποστολή συνδέσμου επαναφοράς κωδικού.
            </p>
            <input
              type="text"
              className="form-control mb-12"
              placeholder="π.χ. m.papadopoulou@email.gr"
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
            />
            {forgotSent ? (
              <div className="alert alert-success">
                ✓ Ο σύνδεσμος ανάκτησης κωδικού εστάλη στο <strong>{forgotEmail || 'email σας'}</strong>!
              </div>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-full mb-8"
                onClick={() => setForgotSent(true)}
              >
                Αποστολή Συνδέσμου Επαναφοράς
              </button>
            )}
            <button
              type="button"
              className="btn btn-dark btn-full"
              onClick={() => setShowForgotModal(false)}
            >
              Εντάξει / Κλείσιμο
            </button>
          </div>
        </div>
      )}
    </Layout>
  );
}