import type { ComparisonEstimator, EstimateExpression, EstimateField } from '@/lib/financial-comparison';

type E = EstimateExpression;
type Result = ComparisonEstimator['outputs'][number];
const fn = (op: Exclude<E, string | number>['op'], args: E[]): E => ({ op, args });
const sum = (...args: E[]) => fn('sum', args);
const sub = (a: E, b: E) => fn('subtract', [a, b]);
const mul = (...args: E[]) => fn('multiply', args);
const div = (a: E, b: E) => fn('divide', [a, b]);
const min = (...args: E[]) => fn('min', args);
const max = (...args: E[]) => fn('max', args);
const round = (a: E) => fn('round-cents', [a]);
const cash = (id: string, label: string, initial?: number): EstimateField => ({ id, label, unit: 'usd', initial });
const count = (id: string, label: string, initial: number, max = 100_000): EstimateField => ({ id, label, unit: 'count', initial, max });
const pct = (id: string, label: string, initial: number): EstimateField => ({ id, label, unit: 'percent', initial, max: 100 });
const years = (initial: number): EstimateField => ({ ...count('years', 'Comparison years', initial, 30), min: 1 });
const prices = (field: EstimateField, presets: [string, number][]): EstimateField =>
  ({ ...field, presets: presets.map(([label, value]) => ({ label, value })) });
const out = (label: string, expression: E, unit?: Result['unit']): Result => ({ label, expression, unit });
const model = (title: string, note: string, fields: EstimateField[], outputs: Result[]): ComparisonEstimator => ({ title, note, fields, outputs });
const costs = (a: string, b: string, aa: E, bb: E) => [out(a, aa), out(b, bb), out(`${b} minus ${a}`, sub(bb, aa))];

const subscriptionPrices: Record<string, [string, number][]> = {
  'Monarch Money': [['Core annual', 99.99], ['Core monthly × 12', 179.88], ['Plus annual', 199.99]],
  'Rocket Money': [['Free', 0], ['Premium at $7 monthly × 12', 84], ['Premium at $10 monthly × 12', 120], ['Premium at $14 monthly × 12', 168], ['Premium+ monthly × 12', 180]],
  'Stock Rover': [['Premium annual', 348], ['Premium monthly × 12', 408], ['Premium Plus annual', 588], ['Premium Plus monthly × 12', 840], ['Ultimate annual', 948]],
  'Finviz': [['Free', 0], ['Elite annual', 299.50], ['Elite monthly × 12', 474]],
};

function subscriptions(a: string, b: string, annualA: number, annualB: number, period: number, portfolio?: number) {
  const both = sum('a','b','extras');
  return model('Compare subscription costs', 'Use annual prices or enter 12 times a monthly price. Enter a first-year discount only if the offer applies to you. Renewal uses the standard annual price. Extra charges apply to both scenarios. Estimates exclude tax.',
    [prices(cash('a',`${a} annual renewal price`,annualA), subscriptionPrices[a] ?? [[`${a} standard`, annualA]]),
      prices(cash('b',`${b} annual renewal price`,annualB), subscriptionPrices[b] ?? [[`${b} standard`, annualB]]),
      cash('discountA',`${a} first-year discount`,0), cash('discountB',`${b} first-year discount`,0),cash('extras','Annual extras for either scenario',0),years(period),
      ...(portfolio === undefined ? [] : [cash('portfolio','Illustrative portfolio balance',portfolio)])],
    [...costs(a,b,sub(mul(sum('a','extras'),'years'),min('discountA','a')),sub(mul(sum('b','extras'),'years'),min('discountB','b'))),
      ...(portfolio === undefined ? [] : [
        out(`${a} annual fee as % of balance`,mul(div('a','portfolio'),100),'percent'),
        out(`${b} annual fee as % of balance`,mul(div('b','portfolio'),100),'percent'),
        out('Both subscriptions annually',both),
        out('Both subscriptions over the selected period',mul(both,'years')),
        out('Both annual fees as % of balance',mul(div(both,'portfolio'),100),'percent'),
      ])]);
}

