// Text of the home and about pages.
export const HERO = {
  title: 'Simplifying Investing as a Mutual Fund Distributor in Khandwa',
  text: 'From the first SIP to a full investment portfolio, we have been helping individuals invest with clarity for over two decades as an AMFI-registered mutual fund distributor in Khandwa and other cities.',
};

export const STORY = [
  'We started in 2003 with one idea: that every person, whether salaried, self-employed, or running a business, deserves honest and personalised financial help. We never believed in a rushed sale and never will.',
  'Today, Alpha Moneyplant serves clients as a trusted MFD across India, including HNIs and NRIs who trust us with long-term financial decisions.',
  'We work with families helping them plan their children’s education, professionals building retirement funds, and business owners looking for smarter ways to grow their money.',
  'What keeps clients with us for years isn’t just returns; it’s the relationship.',
];
export const MISSION = 'Our mission is to make financial stability and growth accessible to every Indian by offering tailored financial services and knowledge. We aim to empower individuals through financial education and personalized services, creating a path to financial well-being.';
export const VISION = 'Our vision is to be the leading provider of holistic financial services in India, transforming lives through financial empowerment. We aspire to set new standards in the financial industry, ensuring that every individual has the opportunity to secure their financial future.';
export const VALUES = 'Our core values revolve around empowerment, integrity, client-centricity, innovation, excellence, team spirit, and sustainability. We empower individuals, operate with integrity and transparency, and prioritize our clients’ welfare above everything else.';
export const TEAM_TEXT = 'Our team of financial and technology professionals is dedicated to helping clients grow, protect, and manage their wealth with confidence and care.';

export const STRENGTHS = {
  intro: ['There’s no shortage of investment apps and financial services in Burhanpur today. What people look for is someone who knows your situation, picks up your call, and gives you a straight answer.', 'Here’s what we bring to that relationship:'],
  points: [
    'Every client gets personalised help built around their real financial goals.',
    'Investors love us for our transparency & you will notice it too from day one. No fine print surprises.',
    'From mutual funds to insurance, we cover the full financial picture, so you don’t need five different professionals.',
    'We’re not here for one transaction. Most of our clients have been with us for multiple years as we focus on long-term growth.',
    'With local presence and wider reach, we understand the needs of investors in different cities like Khandwa, Burhanpur, Indore, etc., and we also serve NRI clients who want a trusted hand back home.',
    'Track your portfolio, review goals, and stay updated, all from your phone with our easy-to-use app. (We know, you love digital tools.)',
  ],
};

export const APPROACH = [
  ['Sign Up', 'Getting started takes minutes. Register with us through a simple, secure, and paperless onboarding process to help us understand what you want from your money.'],
  ['What we do for you', 'We help you explore mutual fund services in Khandwa along with a range of investment options for goals such as retirement, child’s education, and other life milestones.'],
  ['What we need from you', 'Just the basics: your financial details, risk appetite, investment goals, and KYC documents. Everything you share stays secure and confidential.'],
  ['What you get', 'Access to diversified investment vehicles, regular performance reviews, portfolio tracking at your fingertips, and full support at every step of your financial journey.'],
];

export const FAQS = [
  ['How can a mutual fund distributor help me?', 'An MFD helps you understand different mutual fund products and assists with account opening, SIP registration, transactions, and investment-related information. The fund house pays us a commission for this. It is already part of the expense ratio of Regular plans, so you never pay it separately.'],
  ['When should I start investing for retirement?', 'Starting early gives your investments more time to grow. Investing regularly over a longer period may help you build a retirement corpus.'],
  ['Why is insurance an important part of financial planning?', 'Insurance helps you stay financially prepared for unexpected situations. Along with health & general insurance, a life insurance policy in Khandwa can help protect your family’s financial future.'],
  ['What is a SIP, and how does it work?', 'A Systematic Investment Plan (SIP) allows you to invest a fixed amount in mutual funds at regular intervals. It is one way to invest gradually over time.'],
  ['How can I compare different investment options?', 'Different investment options are designed for different financial needs, investment horizons, and levels of market risk. Understanding these differences can help you compare available options.'],
];

// ── Goal planner ── the questions asked for each goal (step 2).
// cost: what it costs today · years: when it is needed · the last answer is always monthly.
const COST = (label, start, min, max, step) => ({ key: 'costToday', label, type: 'money', start, min, max, step });
const YEARS = (label, start, max = 30) => ({ key: 'years', label, type: 'years', start, min: 1, max, step: 1 });
const MONTHLY = (label, start = 10000) => ({ key: 'monthly', label, type: 'money', start, min: 500, max: 500000, step: 500 });
export const GOALS = [
  { key: 'retirement', label: 'Retirement', icon: 'armchair', inflation: 6, questions: [{ key: 'age', label: 'What is your age today?', type: 'age', start: 35, min: 18, max: 69, step: 1 }, { key: 'retireAge', label: 'At what age do you plan to retire?', type: 'age', start: 60, min: 40, max: 75, step: 1 }, { key: 'monthlyExpense', label: 'What is your current monthly expense?', type: 'money', start: 30000, min: 5000, max: 1000000, step: 1000 }, MONTHLY('How much can you save monthly towards retirement?')] },
  { key: 'education', label: 'Child’s Education', icon: 'graduation', inflation: 8, questions: [COST('What would the education cost today?', 1000000, 50000, 20000000, 50000), YEARS('In how many years will you need it?', 12, 25), MONTHLY('How much can you save monthly for it?')] },
  { key: 'marriage', label: 'Marriage Planning', icon: 'heart', inflation: 6, questions: [COST('What would the marriage cost today?', 1500000, 50000, 20000000, 50000), YEARS('In how many years do you expect it?', 10), MONTHLY('How much can you save monthly for it?')] },
  { key: 'house', label: 'House Planning', icon: 'home', inflation: 6, questions: [COST('How much will you need (down payment or full price) at today’s prices?', 1500000, 100000, 50000000, 50000), YEARS('In how many years do you want to buy?', 7), MONTHLY('How much can you save monthly for it?')] },
  { key: 'vacation', label: 'Vacation Planning', icon: 'plane', inflation: 6, questions: [COST('What would the trip cost today?', 200000, 10000, 5000000, 10000), YEARS('In how many years do you want to go?', 2, 15), MONTHLY('How much can you save monthly for it?', 5000)] },
  { key: 'career', label: 'Career Planning', icon: 'briefcase', inflation: 6, questions: [COST('What would the course or business plan cost today?', 500000, 10000, 20000000, 10000), YEARS('In how many years do you want to start?', 3, 20), MONTHLY('How much can you save monthly for it?')] },
  { key: 'wealth', label: 'Wealth Creation', icon: 'trending-up', inflation: 0, questions: [COST('How much wealth do you want to build?', 10000000, 100000, 1000000000, 100000), YEARS('In how many years?', 15, 40), MONTHLY('How much can you invest monthly?')] },
];
