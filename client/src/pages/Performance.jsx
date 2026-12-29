// SIP, STP, SWP and Scheme Performance: what an investment would really have done.
// The sums are done in shared/performance.js from the prices the fund houses publish.
import { useId, useMemo, useRef, useState } from 'react';
import { categoryByKey } from '@shared/amfi.js';
import { calculatorByPath } from '@shared/content/calculators.js';
import { addYears, daysBetween, istToday } from '@shared/dates.js';
import { PAST_LINE, RISK_LINE } from '@shared/site.js';
import { api } from '../api.js';
import { useApi, useApp } from '../lib/hooks.js';
import { niceDate, number, pct, rupees, rupees2 } from '../lib/format.js';
import { GREEN, Legend, LineChart, WHITE } from '../components/Charts.jsx';
import Icon from '../components/Icon.jsx';
import { NumberBox } from '../components/Slider.jsx';
import ToolHead, { useReport } from '../components/ToolHead.jsx';
import { Banner, Btn, ErrorNote, Loading, Tabs } from '../components/ui.jsx';

const nav = (n) => number(n, 4);
const units = (n) => number(n, 3);
const share = (n) => (n == null ? '–' : pct(n));
const VALUE = { key: 'value', label: 'Value', color: WHITE, paper: 'green' };
const INVESTED = { key: 'invested', label: 'Amount Invested', color: GREEN, paper: '#8b9087' };
const MIN_DATE = '1993-01-01';
const YEARLY = 'XIRR is the yearly rate of return, counting the date of every payment. It is shown from one year onwards.';

