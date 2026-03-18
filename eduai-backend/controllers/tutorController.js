const mongoose = require('mongoose');
const Course = require('../models/Course');
const { OPENAI_API_KEY, OPENAI_MODEL } = require('../config/config');

const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'you', 'your', 'from', 'into', 'about', 'what',
  'when', 'where', 'which', 'while', 'have', 'how', 'why', 'can', 'could', 'should', 'would',
  'will', 'are', 'was', 'were', 'has', 'had', 'did', 'does', 'its', 'their', 'them', 'then',
  'than', 'also', 'just', 'some', 'many', 'more', 'less', 'very', 'like', 'show', 'give',
  'need', 'help', 'please', 'there', 'they', 'our', 'his', 'her', 'been', 'being', 'make',
  'made', 'over', 'under', 'each', 'every', 'any', 'all', 'not', 'out', 'use', 'using'
]);

function sanitizeLevel(value) {
  const normalized = String(value || '').trim();
  return LEVELS.includes(normalized) ? normalized : 'Beginner';
}

function cleanText(value) {
  return String(value || '').trim();
}

function truncateText(text, max = 360) {
  const clean = cleanText(text).replace(/\s+/g, ' ');
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 3)}...`;
}

function tokenize(text) {
  const words = cleanText(text)
    .toLowerCase()
    .replace(/[^a-z0-9_\s]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length >= 3 && !STOP_WORDS.has(word));
  return [...new Set(words)];
}

function normalizeTopic(topic, index) {
  if (typeof topic === 'string') {
    return {
      title: `Topic ${index + 1}`,
      order: index + 1,
      difficulty: 'Easy',
      textContent: cleanText(topic),
      keyTakeaways: [],
      codeSnippet: '',
    };
  }

  const raw = topic && typeof topic === 'object' ? topic : {};
  const codeExample = raw.codeExample && typeof raw.codeExample === 'object' ? raw.codeExample : {};

  return {
    title: cleanText(raw.title) || `Topic ${index + 1}`,
    order: Number(raw.order) || index + 1,
    difficulty: cleanText(raw.difficulty) || 'Easy',
    textContent: cleanText(raw.textContent || raw.text),
    keyTakeaways: Array.isArray(raw.keyTakeaways)
      ? raw.keyTakeaways.map((item) => cleanText(item)).filter(Boolean)
      : [],
    codeSnippet: cleanText(codeExample.snippet),
  };
}

function normalizeTopics(content = []) {
  const topics = Array.isArray(content) ? content.map((topic, index) => normalizeTopic(topic, index)) : [];
  return topics.sort((a, b) => a.order - b.order);
}

function scoreTopic(topic, keywords) {
  if (!keywords.length) return 0;
  const titleText = topic.title.toLowerCase();
  const bodyText = topic.textContent.toLowerCase();
  const takeawayText = topic.keyTakeaways.join(' ').toLowerCase();
  const codeText = topic.codeSnippet.toLowerCase();

  let score = 0;
  for (const keyword of keywords) {
    if (titleText.includes(keyword)) score += 5;
    if (bodyText.includes(keyword)) score += 3;
    if (takeawayText.includes(keyword)) score += 2;
    if (codeText.includes(keyword)) score += 1;
  }
  return score;
}

function pickTopicMatches(topics, question) {
  const keywords = tokenize(question);
  if (!topics.length) return [];

  const scored = topics.map((topic) => ({
    topic,
    score: scoreTopic(topic, keywords),
  }));

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.topic.order - b.topic.order;
  });

  const matched = scored.filter((item) => item.score > 0).slice(0, 3).map((item) => item.topic);
  if (matched.length > 0) return matched;

  return scored.slice(0, 2).map((item) => item.topic);
}

function buildFollowUps(topicMatches = []) {
  if (!topicMatches.length) {
    return [
      'Give me a beginner study plan for this topic.',
      'Ask me 5 quiz questions from easy to hard.',
      'Explain this with a real-world example.'
    ];
  }

  const primary = topicMatches[0].title;
  const secondary = topicMatches[1]?.title || topicMatches[0].title;

  return [
    `Give me a 7-day practice plan for ${primary}.`,
    `Create 5 quiz questions for ${secondary} with answers.`,
    `Explain common mistakes students make in ${primary}.`
  ];
}

function buildFallbackAnswer({ question, level, courseTitle, topicMatches }) {
  const lines = [];
  lines.push(`Great question. I will explain at a ${level.toLowerCase()} level.`);

  if (courseTitle) {
    lines.push(`Course context: ${courseTitle}.`);
  }

  if (!topicMatches.length) {
    lines.push(`Question focus: ${question}`);
    lines.push('Study steps:');
    lines.push('1. Define the core concept in one sentence.');
    lines.push('2. Learn the input -> process -> output flow.');
    lines.push('3. Solve one small practical example.');
    lines.push('4. Do a short quiz and review mistakes.');
    return lines.join('\n');
  }

  const [primary, ...others] = topicMatches;
  lines.push(`Primary topic: ${primary.title} (${primary.difficulty}).`);
  if (primary.textContent) {
    lines.push(`Concept summary: ${truncateText(primary.textContent, 420)}`);
  }

  if (primary.keyTakeaways.length > 0) {
    lines.push('Key points:');
    primary.keyTakeaways.slice(0, 4).forEach((item, index) => {
      lines.push(`${index + 1}. ${item}`);
    });
  }

  if (primary.codeSnippet) {
    lines.push('Useful syntax/example:');
    lines.push(truncateText(primary.codeSnippet, 520));
  }

  if (others.length > 0) {
    lines.push(`Related topics to revise next: ${others.map((topic) => topic.title).join(', ')}.`);
  }

  lines.push('Recommended study flow:');
  lines.push('1. Read the topic explanation once.');
  lines.push('2. Re-run or rewrite the example in your own words.');
  lines.push('3. Answer 3-5 quiz questions without looking at notes.');
  lines.push('4. Review only wrong answers and retry.');

  return lines.join('\n');
}

function buildTopicContext(topicMatches = []) {
  if (!topicMatches.length) return 'No direct topic context available.';
  return topicMatches
    .map((topic, index) => {
      const takeaways = topic.keyTakeaways.slice(0, 3).join('; ');
      return [
        `Topic ${index + 1}: ${topic.title} (${topic.difficulty})`,
        `Summary: ${truncateText(topic.textContent, 280) || 'N/A'}`,
        `Takeaways: ${takeaways || 'N/A'}`,
        `Code: ${truncateText(topic.codeSnippet, 220) || 'N/A'}`
      ].join('\n');
    })
    .join('\n\n');
}

function extractOpenAIText(payload = {}) {
  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  if (Array.isArray(payload.output)) {
    const texts = [];
    payload.output.forEach((item) => {
      if (!Array.isArray(item?.content)) return;
      item.content.forEach((part) => {
        if (typeof part?.text === 'string' && part.text.trim()) {
          texts.push(part.text.trim());
        }
      });
    });
    if (texts.length > 0) return texts.join('\n').trim();
  }

  if (Array.isArray(payload.choices)) {
    const text = payload.choices?.[0]?.message?.content;
    if (typeof text === 'string' && text.trim()) return text.trim();
  }

  return '';
}

async function askOpenAI({ question, level, courseTitle, topicMatches, history }) {
  if (!OPENAI_API_KEY) return null;

  const safeHistory = Array.isArray(history)
    ? history
      .filter((item) => item && (item.role === 'user' || item.role === 'assistant'))
      .slice(-6)
      .map((item) => `${item.role}: ${truncateText(item.content, 260)}`)
      .join('\n')
    : '';

  const systemPrompt = [
    'You are EduAI Tutor, a practical teaching assistant for students.',
    'Explain clearly, with short structured sections.',
    'Adapt explanations to the requested level.',
    'If a topic is SQL/programming, include syntax snippets and common mistakes.',
    'End with a short self-check question.'
  ].join(' ');

  const userPrompt = [
    `Level: ${level}`,
    courseTitle ? `Course: ${courseTitle}` : 'Course: General',
    `Relevant context:\n${buildTopicContext(topicMatches)}`,
    safeHistory ? `Recent conversation:\n${safeHistory}` : 'Recent conversation: none',
    `Student question:\n${question}`
  ].join('\n\n');

  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: OPENAI_MODEL,
      temperature: 0.4,
      max_output_tokens: 700,
      input: [
        {
          role: 'system',
          content: [{ type: 'input_text', text: systemPrompt }],
        },
        {
          role: 'user',
          content: [{ type: 'input_text', text: userPrompt }],
        },
      ],
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenAI request failed (${response.status})`);
  }

  const payload = await response.json();
  const text = extractOpenAIText(payload);
  if (!text) {
    throw new Error('OpenAI returned empty response');
  }
  return text;
}

