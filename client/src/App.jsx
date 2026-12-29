// Every page address of the website and the page it opens.
import { Component, lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType, useParams } from 'react-router-dom';
import { serviceBySlug } from '@shared/content/services.js';
import { pageFor } from '@shared/pages.js';
import { AppContext, useApp, useAppState } from './lib/hooks.js';
import Layout, { homeOf } from './components/Layout.jsx';
import { Btn, Loading } from './components/ui.jsx';
import Home from './pages/Home.jsx';

const About = lazy(() => import('./pages/About.jsx'));
const Teams = lazy(() => import('./pages/Teams.jsx'));
const Services = lazy(() => import('./pages/Services.jsx'));
const Service = lazy(() => import('./pages/Service.jsx'));
const Calculators = lazy(() => import('./pages/Calculators.jsx'));
const Calculator = lazy(() => import('./pages/Calculator.jsx'));
const FinancialHealth = lazy(() => import('./pages/FinancialHealth.jsx'));
const RiskProfile = lazy(() => import('./pages/RiskProfile.jsx'));
const UsefulLinks = lazy(() => import('./pages/UsefulLinks.jsx'));
const PayPremium = lazy(() => import('./pages/PayPremium.jsx'));
const FundPerformance = lazy(() => import('./pages/FundPerformance.jsx'));
const Performance = lazy(() => import('./pages/Performance.jsx'));
const FundCategory = lazy(() => import('./pages/FundCategory.jsx'));
const Fund = lazy(() => import('./pages/Fund.jsx'));
const TopFunds = lazy(() => import('./pages/TopFunds.jsx'));
const News = lazy(() => import('./pages/News.jsx'));
const Blogs = lazy(() => import('./pages/Blogs.jsx'));
const Blog = lazy(() => import('./pages/Blog.jsx'));
const Gallery = lazy(() => import('./pages/Gallery.jsx'));
const Contact = lazy(() => import('./pages/Contact.jsx'));
const Legal = lazy(() => import('./pages/Legal.jsx'));
const Commission = lazy(() => import('./pages/Commission.jsx'));
const Grievance = lazy(() => import('./pages/Grievance.jsx'));
const ImportantLinks = lazy(() => import('./pages/ImportantLinks.jsx'));
const GetApp = lazy(() => import('./pages/GetApp.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const Forgot = lazy(() => import('./pages/Forgot.jsx'));
const Reset = lazy(() => import('./pages/Reset.jsx'));
const Setup = lazy(() => import('./pages/Setup.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Invest = lazy(() => import('./pages/Invest.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
const Pay = lazy(() => import('./pages/Pay.jsx'));
const Stocks = lazy(() => import('./pages/Stocks.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));

// Pages for signed-in people. Others are asked to sign in and then brought back here.
function Only({ role, children }) {
  const { user } = useApp();
  const { pathname, search } = useLocation();
  if (user === undefined) return <Loading page />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(pathname + search)}`} replace />;
  if ((user.role === 'client') !== (role === 'client')) return <Navigate to={homeOf(user)} replace />;
  return children;
}
// Service pages and articles live directly after the first slash, as on the original site.
function ByName() {
  const { slug } = useParams();
  return Object.hasOwn(serviceBySlug, slug) ? <Service key={slug} service={serviceBySlug[slug]} /> : <Blog key={slug} slug={slug} />;
}

// Browser title, start of the page and reading position after every page change.
function PageChange() {
  const { pathname } = useLocation();
  const how = useNavigationType();
  const { posts } = useApp();
  const first = useRef(true);
  useEffect(() => {
    const page = pageFor(pathname, { posts });
    if (page.found) { document.title = page.title; document.querySelector('meta[name="description"]')?.setAttribute('content', page.description); }
  }, [pathname, posts]);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (how !== 'POP') window.scrollTo({ top: 0, behavior: 'instant' });
    document.getElementById('main')?.focus({ preventScroll: true });
  }, [pathname, how]);
  return null;
}

// If one page breaks, the rest of the website keeps working.
class Guard extends Component {
  state = { broken: false };
  static getDerivedStateFromError() { return { broken: true }; }
  componentDidCatch(error) { console.error(error); }
  componentDidUpdate(before) { if (this.state.broken && before.at !== this.props.at) this.setState({ broken: false }); }
  render() {
    if (!this.state.broken) return this.props.children;
    return <section className="sec"><div className="wrap stack g5" style={{ alignItems: 'center', textAlign: 'center' }}><h1>This page could not be shown</h1><p className="soft">Please load it again. If it keeps happening, call us and we will help you.</p><Btn onClick={() => window.location.reload()}>Load Again</Btn></div></section>;
  }
}

export default function App() {
  const state = useAppState();
  const { pathname } = useLocation();
  return (
    <AppContext.Provider value={state}>
      <PageChange />
      <Layout>
        <Guard at={pathname}>
          <Suspense fallback={<Loading page />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about-us" element={<About />} />
              <Route path="/teams" element={<Teams />} />
              <Route path="/services" element={<Services />} />
              <Route path="/tools/calculators" element={<Calculators />} />
              <Route path="/tools/calculators/:slug" element={<Calculator />} />
              <Route path="/tools/financial-health" element={<FinancialHealth />} />
              <Route path="/tools/risk-profile" element={<RiskProfile />} />
              <Route path="/tools/useful-links" element={<UsefulLinks />} />
              <Route path="/tools/pay-premium-online" element={<PayPremium />} />
              <Route path="/tools/top-funds" element={<TopFunds />} />
              {['sip', 'stp', 'swp', 'scheme'].map((k) => <Route key={k} path={`/performance/${k}-performance`} element={<Performance key={k} tool={`${k}-performance`} />} />)}
              <Route path="/performance/fund-performance" element={<FundPerformance />} />
              <Route path="/performance/fund-performance/:category" element={<FundCategory />} />
              <Route path="/mutual-funds/:code" element={<Fund />} />
              <Route path="/news" element={<News />} />
              <Route path="/blogs" element={<Blogs />} />
              <Route path="/gallery" element={<Gallery />} />
              <Route path="/contact-us" element={<Contact />} />
              <Route path="/privacy-policy" element={<Legal page="privacy" />} />
              <Route path="/terms-conditions" element={<Legal page="terms" />} />
              <Route path="/risk-factors" element={<Legal page="risks" />} />
              <Route path="/commission-disclosures" element={<Commission />} />
              <Route path="/investor-grievance-redressal" element={<Grievance />} />
              <Route path="/important-links" element={<ImportantLinks />} />
              <Route path="/app" element={<GetApp />} />
              <Route path="/stocks" element={<Stocks />} />
              <Route path="/login" element={<Login />} />
              <Route path="/registration" element={<Register />} />
              <Route path="/forgot-password" element={<Forgot />} />
              <Route path="/reset-password" element={<Reset />} />
              <Route path="/setup" element={<Setup />} />
              <Route path="/dashboard" element={<Only role="client"><Dashboard /></Only>} />
              <Route path="/invest" element={<Only role="client"><Invest /></Only>} />
              <Route path="/profile" element={<Only role="client"><Profile /></Only>} />
              <Route path="/pay/:id" element={<Only role="client"><Pay /></Only>} />
              <Route path="/admin" element={<Only role="staff"><Admin /></Only>} />
              <Route path="/:slug" element={<ByName />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Guard>
      </Layout>
    </AppContext.Provider>
  );
}