// Every tool: its questions, the numbers it shows, its chart and its table.
const KINDS = {
  'sip-performance': {
    api: 'sip', layout: 'three', scheme: 'Select Scheme',
    amounts: [['amount', 'SIP Amount (Monthly)', 10000]], dates: [['from', 'Start Date', -5], ['to', 'End Date', 0], ['asOn', 'Valuation As On', 0]],
    tiles: (r) => [['Amount Invested', rupees(r.invested)], ['Current Value', rupees(r.value)], ['Profit/Loss', rupees(r.gain)], ['Monthly SIP', rupees(r.amount)], ['Current NAV', nav(r.nav)], ['Absolute Return (%)', pct(r.gainPct)], ['XIRR (%)', share(r.xirr)]],
    trend: (r) => r.gainPct, lines: () => [VALUE, INVESTED],
    head: ['Date', 'Cash Flow', 'NAV', 'Units', 'Total Units', 'Amount Invested', 'Value'],
    row: (x) => [niceDate(x.date), x.paid ? rupees(-x.paid) : '–', nav(x.nav), x.paid ? units(x.paid / x.nav) : '–', units(x.units), rupees(x.invested), rupees(x.value)],
    notes: [YEARLY],
  },
  'stp-performance': {
    api: 'stp', layout: 'five', scheme: 'Transfer From Scheme', other: 'Transfer To Scheme',
    amounts: [['amount', 'Initial Amount', 100000], ['monthly', 'Transfer Amount', 1000]], dates: [['investOn', 'Investment Date', -6], ['from', 'Start Date', -5], ['to', 'End Date', 0]],
    groups: (r) => [
      ['Source Fund', r.fund, [['Amount Invested', rupees(r.source.invested)], ['Monthly Transfer', rupees(r.source.monthly)], ['Total Transfer', rupees(r.source.taken)], ['Source Fund Balance', rupees(r.source.value)], ['Transferred + Balance', rupees(r.source.together)], ['XIRR (%)', share(r.source.xirr)]]],
      ['Destination Fund', r.other, [['Installment Amount', rupees(r.source.monthly)], ['Number of Transfers', number(r.target.count)], ['Amount Invested', rupees(r.target.invested)], ['Valuation On Maturity', rupees(r.target.value)], ['Absolute Return (%)', share(r.target.gainPct)], ['XIRR (%)', share(r.target.xirr)]]],
    ],
    trend: (r) => (r.value / r.source.invested - 1) * 100,
    lines: () => [{ ...VALUE, label: 'Both Funds Together' }, { key: 'source', label: 'Source Fund', color: GREEN, paper: '#8b9087' }],
    head: ['Date', 'Transferred', 'Source Fund', 'Destination Fund', 'Together'],
    row: (x) => [niceDate(x.date), x.moved ? rupees(x.moved) : '–', rupees(x.source), rupees(x.target), rupees(x.value)],
    notes: ['Each transfer is a sale from one fund and a purchase in the other, so tax and exit load can apply.', YEARLY],
    empty: (r) => r.source.ranOut && `The source fund was empty on ${niceDate(r.source.ranOut)}, so the transfers stopped then.`,
  },
  'swp-performance': {
    api: 'swp', layout: 'three', scheme: 'Select Scheme',
    amounts: [['amount', 'Initial Amt', 100000], ['monthly', 'Withdrawal Amt', 1000]], dates: [['investOn', 'Investment Date', -6], ['from', 'Start Date', -5], ['to', 'End Date', 0]],
    tiles: (r) => [['Amount Invested', rupees(r.invested)], ['Monthly Withdrawal', rupees(r.monthly)], ['Total Withdrawal (A)', rupees(r.taken)], ['Remaining Fund Value (B)', rupees(r.value)], ['Total Portfolio Value (A+B)', rupees(r.together)], ['XIRR (%)', share(r.xirr)]],
    trend: (r) => (r.together / r.invested - 1) * 100, lines: () => [{ ...VALUE, label: 'Remaining Fund Value' }, { key: 'total', label: 'Total Withdrawal', color: GREEN, paper: '#8b9087' }],
    head: ['Date', 'Cash Flow', 'NAV', 'Units', 'Units Left', 'Total Withdrawal', 'Remaining Fund Value'],
    row: (x, i, r) => [niceDate(x.date), i === 0 ? rupees(-r.invested) : x.taken ? rupees(x.taken) : '–', nav(x.nav), i === 0 ? units(x.units) : x.taken ? units(x.taken / x.nav) : '–', units(x.units), rupees(x.total), rupees(x.value)],
    notes: ['Each withdrawal is a sale, so tax and exit load can apply.', YEARLY],
    empty: (r) => r.ranOut && `The money was used up on ${niceDate(r.ranOut)}.`,
  },
  'scheme-performance': {
    api: 'scheme', layout: 'four', scheme: 'Select Scheme', intro: true, button: 'Show Performance',
    amounts: [['amount', 'Investment Amount (One-time)', 10000]], dates: [['from', 'Start Date', -5], ['to', 'End Date', 0]],
    tiles: (r) => [['Amount Invested', rupees(r.invested)], ['Buy Units', nav(r.units)], ['Profit/Loss', rupees(r.gain)], ['Maturity Rate', nav(r.nav)], ['Maturity Value', rupees(r.value)], ['Absolute Return (%)', pct(r.gainPct)], ['XIRR (%)', share(r.cagr)]],
    trend: (r) => r.gainPct, lines: (r) => [VALUE, ...(r.compare ? [{ key: 'sensex', label: 'BSE Sensex', color: '#f5a524', paper: '#d98a00', dash: true }] : []), INVESTED],
    head: ['Date', 'NAV', 'Value', 'Profit/Loss'],
    row: (x) => [niceDate(x.date), nav(x.nav), rupees(x.value), rupees(x.value - x.invested)],
    notes: ['The amount is invested once, on the first working day from the start date. XIRR is the yearly rate of return (for a one-time investment the same as CAGR). It is shown from one year onwards.'],
  },
};
const fullName = (f) => `${f.name} - Regular Plan - Growth`;

const PillToggle = ({ label, items, value, onChange }) => <Tabs label={label} items={items} value={value} onChange={onChange} className="pale-tabs" itemClass="pale-tab" />;

// The list with tick boxes. It can be searched, like on the original website.
function Ticks({ options, chosen, onChange, search }) {
  const [text, setText] = useState('');
  const want = text.trim().toLowerCase();
  const shown = options.filter((o) => o.label.toLowerCase().includes(want));
  return (
    <div className="ticks">
      <input className="ticks-find" type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder={search} aria-label={search} />
      {shown.map((o) => <label key={o.key}><input type="checkbox" checked={chosen.includes(o.key)} onChange={(e) => onChange(e.target.checked ? [...chosen, o.key] : chosen.filter((k) => k !== o.key))} />{o.label}</label>)}
      {!shown.length && <p className="hint">Nothing found for “{text}”.</p>}
    </div>
  );
}

