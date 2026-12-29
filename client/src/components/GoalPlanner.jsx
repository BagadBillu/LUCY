// "What are you investing for?" – three steps: goal, questions, illustration.
import { useEffect, useRef, useState } from 'react';
import { GOALS } from '@shared/content/home.js';
import { goalProblems, planGoal } from '@shared/goals.js';
import { ILLUSTRATION } from '@shared/site.js';
import { number, rupees } from '../lib/format.js';
import ContactForm from './ContactForm.jsx';
import Icon from './Icon.jsx';
import { Btn, Heading, Sec } from './ui.jsx';

const rs = (n) => `Rs. ${number(Math.round(n / 100) * 100)}`;

function Steps({ step }) {
  const dashes = (on) => <span className={`dashes ${on ? 'on' : ''}`} aria-hidden="true"><i /><i /><i /><i /><i /></span>;
  return (
    <ol className="steps" aria-label="Steps">
      {[1, 2, 3].map((n) => (
        <li key={n} aria-current={n === step ? 'step' : undefined}>{dashes(n <= step)}<b className={n === step ? 'now' : n < step ? 'done' : ''}><span className="sr">Step </span>0{n}</b>{dashes(n <= step)}</li>
      ))}
    </ol>
  );
}

function Question({ q, text, onText, problem }) {
  const [left, setLeft] = useState(false);
  const show = left && problem;
  return (
    <div className="gq">
      <label htmlFor={`g-${q.key}`}>{q.label}</label>
      <input id={`g-${q.key}`} value={text} inputMode="numeric" autoComplete="off" placeholder={`For example ${number(q.start)}`} aria-invalid={show ? true : undefined} aria-describedby={show ? `g-${q.key}-e` : undefined}
        onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 11); onText(d === '' ? '' : q.type === 'money' ? number(Number(d)) : String(Number(d))); }} onBlur={() => setLeft(text !== '')} />
      {show && <p className="err" id={`g-${q.key}-e`}>{problem}</p>}
    </div>
  );
}

export default function GoalPlanner() {
  const [step, setStep] = useState(1);
  const [key, setKey] = useState('');
  const [texts, setTexts] = useState({});
  const [form, setForm] = useState(false);
  const card = useRef(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    card.current?.focus({ preventScroll: true });
    if (card.current?.getBoundingClientRect().top < 150) card.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [step]);

  const goal = GOALS.find((g) => g.key === key);
  const answers = goal ? Object.fromEntries(goal.questions.map((q) => [q.key, texts[q.key] ? Number(texts[q.key].replace(/\D/g, '')) : null])) : {};
  const problems = goal ? goalProblems(goal, answers) : {};
  const ready = goal && goal.questions.every((q) => answers[q.key] !== null) && Object.keys(problems).length === 0;
  const plan = step === 3 && ready ? planGoal(goal, answers) : null;
  const summary = plan && [`Goal: ${goal.label}`, ...goal.questions.map((q) => `${q.label} ${q.type === 'money' ? rupees(answers[q.key]) : answers[q.key]}`), `Illustration: ${plan.mix.label} at ${plan.rate}% a year for ${plan.years} years. Goal amount ${rs(plan.target)}; ${rupees(plan.monthly)} a month may grow to ${rs(plan.value)}; ${rs(plan.needed)} a month would reach the goal.`].join('\n');

  return (
    <Sec id="goals">
      <div className="panel">
        <div className="wrap goals">
          <div className="stack g6">
            <Heading eyebrow="Goal-Based Investing Questions" title="Invest for the Goals That Matter" text="See mutual fund investment options based on your financial goal and how long you want to invest." />
            <p>Choose your goal, answer a few simple questions, and enter your monthly investment amount and time period. We’ll share an illustrative mutual fund investment option on your WhatsApp or email. It’s quick, simple, and takes less than a minute.</p>
            <div className="stack g2 green"><p>Choose your financial goal</p><p>Answer a few simple questions</p><p>Receive your investment illustration plan by email/WhatsApp</p></div>
            <Btn to="/tools/calculators">Explore More</Btn>
          </div>
          <div className="goal-side">
            <Steps step={step} />
            <div className="goal-card" ref={card} tabIndex={-1} aria-live="polite">
              {step === 1 && (
                <form className="stack g3" onSubmit={(e) => { e.preventDefault(); if (key) setStep(2); }}>
                  <h3 id="goal-q">What are you investing for?</h3>
                  <div className="goal-list" role="radiogroup" aria-labelledby="goal-q">
                    {GOALS.map((g) => <label key={g.key} className="goal-pill"><input type="radio" name="goal" value={g.key} checked={key === g.key} onChange={() => { setKey(g.key); setTexts({}); setForm(false); }} /><span>{g.label}</span></label>)}
                  </div>
                  <div className="row" style={{ justifyContent: 'flex-end' }}><Btn type="submit" disabled={!key}>Continue</Btn></div>
                </form>
              )}
              {step === 2 && (
                <form className="stack g4" onSubmit={(e) => { e.preventDefault(); if (ready) setStep(3); }}>
                  <h3>{goal.label} – Quick Questions</h3>
                  {goal.questions.map((q) => <Question key={q.key} q={q} text={texts[q.key] || ''} onText={(t) => setTexts({ ...texts, [q.key]: t })} problem={problems[q.key]} />)}
                  <div className="row between"><BackBtn onClick={() => setStep(1)} /><Btn type="submit" disabled={!ready}>Continue</Btn></div>
                </form>
              )}
              {step === 3 && plan && (
                <div className="stack g4">
                  <h3>Your {goal.label} Illustration</h3>
                  <dl className="plan">
                    <div><dt>You will need about{plan.years ? ` (in ${plan.years} years)` : ''}</dt><dd>{rs(plan.target)}</dd></div>
                    {plan.monthlyLater && <div><dt>Monthly expense when you retire</dt><dd>{rs(plan.monthlyLater)}</dd></div>}
                    <div><dt>{rupees(plan.monthly).replace('₹', 'Rs. ')} a month may grow to</dt><dd>{rs(plan.value)}</dd></div>
                    <div><dt>SIP needed for the full goal</dt><dd>{rs(plan.needed)} a month</dd></div>
                  </dl>
                  <div><div className="plan-bar"><i style={{ width: `${Math.max(plan.share * 100, 1)}%` }} /></div><p className="small">{plan.enough ? 'Your monthly amount may cover the full goal.' : `Your monthly amount may cover about ${Math.floor(plan.share * 100)}% of the goal.`}</p></div>
                  <p><b className="green">Type of fund shown: {plan.mix.label}.</b> {plan.mix.why}</p>
                  <p className="hint">Illustration only, not a promise or advice. Growth of {plan.rate}% a year ({plan.basis}) is the average AMFI allows for illustrations; actual returns can be higher or lower, and you can also lose money. {plan.notes} Source: {ILLUSTRATION.source}.</p>
                  {form
                    ? <div className="stack g3"><p className="bold">Where should we send your plan?</p><ContactForm kind="goal" service={goal.label} extra={summary} button="Send My Plan" messageLabel="Anything else we should know? (optional)" compact /></div>
                    : <div className="row between wrap-row g3"><BackBtn onClick={() => setStep(2)} /><Btn onClick={() => setForm(true)}>Get it by WhatsApp / Email</Btn></div>}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Sec>
  );
}

const BackBtn = ({ onClick }) => <button type="button" className="btn back" onClick={onClick}><span className="dot"><Icon name="back" size={20} /></span><span>Back</span></button>;