function ownership(a: string,b: string, annualA: number | undefined,annualB: number | undefined,period: number,setupA=0,setupB=0) {
  return model('Compare software ownership costs','Use the recurring total for the plans and companies you intend to buy. Enter a provider quote where required. Add hosting or payroll only if it is outside the quoted recurring price. Setup is charged once. Review plan limits in the article.',
    [cash('a',`${a} annual recurring cost`,annualA),cash('b',`${b} annual recurring cost`,annualB),cash('setupA',`${a} one-time setup`,setupA),cash('setupB',`${b} one-time setup`,setupB),cash('extraA',`${a} annual add-ons`,0),cash('extraB',`${b} annual add-ons`,0),years(period)],
    costs(a,b,sum('setupA',mul(sum('a','extraA'),'years')),sum('setupB',mul(sum('b','extraB'),'years'))));
}

const payrollPeople = (base:E,per:E) => sum(base,mul('people',per));
const lifetime = (monthly:E, setup:E) => sum(setup,mul(monthly,12,'years'));
const perYear = (monthly:E) => mul(monthly,12);
const card = (rate:E,fixed:E) => round(sum(mul('amount',div(rate,100)),fixed));
const ach = (rate:E,feeMinimum:E=0) => max(feeMinimum,round(mul('amount',div(rate,100))));

const payGusto=payrollPeople('gBase','gPerson');
const payQB=sum(payrollPeople('qBase','qPerson'),mul(max(0,sub('states',1)),'stateFee'));
const tradeA=sum('a',perYear('dataA'),mul('contracts','feeA'),'extraA');
const tradeB=sum('b',perYear('dataB'),mul('contracts','feeB'),'extraB');
const monthlyOld=sum(mul('companies','current'),'eliminated');
const labor=mul('hours','hourly');
const benefit=sub(sum(monthlyOld,labor),'quote');
const investment=lifetime('quote','setup');
const net=sub(mul(benefit,12,'years'),'setup');
const odoo=sum(mul('users',12,sum('intro',mul('regular',max(0,sub('years',1))))),'setupA',mul('extrasA',12,'years'));
const qbo=sum(mul('companies','qbo',12,'years'),'setupB',mul('extrasB',12,'years'));