function Form({ kind, names, onResult }) {
  const { meta } = useApp();
  const today = meta?.today || istToday(Date.now());
  const id = useId();
  const [by, setBy] = useState('house');
  const [houses, setHouses] = useState([]);
  const [cats, setCats] = useState([]);
  const [code, setCode] = useState('');
  const [other, setOther] = useState('');
  const [sensex, setSensex] = useState(false);
  const [amounts, setAmounts] = useState(() => Object.fromEntries(kind.amounts.map(([k, , start]) => [k, start])));
  const [dates, setDates] = useState(() => Object.fromEntries(kind.dates.map(([k, , back]) => [k, addYears(today, back)])));
  const [state, setState] = useState({});
  const round = useRef(0);

  const funds = useMemo(() => names.funds.map(([c, name, house, cat, launch]) => ({ code: c, name, house, cat, launch })), [names]);
  const houseList = useMemo(() => names.houses.map((h, i) => ({ key: i, label: /mutual fund$/i.test(h) ? h : `${h} Mutual Fund` })), [names]);
  const catList = useMemo(() => [...new Set(funds.map((f) => f.cat))].map((k) => ({ key: k, label: categoryByKey[k] ? `${categoryByKey[k].group} - ${categoryByKey[k].label}` : k })).sort((a, b) => a.label.localeCompare(b.label)), [funds]);
  const choice = useMemo(() => funds.filter((f) => (by === 'house' ? houses.includes(f.house) : cats.includes(f.cat))).sort((a, b) => a.name.localeCompare(b.name)), [funds, by, houses, cats]);
  const fund = choice.find((f) => f.code === code) || choice[0];
  const others = useMemo(() => (kind.other && fund ? funds.filter((f) => f.house === fund.house && f.code !== fund.code).sort((a, b) => a.name.localeCompare(b.name)) : []), [kind, fund, funds]);
  const target = others.find((f) => f.code === other) || others[0];
  const shares = fund && (categoryByKey[fund.cat]?.group === 'Equity' || fund.cat === 'index');

  async function show(e) {
    e.preventDefault();
    if (!fund) { setState({ error: { message: `Please tick ${by === 'house' ? 'a fund house' : 'a category'} and choose a scheme.` } }); return; }
    if (kind.other && !target) { setState({ error: { message: 'This fund house has no second scheme to transfer to.' } }); return; }
    const mine = ++round.current;
    setState({ busy: true });
    const q = new URLSearchParams({ code: fund.code, ...(kind.other ? { other: target.code } : {}), ...amounts, ...dates, ...(kind.api === 'scheme' && sensex && shares ? { sensex: '1' } : {}) });
    try {
      const r = await api(`/performance/${kind.api}?${q}`);
      if (mine === round.current) { setState({}); onResult({ ...r, asked: { ...dates }, wantedSensex: sensex && shares }); }
    } catch (error) { if (mine === round.current) setState({ error }); }
  }
  // "Prices start on 2 June 2025": moves the dates there with one press.
  const { earliest } = state.error?.body || {};
  const fix = () => { setDates((d) => Object.fromEntries(Object.entries(d).map(([k, v]) => [k, k !== 'to' && k !== 'asOn' && v < earliest ? earliest : v]))); setState({}); };

  const label = (key, text, children) => <div className="field" key={key}><label htmlFor={`${id}${key}`}>{text}</label>{children}</div>;
  const options = (list) => (list.length ? list.map((f) => <option key={f.code} value={f.code}>{fullName(f)}</option>) : <option value="">{by === 'house' ? 'Tick a fund house first' : 'Tick a category first'}</option>);
  return (
    <form className={`perf-form ${kind.intro ? 'big' : ''}`} onSubmit={show} noValidate>
      {kind.intro && <div><h3>Scheme Performance Calculator</h3><p className="muted">Select a fund house or asset category, then configure your investment details.</p></div>}
      <PillToggle label="Choose by" items={[{ key: 'house', label: 'Fund House' }, { key: 'cat', label: 'Asset Category' }]} value={by} onChange={setBy} />
      <div>
        <h4 className={kind.intro ? 'perf-sub' : ''}>{kind.intro ? (by === 'house' ? 'Select Fund House(s)' : 'Select Asset Categories') : by === 'house' ? 'Select AMC' : 'Select Asset Category'}</h4>
        <Ticks key={by} options={by === 'house' ? houseList : catList} chosen={by === 'house' ? houses : cats} onChange={by === 'house' ? setHouses : setCats} search={by === 'house' ? 'Search fund house' : 'Search category'} />
      </div>
      {kind.other && (
        <div className="perf-fields two">
          {label('code', kind.scheme, <select id={`${id}code`} className="input" value={fund?.code || ''} onChange={(e) => setCode(e.target.value)}>{options(choice)}</select>)}
          {label('other', kind.other, <select id={`${id}other`} className="input" value={target?.code || ''} onChange={(e) => setOther(e.target.value)}>{others.length ? options(others) : <option value="">Choose the first scheme</option>}</select>)}
        </div>
      )}
      <div className={`perf-fields ${kind.layout}`}>
        {!kind.other && label('code', kind.scheme, <select id={`${id}code`} className="input" value={fund?.code || ''} onChange={(e) => setCode(e.target.value)}>{options(choice)}</select>)}
        {kind.amounts.map(([k, text]) => label(k, text, <div className="slider-box"><NumberBox id={`${id}${k}`} className="input" money min={100} max={100000000} value={amounts[k]} onChange={(n) => setAmounts((a) => ({ ...a, [k]: n }))} /></div>))}
        {kind.dates.map(([k, text]) => label(k, text, <input id={`${id}${k}`} className="input" type="date" min={MIN_DATE} max={today} value={dates[k]} onChange={(e) => setDates((d) => ({ ...d, [k]: e.target.value, ...(k === 'to' && d.asOn && e.target.value > d.asOn ? { asOn: e.target.value } : {}) }))} />))}
      </div>
      {kind.api === 'scheme' && <fieldset className="perf-compare"><legend>Compare Against</legend><label><input type="checkbox" checked={sensex && !!shares} disabled={!shares} onChange={(e) => setSensex(e.target.checked)} />BSE Sensex</label>{fund && !shares && <p className="hint">The Sensex is a list of shares, so it is a fair comparison for equity funds only.</p>}</fieldset>}
      <ErrorNote error={state.error} />
      {earliest && <button type="button" className="link" style={{ alignSelf: 'flex-start' }} onClick={fix}>Start from {niceDate(earliest)}</button>}
      <Btn type="submit" busy={state.busy} className={kind.intro ? '' : 'fresh'}>{kind.button || 'Show'}</Btn>
    </form>
  );
}