exports.askTutor = async (req, res) => {
  try {
    const question = cleanText(req.body?.question);
    const courseId = cleanText(req.body?.courseId);
    const level = sanitizeLevel(req.body?.level);
    const history = Array.isArray(req.body?.history) ? req.body.history : [];

    let course = null;
    if (courseId) {
      if (!mongoose.Types.ObjectId.isValid(courseId)) {
        return res.status(400).json({ message: 'Invalid course ID' });
      }
      course = await Course.findById(courseId).select('title content');
      if (!course) return res.status(404).json({ message: 'Course not found' });
    }

    const topics = normalizeTopics(course?.content || []);
    const topicMatches = pickTopicMatches(topics, question);
    const followUps = buildFollowUps(topicMatches);

    let provider = 'eduai-fallback';
    let answer = buildFallbackAnswer({
      question,
      level,
      courseTitle: course?.title || '',
      topicMatches,
    });

    if (OPENAI_API_KEY) {
      try {
        const modelAnswer = await askOpenAI({
          question,
          level,
          courseTitle: course?.title || '',
          topicMatches,
          history,
        });
        if (modelAnswer) {
          answer = modelAnswer;
          provider = 'openai';
        }
      } catch (_) {
        // Keep fallback answer when model call fails.
        provider = 'eduai-fallback';
      }
    }

    res.json({
      answer,
      followUps,
      provider,
      matchedTopics: topicMatches.map((topic) => ({
        title: topic.title,
        difficulty: topic.difficulty,
      })),
      course: course ? { id: String(course._id), title: course.title } : null,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
