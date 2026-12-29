// The app QR code opens this page. A phone is sent straight to its own store.
import { useEffect } from 'react';
import { useApp } from '../lib/hooks.js';
import Stores from '../components/Stores.jsx';
import { Banner, Heading, Sec } from '../components/ui.jsx';

function storeFor(agent, site) {
  if (/iPhone|iPad|iPod/i.test(agent)) return site.app.ios;
  if (/Android/i.test(agent)) return site.app.android;
  return null;
}
export default function GetApp() {
  const { site } = useApp();
  const store = storeFor(navigator.userAgent, site);
  useEffect(() => { if (store) window.location.replace(store); }, [store]);
  return (
    <>
      <Banner title="Get the App" />
      <Sec><div className="panel"><div className="wrap stack g6" style={{ alignItems: 'center' }}><Heading mid eyebrow="Access Our Investor App" title="Available for iOS & Android" text="Choose your phone to download our app." /><Stores site={site} /></div></div></Sec>
    </>
  );
}
