import Team, { TeamHeading } from '../components/Team.jsx';
import { Banner } from '../components/ui.jsx';

export default function Teams() {
  return <><Banner title="Teams" /><section className="inner"><div className="wrap stack gx"><TeamHeading /><Team /></div></section></>;
}