export const batchEstimators: Record<number, Record<string, ComparisonEstimator>> = {
  4: {
    standard: subscriptions('Monarch Money','Rocket Money',99.99,120,3),
    negotiation: model('Would bill negotiation offset Premium+?', 'Compare the incremental membership fee with bill reductions you choose to enter. The model uses no legacy percentage-based negotiation charge. Estimate savings only for the months you expect them to last.',
      [cash('current','Current monthly membership',10),cash('premium','Proposed monthly membership',15),count('membershipMonths','Membership months',12,120),cash('reduction','Estimated monthly bill reduction',15),count('savingMonths','Months of bill reductions',12,120),cash('extra','Other verified savings',0)],
      [out('Additional membership cost',mul(sub('premium','current'),'membershipMonths')),out('Gross modeled savings',sum(mul('reduction','savingMonths'),'extra')),out('Net modeled benefit',sub(sum(mul('reduction','savingMonths'),'extra'),mul(sub('premium','current'),'membershipMonths'))),out('Monthly reduction to break even',div(max(0,sub(mul(sub('premium','current'),'membershipMonths'),'extra')),'savingMonths'))]),
  },
  5: {
    standard: subscriptions('Stock Rover','Finviz',588,299.50,3,50_000),
    prepaid: model('Compare prepaid cash payments and annualized fees','A two-year subscription charges the full prepaid price at the start of each two-year term, including a term that extends beyond your selected horizon.',
      [cash('price','Two-year prepaid price',1008),years(3)],
      [out('Annualized fee',div('price',2)),out('Cash paid over selected period',mul('price',fn('ceil',[div('years',2)])))]),
  },
  6: { standard: subscriptions('Monarch Money','Copilot Money',99.99,119,3) },
  7: {
    standard: ownership('QuickBooks Online','QuickBooks Desktop Enterprise',4680,undefined,3,500,1500),
    limits: {
      ...model('Check accounting plan user capacity','Use the billable user limit for your specific plan or quote. The defaults illustrate Online Plus and Enterprise Gold. Confirm any nonbillable roles separately.',
        [count('needed','Billable users required',6),count('online','Included Online users',5),count('enterprise','Included Desktop Enterprise users',30)], []),
      outputs: [out('Online additional seats required',max(0,sub('needed','online')),'count'),out('Enterprise additional seats required',max(0,sub('needed','enterprise')),'count')],
      checks: [{ required:'needed',limit:'online',message:'The Online plan capacity entered is insufficient.' }, { required:'needed',limit:'enterprise',message:'The Enterprise capacity entered is insufficient.' }],
    },
  },
  8: { standard: { ...model('Compare employee-based payroll costs','Defaults model Gusto Plus and QuickBooks Workforce Premium. Enter the base and per-person charges for the plans you selected. Gusto Simple is unsuitable for multistate payroll in the supplied terms. Keep accounting, unquoted contractor charges and other extras separate.',
    [count('people','Billable employees',20), count('states','Filing states required',1,50),cash('gBase','Gusto monthly base',80),cash('gPerson','Gusto monthly fee per employee',12),cash('qBase','QuickBooks monthly base',88),cash('qPerson','QuickBooks monthly fee per employee',13),cash('stateFee','QuickBooks fee per additional state',12),cash('extraA','Gusto additional annual expenses',0),cash('extraB','QuickBooks additional annual expenses',0),years(1)],
    [out('Gusto monthly payroll',payGusto),out('QuickBooks monthly payroll',payQB),...costs('Gusto modeled total','QuickBooks modeled total',mul(sum(perYear(payGusto),'extraA'),'years'),mul(sum(perYear(payQB),'extraB'),'years'))]), checks: [{ required:'states',limit:1,when:{field:'gBase',equals:49},message:'Gusto Simple is intended for single-state payroll. The entered state count needs a different plan.' }] } },
  9: { standard: model('Compare HoneyBook, QuickBooks, and both together','Defaults use US ACH. For a card scenario, enter the applicable online percentage and fixed fee. Combined mode charges HoneyBook processing once. Syncing the payment does not create another modeled fee.',
    [cash('amount','Individual payment',2500),count('transactions','Annual payments',24),cash('a','HoneyBook annual subscription',588),cash('b','QuickBooks annual subscription',456),pct('rateA','HoneyBook processing rate',1.5),cash('fixedA','HoneyBook fixed fee',0),pct('rateB','QuickBooks processing rate',1),cash('fixedB','QuickBooks fixed fee',0),cash('extras','Extra annual cost for both together',0)],
    [out('HoneyBook fee per payment',card('rateA','fixedA')),out('QuickBooks fee per payment',card('rateB','fixedB')),
      out('HoneyBook only',sum('a',mul(card('rateA','fixedA'),'transactions'))),out('QuickBooks only',sum('b',mul(card('rateB','fixedB'),'transactions'))),
      out('Combined annual cost',sum('a','b','extras',mul(card('rateA','fixedA'),'transactions'))),
      out('Combined minus QuickBooks only',sum('a','extras',mul(sub(card('rateA','fixedA'),card('rateB','fixedB')),'transactions')))]) },
  10: { standard: model('Compare Wave and FreshBooks annual costs','This illustration uses standard card rates and equal monthly volumes. Wave Pro’s qualifying fixed-fee discount applies to at most the first ten eligible card transactions each month. Enter ACH minimum fees separately.',
    [cash('amount','Payment amount',1000),count('count','Qualifying card payments per month',20),count('achCount','ACH payments per month',0),cash('achAmount','ACH payment amount',0),cash('wave','Wave Pro annual subscription',190),cash('fresh','FreshBooks Plus annual subscription',464.40),count('seats','Paid FreshBooks team members',0),cash('seatFee','Monthly cost per FreshBooks team member',11),pct('waveRate','Wave card percentage',2.9),pct('freshRate','FreshBooks card percentage',2.9),cash('freshFixed','FreshBooks fixed card fee',.30),cash('waveFixed','Wave ordinary card fixed fee',.60)],
    [out('Wave Starter annual cost',perYear(sum(mul('count',card('waveRate','waveFixed')),mul('achCount',max(1,round(mul('achAmount',.01))))))),
      out('Wave Pro annual cost',sum('wave',perYear(sum(mul(min(10,'count'),card('waveRate',0)),mul(max(0,sub('count',10)),card('waveRate','waveFixed')),mul('achCount',max(1,round(mul('achAmount',.01)))))))),
      out('FreshBooks annual cost',sum('fresh',perYear(sum(mul('seats','seatFee'),mul('count',card('freshRate','freshFixed')),mul('achCount',round(mul('achAmount',.01))))))),
      out('Modeled annual Wave fixed-fee discount',perYear(mul(min(10,'count'),'waveFixed')))]) },
  11: {
    standard: ownership('Wave Pro','Xero Growing',190,708,3),
    limits: {
      ...model('Check Xero Early invoice and bill limits','Use ordinary invoices and bills for the month. Check exclusions and current plan terms with Xero.',
        [count('invoices','Ordinary invoices per month',20),count('bills','Bills per month',5)], []),
      outputs: [out('Invoices above supplied limit',max(0,sub('invoices',20)),'count'),out('Bills above supplied limit',max(0,sub('bills',5)),'count')],
      checks: [{ required:'invoices',limit:20,message:'This exceeds the supplied Xero Early invoice limit.' }, { required:'bills',limit:5,message:'This exceeds the supplied Xero Early bill limit.' }],
    },
  },
  12: {
    standard: subscriptions('Quicken Simplifi','Monarch Money',83.88,99.99,3),
    spending: model('Estimate money remaining in your spending plan','Use after-tax income for the same period as your expenses and place each expense in one category only.',
      [cash('income','Monthly take-home income',5000),cash('bills','Bills and subscriptions',2500),cash('planned','Planned spending',1250),cash('goals','Savings goals',500),cash('other','Other spending',250)],
      [out('Remaining budget or shortfall',sub('income',sum('bills','planned','goals','other')))],
    ),
  },
  13: { standard: model('Estimate tax preparation expenses','This compares preparation fees. Enter your expected federal and per-state prices at checkout. Enter zero for a free filing only after confirming eligibility. Leave an unknown personalized price blank. Enter optional review fees only when charged separately.',
    [count('states','Number of state returns',1,56),cash('a','H&R Block federal preparation',105),cash('aState','H&R Block charge per state',49),cash('aReview','H&R Block separate review charge',0),cash('b','TurboTax federal preparation quote'),cash('bState','TurboTax charge per state quote'),cash('bReview','TurboTax separate review charge',0)],
    costs('H&R Block','TurboTax',sum('a',mul('states','aState'),'aReview'),sum('b',mul('states','bState'),'bReview'))) },
  14: { standard: model('Compare trading platform costs','Use your own annual prices and trading activity. Confirm your TradingView integration supports the instruments you plan to trade. Include exchange data and broker charges separately. This does not estimate market gains or losses.',
    [prices(cash('a','TradingView annual subscription',359.40),[['Free',0],['Essential annual',155.40],['Plus annual',359.40],['Premium annual',719.40],['Ultimate annual',2399.40]]),cash('b','thinkorswim annual platform fee',0),cash('dataA','TradingView monthly market data',0),cash('dataB','thinkorswim monthly market data',0),count('contracts','Annual executed contracts',200),cash('feeA','TradingView broker contract fee',.65),cash('feeB','thinkorswim broker contract fee',.65),cash('extraA','TradingView other annual fees',0),cash('extraB','thinkorswim other annual fees',0),years(1)],
    [...costs('TradingView annual cost','thinkorswim annual cost',tradeA,tradeB),out('TradingView total over comparison period',mul(tradeA,'years')),out('thinkorswim total over comparison period',mul(tradeB,'years'))]) },
  15: { standard: model('Compare Zoho Books and Xero ownership costs','The starting scenario uses Zoho Professional and Xero Established. Confirm included seats, invoice or bill limits, eligibility, and add-on prices for the plans you choose. Enter zero for a free add-on only when confirmed.',
    [cash('a','Zoho annual subscription',480),cash('b','Xero annual subscription',1164),count('users','Zoho users needed',8),count('seats','Users included in the Zoho plan',5),cash('seat','Zoho annual add-on price per extra user',30),cash('extraA','Zoho annual extras',0),cash('extraB','Xero annual extras',0),cash('setupA','Zoho setup cost',0),cash('setupB','Xero setup cost',0),years(3)],
    costs('Zoho Books','Xero',sum('setupA',mul(sum('a','extraA',mul(max(0,sub('users','seats')),'seat')),'years')),sum('setupB',mul(sum('b','extraB'),'years')))) },
  16: {
    standard: model('Compare US payroll costs','The starting Gusto scenario is Plus. Enter current quotes for Rippling and Deel that match the employee count. Reconfirm quotes after changing headcount. US payroll, EOR, and contractor-management fees describe different services.',
      [count('people','Billable US employees',20),cash('gBase','Gusto monthly base',80),cash('gPerson','Gusto monthly rate per employee',12),cash('rQuote','Rippling total monthly quote'),cash('dQuote','Deel total monthly quote'),cash('setupR','Rippling setup cost',0),cash('setupD','Deel setup cost',0),years(1)],
      [out('Gusto monthly payroll',payGusto),out('Gusto total for the period',lifetime(payGusto,0)),out('Rippling total for the period',lifetime('rQuote','setupR')),out('Deel total for the period',lifetime('dQuote','setupD'))]),
    international: model('Estimate international workforce service fees','These are illustrative starting service fees. Choose the cost applicable to the employment arrangement. Employer contributions, benefits, deposits, taxes and FX charges require separate quotes.',
      [count('workers','Billable workers',5),prices(cash('fee','Monthly service fee per worker',599),[['EOR starting fee',599],['Contractor management starting fee',49],['Contractor of Record starting fee',325],['US PEO starting fee',125]]),cash('salary','Monthly pay per worker, if included',0),cash('extras','Other annual costs',0)],
      [out('Monthly service fees',mul('workers','fee')),out('Annual service fees',perYear(mul('workers','fee'))),out('Annual pay and service fees with extras',sum(perYear(mul('workers',sum('fee','salary'))),'extras'))]),
  },
  17: { standard: model('Compare multi-year software ownership','The Moneydance license figure is illustrative. Enter the current quoted license, upgrades and connectivity costs. Count only the years you expect to keep each subscription active.',
    [cash('license','Moneydance one-time license',65),cash('upgrade','Moneydance one-time upgrades',0),cash('connect','Moneydance annual connectivity or subscription',0),count('mYears','Active Moneydance subscription years',5,30),cash('quicken','Quicken monthly subscription',8.99),count('qYears','Active Quicken subscription years',3,30)],
    costs('Moneydance','Quicken',sum('license','upgrade',mul('connect','mYears')),mul('quicken',12,'qYears'))) },
  18: { standard: model('Compare potential subscription savings','Enter realistic reductions in monthly spending. The defaults use regular Copilot pricing. Only use a promotion you qualify for, and verify the Rocket Money tier. These are hypothetical savings.',
    [cash('a','Copilot annual membership',119),cash('b','Rocket Money monthly membership',15),cash('savingA','Potential monthly Copilot savings',50),cash('savingB','Potential monthly Rocket Money savings',50)],
    [out('Copilot gross annual savings',perYear('savingA')),out('Copilot net annual savings',sub(perYear('savingA'),'a')),
      out('Rocket Money gross annual savings',perYear('savingB')),out('Rocket Money net annual savings',sub(perYear('savingB'),perYear('b'))),
      out('Copilot monthly savings to break even',div('a',12)),out('Rocket Money monthly savings to break even','b')]) },
  19: { standard: model('Estimate the return on an enterprise upgrade','Enter the enterprise quote for your actual scope. The labor figure represents modeled time value. Savings depend on adoption and implementation. A loss or zero monthly benefit has no payback period.',
    [count('companies','QuickBooks companies today',3),cash('current','Monthly QuickBooks cost per company',340),cash('eliminated','Other monthly software expense avoided',200),cash('hours','Hours expected to be saved per month',30),cash('hourly','Fully loaded hourly labor cost',45),cash('quote','Enterprise monthly quote'),cash('setup','One-time implementation cost',5000),years(3)],
    [out('Current monthly expense',monthlyOld),out('Modeled monthly labor value',labor),out('Net monthly benefit',benefit),out('First-year net benefit',sub(mul(benefit,12),'setup')),out('Net benefit over selected period',net),out('Enterprise investment over selected period',investment),out('Modeled ROI',mul(div(net,investment),100),'percent'),out('Simple payback',div('setup',max(benefit,0)),'months')]) },
  20: { standard: model('Estimate investment research subscription costs','The portfolio return is a hypothetical input, before subscription expenses. A fee-burden threshold illustrates cost relative to a balance. It does not recommend a portfolio size or predict investment performance.',
    [cash('portfolio','Starting portfolio',25_000),cash('a','Motley Fool standard annual cost',199),cash('b','Seeking Alpha standard annual cost',299),pct('return','Illustrative annual gross portfolio return',8),pct('target','Target annual fee burden',.5),years(5)],
    [out('Motley Fool annual fee burden',mul(div('a','portfolio'),100),'percent'),out('Seeking Alpha annual fee burden',mul(div('b','portfolio'),100),'percent'),out('Illustrative annual gain before fees',mul('portfolio',div('return',100))),
      out('Annual gain less Motley Fool cost',sub(mul('portfolio',div('return',100)),'a')),out('Annual gain less Seeking Alpha cost',sub(mul('portfolio',div('return',100)),'b')),
      out('Balance at target fee burden: Motley Fool',div(mul('a',100),'target')),out('Balance at target fee burden: Seeking Alpha',div(mul('b',100),'target')),
      out('Motley Fool subscription costs over period',mul('a','years')),out('Seeking Alpha subscription costs over period',mul('b','years'))]) },
  21: { standard: model('Compare Odoo and QuickBooks ownership costs','The Odoo introductory rate applies only to year one in this illustration. Enter your confirmed rate, seat or company count, and actual quote for implementation. Plan limits and taxes can change the result.',
    [count('users','Odoo billable users',5),cash('intro','Odoo first-year monthly price per user',24.90),cash('regular','Odoo renewal monthly price per user',31.10),cash('setupA','Odoo implementation',1500),cash('extrasA','Odoo monthly add-ons',0),count('companies','QuickBooks companies',1),prices(cash('qbo','QuickBooks monthly price per company',140),[['Simple Start',38],['Essentials',85],['Plus',140],['Advanced',340]]),cash('setupB','QuickBooks implementation',300),cash('extrasB','QuickBooks monthly add-ons',100),years(3)],
    [...costs('Odoo','QuickBooks Online',odoo,qbo),out('Odoo effective monthly cost',div(odoo,mul('years',12))),out('QuickBooks effective monthly cost',div(qbo,mul('years',12)))]) },
};
