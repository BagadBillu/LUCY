// All calculators under three tabs. The list is in shared/content/calculators.js.
import { Link, useSearchParams } from 'react-router-dom';
import { CALCULATORS, TOOL_GROUPS } from '@shared/content/calculators.js';
import Icon from '../components/Icon.jsx';
import { Banner, Tabs } from '../components/ui.jsx';

export default function Calculators() {
  const [params, setParams] = useSearchParams();
  const group = TOOL_GROUPS.find((g) => g.key === params.get('tab')) || TOOL_GROUPS[0];
  const open = (key) => setParams(key === TOOL_GROUPS[0].key ? {} : { tab: key }, { replace: true, preventScrollReset: true });
  return (
    <>
      <Banner title="Financial Calculators" />
      <section className="inner">
        <div className="wrap stack g8">
          <Tabs label="Kinds of calculators" items={TOOL_GROUPS} value={group.key} onChange={open} className="hub-tabs" itemClass="hub-tab" render={(g) => <><Icon name={g.icon} size={22} />{g.label}</>} />
          <div className="hub" role="tabpanel" aria-label={group.label}>
            {CALCULATORS.filter((c) => c.group === group.key).map((c) => (
              <Link key={c.key} to={c.path} className="hub-card">
                <span className="hub-top"><span className="hub-ic"><Icon name={group.icon} size={24} /></span><h3>{c.name}</h3></span>
                <p>{c.text}</p>
                <span className="hub-go">Explore</span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
