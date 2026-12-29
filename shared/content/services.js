// Text of the nine service pages. Layout kinds:
//   'story'  – longer page (Mutual Fund, Portfolio Management, Insurance). Its `parts` are shown
//              in order; `look` is icons (picture in the card), plain (no picture) or raised
//              (picture on the edge of the card). A card is [icon, title, text].
//   'simple' – shorter page: introduction, types, features
const CLOSING = {
  title: 'Ready to take control of your financial future?',
  text: 'Contact us today to learn more about our services and to talk to one of our experienced team members.',
  cta: 'Get in touch',
};

export const SERVICES = [
  {
    slug: 'mutual-fund-services-in-khandwa', name: 'Mutual Fund', icon: 'mutual-fund', image: 'mutual-fund', layout: 'story',
    short: 'Start a SIP for your future goals. We help you access SIP investment services in Burhanpur with a simple and convenient investment process.',
    meta: 'Mutual fund services in Khandwa – start a SIP or lumpsum with an AMFI-registered distributor. KYC help, portfolio reviews and full charge disclosure.',
    title: 'Smart & Simple Mutual Fund Services in Khandwa',
    intro: ['Whether you’re starting your first SIP, planning for future goals, or looking to build long-term financial growth, we help you take your first step towards investing with a reliable process.'],
    cta: { label: 'Start Investing', to: '/invest' },
    why: {
      title: 'A Smarter Way to Participate in Financial Markets', text: 'Mutual funds allow investors to participate in different market-linked investment opportunities.',
      boxTitle: 'Why Many Investors Prefer Mutual Funds',
      points: ['Diversification across different asset categories', 'Professionally managed investment portfolios', 'Flexibility to invest through SIP or lump sum', 'Easy access to your investments when needed', 'Certain funds offer tax benefits under relevant laws.'],
    },
    parts: [
      { look: 'icons', blocks: [
        { eyebrow: 'Fund Types', title: 'Investment Options for Different Financial Goals', text: 'Different mutual fund categories serve different purposes depending on an investor’s risk comfort and investment duration.', cards: [
          ['trending-up', 'Equity Funds', 'These funds primarily invest in stocks and offer the potential for high returns, with higher risk.'],
          ['landmark', 'Debt Funds', 'Debt funds focus on bonds and fixed-income securities, and aim for stability.'],
          ['scale', 'Hybrid Funds', 'These combine equity and debt, striking a balance between risk and return.'],
          ['bar-chart', 'Index Funds', 'Designed to replicate a specific market index, offering broad market exposure.'],
          ['shield-check', 'ELSS Funds', 'Tax-saving mutual funds with old-regime tax benefits and a 3-year lock-in.'],
        ] },
        { eyebrow: 'Key Features', title: 'MF Services Designed Around Your Needs', text: 'Designed for different investment needs, our services help investors start, manage, and track MF investments more conveniently.', cards: [
          ['calendar', 'SIP Planning', 'Start disciplined monthly investments through a mutual fund SIP plan in Khandwa designed to help you build a regular monthly investing habit.'],
          ['layers', 'Hybrid Investment Plans', 'Explore hybrid mutual funds that combine equity and debt exposure within a single investment product.'],
          ['line-chart', 'Portfolio Reviews', 'Track and review existing investments and monitor progress against your stated objectives.'],
          ['target', 'Goal-Based Investments', 'Align your investments with important life priorities like retirement, your child’s education, their marriage, home ownership, or future family needs.'],
          ['headphones', 'Dedicated Investor Support', 'As a reliable MFD, we stay connected with you through regular assistance, investment updates, and help with ongoing investment-related requirements.'],
        ] },
      ] },
      { look: 'plain', blocks: [
        { title: '5 Step Process to Make Investing Simple', text: 'A clear and streamlined process, designed to make investing more convenient for first-time & existing investors.', cards: [
          ['', 'Goal Discussion', 'We understand your savings capacity, investment preferences, and future financial needs before getting started.'],
          ['', 'Investment Planning', 'Explore a suitable mutual fund investment plan in Burhanpur & other cities based on your investment preferences.'],
          ['', 'KYC Support', 'Get complete assistance with documentation, online/offline KYC, and investment account setup.'],
          ['', 'Begin SIP', 'Start a SIP in Burhanpur, Khandwa or Indore through a smooth and hassle-free registration process.'],
          ['', 'Review Process', 'Regular portfolio tracking and timely reviews help you track your investments regularly and analyse your progress over time.'],
        ] },
        { title: 'Why Investors Trust Our Services', text: 'Choosing the right investment support matters, especially when you want convenience throughout your financial journey.', cards: [
          ['', 'AMFI Registered', 'We are an AMFI-registered mutual fund distributor, helping you start your investment journey through trusted and transparent processes.'],
          ['', '20+ Years Experience', 'With experience in the mutual fund industry since 2003, we have been assisting investors across different stages of their investing experience.'],
          ['', 'Simplified Processes', 'From KYC formalities to SIP setup, we make documentation and investment onboarding easier and more manageable.'],
        ] },
      ] },
    ],
    closing: { title: 'Start Your Mutual Fund Journey Today', text: 'Contact us to begin investing with a straightforward process and trusted mutual fund distribution support.', cta: 'Get in Touch' },
    risk: true,
  },
  {
    slug: 'portfolio-management-services-in-burhanpur', name: 'Portfolio Management', icon: 'portfolio-management', image: 'portfolio-management', ratio: 1.5, layout: 'story',
    short: 'For investors with larger investable surplus, i.e. minimum ₹50 lakhs, we offer access to portfolio management services for structured and professionally managed portfolio solutions.',
    meta: 'Portfolio Management Services (PMS) in Burhanpur, Khandwa and Indore for investors with ₹50 lakh or more. Understand the types, risks and process.',
    title: 'Access Reliable Portfolio Management Services in Burhanpur',
    intro: ['Looking for a more personalised way to invest? We help you explore PMS solutions that match your financial goals, investment style, and comfort with market risk.'],
    cta: { label: 'Explore PMS', to: '/contact-us?service=Portfolio Management' },
    parts: [
      { look: 'icons', blocks: [
        { title: 'Understanding PMS Before You Invest', text: ['Portfolio Management Services (PMS) are designed for investors who want their investments to be managed according to their own financial goals. Unlike many traditional investment products, PMS offers a portfolio that is managed specifically for you.', 'Many investors choose PMS investment in Burhanpur because it offers a more personalised investment experience with ongoing professional management.'], next: 'Types of PMS Solutions', cards: [
          ['wallet', 'Discretionary PMS', 'The portfolio manager makes investment decisions for you based on research, market conditions, and your investment goals.'],
          ['user-check', 'Non-Discretionary PMS', 'The portfolio manager recommends investments, but you make the final decision.'],
          ['message', 'Advisory PMS', 'The portfolio manager provides guidance, but you have the final say in investment decisions.'],
        ] },
        { eyebrow: 'Our Strengths', title: 'Why Investors Choose Our PMS Services', text: 'Choosing the right PMS partner can make the investment process easier and more organised.', cards: [
          ['hand-coins', 'Personalised Approach', 'We help you understand PMS based on your financial goals, investment period, and comfort with market risk.'],
          ['map-pin', 'Serving Multiple Cities', 'We work with investors across Khandwa, Indore, Burhanpur, and nearby areas.'],
          ['shield-check', 'Risk Management', 'Proactive risk assessment and mitigation by the portfolio manager.'],
          ['line-chart', 'Regular Updates', 'We keep you informed with portfolio updates and review your investments from time to time.'],
          ['file-check', 'Simple Process', 'From completing the paperwork to getting started, we help make the process smooth and easy.'],
        ] },
      ] },
      { look: 'plain', blocks: [
        { title: 'Who Usually Chooses PMS', text: 'PMS is generally suitable for investors with larger investment portfolios who understand market risks and are investing for the long term.', cards: [
          ['', 'Investors Looking Beyond Mutual Funds', 'Some investors choose PMS services in Indore when they want a portfolio that is managed specifically for their financial goals.'],
          ['', 'High-Net-Worth Individuals', 'Many affluent investors prefer PMS because it offers a more personalised way to manage their investments.'],
          ['', 'Long-Term Investors', 'PMS is often considered by investors who want to stay invested for many years while building long-term wealth.'],
          ['', 'Experienced Investors', 'People who understand how markets work may choose PMS for a more focused investment approach.'],
        ] },
      ] },
    ],
    closing: { title: 'Take the Next Step Towards Personalised Investing', text: 'If you’re considering PMS, we’re here to help you understand the process and choose a solution that fits your financial goals.', cta: 'Speak to Us' },
    note: 'Portfolio Management Services are provided by portfolio managers registered with SEBI. The minimum investment is ₹50 lakh. Returns are not assured, and the value of the portfolio can fall.',
  },
  {
    slug: 'specialised-investment-funds-services-in-burhanpur', name: 'Specialised Investment Funds', icon: 'specialised-funds', image: 'specialised-funds', layout: 'simple',
    short: 'For investors with a minimum investment of ₹10 lakhs, SIFs offer a middle ground between mutual funds and PMS solutions.',
    meta: 'Specialised Investment Funds (SIF) in Burhanpur and Khandwa: minimum ₹10 lakh, strategies between mutual funds and PMS. Learn how they work.',
    intro: ['SIFs are designed to follow a pre-defined investment approach, often using a mix of equities, debt, or other instruments. These funds aim to provide investors with targeted exposure to particular market opportunities while maintaining a specialised mechanism for capital allocation.'],
    types: [
      ['target', 'Targeted Exposure', 'Access specific market segments with a specialised approach.'],
      ['scale', 'Balanced Risk & Return', 'Specialised allocation helps manage potential volatility.'],
      ['pie-chart', 'Portfolio Diversification', 'Spreads investments across equity, debt, or hybrid instruments.'],
      ['trending-up', 'Market Participation', 'Engage in specialised investments designed for defined strategies.'],
    ],
    features: [
      ['route', 'Predefined Strategy', 'Investments follow a clear, specialised approach.'],
      ['layers', 'Diversification', 'Access to multiple asset classes reduces concentration risk.'],
      ['briefcase', 'Professional Fund Management', 'Managed by experienced fund managers.'],
      ['shield-check', 'Regulatory Compliance', 'Registered and monitored under regulatory frameworks ensuring transparency.'],
      ['shuffle', 'Flexibility', 'Different structures allow participants to choose according to risk and return preference.'],
    ],
    closing: CLOSING,
    note: 'SIFs carry higher risk than most mutual funds, and the capital can fall in value. The minimum investment is ₹10 lakh across the SIF strategies of one fund house.',
  },
  {
    slug: 'alternative-investment-funds-services-in-burhanpur', name: 'Alternative Investment Funds', icon: 'alternative-funds', image: 'alternative-funds', ratio: 1.6, layout: 'simple',
    short: 'With a minimum investment of ₹1 Crore, alternative investment funds help investors explore investment opportunities beyond traditional markets.',
    meta: 'Alternative Investment Funds (AIF) in Burhanpur and Khandwa: minimum ₹1 crore, categories I, II and III, risks and features explained.',
    intro: ['AIFs are privately pooled investment vehicles that collect funds from investors and deploy them into specified assets as per the fund’s strategy. These funds can focus on equity, debt, real estate, or other alternative assets, offering a structured approach to diversification.'],
    types: [
      ['building', 'Access to Alternative Assets', 'Opportunity to invest in non-traditional sectors and projects.'],
      ['pie-chart', 'Portfolio Diversification', 'Reduces concentration risk by spreading investments across multiple assets.'],
      ['sprout', 'Potential Returns', 'Structured funds can generate growth over medium to long-term horizons.'],
      ['compass', 'Market Participation', 'Enables exploration of structured investment strategies with defined risk frameworks.'],
    ],
    features: [
      ['list-checks', 'Structured Investment', 'Capital is pooled and invested as per clearly defined strategies.'],
      ['layers', 'Diversification', 'Access to multiple sectors and alternative assets.'],
      ['briefcase', 'Professional Management', 'Funds are managed by experienced fund managers.'],
      ['shield-check', 'Regulatory Oversight', 'Registered with regulatory authorities ensuring compliance and transparency.'],
      ['shuffle', 'Flexibility', 'Different categories allow investors to explore equity, debt, or hybrid structures.'],
    ],
    closing: CLOSING,
    note: 'AIFs are for experienced investors. The minimum investment is ₹1 crore, the money is usually locked in for several years, and the capital can fall in value.',
  },
  {
    slug: 'insurance-services-in-indore', name: 'Insurance', icon: 'insurance', image: 'insurance', layout: 'story',
    short: 'Life is unpredictable, but the right insurance coverage can help you stay financially prepared. We offer life, health, and general insurance to help protect you and your family.',
    meta: 'Life, health, property and vehicle insurance help in Indore, Khandwa and Burhanpur. Compare cover, get help with claims and renewals.',
    title: 'Protect What Matters Most with Insurance Services in Indore',
    intro: ['Life is unpredictable, but the right insurance can help you stay financially prepared. We help you explore suitable coverage for your family, health, and valuable assets with confidence.'],
    cta: { label: 'Get Insured Today', to: '/contact-us?service=Insurance' },
    why: {
      title: 'Building Financial Protection Through Insurance', text: 'Insurance helps reduce the financial burden caused by unexpected events. Instead of disrupting your savings during emergencies, insurance coverage acts as financial support.',
      boxTitle: 'Why Many Individuals Choose Insurance Coverage',
      points: ['Support for hospitalisation and treatment expenses', 'Protection for vehicles, homes, and business assets', 'Long-term financial security for your loved ones', 'Tax benefits under applicable regulations', 'Flexible premium and policy options'],
    },
    parts: [
      { look: 'icons', blocks: [
        { eyebrow: 'Coverage Types', title: 'Insurance Options for Different Needs', text: 'Explore different insurance options designed to help protect your health, loved ones, property, and valuable assets.', cards: [
          ['heart', 'Life Insurance', 'Helps provide financial security for your loved ones in case of unexpected events.'],
          ['stethoscope', 'Health Insurance', 'Helps cover hospital bills and treatment costs, so an illness does not use up your savings.'],
          ['home', 'Property Insurance', 'Protects your home, office, or other valuable property against unforeseen risks & damages.'],
          ['car', 'Vehicle Insurance', 'Helps protect your car or bike against accidents, theft and third-party liabilities.'],
        ] },
      ] },
      { look: 'plain', blocks: [
        { title: 'Insurance Plans for Every Responsibility', text: 'Different individuals require different types of insurance coverage depending on their age, lifestyle, and financial priorities.', cards: [
          ['', 'Families', 'Trusted life insurance policies in Indore can help families stay financially prepared for future uncertainties and major life responsibilities.'],
          ['', 'Salaried Professionals', 'Working professionals often look for balanced coverage options that help protect income, savings, and medical security.'],
          ['', 'Senior Citizens', 'Older individuals may require insurance focused on medical support, long-term protection, and simplified policy assistance.'],
          ['', 'Business Owners', 'Business owners often prefer protection for assets, liabilities, employees, and long-term family security.'],
        ] },
      ] },
      { look: 'raised', blocks: [
        { eyebrow: 'Key Benefits', title: 'Why Individuals Choose Our Insurance Services', text: 'Choosing the right insurance partner matters when you want a process that feels simple, clear, and easy to manage.', cards: [
          ['headphones', 'Personalised Help', 'We assist you in understanding different insurance options based on your needs and lifestyle.'],
          ['map-pin', 'Local Support', 'We work with individuals across Khandwa, Burhanpur, Indore, and nearby cities with reliable help regarding insurance.'],
          ['refresh', 'Easy Renewals', 'From policy renewals to everyday insurance-related formalities, we help make the process smoother and less confusing.'],
          ['layers', 'Multiple Insurance Options', 'Explore life, health, and general insurance plans in one place based on different protection needs.'],
        ] },
      ] },
    ],
    closing: { title: 'Secure Your Future with the Right Coverage', text: 'Insurance is all about staying financially prepared for life’s unexpected situations, and we are here to help you get started with suitable insurance support.', cta: 'Get in Touch' },
    note: 'Insurance is the subject matter of solicitation. Read the policy wording and sales brochure carefully before buying.',
  },
  {
    slug: 'bonds', name: 'Bonds', icon: 'bonds', image: 'bonds', layout: 'simple',
    short: 'Invest in government or corporate bonds to earn regular interest while receiving your invested amount back at maturity.',
    meta: 'Invest in government, corporate and municipal bonds with help from Alpha Moneyplant, Khandwa. Learn about income, safety and risks.',
    intro: ['Bonds are a vital component of any well-rounded investment strategy. They offer a regular source of income and are a solid addition to your financial portfolio. Bonds represent loans that you provide to corporations or governments. In return, you receive periodic interest payments and the repayment of the bond’s face value at maturity. They are a conservative choice for those seeking steady returns.'],
    types: [
      ['building', 'Corporate Bonds', 'Issued by corporations, these offer higher interest rates but come with higher risk.'],
      ['landmark', 'Government Bonds', 'Offered by the government, these bonds are considered one of the safest investments.'],
      ['home', 'Municipal Bonds', 'Issued by local governments, these bonds may offer tax benefits.'],
    ],
    features: [
      ['wallet', 'Steady Income', 'Bonds provide regular interest payments, supporting your financial stability.'],
      ['pie-chart', 'Diversification', 'Bonds diversify your investment portfolio, spreading risk.'],
      ['shield-check', 'Safety', 'Government bonds are considered one of the safest investments.'],
      ['receipt', 'Tax Advantages', 'Some bonds offer tax benefits.'],
      ['calendar', 'Maturity Options', 'Choose the bond with the maturity that aligns with your financial goals.'],
      ['refresh', 'Liquidity', 'Some bonds can be sold on the secondary market if needed.'],
    ],
    closing: CLOSING,
    note: 'The issuer of a bond can fail to pay, and the price of a bond falls when interest rates rise. Check the credit rating before you invest.',
  },
  {
    slug: 'corporate-fixed-deposits', name: 'Corporate Fixed Deposits', icon: 'corporate-fd', image: 'corporate-fd', layout: 'simple',
    short: 'A Corporate Fixed Deposit (FD) is a fixed-income investment offered by companies, NBFCs, and housing finance firms that pays a fixed interest over a chosen tenure. It offers predictable returns but is unsecured, making the issuer’s creditworthiness an important consideration.',
    meta: 'Corporate fixed deposits in Khandwa: how company FDs work, payout options, credit ratings and risks compared with bank FDs.',
    intro: ['A Corporate Fixed Deposit functions much like a bank FD but is issued by companies, non-banking financial institutions (NBFCs), and housing finance firms. Investors deposit a specific amount for a fixed tenure, and the company pays interest at regular intervals or at maturity. These deposits are unsecured, meaning they are not backed by collateral, and are governed by the rules set by the Ministry of Corporate Affairs and the Reserve Bank of India for registered issuers. Corporate FDs are often chosen by individuals seeking predictable returns while diversifying their fixed-income portfolio.'],
    types: [
      ['layers', 'Cumulative Fixed Deposit', 'In this type, interest is compounded annually or quarterly and paid at the time of maturity along with the principal amount. It suits investors who prefer a lump-sum payout at the end of the term.'],
      ['wallet', 'Non-Cumulative Fixed Deposit', 'Interest is paid out at regular intervals — monthly, quarterly, half-yearly, or annually — depending on the investor’s preference. It suits those looking for regular income.'],
      ['clock', 'Short-Term Corporate FD', 'Offered for a shorter duration, generally ranging from 6 months to 2 years. You get your money back sooner.'],
      ['hourglass', 'Long-Term Corporate FD', 'These deposits come with longer tenures, typically ranging from 3 to 5 years or more, and may offer slightly higher interest rates compared to short-term options.'],
    ],
    features: [
      ['percent', 'Fixed Interest Returns', 'Investors receive a predetermined rate of interest throughout the investment tenure, for a predictable income.'],
      ['calendar', 'Flexible Tenure Options', 'Depositors can choose tenures based on their financial goals, typically between 6 months and 5 years.'],
      ['wallet', 'Varied Interest Payout Options', 'Choose between cumulative (payout at maturity) or non-cumulative (periodic payout) options to suit individual preferences.'],
      ['trending-up', 'Higher Interest Rates', 'Corporate FDs often offer slightly higher interest rates compared to traditional bank deposits, depending on the issuing company’s credit rating.'],
      ['badge-check', 'Credit Ratings', 'Agencies such as CRISIL, ICRA, or CARE rate these deposits, helping investors assess the credibility and repayment capacity of the company.'],
      ['unlock', 'Premature Withdrawal Facility', 'Some issuers allow premature withdrawal after a certain period, subject to specific terms and penalties.'],
    ],
    closing: CLOSING,
    note: 'Unlike bank deposits, corporate fixed deposits are not covered by deposit insurance (DICGC). Look at the credit rating before you invest.',
  },
  {
    slug: 'child-education-planning', name: 'Child Education Planning', icon: 'child-education', image: 'child-education', layout: 'simple',
    short: 'Child education planning involves strategizing and planning for your child’s academic future.',
    meta: 'Plan for your child’s school and college costs. Estimate the future cost, see the monthly SIP needed and start early with Alpha Moneyplant.',
    intro: ['Child education planning involves strategizing and planning for your child’s academic future. It’s about ensuring financial preparedness to support their educational journey, enabling access to quality learning resources.'],
    types: [
      ['wallet', 'Financial Preparedness', 'Ensuring adequate funds for education.'],
      ['graduation', 'Educational Empowerment', 'Enabling access to quality learning.'],
      ['heart', 'Parental Peace', 'Alleviating concerns about educational expenses.'],
    ],
    features: [
      ['target', 'Tailored Savings', 'Customized plans to accumulate educational funds.'],
      ['shuffle', 'Flexible Investments', 'Strategic investment avenues for their education.'],
      ['refresh', 'Adaptive Strategies', 'Adjusting plans as educational needs evolve.'],
    ],
    cta: { label: 'Plan Your Child’s Education', to: '/#goals' },
    closing: CLOSING,
  },
  {
    slug: 'national-pension-scheme-nps', name: 'National Pension Scheme (NPS)', icon: 'nps', image: 'nps', ratio: 1.5, layout: 'simple',
    short: 'The National Pension Scheme (NPS) stands as a cornerstone for a stable retirement, offering a structured approach to safeguard your financial future.',
    meta: 'National Pension Scheme (NPS) help in Khandwa: Tier-I and Tier-II accounts, investment choices and tax benefits explained simply.',
    intro: ['The National Pension Scheme (NPS) stands as a cornerstone for a stable retirement, offering a structured approach to safeguard your financial future.'],
    types: [
      ['lock', 'Tier-I Account', 'Compulsory for investment, restricts withdrawals until retirement.'],
      ['unlock', 'Tier-II Account', 'Optional and flexible, permitting withdrawals as needed.'],
    ],
    features: [
      ['receipt', 'Tax Benefit', 'Eligible for tax deductions under specific sections.'],
      ['pie-chart', 'Diverse Investment Options', 'Various choices based on risk preferences.'],
      ['shuffle', 'Flexibility', 'Ability to switch fund managers or investment preferences.'],
    ],
    closing: CLOSING,
    note: 'NPS is regulated by PFRDA. Returns depend on the market and are not guaranteed.',
  },
];
export const serviceBySlug = Object.fromEntries(SERVICES.map((s) => [s.slug, s]));
