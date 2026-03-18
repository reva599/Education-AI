const path = require('path');
const mongoose = require('mongoose');
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');

require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const SRV_URI = process.env.MONGODB_URI || process.env.MONGO_URI;
const DIRECT_URI = process.env.MONGODB_DIRECT_URI || process.env.MONGO_DIRECT_URI;

const CONNECT_OPTIONS = { serverSelectionTimeoutMS: 10000 };
const cleanupTitles = ['Unauthorized Create by Student'];

function isSrvDnsError(err) {
  const message = err?.message || '';
  return message.includes('querySrv') || message.includes('ENOTFOUND') || message.includes('ECONNREFUSED');
}

async function connectWithFallback() {
  if (!SRV_URI && !DIRECT_URI) {
    throw new Error('No Mongo URI configured. Set MONGODB_URI and optionally MONGODB_DIRECT_URI.');
  }
  try {
    await mongoose.connect(SRV_URI, CONNECT_OPTIONS);
    return 'srv';
  } catch (err) {
    if (SRV_URI?.startsWith('mongodb+srv://') && DIRECT_URI && isSrvDnsError(err)) {
      await mongoose.connect(DIRECT_URI, CONNECT_OPTIONS);
      return 'direct-fallback';
    }
    throw err;
  }
}

function buildTakeaways(row) {
  if (Array.isArray(row.takeaways) && row.takeaways.length > 0) {
    return row.takeaways;
  }
  const questions = [
    `Understand ${row.t.toLowerCase()}`,
    'Practice with runnable code',
    'Relate concepts to real human workflows',
  ];

  return questions.slice(0, 15);
}

function buildTopic(row, index) {
  const scenarioOneTime = row.scenarioOneTime || 'Initial implementation year';
  const scenarioTwoTime = row.scenarioTwoTime || '30-day pilot (Week 1 to Week 4)';
  const scenarioThreeTime = row.scenarioThreeTime || 'Scale phase (Month 2 to Month 6)';

  return {
    title: row.t,
    difficulty: row.d,
    order: index + 1,
    textContent: row.txt,
    keyTakeaways: buildTakeaways(row),
    codeExample: {
      language: row.lang,
      snippet: row.code,
      explanation: row.codeExplanation || `Code pattern used for ${row.t.toLowerCase()} in practical systems.`,
    },
    realWorldExample: {
      title: row.caseTitle,
      people: row.people,
      story: row.story,
      impact: row.impact,
    },
    realWorldScenarios: [
      {
        title: row.caseTitle,
        people: row.people,
        timeContext: scenarioOneTime,
        story: row.story,
        impact: row.impact,
      },
      {
        title: `${row.t} - Pilot Rollout`,
        people: `Product manager, engineering lead, and ${row.people}`,
        timeContext: scenarioTwoTime,
        story: `A cross-functional team runs a pilot using ${row.t.toLowerCase()} with clear weekly checkpoints and feedback loops.`,
        impact: 'Pilot results establish baseline metrics and identify practical adoption gaps before full rollout.',
      },
      {
        title: `${row.t} - Enterprise Scale Scenario`,
        people: `Operations team, leadership, and ${row.people}`,
        timeContext: scenarioThreeTime,
        story: `After pilot validation, the organization scales ${row.t.toLowerCase()} into production workflows with monitoring and governance.`,
        impact: 'Sustained measurable improvement across quality, speed, and reliability over quarterly review cycles.',
      },
    ],
  };
}

function buildCourse(blueprint) {
  return {
    title: blueprint.title,
    description: blueprint.description,
    introduction: blueprint.introduction,
    content: blueprint.topicRows.map((row, index) => buildTopic(row, index)),
  };
}

function firstSentence(text) {
  const input = String(text || '').trim();
  if (!input) return '';
  const match = input.match(/^[^.!?]+[.!?]?/);
  return (match ? match[0] : input).trim();
}

function extractTerms(text) {
  const stopWords = new Set([
    'and', 'the', 'for', 'with', 'from', 'that', 'this', 'into', 'before', 'after',
    'using', 'used', 'your', 'their', 'have', 'has', 'will', 'into', 'over', 'under',
    'each', 'what', 'which', 'where', 'when', 'write', 'learn', 'course', 'topic'
  ]);

  const words = String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 4 && !stopWords.has(word));

  const unique = [];
  for (const word of words) {
    if (!unique.includes(word)) unique.push(word);
    if (unique.length >= 3) break;
  }
  return unique;
}

function firstCodeLine(snippet) {
  const lines = String(snippet || '')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('--') && !line.startsWith('#'));
  return lines[0] || 'No code example line available';
}

function sqlPrimaryPattern(topicData) {
  const text = `${topicData.textContent || ''} ${(topicData.keyTakeaways || []).join(' ')}`.toUpperCase();
  if (text.includes('JOIN')) return 'JOIN';
  if (text.includes('WINDOW')) return 'WINDOW FUNCTION';
  if (text.includes('GROUP BY')) return 'GROUP BY';
  if (text.includes('CASE')) return 'CASE WHEN';
  if (text.includes('CTE') || text.includes('WITH ')) return 'CTE';
  return 'SELECT + WHERE';
}

