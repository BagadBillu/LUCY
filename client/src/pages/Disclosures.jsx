import PageHead from '../components/PageHead.jsx';
import { SITE, RISK_LINE } from '../config/site.js';

export default function Disclosures() {
  return (
    <>
      <PageHead eyebrow="Regulatory" title="Disclosures" />
      <section className="section-sm">
        <div className="container prose" style={{ maxWidth: 860 }}>
          <h2>Registration</h2>
          <ul>
            {SITE.distributors.map((d) => <li key={d.name}><strong>{d.name}</strong> — AMFI Registration No. {d.arn}, valid till {d.validTill}</li>)}
          </ul>
          <p>We are Mutual Fund Distributors registered with the Association of Mutual Funds in India (AMFI). We are not SEBI-registered Investment Advisers.</p>

          <h2>Nature of service</h2>
          <p>
            We offer execution and distribution services for Regular Plans of mutual fund schemes. Information on this website, including calculators and
            past returns, is for general education and is not investment advice or a recommendation to buy any scheme. Please consider your own
            financial situation, or consult a SEBI-registered Investment Adviser.
          </p>

          <h2>Commission</h2>
          <p>
            We receive commission from Asset Management Companies for the schemes we distribute, as disclosed on our Charges page and in your
            Consolidated Account Statement. Commission rates may differ across schemes and AMCs.
          </p>

          <h2>Transactions & payments</h2>
          <p>
            Transactions are executed through BSE StAR MF and/or NSE NMF II. Payments are made from the investor&apos;s own bank account to the exchange
            clearing corporation or the AMC. We do not accept cash or payments into our own account for investments.
          </p>

          <h2>Grievance redressal</h2>
          <ol>
            <li>Write to our grievance officer, {SITE.grievance.officer}, at <a href={`mailto:${SITE.grievance.email}`}>{SITE.grievance.email}</a>. We aim to respond within 7 working days.</li>
            <li>If unresolved, contact the investor service desk of the concerned AMC.</li>
            <li>You may also lodge a complaint on SEBI SCORES (scores.sebi.gov.in) or use the SMART ODR portal (smartodr.in).</li>
          </ol>

          <h2>Privacy</h2>
          <p>
            We collect only the information needed to register you on the exchanges and process your transactions (KYC, bank and nominee details).
            We do not sell your data. Bank account numbers are stored securely and shown masked.
          </p>

          <p><strong>{RISK_LINE}</strong></p>
        </div>
      </section>
    </>
  );
}
