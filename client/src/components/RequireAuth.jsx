import { Navigate, useLocation } from 'react-router-dom';
import { useApp } from './AppContext.jsx';

export default function RequireAuth({ children }) {
  const { user, ready } = useApp();
  const loc = useLocation();
  if (!ready) return <div className="container section center"><span className="spinner" /></div>;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  return children;
}