const blueprints = [
  {
    title: 'AI Fundamentals for Beginners',
    description: 'Full AI foundation track covering concepts, systems, ethics, and deployment thinking.',
    introduction: {
      technologyName: 'Artificial Intelligence',
      founderName: 'John McCarthy',
      inventedYear: 1956,
      founderIntro: 'John McCarthy helped establish AI as a formal discipline at the Dartmouth workshop.',
      overview: 'Learn AI end-to-end with real-world engineering context.',
      bookUrl: 'https://aima.cs.berkeley.edu/',
      founderPageUrl: 'https://en.wikipedia.org/wiki/John_McCarthy_(computer_scientist)',
    },
    topicRows: [
      { t: 'History and Core Definitions', d: 'Easy', txt: 'AI history, system categories, and capability boundaries.', lang: 'python', code: "def is_ai(learns, reasons): return learns or reasons", caseTitle: 'ImageNet Benchmark', people: 'Fei-Fei Li', story: 'Large datasets accelerated visual intelligence research.', impact: 'Enabled modern image AI products.' },
      { t: 'Search and Planning', d: 'Medium', txt: 'State spaces, shortest path logic, and planning trade-offs.', lang: 'python', code: "from collections import deque\nq = deque(['start'])", caseTitle: 'Logistics Route Planning', people: 'UPS operations engineers', story: 'Heuristic search reduced routing inefficiencies.', impact: 'Lower fuel cost and faster delivery.' },
      { t: 'Knowledge Representation', d: 'Medium', txt: 'Facts, entities, and relationships for explainable AI behavior.', lang: 'python', code: "knowledge = {'customer': {'tier':'gold'}}", caseTitle: 'Fraud Rule Engines', people: 'Risk analysts', story: 'Rules plus data models improved transaction checks.', impact: 'Reduced fraudulent chargebacks.' },
      { t: 'Machine Learning Basics', d: 'Medium', txt: 'Training, prediction, and validation flow for data-driven AI.', lang: 'python', code: "from sklearn.linear_model import LogisticRegression", caseTitle: 'Churn Prediction', people: 'Telecom data scientists', story: 'Retention teams scored churn risk weekly.', impact: 'Improved customer retention.' },
      { t: 'Responsible AI', d: 'Hard', txt: 'Bias checks, governance controls, and safety evaluation.', lang: 'python', code: "gap = abs(0.61 - 0.55)\nprint(gap)", caseTitle: 'Hiring Model Audit', people: 'Ethics officers and auditors', story: 'Bias gaps were measured before deployment.', impact: 'Safer and fairer hiring automation.' },
      { t: 'AI Product Lifecycle', d: 'Hard', txt: 'Problem framing to monitoring and iterative release process.', lang: 'python', code: "steps = ['define','train','validate','deploy','monitor']", caseTitle: 'Recommendation Rollout', people: 'Product managers and ML engineers', story: 'Teams shipped models in controlled phases.', impact: 'Higher engagement with controlled risk.' },
    ],
  },
  {
    title: 'Python for Data Science',
    description: 'Comprehensive Python course for analytics, data prep, feature creation, and reporting.',
    introduction: {
      technologyName: 'Python',
      founderName: 'Guido van Rossum',
      inventedYear: 1991,
      founderIntro: 'Guido van Rossum designed Python for readability and developer productivity.',
      overview: 'This course builds production-ready Python habits for data teams.',
      bookUrl: 'https://www.oreilly.com/library/view/python-for-data/9781098104023/',
      founderPageUrl: 'https://en.wikipedia.org/wiki/Guido_van_Rossum',
    },
    topicRows: [
      { t: 'Python Setup and Syntax', d: 'Easy', txt: 'Environment setup, variables, loops, functions, and modules.', lang: 'python', code: "def clean(text): return text.strip().lower()", caseTitle: 'Analyst Onboarding', people: 'Data engineers', story: 'Standard project setup reduced onboarding time.', impact: 'Faster team productivity.' },
      { t: 'Pandas Data Wrangling', d: 'Medium', txt: 'Filtering, joins, grouping, and handling missing values.', lang: 'python', code: "df.groupby('city')['sales'].sum()", caseTitle: 'Retail Reporting', people: 'Business analysts', story: 'Grouped reports automated city-level performance updates.', impact: 'Better daily decision speed.' },
      { t: 'NumPy and Vectorization', d: 'Medium', txt: 'Fast array operations and numerical transformations.', lang: 'python', code: "import numpy as np\nx=(x-x.mean())/x.std()", caseTitle: 'Sensor Normalization', people: 'IoT engineers', story: 'Signal normalization improved anomaly detection quality.', impact: 'Reduced false alerts.' },
      { t: 'Visualization for Stakeholders', d: 'Medium', txt: 'Design charts that communicate trends and anomalies clearly.', lang: 'python', code: "plt.plot(months, revenue, marker='o')", caseTitle: 'Executive KPI Reviews', people: 'BI leads', story: 'Trend visuals improved monthly planning meetings.', impact: 'Faster executive alignment.' },
      { t: 'Feature Engineering Patterns', d: 'Hard', txt: 'Create robust model features and prevent leakage.', lang: 'python', code: "df['amount_per_visit']=df['amount']/df['visits']", caseTitle: 'Credit Risk Features', people: 'Risk data scientists', story: 'Ratio features improved risk segmentation quality.', impact: 'Lower default rates.' },
      { t: 'Pipeline Automation', d: 'Hard', txt: 'Build scheduled and testable ETL and analytics jobs.', lang: 'python', code: "def run(extract, transform, load): load(transform(extract()))", caseTitle: 'Banking ETL', people: 'Data platform teams', story: 'Nightly pipelines refreshed regulatory dashboards.', impact: 'Reliable compliance reporting.' },
    ],
  },
  {
    title: 'Machine Learning Essentials',
    description: 'End-to-end ML course: framing, modeling, metrics, validation, and MLOps.',
    introduction: {
      technologyName: 'Machine Learning',
      founderName: 'Arthur Samuel',
      inventedYear: 1959,
      founderIntro: 'Arthur Samuel popularized machine learning as self-improving software behavior.',
      overview: 'Master practical model delivery beyond algorithm memorization.',
      bookUrl: 'https://www.statlearning.com/',
      founderPageUrl: 'https://en.wikipedia.org/wiki/Arthur_Samuel',
    },
    topicRows: [
      { t: 'Problem Framing and Labels', d: 'Easy', txt: 'Translate business outcomes into model targets and labels.', lang: 'python', code: "problem = {'target':'churn','horizon_days':30}", caseTitle: 'Subscription Churn', people: 'Retention managers', story: 'Teams framed churn windows before training.', impact: 'Actionable interventions.' },
      { t: 'Data Splits and Validation', d: 'Easy', txt: 'Train, validation, and test set design with no leakage.', lang: 'python', code: "train_test_split(X, y, test_size=0.2, random_state=42)", caseTitle: 'Fraud Validation', people: 'Payment risk teams', story: 'Time-based splits matched production behavior.', impact: 'More reliable metrics.' },
      { t: 'Linear and Logistic Models', d: 'Medium', txt: 'Baseline interpretable models for regression and classification.', lang: 'python', code: "model = LogisticRegression(max_iter=500)", caseTitle: 'Clinical Triage Assist', people: 'Hospital data scientists', story: 'Interpretable models supported clinical decision workflows.', impact: 'Higher trust and adoption.' },
      { t: 'Tree and Ensemble Methods', d: 'Medium', txt: 'Decision trees, random forests, and boosting workflows.', lang: 'python', code: "rf = RandomForestClassifier(n_estimators=100)", caseTitle: 'Loan Scoring', people: 'Fintech risk teams', story: 'Nonlinear patterns improved approval quality.', impact: 'Lower credit loss.' },
      { t: 'Metrics and Thresholds', d: 'Hard', txt: 'Precision, recall, AUC, and threshold policy tuning.', lang: 'python', code: "precision_score(y_true, y_pred)", caseTitle: 'Fraud Alert Optimization', people: 'Fraud operations managers', story: 'Threshold tuning balanced recall and analyst workload.', impact: 'Lower false alarm rate.' },
      { t: 'Monitoring and Drift', d: 'Hard', txt: 'Production ML monitoring with drift and quality alerts.', lang: 'python', code: "def drift(a,b,t=0.1): return abs(a-b)>t", caseTitle: 'Marketplace Ranking Drift', people: 'MLOps engineers', story: 'Drift alerts triggered retraining plans.', impact: 'Consistent recommendation quality.' },
    ],
  },
  {
    title: 'Deep Learning with Neural Networks',
    description: 'Practical deep learning curriculum from neural basics to production serving.',
    introduction: {
      technologyName: 'Deep Learning',
      founderName: 'Geoffrey Hinton',
      inventedYear: 1986,
      founderIntro: 'Geoffrey Hinton and collaborators advanced methods that enabled modern deep learning.',
      overview: 'Build strong fundamentals in architecture, optimization, and deployment.',
      bookUrl: 'https://www.deeplearningbook.org/',
      founderPageUrl: 'https://en.wikipedia.org/wiki/Geoffrey_Hinton',
    },
    topicRows: [
      { t: 'Perceptrons and Dense Networks', d: 'Easy', txt: 'Neurons, activations, and feed-forward architectures.', lang: 'python', code: "nn.Sequential(nn.Linear(4,8), nn.ReLU(), nn.Linear(8,1))", caseTitle: 'Demand Forecasting', people: 'Supply chain ML teams', story: 'Dense models captured nonlinear demand patterns.', impact: 'Better inventory planning.' },
      { t: 'Backpropagation and Optimization', d: 'Medium', txt: 'Loss functions, gradients, and optimizer behavior.', lang: 'python', code: "optimizer = torch.optim.Adam(model.parameters(), lr=0.001)", caseTitle: 'Speech Recognition Training', people: 'ASR researchers', story: 'Optimizer tuning improved transcript accuracy.', impact: 'Improved voice assistant quality.' },
      { t: 'Regularization Methods', d: 'Medium', txt: 'Dropout, early stopping, and augmentation for generalization.', lang: 'python', code: "nn.Dropout(0.2)", caseTitle: 'Medical Imaging Generalization', people: 'Clinical AI researchers', story: 'Regularization reduced overfitting across hospitals.', impact: 'Safer deployment quality.' },
      { t: 'Convolutional Networks', d: 'Hard', txt: 'CNN feature extraction for computer vision tasks.', lang: 'python', code: "nn.Conv2d(3, 16, kernel_size=3, padding=1)", caseTitle: 'Manufacturing Defect Detection', people: 'Vision engineers', story: 'CNNs detected tiny defects at assembly speed.', impact: 'Reduced quality escapes.' },
      { t: 'Sequence Models and Attention', d: 'Hard', txt: 'RNN to transformer progression for sequence intelligence.', lang: 'python', code: "nn.TransformerEncoderLayer(d_model=128, nhead=4)", caseTitle: 'Support Ticket Routing', people: 'NLP platform teams', story: 'Attention models improved ticket categorization quality.', impact: 'Faster support response.' },
      { t: 'Serving Deep Models', d: 'Hard', txt: 'Inference optimization, batching, and latency control.', lang: 'python', code: "with torch.no_grad(): preds = model(batch)", caseTitle: 'Real-time Recommendation API', people: 'Platform SRE and ML engineers', story: 'Serving tuning stabilized latency at high load.', impact: 'Better user experience.' },
    ],
  },
  {
    title: 'Natural Language Processing (NLP)',
    description: 'Full NLP journey: preprocessing, representations, transformers, and responsible evaluation.',
    introduction: {
      technologyName: 'Natural Language Processing',
      founderName: 'Alan Turing',
      inventedYear: 1950,
      founderIntro: 'Alan Turing provided foundational ideas that inspired language intelligence in computing.',
      overview: 'Learn NLP from classic methods to modern transformer workflows.',
      bookUrl: 'https://web.stanford.edu/~jurafsky/slp3/',
      founderPageUrl: 'https://en.wikipedia.org/wiki/Alan_Turing',
    },
    topicRows: [
      { t: 'Text Cleaning and Tokenization', d: 'Easy', txt: 'Normalize and tokenize text for downstream tasks.', lang: 'python', code: "tokens = text.lower().replace('.', '').split()", caseTitle: 'Support Email Triage', people: 'Operations analysts', story: 'Tokenized messages enabled automated routing.', impact: 'Lower manual triage effort.' },
      { t: 'TF-IDF Baselines', d: 'Medium', txt: 'Classical sparse vectors for search and classification.', lang: 'python', code: "TfidfVectorizer().fit_transform(corpus)", caseTitle: 'Policy Search', people: 'Compliance teams', story: 'TF-IDF quickly retrieved policy sections.', impact: 'Faster internal support.' },
      { t: 'Embeddings and Semantics', d: 'Medium', txt: 'Distributed vectors for similarity and meaning capture.', lang: 'python', code: "emb = {'ai':[0.3,0.7], 'ml':[0.31,0.69]}", caseTitle: 'Resume Skill Matching', people: 'HR analytics teams', story: 'Embedding search matched candidates to requirements.', impact: 'Improved hiring quality.' },
      { t: 'Entity and Sequence Labeling', d: 'Hard', txt: 'NER and tagging for structured extraction workflows.', lang: 'python', code: "entities = [('Satya Nadella','PERSON')]", caseTitle: 'Contract Intelligence', people: 'Legal technology teams', story: 'Entity extraction automated clause indexing.', impact: 'Shorter contract review cycles.' },
      { t: 'Transformer NLP Applications', d: 'Hard', txt: 'Fine-tuning and inference patterns for text models.', lang: 'python', code: "pipeline('sentiment-analysis')('Great product')", caseTitle: 'Brand Sentiment Monitoring', people: 'Marketing intelligence analysts', story: 'Teams tracked public sentiment by campaign.', impact: 'Faster response to perception shifts.' },
      { t: 'NLP Evaluation and Bias', d: 'Hard', txt: 'Task metrics, fairness checks, and safe release criteria.', lang: 'python', code: "f1 = 2*precision*recall/(precision+recall)", caseTitle: 'Citizen Service Chatbots', people: 'Public service QA teams', story: 'Bias and correctness tests gate deployment.', impact: 'Safer public interactions.' },
    ],
  },
  {
    title: 'Prompt Engineering for GenAI',
    description: 'Production-focused prompt engineering with structure, guardrails, and evaluation.',
    introduction: {
      technologyName: 'Prompt Engineering',
      founderName: 'Andrej Karpathy',
      inventedYear: 2022,
      founderIntro: 'Andrej Karpathy helped popularize practical prompt-first workflows for LLM applications.',
      overview: 'Build prompts that are consistent, testable, and business-aligned.',
      bookUrl: 'https://www.oreilly.com/library/view/building-llm-powered/9781098150952/',
      founderPageUrl: 'https://en.wikipedia.org/wiki/Andrej_Karpathy',
    },
    topicRows: [
      { t: 'Role Task Context Prompting', d: 'Easy', txt: 'Design prompts with explicit role, task, and output format.', lang: 'python', code: "prompt = {'role':'analyst','task':'summarize','format':'bullets'}", caseTitle: 'Sales Summary Automation', people: 'Revenue operations teams', story: 'Prompt templates generated daily summaries from CRM events.', impact: 'Reduced manual reporting effort.' },
      { t: 'Few-shot Prompt Patterns', d: 'Medium', txt: 'Use high-quality examples to steer model behavior.', lang: 'python', code: "few_shot=[{'input':'Refund delayed','label':'billing'}]", caseTitle: 'Support Ticket Routing', people: 'Customer support automation engineers', story: 'Few-shot prompts improved routing accuracy.', impact: 'Faster first response time.' },
      { t: 'Reasoning and Decomposition', d: 'Medium', txt: 'Break complex goals into structured intermediate steps.', lang: 'python', code: "steps=['extract facts','validate','answer']", caseTitle: 'Loan Review Assistance', people: 'Risk analysts', story: 'Step prompts improved consistency in underwriting notes.', impact: 'Higher audit readiness.' },
      { t: 'RAG and Grounded Responses', d: 'Hard', txt: 'Ground answers in trusted retrieved documents.', lang: 'python', code: "prompt=f'Use only {docs} to answer {query}'", caseTitle: 'Internal Knowledge Bot', people: 'IT and HR knowledge managers', story: 'RAG restricted output to approved policy docs.', impact: 'Lower hallucination rates.' },
      { t: 'Safety Guardrails', d: 'Hard', txt: 'Apply refusal, policy, and escalation logic in prompts.', lang: 'python', code: "policy={'restricted':['medical diagnosis','legal verdict']}", caseTitle: 'Healthcare Assistant Safety', people: 'Clinical governance teams', story: 'Guardrails forced escalation for sensitive requests.', impact: 'Reduced compliance risk.' },
      { t: 'Prompt Evaluation and Versioning', d: 'Hard', txt: 'Benchmark prompt quality and track regressions across releases.', lang: 'python', code: "pass_rate = sum(results)/len(results)", caseTitle: 'Enterprise Copilot QA', people: 'Prompt engineers and QA specialists', story: 'Regression suites validated each prompt release.', impact: 'Stable user quality after updates.' },
    ],
  },
  {
    title: 'Data Analytics and Dashboards',
    description: 'Comprehensive analytics training for KPI systems, SQL, experimentation, and executive storytelling.',
    introduction: {
      technologyName: 'Data Analytics',
      founderName: 'John Tukey',
      inventedYear: 1962,
      founderIntro: 'John Tukey advanced practical data analysis methods used in modern analytics.',
      overview: 'Turn raw data into trusted business decisions with clear narratives.',
      bookUrl: 'https://www.storytellingwithdata.com/books',
      founderPageUrl: 'https://en.wikipedia.org/wiki/John_Tukey',
    },
    topicRows: [
      {
        t: 'KPI and Metric Design',
        d: 'Easy',
        txt: 'Learn foundational SQL query types for KPI reporting: SELECT, WHERE, GROUP BY, HAVING, ORDER BY, and aggregate functions. You will write syntax for each query type and combine them into daily business metrics.',
        takeaways: [
          'Basic SELECT syntax: SELECT column_1, column_2 FROM table_name;',
          'Filter syntax: SELECT ... FROM ... WHERE condition;',
          'Aggregation syntax: SELECT key, SUM(value) FROM table GROUP BY key;',
          'Post-aggregation filter: ... GROUP BY key HAVING SUM(value) > threshold;',
          'Sorting syntax: ... ORDER BY metric DESC LIMIT n;'
        ],
        lang: 'sql',
        code: `-- Query Type 1: Basic SELECT (DQL)
SELECT order_id, customer_id, revenue
FROM orders;

-- Query Type 2: WHERE filter
SELECT order_id, revenue
FROM orders
WHERE revenue >= 1000;

-- Query Type 3: GROUP BY + aggregate
SELECT DATE(order_date) AS day, SUM(revenue) AS total_revenue
FROM orders
GROUP BY DATE(order_date);

-- Query Type 4: HAVING on grouped result
SELECT DATE(order_date) AS day, SUM(revenue) AS total_revenue
FROM orders
GROUP BY DATE(order_date)
HAVING SUM(revenue) > 5000;

-- Query Type 5: ORDER BY + LIMIT
SELECT customer_id, SUM(revenue) AS customer_revenue
FROM orders
GROUP BY customer_id
ORDER BY customer_revenue DESC
LIMIT 10;`,
        codeExplanation: 'This chapter covers core SQL syntax patterns required for KPI dashboards and daily business reporting.',
        caseTitle: 'Marketplace Revenue Tracking',
        people: 'Finance analysts',
        story: 'Daily KPI pipelines guided pricing and inventory action.',
        impact: 'Improved weekly business planning.'
      },
      {
        t: 'SQL Analysis Patterns',
        d: 'Medium',
        txt: 'Master intermediate SQL query types and syntax: INNER/LEFT joins, CTEs, subqueries, CASE expressions, and window functions such as ROW_NUMBER and LAG.',
        takeaways: [
          'JOIN syntax: SELECT ... FROM a INNER JOIN b ON a.id = b.id;',
          'CTE syntax: WITH cte_name AS (SELECT ...) SELECT ... FROM cte_name;',
          'Subquery syntax: SELECT ... WHERE key IN (SELECT key FROM ...);',
          'CASE syntax: CASE WHEN condition THEN value ELSE value END;',
          'Window syntax: ROW_NUMBER() OVER (PARTITION BY key ORDER BY metric DESC);'
        ],
        lang: 'sql',
        code: `-- INNER JOIN syntax
SELECT o.order_id, c.customer_name, o.revenue
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id;

-- LEFT JOIN syntax
SELECT c.customer_id, c.customer_name, o.order_id
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id;

-- CTE syntax
WITH monthly_revenue AS (
  SELECT DATE_TRUNC('month', order_date) AS month_key, SUM(revenue) AS total_revenue
  FROM orders
  GROUP BY DATE_TRUNC('month', order_date)
)
SELECT month_key, total_revenue
FROM monthly_revenue
ORDER BY month_key;

-- Subquery syntax
SELECT customer_id, revenue
FROM orders
WHERE customer_id IN (
  SELECT customer_id
  FROM vip_customers
);

-- CASE + WINDOW function syntax
SELECT
  customer_id,
  revenue,
  CASE WHEN revenue >= 1000 THEN 'high' ELSE 'normal' END AS revenue_band,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY revenue DESC) AS rank_in_customer
FROM orders;`,
        codeExplanation: 'These are reusable SQL analysis query templates used in real analytics teams for segmentation and behavior analysis.',
        caseTitle: 'Customer Segmentation',
        people: 'Growth analysts',
        story: 'Window analytics revealed high-value user behavior.',
        impact: 'Targeted campaigns with better ROI.'
      },
      {
        t: 'Dashboard Architecture',
        d: 'Medium',
        txt: 'Use SQL to model dashboard-ready datasets with views, fact tables, metric layers, and drill-down queries. Focus on syntax that keeps reporting consistent and auditable.',
        takeaways: [
          'View syntax: CREATE OR REPLACE VIEW view_name AS SELECT ...;',
          'Metric layer syntax with CASE: SUM(CASE WHEN condition THEN value ELSE 0 END);',
          'Drill-down syntax: SELECT dimensions, metric FROM table WHERE ... GROUP BY ...;',
          'UNION ALL syntax to combine metric blocks across data sources.'
        ],
        lang: 'sql',
        code: `-- Create dashboard base view
CREATE OR REPLACE VIEW vw_orders_clean AS
SELECT
  order_id,
  customer_id,
  DATE(order_date) AS order_day,
  channel,
  revenue
FROM orders
WHERE order_status = 'completed';

-- Build dashboard metric query
SELECT
  order_day,
  SUM(revenue) AS gross_revenue,
  SUM(CASE WHEN channel = 'web' THEN revenue ELSE 0 END) AS web_revenue,
  SUM(CASE WHEN channel = 'app' THEN revenue ELSE 0 END) AS app_revenue
FROM vw_orders_clean
GROUP BY order_day
ORDER BY order_day;

-- Drill-down query for a selected day
SELECT customer_id, channel, SUM(revenue) AS revenue
FROM vw_orders_clean
WHERE order_day = CURRENT_DATE - INTERVAL '1 day'
GROUP BY customer_id, channel
ORDER BY revenue DESC;`,
        codeExplanation: 'This chapter shows SQL architecture patterns for building stable dashboard tables, views, and drill-down reports.',
        caseTitle: 'Executive Operations Cockpit',
        people: 'COO office and BI team',
        story: 'Structured dashboards shortened operations review cycles.',
        impact: 'Faster issue resolution.'
      },
      {
        t: 'Experimentation and A/B Testing',
        d: 'Hard',
        txt: 'Write SQL syntax for A/B test analysis: experiment assignment checks, conversion metrics, cohort splits, and lift computation using grouped query outputs.',
        takeaways: [
          'Group assignment syntax with CASE WHEN for control and treatment cohorts.',
          'Distinct conversion syntax: COUNT(DISTINCT CASE WHEN converted = 1 THEN user_id END);',
          'Rate syntax: converted_users * 1.0 / exposed_users;',
          'Lift syntax from aggregated CTE outputs.'
        ],
        lang: 'sql',
        code: `-- Exposure and conversion by variant
WITH experiment_summary AS (
  SELECT
    variant,
    COUNT(DISTINCT user_id) AS exposed_users,
    COUNT(DISTINCT CASE WHEN converted = 1 THEN user_id END) AS converted_users
  FROM experiment_events
  WHERE experiment_name = 'checkout_button_test'
  GROUP BY variant
)
SELECT
  variant,
  exposed_users,
  converted_users,
  ROUND(converted_users * 1.0 / NULLIF(exposed_users, 0), 4) AS conversion_rate
FROM experiment_summary;

-- Lift calculation syntax
WITH rates AS (
  SELECT
    variant,
    (COUNT(DISTINCT CASE WHEN converted = 1 THEN user_id END) * 1.0
      / NULLIF(COUNT(DISTINCT user_id), 0)) AS conversion_rate
  FROM experiment_events
  WHERE experiment_name = 'checkout_button_test'
  GROUP BY variant
)
SELECT
  t.conversion_rate AS treatment_rate,
  c.conversion_rate AS control_rate,
  ROUND((t.conversion_rate - c.conversion_rate) / NULLIF(c.conversion_rate, 0), 4) AS lift
FROM rates t
JOIN rates c ON c.variant = 'control'
WHERE t.variant = 'treatment';`,
        codeExplanation: 'SQL in this chapter gives the exact syntax used by product analytics teams to evaluate experiments and report lift.',
        caseTitle: 'Checkout Optimization',
        people: 'Product managers and experiment analysts',
        story: 'A/B tests improved checkout conversion rates.',
        impact: 'Incremental revenue growth.'
      },
      {
        t: 'Forecasting and Planning',
        d: 'Hard',
        txt: 'Apply SQL syntax for time-series preparation before forecasting: monthly rollups, moving averages, lag features, and trend windows.',
        takeaways: [
          'Time bucket syntax: DATE_TRUNC(\'month\', date_column).',
          'Moving average syntax: AVG(metric) OVER (ORDER BY date ROWS BETWEEN n PRECEDING AND CURRENT ROW).',
          'Lag syntax: LAG(metric, 1) OVER (ORDER BY date).',
          'Growth rate syntax using lagged values and NULLIF guards.'
        ],
        lang: 'sql',
        code: `-- Monthly demand rollup
WITH monthly_demand AS (
  SELECT
    DATE_TRUNC('month', order_date) AS month_key,
    SUM(quantity) AS total_units
  FROM order_items
  GROUP BY DATE_TRUNC('month', order_date)
)
SELECT
  month_key,
  total_units,
  AVG(total_units) OVER (
    ORDER BY month_key
    ROWS BETWEEN 2 PRECEDING AND CURRENT ROW
  ) AS ma_3_months,
  LAG(total_units, 1) OVER (ORDER BY month_key) AS prev_month_units
FROM monthly_demand
ORDER BY month_key;

-- Month-over-month growth syntax
WITH monthly_revenue AS (
  SELECT DATE_TRUNC('month', order_date) AS month_key, SUM(revenue) AS revenue
  FROM orders
  GROUP BY DATE_TRUNC('month', order_date)
)
SELECT
  month_key,
  revenue,
  ROUND(
    (revenue - LAG(revenue, 1) OVER (ORDER BY month_key))
    / NULLIF(LAG(revenue, 1) OVER (ORDER BY month_key), 0),
    4
  ) AS mom_growth
FROM monthly_revenue
ORDER BY month_key;`,
        codeExplanation: 'This chapter gives practical SQL syntax to produce clean forecasting inputs and planning metrics.',
        caseTitle: 'Warehouse Capacity Planning',
        people: 'Operations planners',
        story: 'Forecasts informed staffing and replenishment plans.',
        impact: 'Lower overtime and stock issues.'
      },
      {
        t: 'Data Storytelling',
        d: 'Hard',
        txt: 'Use SQL to generate narrative-ready outputs: segmentation tables, top drivers, anomaly flags, and executive summary metrics with clear query syntax.',
        takeaways: [
          'Narrative segmentation syntax with CASE WHEN buckets.',
          'Top driver syntax: GROUP BY dimension ORDER BY metric DESC LIMIT n.',
          'Anomaly flag syntax using z-score style thresholds with CTE outputs.',
          'Executive summary syntax in a single SQL block for reports.'
        ],
        lang: 'sql',
        code: `-- Segment users for storytelling
WITH user_value AS (
  SELECT
    user_id,
    SUM(revenue) AS lifetime_revenue
  FROM orders
  GROUP BY user_id
)
SELECT
  CASE
    WHEN lifetime_revenue >= 5000 THEN 'Enterprise'
    WHEN lifetime_revenue >= 1000 THEN 'Growth'
    ELSE 'Starter'
  END AS segment,
  COUNT(*) AS users,
  AVG(lifetime_revenue) AS avg_ltv
FROM user_value
GROUP BY
  CASE
    WHEN lifetime_revenue >= 5000 THEN 'Enterprise'
    WHEN lifetime_revenue >= 1000 THEN 'Growth'
    ELSE 'Starter'
  END
ORDER BY avg_ltv DESC;

-- Top decline drivers for executive story
SELECT product_category, SUM(revenue) AS revenue
FROM orders
WHERE order_date >= CURRENT_DATE - INTERVAL '30 day'
GROUP BY product_category
ORDER BY revenue ASC
LIMIT 5;`,
        codeExplanation: 'These SQL query templates convert raw events into clear narrative insights for business stakeholders.',
        caseTitle: 'Retention Recovery Program',
        people: 'Growth managers and UX researchers',
        story: 'Narrative analytics aligned teams on retention fixes.',
        impact: 'Sustained churn reduction.'
      },
    ],
  },
  {
    title: 'Cloud Basics for AI Applications',
    description: 'Cloud engineering essentials for AI workloads: architecture, reliability, security, and cost control.',
    introduction: {
      technologyName: 'Cloud Computing',
      founderName: 'J. C. R. Licklider',
      inventedYear: 1960,
      founderIntro: 'J. C. R. Licklider proposed networked computing ideas that influenced cloud evolution.',
      overview: 'Learn cloud patterns needed for dependable AI systems.',
      bookUrl: 'https://www.wiley.com/en-us/Cloud+Computing+Bible%2C+2nd+Edition-p-9781118238547',
      founderPageUrl: 'https://en.wikipedia.org/wiki/J._C._R._Licklider',
    },
    topicRows: [
      { t: 'Service and Deployment Models', d: 'Easy', txt: 'IaaS PaaS SaaS and public private hybrid choices.', lang: 'yaml', code: "service_model:\n  name: PaaS\n  reason: fast_delivery", caseTitle: 'Startup Platform Choice', people: 'CTO and platform architect', story: 'Managed services accelerated early product launches.', impact: 'Faster market entry.' },
      { t: 'Compute Storage Networking', d: 'Medium', txt: 'Resource design for training, inference, and data pipelines.', lang: 'json', code: "{\"compute\":\"gpu\",\"storage\":\"object\",\"network\":\"private\"}", caseTitle: 'Video AI Pipeline', people: 'MLOps engineers', story: 'Right sizing resources stabilized throughput.', impact: 'Lower cloud waste and better performance.' },
      { t: 'Containers and Orchestration', d: 'Medium', txt: 'Containerize services and orchestrate scaling behavior.', lang: 'yaml', code: "kind: Deployment\nmetadata:\n  name: model-api\nspec:\n  replicas: 2", caseTitle: 'Global Model API', people: 'SRE and backend teams', story: 'Kubernetes auto-scaling handled regional load spikes.', impact: 'Higher availability.' },
      { t: 'Infrastructure as Code', d: 'Hard', txt: 'Version and automate infrastructure provisioning and policy.', lang: 'hcl', code: "resource \"aws_s3_bucket\" \"artifacts\" { bucket = \"eduai-artifacts\" }", caseTitle: 'Regulated Infra Control', people: 'DevOps and security teams', story: 'IaC enabled auditable cloud changes.', impact: 'Stronger compliance posture.' },
      { t: 'Monitoring and Incident Response', d: 'Hard', txt: 'SLO design, alerting, runbooks, and post-incident review.', lang: 'python', code: "def slo_ok(err_rate, t=0.01): return err_rate <= t", caseTitle: 'Payments API Reliability', people: 'Incident commanders and SRE teams', story: 'SLO-driven alerts reduced outage duration.', impact: 'Improved service trust.' },
      { t: 'Security and FinOps Governance', d: 'Hard', txt: 'Least privilege, encryption, tagging, and cloud budget controls.', lang: 'json', code: "{\"policy\":\"least-privilege\",\"encryption\":true,\"budgetAlert\":5000}", caseTitle: 'Enterprise Cost Recovery', people: 'FinOps analysts and security engineers', story: 'Tag governance exposed waste and risky permissions.', impact: 'Lower spend and safer access.' },
    ],
  },
];