const Tiles = ({ items }) => <dl className="perf-tiles" style={{ '--n': items.length }}>{items.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{v}</dd></div>)}</dl>;

function Result({ kind, tool, r }) {
  const [view, setView] = useState('graph');
  const pdf = useReport();
  const lines = kind.lines(r);
  const sensex = useMemo(() => new Map((r.compare?.rows || []).map((x) => [x.date.slice(0, 7), x.value])), [r]);
  const rows = useMemo(() => [r.rows[0], ...(r.before || []), ...r.rows.slice(1)].map((x) => ({ ...x, x: x.date, t: daysBetween(r.start, x.date), xLabel: niceDate(x.date).slice(3), tip: niceDate(x.date), ...(r.compare ? { sensex: x.date === r.end ? r.compare.value : sensex.get(x.date.slice(0, 7)) ?? r.compare.value } : {}) })), [r, sensex]);
  const table = r.rows.map((x, i) => kind.row(x, i, r));
  const change = kind.trend(r);
  const period = `${niceDate(r.start)} to ${niceDate(r.end)}`;
  const name = r.other ? `${r.fund.name} to ${r.other.name}` : fullName(r.fund);
  const groups = kind.groups ? kind.groups(r) : null;
  const gone = kind.empty?.(r);
  const notes = [
    'Worked out from the NAVs published by the fund house (source: AMFI data through mfapi.in), for the Regular Plan with the Growth option. Tax, stamp duty and exit load are not counted.', ...kind.notes,
    ...(r.compare ? [`The BSE Sensex is shown through the ${r.compare.through}, whose price includes dividends and running costs. Over the same period it returned ${pct(r.compare.gainPct)}${r.compare.cagr == null ? '' : `, or ${pct(r.compare.cagr)} a year`}. It holds 30 large companies only, so its risk is different from this fund’s.`] : []),
  ];
  const report = () => ({
    title: tool.title, subtitle: name, notes,
    parts: [
      { type: 'pairs', columns: groups ? groups.map(([title, f, tiles]) => ({ title, rows: [['Scheme', f.name.length > 34 ? `${f.name.slice(0, 32)}…` : f.name], ...tiles] })) : [{ title: 'Your inputs', rows: [...kind.amounts.map(([k, l]) => [l, rupees(k === 'amount' ? r.invested && kind.api === 'sip' ? r.amount : r.invested : r.monthly)]), ...kind.dates.map(([k, l]) => [l, niceDate(r.asked[k])])] }, { title: 'Results', rows: kind.tiles(r) }] },
      { type: 'curves', title: `Value, ${period}`, rows, lines: lines.map((l) => ({ ...l, color: l.paper })) },
      { type: 'table', title: 'All entries', head: kind.head, rows: table },
    ],
  });
  return (
    <div className="stack g5" aria-live="polite">
      <div className="perf-bar"><PillToggle label="Show as" items={[{ key: 'graph', label: 'Graph' }, { key: 'table', label: 'Table' }]} value={view} onChange={setView} /><button type="button" className="perf-dl" disabled={pdf.busy} onClick={() => pdf.save(report)}><Icon name="file-pdf" size={18} />{pdf.busy ? 'Please wait…' : 'Download Report'}</button></div>
      <ErrorNote error={pdf.error} />
      {groups ? groups.map(([title, f, tiles]) => <div key={title} className="stack g2 tc"><h3>{title}</h3><h4 className="perf-name">{fullName(f)}</h4><Tiles items={tiles} /></div>) : <Tiles items={kind.tiles(r)} />}
      {gone && <p className="tc">{gone}</p>}
      {view === 'graph' ? (
        <figure className="perf-chart">
          <figcaption><b>{name}</b><span>{period} (Current Value As on {niceDate(r.end)})</span></figcaption>
          <LineChart rows={rows} lines={lines} format={rupees} area height={300} label={`${name}, ${period}`} xTicks={12} />
          <Legend items={lines} />
          <p className="perf-trend"><b>{change >= 0 ? 'Up' : 'Down'} by {pct(Math.abs(change))} in all</b><Icon name={change >= 0 ? 'trending-up' : 'trending-down'} size={16} /></p>
        </figure>
      ) : (
        <div className="table-box perf-table" role="region" aria-label="All entries" tabIndex={0}><table className="table"><thead><tr>{kind.head.map((h, i) => <th key={h} scope="col" className={i ? 'r' : ''}>{h}</th>)}</tr></thead><tbody>{table.map((row, i) => <tr key={i}>{row.map((c, k) => <td key={kind.head[k]} className={k ? 'r num' : ''}>{c}</td>)}</tr>)}</tbody></table></div>
      )}
      {r.wantedSensex && !r.compare && <p className="hint">There is no Sensex index fund with prices since {niceDate(r.start)}, so it could not be compared.</p>}
      <div className="tool-note">{notes.map((n) => <p key={n}>{n}</p>)}<p>{PAST_LINE} {RISK_LINE}</p></div>
    </div>
  );
}

export default function Performance({ tool: key }) {
  const tool = calculatorByPath[`/performance/${key}`];
  const kind = KINDS[key];
  const names = useApi('/funds/names');
  const [result, setResult] = useState(null);
  return (
    <>
      <Banner title={tool.title} />
      <section className="inner tool perf"><div className="wrap stack g5">
        <ToolHead tool={tool} />
        {names.data ? <Form kind={kind} names={names.data} onResult={setResult} /> : names.error ? <ErrorNote error={names.error} retry={names.reload} /> : <Loading />}
        {result && <Result key={`${result.start}${result.end}${result.fund.code}`} kind={kind} tool={tool} r={result} />}
      </div></section>
    </>
  );
}
