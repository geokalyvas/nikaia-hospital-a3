import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  PhoneCall,
  Search,
  Package,
  User,
  LogOut,
  Map,
  Info,
  HelpCircle,
  Stethoscope,
  FolderHeart,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AUTOCOMPLETE_SUGGESTIONS = [
  { label: 'τηλέφωνο παιδιατρικής κλινικής (213-2077150)', to: '/info#phones' },
  { label: 'τηλέφωνο εξωτερικών ιατρείων & κλινικών', to: '/info#phones' },
  { label: 'αναζήτηση παιδιάτρου / κλείσιμο ραντεβού', to: '/doctors?dept=Παιδιατρική Κλινική' },
  { label: 'αναζήτηση χειρουργού (Α\' Χειρουργική)', to: '/doctors?dept=Α\' Χειρουργική Κλινική' },
  { label: 'διαγωνισμοί προμηθευτών (PDF)', to: '/info#suppliers' },
  { label: 'πώς να κλείσετε ραντεβού (οδηγίες FAQ)', to: '/auth#faq' },
];

export default function Layout({ children, showDutyBanner = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const filtered = query.trim()
    ? AUTOCOMPLETE_SUGGESTIONS.filter((s) =>
        s.label.toLowerCase().includes(query.trim().toLowerCase())
      )
    : AUTOCOMPLETE_SUGGESTIONS.slice(0, 4);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    if (query.toLowerCase().includes('τηλεφ') || query.toLowerCase().includes('διαγων')) {
      navigate('/info');
    } else {
      navigate(`/doctors?q=${encodeURIComponent(query)}`);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand-link" title="Επιστροφή στην Αρχική Σελίδα">
            <div className="brand-logo">ΓΝ</div>
            <div>
              <div className="brand-title">Γ.Ν. ΝΙΚΑΙΑΣ «ΑΓΙΟΣ ΠΑΝΤΕΛΕΗΜΩΝ»</div>
              <div className="brand-subtitle">
                {location.pathname === '/'
                  ? 'Σύστημα Φροντίδας Υγείας & Ηλεκτρονικών Υπηρεσιών'
                  : '← Επιστροφή στην Αρχική Σελίδα'}
              </div>
            </div>
          </Link>

          <a href="tel:2132077000" className="emergency-pill">
            <PhoneCall size={15} />
            Επείγοντα: 213-2077000
          </a>

          <div className="search-wrapper">
            <form className="search-box" onSubmit={handleSearchSubmit}>
              <input
                type="text"
                placeholder="Αναζήτηση κλινικής, ιατρού, τηλεφώνου..."
                value={query}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setTimeout(() => setShowDropdown(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
              />
              <button type="submit" className="search-btn">
                <Search size={14} /> Εύρεση
              </button>
            </form>

            {showDropdown && (
              <div className="autocomplete-dropdown">
                <div className="autocomplete-label">Προτάσεις Αυτόματης Συμπλήρωσης</div>
                {filtered.length > 0 ? (
                  filtered.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      className="autocomplete-item"
                      onMouseDown={() => {
                        setQuery(item.label);
                        setShowDropdown(false);
                        navigate(item.to);
                      }}
                    >
                      <span>👉</span> {item.label}
                    </button>
                  ))
                ) : (
                  <div className="text-xs text-muted" style={{ padding: '6px 8px' }}>
                    Πατήστε «Εύρεση» για αναζήτηση ιατρών...
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="header-actions">
            <Link to="/info#suppliers" className="btn btn-outline btn-sm">
              <Package size={15} /> Πύλη Προμηθευτών
            </Link>

            {!user ? (
              location.pathname !== '/auth' && (
                <Link to="/auth" className="btn btn-green btn-sm">
                  <User size={15} /> Σύνδεση / Εγγραφή
                </Link>
              )
            ) : (
              <>
                {user.role === 'patient' ? (
                  <Link to="/patient" className="btn btn-green btn-sm">
                    <FolderHeart size={15} /> {user.fullName}
                  </Link>
                ) : (
                  <Link to="/doctor" className="btn btn-dark btn-sm">
                    <Stethoscope size={15} /> {user.fullName}
                    {user.isSurgeon ? ' (Χειρουργός)' : ''}
                  </Link>
                )}
                <button type="button" onClick={handleLogout} className="btn btn-outline-red btn-sm" title="Αποσύνδεση">
                  <LogOut size={15} /> Έξοδος
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {showDutyBanner && (
        <div className="duty-banner">
          <div className="container duty-banner-inner">
            <div className="duty-text">
              <span className="duty-dot" />
              <span>
                ΣΗΜΕΡΑ ΤΟ ΝΟΣΟΚΟΜΕΙΟ ΕΦΗΜΕΡΕΥΕΙ (24ωρη Γενική Εφημερία) — Ενεργές Κλινικές: Παιδιατρική, Παθολογική, Χειρουργική, Καρδιολογική
              </span>
            </div>
            <Link to="/info#phones" className="btn btn-green btn-sm">
              Πρόγραμμα Εφημεριών & Τηλέφωνα →
            </Link>
          </div>
        </div>
      )}

      <main className="main-content">
        <div className="container">{children}</div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <div style={{ fontWeight: 700, color: '#fff', fontSize: '0.92rem' }}>
              Γενικό Νοσοκομείο Νίκαιας Πειραιά «Άγιος Παντελεήμων»
            </div>
            <div className="text-xs" style={{ color: '#94a3b8', marginTop: 2 }}>
              Τηλεφωνικό Κέντρο: 213-2077000 | Δ. Μαντούβαλου 3, Νίκαια 184 54 | Ωράριο Επισκεπτηρίου: 15:00 - 17:00
            </div>
          </div>

          <div className="footer-links">
            <Link to="/info#sitemap" className="flex gap-8" style={{ alignItems: 'center' }}>
               Χάρτης Ιστοχώρου (Site map)
            </Link>
            <Link to="/info#about" className="flex gap-8" style={{ alignItems: 'center' }}>
              <Info size={14} /> Σχετικά με εμάς (Διοίκηση & ΦΕΚ)
            </Link>
            <Link to="/auth#faq" className="flex gap-8" style={{ alignItems: 'center' }}>
              <HelpCircle size={14} /> Πώς να κλείσετε Ραντεβού (FAQ)
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}