const starterCourses = blueprints.map(buildCourse);

function buildTopicQuestions(topicData, courseTitle) {
  const difficulty = topicData.difficulty;
  const firstTakeaway = topicData.keyTakeaways?.[0] || `Understand ${topicData.title.toLowerCase()}`;
  const secondTakeaway = topicData.keyTakeaways?.[1] || 'Practice with runnable code';
  const thirdTakeaway = topicData.keyTakeaways?.[2] || 'Relate concepts to real workflows';
  const topicSentence = firstSentence(topicData.textContent || `Study ${topicData.title}`);
  const keyTerms = extractTerms(`${topicData.textContent || ''} ${firstTakeaway} ${secondTakeaway}`);
  const termA = keyTerms[0] || 'implementation';
  const termB = keyTerms[1] || 'validation';
  const termC = keyTerms[2] || 'metrics';
  const caseTitle = topicData.realWorldExample?.title || 'Real-world case study';
  const casePeople = topicData.realWorldExample?.people || 'industry practitioners';
  const caseImpact = topicData.realWorldExample?.impact || 'Measurable business improvement';
  const codeLanguage = topicData.codeExample?.language || 'python';
  const codeSnippet = String(topicData.codeExample?.snippet || '').trim();
  const codeLine = firstCodeLine(codeSnippet);
  const codeExplanation = topicData.codeExample?.explanation || `Apply ${topicData.title.toLowerCase()} using practical code`;
  const codeHasFunction = codeSnippet.includes('def ') || codeSnippet.includes('function ');
  const isSqlTopic = codeLanguage.toLowerCase() === 'sql' || String(topicData.textContent || '').toLowerCase().includes('sql');
  const sqlPattern = sqlPrimaryPattern(topicData);
  const lifecycleFocus = topicData.title.toLowerCase().includes('monitor')
    ? 'Track quality after deployment with measurable alerts'
    : 'Validate results with metrics before deployment';

  const questions = [
    {
      question: `What is the primary objective of "${topicData.title}"?`,
      options: [firstTakeaway, 'Skip implementation', 'Ignore business context', 'Avoid validation'],
      answer: firstTakeaway,
      difficulty,
    },
    {
      question: `Which activity best shows learning for "${topicData.title}"?`,
      options: ['Build and test a practical example', 'Only memorize definitions', 'Skip feedback loops', 'Avoid documentation'],
      answer: 'Build and test a practical example',
      difficulty,
    },
    {
      question: `Which statement is directly aligned with "${topicData.title}" content in ${courseTitle}?`,
      options: [
        topicSentence,
        'Skip domain context completely',
        'Avoid any practical examples',
        'Use unrelated theory from another topic',
      ],
      answer: topicSentence,
      difficulty,
    },
    {
      question: `Which keyword is most central to "${topicData.title}" based on the chapter content?`,
      options: [termA, 'decoration', 'guesswork', 'irrelevance'],
      answer: termA,
      difficulty,
    },
    {
      question: `In "${topicData.title}", which combination best reflects the topic vocabulary?`,
      options: [
        `${termA}, ${termB}, ${termC}`,
        'poetry, fiction, painting',
        'random, unrelated, undefined',
        'none, never, impossible',
      ],
      answer: `${termA}, ${termB}, ${termC}`,
      difficulty,
    },
    {
      question: `After this topic, what should a student do next?`,
      options: ['Attend the topic quiz and review gaps', 'Skip the quiz', 'Delete notes', 'Switch to unrelated topic'],
      answer: 'Attend the topic quiz and review gaps',
      difficulty,
    },
    {
      question: `Which statement best matches the real-world case used in "${topicData.title}"?`,
      options: [
        `${caseTitle} with ${casePeople}`,
        'No business use case is needed',
        'Only textbook definitions matter',
        'Real examples reduce learning quality',
      ],
      answer: `${caseTitle} with ${casePeople}`,
      difficulty,
    },
    {
      question: `What impact is highlighted in the real-world example for "${topicData.title}"?`,
      options: [
        caseImpact,
        'No measurable impact is expected',
        'Impact is not relevant to learning',
        'Only theory matters, not outcomes',
      ],
      answer: caseImpact,
      difficulty,
    },
    {
      question: `Why is practical coding important in "${topicData.title}"?`,
      options: [
        secondTakeaway,
        'Code should be skipped in technical topics',
        'Only slides are enough to master implementation',
        'Hands-on practice slows down learning',
      ],
      answer: secondTakeaway,
      difficulty,
    },
    {
      question: `Which code line is taken from this topic's example (${codeLanguage.toUpperCase()})?`,
      options: [
        codeLine,
        'print("ignore all validation")',
        'DROP TABLE production_data;',
        'return unrelated_value_without_context',
      ],
      answer: codeLine,
      difficulty,
    },
    {
      question: `What does the chapter code explanation for "${topicData.title}" emphasize?`,
      options: [
        codeExplanation,
        'Avoid writing executable code',
        'Skip understanding and memorize outputs',
        'Ignore debugging and quality checks',
      ],
      answer: codeExplanation,
      difficulty,
    },
    ...(isSqlTopic
      ? [
          {
            question: `For "${topicData.title}", which SQL pattern is explicitly practiced in this chapter?`,
            options: [sqlPattern, 'GPU kernel tuning', 'CSS animations', 'Binary tree balancing only'],
            answer: sqlPattern,
            difficulty,
          },
        ]
      : []),
    {
      question: `What does this topic encourage after writing ${codeLanguage.toUpperCase()} examples?`,
      options: [
        lifecycleFocus,
        'Avoid testing to save time',
        'Deploy directly without checks',
        'Ignore model or analytics quality',
      ],
      answer: lifecycleFocus,
      difficulty,
    },
    {
      question: `Which option reflects correct study flow for "${topicData.title}"?`,
      options: [
        'Read concept, run code, solve quiz, review mistakes',
        'Read once and skip all exercises',
        'Memorize options without understanding',
        'Jump to unrelated topics immediately',
      ],
      answer: 'Read concept, run code, solve quiz, review mistakes',
      difficulty,
    },
    {
      question: `What outcome should students target from "${topicData.title}"?`,
      options: [
        thirdTakeaway,
        'No change in practical skills',
        'Avoid applying concepts in projects',
        'Ignore collaboration feedback',
      ],
      answer: thirdTakeaway,
      difficulty,
    },
    {
      question: `How should learners treat mistakes in topic quizzes?`,
      options: [
        'Use mistakes to identify gaps and relearn weak areas',
        'Ignore mistakes and continue unchanged',
        'Retake without reviewing concepts',
        'Stop practicing the topic',
      ],
      answer: 'Use mistakes to identify gaps and relearn weak areas',
      difficulty,
    },
    {
      question: `Which behavior best supports long-term mastery for "${topicData.title}"?`,
      options: [
        'Connect theory with one real project use case',
        'Study only before exams',
        'Avoid peer or mentor feedback',
        'Skip implementation notes',
      ],
      answer: 'Connect theory with one real project use case',
      difficulty,
    },
    {
      question: `What is the right role of notes while learning "${topicData.title}"?`,
      options: [
        'Capture key concepts, assumptions, and validation steps',
        'Write nothing and rely on memory',
        'Copy options without context',
        'Use notes only after final exam',
      ],
      answer: 'Capture key concepts, assumptions, and validation steps',
      difficulty,
    },
    {
      question: `Choose the best quality check before considering "${topicData.title}" complete.`,
      options: [
        'Solve the quiz with understanding and explain each answer',
        'Finish quickly without reading options',
        'Select random answers and submit',
        'Skip hard questions permanently',
      ],
      answer: 'Solve the quiz with understanding and explain each answer',
      difficulty,
    },
    {
      question: `What should a student do if code does not run as expected in "${topicData.title}"?`,
      options: [
        codeHasFunction ? 'Debug step by step and verify logic with sample inputs' : 'Debug syntax and test with small sample data',
        'Skip debugging and move on',
        'Change answers without checking code',
        'Assume output is always correct',
      ],
      answer: codeHasFunction ? 'Debug step by step and verify logic with sample inputs' : 'Debug syntax and test with small sample data',
      difficulty,
    },
  ];

  return questions.slice(0, 15);
}

