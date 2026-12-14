import { useEffect } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import Home from './pages/Home.jsx';
import MutualFunds from './pages/MutualFunds.jsx';
import FundDetail from './pages/FundDetail.jsx';
import Calculators from './pages/Calculators.jsx';
import Invest from './pages/Invest.jsx';
import Pay from './pages/Pay.jsx';
import Stocks from './pages/Stocks.jsx';
import Charges from './pages/Charges.jsx';
import Disclosures from './pages/Disclosures.jsx';
import About from './pages/About.jsx';
import Contact from './pages/Contact.jsx';
import Auth from './pages/Auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Admin from './pages/Admin.jsx';
import Grievance from './pages/Grievance.jsx';
import Tools from './pages/Tools.jsx';
import TopFunds from './pages/TopFunds.jsx';
import RiskProfile from './pages/RiskProfile.jsx';
import FinancialHealth from './pages/FinancialHealth.jsx';
import UsefulLinks from './pages/UsefulLinks.jsx';
import { ServicesIndex, ServiceDetail } from './pages/Services.jsx';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const NotFound = () => (
  <div className="container section center"><h1>Page not found</h1><Link to="/" className="btn btn-primary">Go home</Link></div>
);

export default function App() {
  return (
    <>
      <ScrollTop />
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/mutual-funds" element={<MutualFunds />} />
          <Route path="/mutual-funds/:code" element={<FundDetail />} />
          <Route path="/services" element={<ServicesIndex />} />
          <Route path="/services/:slug" element={<ServiceDetail />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="/tools/top-funds" element={<TopFunds />} />
          <Route path="/tools/risk-profile" element={<RiskProfile />} />
          <Route path="/tools/financial-health" element={<FinancialHealth />} />
          <Route path="/tools/useful-links" element={<UsefulLinks />} />
          <Route path="/grievance" element={<Grievance />} />
          <Route path="/calculators" element={<Calculators />} />
          <Route path="/stocks" element={<Stocks />} />
          <Route path="/charges" element={<Charges />} />
          <Route path="/disclosures" element={<Disclosures />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/signup" element={<Auth mode="signup" />} />
          <Route path="/invest" element={<RequireAuth><Invest /></RequireAuth>} />
          <Route path="/pay/:id" element={<RequireAuth><Pay /></RequireAuth>} />
          <Route path="/dashboard" element={<RequireAuth><Dashboard /></RequireAuth>} />
          <Route path="/admin" element={<RequireAuth><Admin /></RequireAuth>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
