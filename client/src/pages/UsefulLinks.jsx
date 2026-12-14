import PageHead from '../components/PageHead.jsx';

const LINKS = [
  ['KYC status check (KRA)', 'https://www.cvlkra.com/', 'Check whether your KYC is registered and validated.'],
  ['Consolidated Account Statement – CAMS', 'https://www.camsonline.com/Investors/Statements/Consolidated-Account-Statement', 'All your mutual fund holdings in one statement.'],
  ['Consolidated Account Statement – KFintech', 'https://mfs.kfintech.com/investor/General/ConsolidatedAccountStatement', 'Statement for funds serviced by KFintech.'],
  ['MF Central', 'https://www.mfcentral.com/', 'Industry portal for service requests across all fund houses.'],
  ['AMFI – NAVs and investor education', 'https://www.amfiindia.com/', 'Official NAVs, distributor search and investor resources.'],
  ['SEBI SCORES – complaints', 'https://scores.sebi.gov.in/', 'Lodge a complaint with SEBI.'],
  ['SMART ODR', 'https://smartodr.in/', 'Online dispute resolution for securities market disputes.'],
  ['NPS – Protean CRA', 'https://www.npscra.nsdl.co.in/', 'Manage your NPS account.'],
];

export default function UsefulLinks() {
  return (
    <>
      <PageHead eyebrow="Tools" title="Useful links">Official websites for KYC, statements and investor services.</PageHead>
      <section className="section-sm">
        <div className="container grid grid-2">
          {LINKS.map(([t, url, d]) => (
            <a key={url} href={url} target="_blank" rel="noreferrer" className="card card-link">
              <h3>{t} ↗</h3>
              <p className="muted small" style={{ margin: 0 }}>{d}</p>
            </a>
          ))}
        </div>
      </section>
    </>
  );
}
