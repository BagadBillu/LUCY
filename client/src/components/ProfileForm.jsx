import { useState } from 'react';
import { api } from '../api.js';

const EMPTY = {
  fullName: '', pan: '', dob: '', occupation: 'SERVICE', taxStatus: 'INDIVIDUAL',
  address: '', city: '', pincode: '', bankAccount: '', ifsc: '', accountType: 'SAVINGS',
  nomineeName: '', nomineeRelation: '', nomineeOptOut: false, fatcaIndianTaxResident: false, kycConfirmed: false,
};

export default function ProfileForm({ initial, onSaved }) {
  const [f, setF] = useState({ ...EMPTY, ...(initial || {}), bankAccount: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { investor } = await api('/investor', { method: 'POST', body: f });
      onSaved(investor);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>Investor profile</h3>
      <p className="muted small">
        These details register you as a client on BSE StAR MF and NSE NMF II. They must match your PAN and KYC records.
        You need to be KYC-compliant (KRA) to invest — if you are not, contact us and we&apos;ll help you complete e-KYC.
      </p>
      {error && <div className="alert alert-error">{error}</div>}
      <div className="grid grid-2" style={{ gap: '0 1.25rem' }}>
        <div className="field"><label>Full name (as per PAN)</label><input value={f.fullName} onChange={set('fullName')} required /></div>
        <div className="field"><label>PAN</label><input value={f.pan} onChange={(e) => setF({ ...f, pan: e.target.value.toUpperCase() })} maxLength={10} placeholder="ABCDE1234F" required /></div>
        <div className="field"><label>Date of birth</label><input type="date" value={f.dob} onChange={set('dob')} required /></div>
        <div className="field"><label>Occupation</label>
          <select value={f.occupation} onChange={set('occupation')}>
            {['SERVICE', 'BUSINESS', 'PROFESSIONAL', 'STUDENT', 'HOUSEWIFE', 'RETIRED', 'AGRICULTURE', 'OTHERS'].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
        <div className="field" style={{ gridColumn: '1 / -1' }}><label>Address</label><input value={f.address} onChange={set('address')} required /></div>
        <div className="field"><label>City</label><input value={f.city} onChange={set('city')} required /></div>
        <div className="field"><label>PIN code</label><input value={f.pincode} onChange={set('pincode')} inputMode="numeric" maxLength={6} required /></div>
      </div>

      <h3 style={{ marginTop: '0.5rem' }}>Bank account</h3>
      <p className="muted small">Payments are debited from, and redemptions paid to, this account only. It must be in your name.</p>
      <div className="grid grid-3" style={{ gap: '0 1.25rem' }}>
        <div className="field"><label>Account number</label><input value={f.bankAccount} onChange={set('bankAccount')} inputMode="numeric" placeholder={initial?.bankAccountMasked || ''} required /></div>
        <div className="field"><label>IFSC</label><input value={f.ifsc} onChange={(e) => setF({ ...f, ifsc: e.target.value.toUpperCase() })} maxLength={11} placeholder="HDFC0001234" required /></div>
        <div className="field"><label>Account type</label>
          <select value={f.accountType} onChange={set('accountType')}>
            {['SAVINGS', 'CURRENT', 'NRE', 'NRO'].map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      </div>

      <h3 style={{ marginTop: '0.5rem' }}>Nominee</h3>
      <label className="check"><input type="checkbox" checked={f.nomineeOptOut} onChange={set('nomineeOptOut')} /> I do not wish to add a nominee</label>
      {!f.nomineeOptOut && (
        <div className="grid grid-2" style={{ gap: '0 1.25rem' }}>
          <div className="field"><label>Nominee name</label><input value={f.nomineeName} onChange={set('nomineeName')} /></div>
          <div className="field"><label>Relationship</label><input value={f.nomineeRelation} onChange={set('nomineeRelation')} placeholder="e.g. Spouse, Son, Mother" /></div>
        </div>
      )}

      <h3 style={{ marginTop: '0.5rem' }}>Declarations</h3>
      <label className="check"><input type="checkbox" checked={f.kycConfirmed} onChange={set('kycConfirmed')} /> I confirm my KYC is registered with a KRA and the details above match my KYC records.</label>
      <label className="check"><input type="checkbox" checked={f.fatcaIndianTaxResident} onChange={set('fatcaIndianTaxResident')} /> FATCA/CRS: I am a tax resident of India only and not a US person.</label>
      <button className="btn btn-primary" disabled={busy}>{busy ? 'Registering…' : 'Save & register'}</button>
    </form>
  );
}
