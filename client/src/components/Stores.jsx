import Icon from './Icon.jsx';

// The two app store buttons.
export default function Stores({ site }) {
  return (
    <div className="stores">
      <a href={site.app.android} target="_blank" rel="noopener noreferrer"><Icon name="play_store" size={26} /><span><small>GET IT ON</small>Google Play</span></a>
      <a href={site.app.ios} target="_blank" rel="noopener noreferrer"><Icon name="apple" size={28} /><span><small>Download on the</small>App Store</span></a>
    </div>
  );
}
