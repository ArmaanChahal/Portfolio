export const profile = {
  name: 'Armaan Chahal',
  location: 'Vancouver, BC',
  email: 'armaanchahal1501@gmail.com',
  github: 'https://github.com/ArmaanChahal',
  linkedin: 'https://www.linkedin.com/in/armaanchahal/',
  url: 'https://armaanchahal.github.io/Portfolio/',
  headline:
    'I study computing science at SFU. I build distributed systems, train neural networks and test equity signals.',
}
export const resumes = [
  { label: 'Software Engineering / ML', file: 'Armaan-Chahal-Engineering.pdf' },
  { label: 'Quantitative Development / Research', file: 'Armaan-Chahal-Quant.pdf' },
]
export const education = {
  school: 'Simon Fraser University',
  degree: 'BSc Computing Science, Statistics minor',
  graduation: 'December 2027',
  location: 'Burnaby, BC',
  aiGpa: 3.75,
  courses: [
    'Mathematical Statistics',
    'Probability Theory',
    'Time Series Analysis',
    'Statistical Learning',
    'Linear Algebra',
    'Applied Multivariate Analysis',
    'Applied Discrete Data Analysis',
    'Machine Learning',
    'Data Structures & Algorithms',
    'Software Engineering',
    'Database Systems',
  ],
  awards: [
    'Dean’s Honour Roll',
    '1st of 200 students across three machine learning and AI courses',
    'RBC Hackathon winner',
  ],
  olympiad:
    'In 2019 I advanced to Round 3 of India’s selection process for the International Mathematical Olympiad. That placed me in approximately the top 0.3% of more than 200,000 participants in the first round.',
  certifications: [
    'AWS Certified Cloud Practitioner',
    'AWS Certified AI Practitioner',
    'Microsoft Azure Fundamentals (AZ-900)',
  ],
  pursuing: ['AWS Machine Learning Engineer – Associate', 'Azure Administrator Associate (AZ-104)'],
}
export const jobs = [
  {
    id: 'microsoft',
    company: 'Microsoft',
    role: 'Software Development Engineer Intern',
    area: 'Cloud + AI',
    place: 'Vancouver, BC',
    date: 'May 2027',
    incoming: true,
    details: [],
    skills: ['Cloud + AI'],
  },
  {
    id: 'borealis',
    company: 'RBC Borealis',
    role: 'Machine Learning Software Engineer Intern',
    area: 'Machine learning',
    place: 'Vancouver, BC',
    date: 'January 2027',
    incoming: true,
    details: [],
    skills: ['Machine learning'],
  },
  {
    id: 'bci',
    company: 'BCI',
    role: 'AI Automation & Cloud Engineer',
    area: 'British Columbia Investment Management Corporation',
    place: 'Victoria, BC',
    date: 'Jan – Dec 2026',
    incoming: false,
    details: [
      'I built and deployed an Azure application for more than 150 employees. It saved teams over 50 hours of work each week.',
      'I worked with financial engineers on factor models and Investment Strategy & Risk models. I also helped process data for financial and securities lending reports.',
      'I packaged the Derivatives Operations computing environment in Docker and automated builds with Bitbucket Pipelines so analysts could reproduce their results.',
      'I built a weekly auditor that compared code changes and used batched LLM classification to flag deprecated code across two cloud environments and about 38 production scripts.',
      'I automated a daily market intelligence briefing and worked on a Jira app for weekly project recaps.',
    ],
    skills: [
      'Azure',
      'Docker',
      'CI/CD',
      'PowerShell',
      'TypeScript',
      'React',
      'Factor models',
      'LLMs',
      'Jira',
    ],
  },
  {
    id: 'wlu',
    company: 'Wilfrid Laurier University',
    role: 'AI Research Assistant',
    area: 'Federated learning',
    place: 'Waterloo, ON',
    date: 'Sep – Dec 2025',
    incoming: false,
    details: [
      'I implemented FedAvg and ADMM-based optimization across distributed clients. I varied how data was split between clients and compared convergence, predictive performance and latency.',
      'I also studied what each client needed to communicate, the cost of those updates and the privacy implications of sharing them.',
    ],
    skills: ['FedAvg', 'ADMM', 'Federated learning', 'Distributed systems', 'Optimization'],
  },
  {
    id: 'cjsf',
    company: 'CJSF 90.1 FM',
    role: 'Back-End Web Developer',
    area: 'Campus radio',
    place: 'Burnaby, BC',
    date: 'Sep – Dec 2024',
    incoming: false,
    details: [
      'I built Node.js REST APIs for a React frontend and connected the Directus CMS to PostgreSQL. Query and API changes cut average response time by 30%.',
      'I implemented role-based access and streamlined publishing workflows, improving CMS operational efficiency by 40%.',
    ],
    skills: ['Node.js', 'PostgreSQL', 'React', 'Directus', 'REST APIs', 'SQL'],
  },
]
export const perspectives = [
  'All work',
  'Software engineering',
  'Quantitative research',
  'Machine learning',
] as const
export type Lens = (typeof perspectives)[number]
export type ProjectId = 'equity' | 'ticks' | 'store' | 'clinic' | 'execution' | 'compiler' | 'federated'
export interface Project {
  id: ProjectId
  title: string
  short: string
  lens: Lens
  tech: string[]
  stat: string
  overview: string
  problem: string
  architecture: string
  decision: string
  implementation: string
  outcome: string
  developing?: boolean
  links?: { text: string; url: string }[]
}
const [, engineering, quant, ml] = perspectives
export const projects: Project[] = [
  {
    id: 'equity',
    title: 'Quantitative Equity Research & Portfolio Optimization',
    short: 'Equity research',
    lens: quant,
    tech: [
      'Python',
      'Polars',
      'DuckDB',
      'CVXPY',
      'AWS S3',
      'Parquet',
      'Factor models',
      'Backtesting',
      'Optimization',
    ],
    stat: '1.2M+ observations',
    overview:
      'I tested 15 signals across 500 US equities and turned the rankings into portfolios with explicit trading costs.',
    problem:
      'A stock ranking can look promising until a sector bet explains the returns or the cost of rebalancing consumes them. I wanted to test the signal and the portfolio separately.',
    architecture:
      'Ten years of daily observations live in partitioned Parquet files on S3. DuckDB selects the slice for each experiment. Polars builds the cross-section and CVXPY solves for portfolio weights.',
    decision:
      'Sector-neutral ranking limits industry exposure, at the cost of removing information shared by a whole sector. Turnover penalties give the optimizer a reason to keep an existing position.',
    implementation:
      'I winsorized extreme observations, normalized signals and compared valuation, momentum, quality, profitability and volatility. Information coefficients measure how rankings relate to subsequent returns. Factor decay tracks how long that relationship lasts.',
    outcome:
      'The pipeline processed 1.2M+ observations. I tested mean-variance and minimum-variance portfolios over five years of walk-forward validation with costs from 5 to 25 basis points.',
  },
  {
    id: 'ticks',
    title: 'High-Performance Tick Data Engine',
    short: 'Tick data',
    lens: quant,
    tech: ['kdb+/q', 'Python', 'PyKX', 'DuckDB', 'pandas', 'SQL', 'Time series'],
    stat: '10M+ records',
    overview:
      'A columnar engine pairs every trade with the last quote available at the time, then aggregates the results across five intervals.',
    problem:
      'Trades and quotes arrive at different times. Pairing a trade with a later quote introduces information the market participant never had.',
    architecture:
      'A date-partitioned kdb+ store holds trades and quotes for 50 securities. PyKX connects Python analysis to q. Parallel implementations in DuckDB and pandas provide comparisons.',
    decision:
      'An as-of join selects the latest quote at or before a trade. Date partitions reduce the scan for a single session, while rolling queries have to account for window boundaries.',
    implementation:
      'I implemented rolling volume-weighted average price (VWAP), spread, order imbalance and open, high, low, close and volume (OHLCV) aggregation across five intervals.',
    outcome:
      'I compared 20 analytical queries over 10M+ records, measuring median and p95 latency, memory use and ingestion throughput. The example below uses synthetic ticks and reports no benchmark timings.',
  },
  {
    id: 'store',
    title: 'Distributed Key-Value Store',
    short: 'Key-value store',
    lens: engineering,
    developing: true,
    tech: [
      'Java',
      'gRPC',
      'Docker',
      'AWS',
      'Consistent hashing',
      'Replication',
      'Distributed systems',
      'Write-ahead logging',
    ],
    stat: '5 nodes · 3 replicas',
    overview:
      'I’m building a five-node store that can keep serving a key when one of its three replicas goes offline.',
    problem:
      'A replica can miss an update while it is unreachable. The coordinator needs a rule for acknowledging the write and a way to reconcile copies when the replica returns.',
    architecture:
      'The design uses consistent hashing to assign keys to nodes, gRPC for concurrent requests and a local write-ahead log for durability. A key belongs to three successive nodes on the ring.',
    decision:
      'Two read responses intersect any successful set of two write acknowledgements. That overlap helps detect stale values, but concurrent writers still require conflict handling.',
    implementation:
      'Work in progress includes replica requests, version-based conflict handling, failure detection, rebalancing, hinted handoff and read repair. The interactive model uses a single writer and in-memory versions.',
    outcome:
      'Test goals include 100K+ chaos-test operations, a one-million-key workload, 20 ms p99 latency and 10 s recovery. These are targets. The Java system is still in development.',
  },
  {
    id: 'clinic',
    title: 'AI Clinic',
    short: 'AI Clinic',
    lens: ml,
    tech: [
      'PyTorch',
      'FastAPI',
      'React Native',
      'Expo',
      'AWS EC2',
      'Supabase',
      'TypeScript',
      'CNNs',
      'REST APIs',
    ],
    stat: '2 deployed classifiers',
    overview:
      'An authenticated mobile app sends images to two classification services and displays predictions from brain MRI and chest X-ray models.',
    problem:
      'An image classifier needs the same preprocessing at inference as it saw during training. Putting that logic on each phone would make every model update a client release.',
    architecture:
      'An Expo and React Native app authenticates through Supabase. FastAPI endpoints on AWS EC2 handle image preprocessing and route requests to the appropriate convolutional network.',
    decision:
      'Server-side inference keeps the model and preprocessing together and reduces work on the phone. It also makes network access and careful handling of image data essential.',
    implementation:
      'I trained two CNN classifiers, exposed them through REST endpoints and built the TypeScript client that submits the image and renders the response.',
    outcome:
      'Reported project evaluation accuracy was 99.5% for brain MRI and 94.7% for chest X-ray classification. These dataset-specific scores do not establish clinical validity or suitability for diagnosis.',
    links: [
      { text: 'App source', url: profile.github + '/Hackathon-thomus' },
      { text: 'MRI project site', url: 'https://armaanchahal.github.io/MRI-scan/' },
    ],
  },
  {
    id: 'execution',
    title: 'Market Microstructure & Optimal Execution',
    short: 'Execution simulator',
    lens: quant,
    developing: true,
    tech: ['Python', 'NumPy', 'SciPy', 'Numba', 'Monte Carlo', 'Market impact', 'Time series'],
    stat: '4 execution policies',
    overview:
      'A simulator for studying the cost of trading quickly against the risk of holding an unfinished order.',
    problem:
      'An aggressive order can move the market. Trading more slowly leaves more shares exposed to price fluctuations. I’m modeling how that trade-off changes with liquidity.',
    architecture:
      'A Monte Carlo price process supplies stochastic volatility. An execution policy consumes liquidity in slices. The model separates spread, temporary impact, permanent impact and price risk.',
    decision:
      'TWAP divides an order evenly in time. VWAP follows expected volume. POV responds to realized volume. An Almgren–Chriss schedule weights impact against inventory risk.',
    implementation:
      'I’m building comparisons for orders from 1% to 10% of average daily volume over 30, 60 and 120 minutes. The small browser model below shares random paths across policies so the schedules are comparable.',
    outcome:
      'In development. The planned research runs cover 10,000 trajectories and 50 market scenarios. The browser experiment uses a separate, smaller synthetic sample.',
  },
  {
    id: 'compiler',
    title: 'PyTorch to TVM Compilation Pipeline',
    short: 'Model compilation',
    lens: engineering,
    tech: ['PyTorch', 'ONNX', 'TVM', 'LLVM', 'Python', 'Model deployment'],
    stat: '2 model families',
    overview:
      'I exported PyTorch models to ONNX, checked their outputs and compiled them for inference with TVM and LLVM.',
    problem:
      'Changing runtimes can change a model’s output. A faster implementation only helps if the predictions still agree.',
    architecture:
      'PyTorch provides the reference outputs. ONNX represents the exported graph. TVM lowers graph operations into code that LLVM compiles for the target CPU.',
    decision:
      'The intermediate graph makes the path to another runtime easier to inspect. Each operator conversion also creates a place where layout, precision or shape can change.',
    implementation:
      'I used fully connected subnets and ResNet-18, checked ONNX output parity against PyTorch, then benchmarked compiled inference latency and throughput.',
    outcome:
      'Completed in November 2025. I verified export parity and evaluated the compiled models. No speedup is claimed.',
  },
  {
    id: 'federated',
    title: 'Federated Learning Across Heterogeneous Clients',
    short: 'Federated learning',
    lens: ml,
    tech: ['FedAvg', 'ADMM', 'Federated learning', 'Distributed systems', 'Optimization'],
    stat: '2 optimization methods',
    overview:
      'At Wilfrid Laurier University I studied how uneven data and client speed affect distributed training.',
    problem:
      'A global average can hide big differences between clients. Skewed local datasets and slow updates change how quickly the global model converges.',
    architecture:
      'Clients train on local data. The coordinator combines updates. FedAvg averages local weights by sample count. The ADMM formulation uses a consensus variable and a dual update for each client.',
    decision:
      'More local work can reduce the number of communication rounds while allowing client models to drift. Keeping raw samples local still leaves privacy questions about the shared updates.',
    implementation:
      'I varied client data distributions and evaluated convergence, predictive performance, communication cost, privacy and latency across the two methods.',
    outcome:
      'Research completed in December 2025. The scalar optimization example below demonstrates the update rules on synthetic clients.',
  },
]
export const order: Record<Lens, ProjectId[]> = {
  'All work': projects.map((p) => p.id),
  'Software engineering': ['store', 'compiler', 'clinic', 'ticks'],
  'Quantitative research': ['equity', 'ticks', 'execution'],
  'Machine learning': ['clinic', 'federated', 'compiler'],
}
export const projectById = (id: ProjectId) => projects.find((p) => p.id === id)!
export const skills = [
  {
    group: 'Languages',
    items: ['Python', 'Java', 'TypeScript', 'SQL', 'kdb+/q', 'R', 'C/C++', 'PowerShell'],
  },
  {
    group: 'Distributed systems',
    items: ['gRPC', 'Consistent hashing', 'Replication', 'Write-ahead logging', 'REST APIs', 'Node.js'],
  },
  { group: 'Cloud & infrastructure', items: ['Azure', 'AWS', 'Docker', 'CI/CD', 'Linux', 'Kubernetes'] },
  {
    group: 'Machine learning',
    items: ['PyTorch', 'CNNs', 'LLMs', 'FedAvg', 'ADMM', 'ONNX', 'TVM', 'TensorFlow'],
  },
  {
    group: 'Quantitative finance',
    items: ['Factor models', 'Backtesting', 'Market impact', 'CVXPY', 'Monte Carlo'],
  },
  {
    group: 'Statistics & mathematics',
    items: ['Time series', 'Optimization', 'NumPy', 'SciPy', 'Statistical learning', 'Linear algebra'],
  },
  {
    group: 'Data engineering',
    items: ['Polars', 'DuckDB', 'PostgreSQL', 'Parquet', 'pandas', 'PyKX', 'Directus'],
  },
]
export const archive = [
  ['NeuroVision', 'MRI-scan'],
  ['DermaScan', 'Skin-Lesion-AI'],
  ['Weather dashboard', 'Weather-website'],
  ['Vacuum cleaner simulation', 'Vacuum-Cleaner'],
  ['Connect-N', 'Connect-N'],
  ['Tic-tac-toe bot', 'TicTacToe-bot'],
  ['Quiz portal', 'Quiz'],
  ['TOPSIS decision analysis', 'MCDM-using-topsis'],
  ['NP-hard time analysis', 'NP-hard-time-analysis'],
  ['Calculator', 'Calculator'],
  ['Temperature converter', 'temp-converter'],
].map(([title, path]) => ({ title, url: profile.github + '/' + path }))
