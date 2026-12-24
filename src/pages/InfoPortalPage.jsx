import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import Layout from '../components/Layout';

const SECTIONS = ['sitemap', 'suppliers', 'phones', 'about'];

export default function InfoPortalPage() {
  const { hash } = useLocation();
  const [focusedSection, setFocusedSection] = useState('');

  useEffect(() => {
    const id = hash.replace('#', '');
    if (!SECTIONS.includes(id)) {
      setFocusedSection('');
      return;
    }

    setFocusedSection(id);

    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [hash]);

  const sectionClass = (id, extraClass = '') =>
    `card ${extraClass} ${focusedSection === id ? 'section-focused' : ''}`.trim();

  return (
    <Layout>
      <div className="text-xs text-muted mb-16">
        <Link to="/">Αρχική Σελίδα</Link> / Πύλη Πληροφοριών, Χάρτης Ιστοχώρου & Προμηθευτές
      </div>

      <div className="grid-2">
        {/* 1. Χάρτης Ιστοχώρου (Site map) */}
        <section id="sitemap" tabIndex={-1} className={sectionClass('sitemap', 'card-blue')}>
          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.15rem', color: '#1e3a8a' }}>Χάρτης Ιστοχώρου (Site map)</h2>
          </div>
          <p className="text-xs text-muted mb-16">Άμεση πλοήγηση σε όλες τις ενότητες του συστήματος φροντίδας υγείας:</p>

          <div className="grid-2">
            <div className="card" style={{ padding: 14 }}>
              <div className="fw-700 text-sm mb-8">Υπηρεσίες Ασθενών & Πολιτών</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.84rem' }}>
                <li><Link to="/">Αρχική Σελίδα & Εφημερίες Σήμερα</Link></li>
                <li><Link to="/auth">Ταυτοποίηση / Δημιουργία Προφίλ</Link></li>
                <li><Link to="/doctors">Αναζήτηση Ιατρών & Κλείσιμο Ραντεβού</Link></li>
                <li><Link to="/patient">Ιατρικός Φάκελος & Αξιολόγηση Ιατρού</Link></li>
                <li><Link to="/patient?tab=prescriptions">Συνταγογράφηση (Barcode)</Link></li>
                <li><Link to="/patient?tab=prescriptions">Παρακολούθηση Λίστας Χειρουργείου</Link></li>
                <li><Link to="/auth#faq">Πώς να κλείσετε Ραντεβού (FAQ)</Link></li>
              </ul>
            </div>

            <div className="card" style={{ padding: 14 }}>
              <div className="fw-700 text-sm mb-8">Υπηρεσίες Ιατρών & Φορέων</div>
              <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 7, fontSize: '0.84rem' }}>
                <li><Link to="/doctor">Προφίλ Ιατρού & Αξιολογήσεις</Link></li>
                <li><Link to="/doctor">Δήλωση Διαθεσιμότητας Ιατρείων</Link></li>
                <li><Link to="/doctor">Διαθεσιμότητα Χειρουργείων</Link></li>
                <li><Link to="/doctor?tab=appointments">Ενημέρωση Φακέλων & Συνταγών</Link></li>
                <li><Link to="/doctor?tab=surgeries">Ενιαία Λίστα Χειρουργείων & Πρακτικά</Link></li>
                <li><Link to="/info#suppliers">Πύλη Προμηθευτών (Διαγωνισμοί)</Link></li>
                <li><Link to="/info#about">Σχετικά με εμάς (Διοίκηση & ΦΕΚ)</Link></li>
              </ul>
            </div>
          </div>
        </section>

        {/* 2. Πύλη Προμηθευτών & Διαγωνισμοί */}
        <section id="suppliers" tabIndex={-1} className={sectionClass('suppliers')}>
          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.15rem' }}>Πύλη Προμηθευτών & Διαγωνισμοί</h2>
          </div>
          <p className="text-xs text-muted mb-16">
            Χρονολογική οργάνωση προκηρύξεων με καθαρά ονόματα αρχείων PDF (αντικατάσταση marquee).
          </p>

          <div className="card card-green mb-12" style={{ padding: 14 }}>
            <div className="fw-700 text-sm" style={{ color: '#166534' }}>
              ΕΝΕΡΓΟΣ (15/12/2026) — Ανοιχτός Ηλεκτρονικός Διαγωνισμός Αρ. 196/2026
            </div>
            <div className="text-xs text-muted mt-8">
              Αντικείμενο: Προμήθεια Ιατρικών Αναλωσίμων & Χειρουργικού Υλικού (CPV: 33140000)
            </div>
            <div className="flex gap-12 mt-8" style={{ flexWrap: 'wrap' }}>
              <a
                href="#suppliers"
                onClick={(e) => {
                  e.preventDefault();
                  alert('Λήψη αρχείου: Diagonismos_196_2026_Analosima_Tevxos.pdf');
                }}
                className="text-xs fw-700"
              >
                Diagonismos_196_2026_Analosima_Tevxos.pdf
              </a>
              <a
                href="#suppliers"
                onClick={(e) => {
                  e.preventDefault();
                  alert('Λήψη αρχείου: Texnikes_Prodiagrafes_196_2026.pdf');
                }}
                className="text-xs fw-700"
              >
                Texnikes_Prodiagrafes_196_2026.pdf
              </a>
            </div>
          </div>

          <div className="card mb-12" style={{ padding: 14, background: '#f8fafc' }}>
            <div className="fw-700 text-sm">
              ΕΝΕΡΓΟΣ (02/12/2026) — Διαγωνισμός Αρ. 184/2026 (Αντιδραστήρια Εργαστηρίων)
            </div>
            <div className="text-xs text-muted mt-8">
              Καταληκτική Ημερομηνία Υποβολής Προσφορών: 25/01/2027, 15:00
            </div>
            <a
              href="#suppliers"
              onClick={(e) => {
                e.preventDefault();
                alert('Λήψη αρχείου: Diagonismos_184_2026_Antidrastiria.pdf');
              }}
              className="text-xs fw-700 mt-8"
              style={{ display: 'inline-block' }}
            >
              Diagonismos_184_2026_Antidrastiria.pdf
            </a>
          </div>
        </section>

        {/* 3. Μενού Επικοινωνία & Τηλέφωνα Κλινικών */}
        <section id="phones" tabIndex={-1} className={sectionClass('phones')}>
          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.15rem' }}>Μενού «Επικοινωνία» & Τηλέφωνα Κλινικών</h2>
          </div>
          <p className="text-xs text-muted mb-16">Άμεση εύρεση τηλεφώνων επειγόντων και κλινικών χωρίς περιττά κλικ:</p>

          <div className="card card-blue mb-12" style={{ padding: 14 }}>
            <div className="fw-700 text-sm" style={{ color: '#1e3a8a' }}>
              Παιδιατρική Κλινική & Παιδιατρικά Επείγοντα (Εφημερεύει Σήμερα)
            </div>
            <div className="text-sm fw-700 mt-8">
              Τηλ. Κλινικής: 213-2077150 | Τηλ. Επειγόντων Παιδιατρικής: 213-2077155 (Κτίριο Β)
            </div>
          </div>

          <div className="card mb-12" style={{ padding: 14, background: '#f8fafc' }}>
            <div className="fw-700 text-sm">Α' Χειρουργική Κλινική: 213-2077310 | Γραφείο Κίνησης: 213-2077100</div>
            <div className="text-xs text-muted mt-8">
              Παθολογική Κλινική: 213-2077220 | Καρδιολογική Κλινική: 213-2077410 | Τηλεφωνικό Κέντρο: 213-2077000
            </div>
          </div>

          <div className="card" style={{ padding: 14, background: '#f8fafc' }}>
            <div className="fw-700 text-sm">Διεύθυνση: Δ. Μαντούβαλου 3, Νίκαια, Τ.Κ. 184 54</div>
            <div className="text-xs text-muted mt-8">
              Πρόσβαση: Μετρό Γραμμή 3 (Σταθμός «Νίκαια»), Λεωφορεία 830, 843, 703
            </div>
          </div>
        </section>

        {/* 4. Σχετικά με εμάς — Διοίκηση & Νομοθεσία */}
        <section id="about" tabIndex={-1} className={sectionClass('about')}>
          <div className="flex gap-8 mb-8" style={{ alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.15rem' }}>Σχετικά με εμάς — Διοίκηση & Νομοθεσία</h2>
          </div>
          <p className="text-xs text-muted mb-16">
            Εδώ μεταφέρθηκαν τα μακροσκελή διοικητικά κείμενα/ΦΕΚ από την Αρχική Σελίδα για μείωση του οπτικού θορύβου.
          </p>

          <div className="card" style={{ padding: 16, background: '#f8fafc' }}>
            <div className="fw-700 text-sm mb-8">Ιστορικό & Νομικό Πλαίσιο Διασύνδεσης Νοσοκομείου</div>
            <p className="text-xs text-muted mb-12">
              Το Γενικό Νοσοκομείο Νίκαιας Πειραιά «Άγιος Παντελεήμων» αποτελεί έναν από τους μεγαλύτερους νοσηλευτικούς φορείς της 2ης Υ.ΠΕ. Πειραιώς και Αιγαίου.
            </p>
            <p className="text-xs text-muted mb-12">
              Σύμφωνα με το άρθρο 33, παρ. 6 του ν. 5194/2025 (ΦΕΚ 66/Β/02-05-2025), ρυθμίζονται τα ζητήματα της αποκεντρωμένης οργανικής μονάδας Δυτικής Αττικής «Η Αγία Βαρβάρα».
            </p>
            <div className="text-xs fw-700" style={{ color: '#1d4ed8' }}>
              Κανονισμός Λειτουργίας (PDF) | Διοικητικό Συμβούλιο | Διαύγεια
            </div>
          </div>
        </section>
      </div>
    </Layout>
  );
}