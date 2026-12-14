import { useState } from 'react';
import { Link } from 'react-router-dom';
import PageHead from '../components/PageHead.jsx';

const QUESTIONS = [
  ['What is your age?', [['Above 60', 1], ['46–60', 2], ['31–45', 3], ['Up to 30', 4]]],
  ['How long can you stay invested before you need this money?', [['Less than 1 year', 1], ['1–3 years', 2], ['3–7 years', 3], ['More than 7 years', 4]]],
  ['How stable is your income?', [['No regular income', 1], ['Somewhat uncertain', 2], ['Stable', 3], ['Very stable and growing', 4]]],
  ['Do you have an emergency fund of at least 6 months of expenses?', [['No', 1], ['Less than 3 months', 2], ['3–6 months', 3], ['Yes, more than 6 months', 4]]],
  ['Your investment of ₹1 lakh falls to ₹80,000 in a year. What do you do?', [['Sell everything', 1], ['Sell some', 2], ['Wait and do nothing', 3], ['Invest more', 4]]],
  ['Which describes your investing experience?', [['Only FDs / savings', 1], ['Some debt funds or insurance plans', 2], ['Equity mutual funds', 3], ['Stocks, equity funds and more', 4]]],
  ['What matters most to you?', [['Protecting my capital', 1], ['Steady income', 2], ['Balanced growth', 3], ['Maximum long-term growth', 4]]],
];

const PROFILES = [
  { max: 12, name: 'Conservative', mix: [['Debt / liquid', 75], ['Hybrid', 15], ['Equity', 10]], text: 'You value stability over high returns. Debt and conservative hybrid funds may match your comfort level better than pure equity.' },
  { max: 18, name: 'Moderately conservative', mix: [['Debt', 50], ['Hybrid', 25], ['Equity', 25]], text: 'You accept some ups and downs for better returns, but capital safety remains important.' },
  { max: 23, name: 'Moderate', mix: [['Equity', 50], ['Hybrid', 20], ['Debt', 30]], text: 'You can handle market swings for long-term growth while keeping a cushion of debt.' },
  { max: 28, name: 'Aggressive', mix: [['Equity', 75], ['Hybrid', 10], ['Debt', 15]], text: 'You have a long horizon and a high tolerance for volatility, seeking maximum long-term growth.' },
];

export default function RiskProfile() {
  const [answers, setAnswers] = useState({});
  const done = Object.keys(answers).length === QUESTIONS.length;
  const score = Object.values(answers).reduce((s, v) => s + v, 0);
  const profile = PROFILES.find((p) => score <= p.max) || PROFILES[PROFILES.length - 1];

  return (
    <>
      <PageHead eyebrow="Tools" title="Know your risk profile">Answer 7 quick questions to understand how much investment risk suits you.</PageHead>
      <section className="section-sm">
        <div className="container calc">
          <div className="grid" style={{ gap: '1rem' }}>
            {QUESTIONS.map(([q, opts], qi) => (
              <div className="card" key={q}>
                <strong>{qi + 1}. {q}</strong>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.75rem' }}>
                  {opts.map(([label, v]) => (
                    <button key={label} type="button" className={`btn btn-sm ${answers[qi] === v ? 'btn-primary' : 'btn-outline'}`} onClick={() => setAnswers({ ...answers, [qi]: v })}>{label}</button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="card" style={{ position: 'sticky', top: 90 }}>
            {done ? (
              <>
                <div className="small muted">Your risk profile</div>
                <div className="result-big">{profile.name}</div>
                <p className="muted">{profile.text}</p>
                <h3 style={{ fontSize: '1rem' }}>An indicative asset mix for this profile</h3>
                {profile.mix.map(([k, v]) => (
                  <div key={k} style={{ marginBottom: '0.6rem' }}>
                    <div className="kv" style={{ border: 0, padding: 0 }}><span>{k}</span><strong>{v}%</strong></div>
                    <div style={{ height: 8, background: 'var(--green-100)', borderRadius: 99 }}><div style={{ width: `${v}%`, height: '100%', background: 'var(--green-700)', borderRadius: 99 }} /></div>
                  </div>
                ))}
                <Link to="/mutual-funds" className="btn btn-primary btn-block" style={{ marginTop: '1rem' }}>Explore funds</Link>
                <button className="btn btn-ghost btn-block" onClick={() => setAnswers({})}>Start again</button>
              </>
            ) : (
              <>
                <div className="small muted">Progress</div>
                <div className="result-big">{Object.keys(answers).length} / {QUESTIONS.length}</div>
                <p className="muted small">Answer all questions to see your profile.</p>
              </>
            )}
            <p className="small muted" style={{ marginTop: '1rem' }}>This is a general self-assessment for education, not personalised investment advice.</p>
          </div>
        </div>
      </section>
    </>
  );
}