async function seedCoursesAndQuizzes() {
  const mode = await connectWithFallback();
  const cleanupCourseResult = await Course.deleteMany({ title: { $in: cleanupTitles } });
  const cleanupQuizResult = await Quiz.deleteMany({ title: { $regex: '^Unauthorized Create by Student', $options: 'i' } });

  let changedCourses = 0;
  let changedQuizzes = 0;

  for (const courseSeed of starterCourses) {
    const course = await Course.findOneAndUpdate(
      { title: courseSeed.title },
      {
        $set: {
          description: courseSeed.description,
          introduction: courseSeed.introduction,
          content: courseSeed.content,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    changedCourses += 1;

    const activeTopicTitles = courseSeed.content.map((topicData) => topicData.title);
    const removedQuizResult = await Quiz.deleteMany({
      course: course._id,
      topicTitle: { $nin: activeTopicTitles },
    });
    if (removedQuizResult.deletedCount > 0) {
      changedQuizzes += removedQuizResult.deletedCount;
    }

    for (const topicData of courseSeed.content) {
      const quizTitle = `${course.title} - ${topicData.title} Quiz`;
      const questions = buildTopicQuestions(topicData, course.title);

      const quizResult = await Quiz.updateOne(
        { course: course._id, topicTitle: topicData.title },
        {
          $set: {
            title: quizTitle,
            course: course._id,
            topicTitle: topicData.title,
            difficultyLevel: topicData.difficulty,
            questions,
          },
        },
        { upsert: true }
      );

      if (quizResult.upsertedCount > 0 || quizResult.modifiedCount > 0) {
        changedQuizzes += 1;
      }
    }
  }

  const totalCourses = await Course.countDocuments();
  const totalQuizzes = await Quiz.countDocuments();

  console.log(
    JSON.stringify(
      {
        ok: true,
        mode,
        removedLegacyCourses: cleanupCourseResult.deletedCount,
        removedLegacyQuizzes: cleanupQuizResult.deletedCount,
        processedCourses: starterCourses.length,
        changedCourses,
        changedQuizzes,
        totalCourses,
        totalQuizzes,
      },
      null,
      2
    )
  );
}

seedCoursesAndQuizzes()
  .catch((err) => {
    console.error('Course and quiz seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await mongoose.disconnect();
    } catch (_) {}
  });
