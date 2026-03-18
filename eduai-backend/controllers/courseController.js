const mongoose = require('mongoose');
const Course = require('../models/Course');
const User = require('../models/User');
const Certificate = require('../models/Certificate');
const { issueCertificate } = require('../utils/certificateIssuer');
const {
  CERTIFICATE_VERIFIED_BY,
  CERTIFICATE_SIGNATURE,
  CERTIFICATE_SIGNER_NAME,
  CERTIFICATE_SIGNATURE_IMAGE_URL,
} = require('../config/config');

const DIFFICULTY_LEVELS = ['Easy', 'Medium', 'Hard'];
const KNOWN_BROKEN_URL_SNIPPETS = [
  'wiley.com/en-us/cloud+computing+bible%2c+2nd+edition-p-9781118238547',
  'wiley.com/en-us/cloud+computing+bible,2nd+edition-p-9781118238547',
];
const INTRO_LINK_DEFAULTS = {
  'AI Fundamentals for Beginners': {
    bookUrl: 'https://aima.cs.berkeley.edu/',
    founderPageUrl: 'https://en.wikipedia.org/wiki/John_McCarthy_(computer_scientist)',
  },
  'Python for Data Science': {
    bookUrl: 'https://www.oreilly.com/library/view/python-for-data/9781098104023/',
    founderPageUrl: 'https://en.wikipedia.org/wiki/Guido_van_Rossum',
  },
  'Machine Learning Essentials': {
    bookUrl: 'https://www.statlearning.com/',
    founderPageUrl: 'https://en.wikipedia.org/wiki/Arthur_Samuel',
  },
  'Deep Learning with Neural Networks': {
    bookUrl: 'https://www.deeplearningbook.org/',
    founderPageUrl: 'https://en.wikipedia.org/wiki/Geoffrey_Hinton',
  },
  'Natural Language Processing (NLP)': {
    bookUrl: 'https://web.stanford.edu/~jurafsky/slp3/',
    founderPageUrl: 'https://en.wikipedia.org/wiki/Alan_Turing',
  },
  'Prompt Engineering for GenAI': {
    bookUrl: 'https://www.oreilly.com/library/view/building-llm-powered/9781098150952/',
    founderPageUrl: 'https://en.wikipedia.org/wiki/Andrej_Karpathy',
  },
  'Data Analytics and Dashboards': {
    bookUrl: 'https://www.storytellingwithdata.com/books',
    founderPageUrl: 'https://en.wikipedia.org/wiki/John_Tukey',
  },
  'Cloud Basics for AI Applications': {
    bookUrl: 'https://nvlpubs.nist.gov/nistpubs/Legacy/SP/nistspecialpublication800-145.pdf',
    founderPageUrl: 'https://en.wikipedia.org/wiki/J._C._R._Licklider',
  },
};

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeUrl(value) {
  const raw = normalizeText(value);
  if (!raw) return '';

  let candidate = raw;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    const protocol = String(parsed.protocol || '').toLowerCase();
    return protocol === 'http:' || protocol === 'https:' ? parsed.toString() : '';
  } catch (err) {
    return '';
  }
}

function isKnownBrokenUrl(value) {
  const candidate = String(value || '').trim().toLowerCase();
  if (!candidate) return false;
  return KNOWN_BROKEN_URL_SNIPPETS.some((snippet) => candidate.includes(snippet));
}

function normalizeDifficulty(value) {
  const normalized = normalizeText(value);
  return DIFFICULTY_LEVELS.includes(normalized) ? normalized : 'Easy';
}

function normalizeIntroduction(introduction = {}, fallbackTitle = '') {
  const raw = introduction && typeof introduction === 'object' ? introduction : {};
  const inventedYear = Number(raw.inventedYear);
  const title = normalizeText(fallbackTitle);
  const defaults = INTRO_LINK_DEFAULTS[title] || {};

  const rawBookUrl = normalizeUrl(raw.bookUrl);
  const rawFounderPageUrl = normalizeUrl(raw.founderPageUrl);

  const bookUrl = rawBookUrl && !isKnownBrokenUrl(rawBookUrl)
    ? rawBookUrl
    : normalizeUrl(defaults.bookUrl);
  const founderPageUrl = rawFounderPageUrl && !isKnownBrokenUrl(rawFounderPageUrl)
    ? rawFounderPageUrl
    : normalizeUrl(defaults.founderPageUrl);

  return {
    technologyName: normalizeText(raw.technologyName) || title,
    founderName: normalizeText(raw.founderName),
    inventedYear: Number.isInteger(inventedYear) ? inventedYear : null,
    founderIntro: normalizeText(raw.founderIntro),
    overview: normalizeText(raw.overview),
    bookUrl,
    founderPageUrl,
  };
}

function normalizeRealWorldScenario(scenario = {}, scenarioIndex = 0) {
  const raw = scenario && typeof scenario === 'object' ? scenario : {};
  return {
    title: normalizeText(raw.title) || `Scenario ${scenarioIndex + 1}`,
    people: normalizeText(raw.people),
    timeContext: normalizeText(raw.timeContext),
    story: normalizeText(raw.story),
    impact: normalizeText(raw.impact),
  };
}

function normalizeRealWorldExample(example = {}, topicTitle = '') {
  const raw = example && typeof example === 'object' ? example : {};
  return {
    title: normalizeText(raw.title) || `${topicTitle} - Real-world case`,
    people: normalizeText(raw.people),
    story: normalizeText(raw.story),
    impact: normalizeText(raw.impact),
  };
}

function normalizeTopic(topic = {}, index = 0) {
  if (typeof topic === 'string') {
    return {
      title: `Topic ${index + 1}`,
      textContent: normalizeText(topic),
      keyTakeaways: [],
      codeExample: { language: '', snippet: '', explanation: '' },
      realWorldExample: { title: '', people: '', story: '', impact: '' },
      realWorldScenarios: [],
      difficulty: 'Easy',
      order: index + 1,
    };
  }

  const raw = topic && typeof topic === 'object' ? topic : {};
  const codeExample = raw.codeExample && typeof raw.codeExample === 'object' ? raw.codeExample : {};
  const title = normalizeText(raw.title) || `Topic ${index + 1}`;

  const realWorldExample = normalizeRealWorldExample(raw.realWorldExample, title);
  const realWorldScenarios = Array.isArray(raw.realWorldScenarios)
    ? raw.realWorldScenarios.map((scenario, scenarioIndex) => normalizeRealWorldScenario(scenario, scenarioIndex))
    : [];

  return {
    title,
    textContent: normalizeText(raw.textContent || raw.text),
    keyTakeaways: Array.isArray(raw.keyTakeaways)
      ? raw.keyTakeaways.map((item) => normalizeText(item)).filter(Boolean)
      : [],
    codeExample: {
      language: normalizeText(codeExample.language),
      snippet: normalizeText(codeExample.snippet),
      explanation: normalizeText(codeExample.explanation),
    },
    realWorldExample,
    realWorldScenarios,
    difficulty: normalizeDifficulty(raw.difficulty),
    order: Number.isFinite(Number(raw.order)) ? Number(raw.order) : index + 1,
  };
}

function normalizeTopics(content = []) {
  const normalized = Array.isArray(content)
    ? content.map((topic, index) => normalizeTopic(topic, index))
    : [];

  return normalized
    .sort((a, b) => a.order - b.order)
    .map((topic, index) => ({
      ...topic,
      order: index + 1,
    }));
}

function normalizeCourse(course) {
  const raw = typeof course?.toObject === 'function' ? course.toObject() : (course || {});
  const title = normalizeText(raw.title);

  return {
    _id: raw._id,
    title,
    description: normalizeText(raw.description),
    introduction: normalizeIntroduction(raw.introduction, title),
    content: normalizeTopics(raw.content),
    createdBy: raw.createdBy || null,
    createdAt: raw.createdAt || null,
    updatedAt: raw.updatedAt || null,
  };
}

function summarizeTopic(topic = {}) {
  const fullText = normalizeText(topic.textContent);
  const preview = fullText.length > 180 ? `${fullText.slice(0, 177)}...` : fullText;
  return {
    title: normalizeText(topic.title),
    difficulty: normalizeDifficulty(topic.difficulty),
    order: Number.isFinite(Number(topic.order)) ? Number(topic.order) : 1,
    overview: preview,
  };
}

function toOverviewCourse(course) {
  const normalized = normalizeCourse(course);
  const overviewContent = normalized.content.map((topic) => summarizeTopic(topic));
  return {
    ...normalized,
    content: overviewContent,
    topicsCount: overviewContent.length,
    hasLockedContent: true,
  };
}

function isValidCourseId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

async function getStudentEnrollment(userId, courseId) {
  const user = await User.findById(userId).select('_id enrolledCourses');
  if (!user) return { user: null, isEnrolled: false };
  const isEnrolled = Array.isArray(user.enrolledCourses)
    ? user.enrolledCourses.some((enrolledId) => String(enrolledId) === String(courseId))
    : false;
  return { user, isEnrolled };
}

function findCompletedEntry(completedCourses = [], courseId) {
  return completedCourses.find((entry) => String(entry?.course) === String(courseId)) || null;
}

async function ensureCompletionCertificate(user, course, completedAt) {
  const result = await issueCertificate(Certificate, {
    userId: user._id,
    userName: user.name,
    userEmail: user.email,
    courseId: course._id,
    issuedAt: completedAt || new Date(),
    signedAt: completedAt || new Date(),
    verifiedBy: CERTIFICATE_VERIFIED_BY,
    verificationSignature: CERTIFICATE_SIGNATURE,
    signerName: CERTIFICATE_SIGNER_NAME,
    signatureImageUrl: CERTIFICATE_SIGNATURE_IMAGE_URL,
  });

  return {
    created: result.created,
    certificate: result.certificate,
  };
}

exports.getMyLearning = async (req, res) => {
  try {
    const user = await User.findById(req.userId).select('_id name email enrolledCourses completedCourses');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const enrolledIds = Array.isArray(user.enrolledCourses)
      ? user.enrolledCourses.map((id) => String(id))
      : [];
    const completedEntries = Array.isArray(user.completedCourses)
      ? user.completedCourses.filter((entry) => entry?.course)
      : [];
    const completedIds = completedEntries.map((entry) => String(entry.course));

    const allIds = Array.from(new Set([...enrolledIds, ...completedIds]));
    const courses = allIds.length > 0
      ? await Course.find({ _id: { $in: allIds } })
      : [];

    const courseMap = new Map(
      courses.map((course) => [String(course._id), toOverviewCourse(course)])
    );

    const enrolledCourses = enrolledIds
      .map((courseId) => {
        const course = courseMap.get(courseId);
        if (!course) return null;
        const completedEntry = findCompletedEntry(completedEntries, courseId);
        return {
          ...course,
          isCompleted: Boolean(completedEntry),
          completedAt: completedEntry?.completedAt || null,
        };
      })
      .filter(Boolean);

    const activeEnrolledCourses = enrolledCourses.filter((course) => !course.isCompleted);
    const completedCourses = completedEntries
      .map((entry) => {
        const course = courseMap.get(String(entry.course));
        if (!course) return null;
        return {
          ...course,
          completedAt: entry.completedAt || null,
        };
      })
      .filter(Boolean)
      .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));

    res.json({
      counts: {
        enrolled: enrolledCourses.length,
        active: activeEnrolledCourses.length,
        completed: completedCourses.length,
      },
      enrolledCourses,
      activeEnrolledCourses,
      completedCourses,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getCourses = async (req, res) => {
  try {
    const courses = await Course.find().sort({ createdAt: -1 });
    res.json(courses.map((course) => toOverviewCourse(course)));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    if (!isValidCourseId(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    res.json(toOverviewCourse(course));
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getCourseContent = async (req, res) => {
  try {
    const courseId = req.params.id;
    if (!isValidCourseId(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findById(courseId);
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const auth = req.auth || {};
    if (auth.role === 'admin' && auth.id) {
      return res.json({
        ...normalizeCourse(course),
        access: { role: 'admin', isEnrolled: true, canAccessContent: true },
      });
    }

    if (auth.userType !== 'student' || !auth.userId) {
      return res.status(403).json({ message: 'Forbidden' });
    }

    const { user, isEnrolled } = await getStudentEnrollment(auth.userId, courseId);
    if (!user) return res.status(404).json({ message: 'User not found' });
    if (!isEnrolled) {
      return res.status(403).json({ message: 'Enroll in this course to view full topic content' });
    }

    res.json({
      ...normalizeCourse(course),
      access: { role: 'student', isEnrolled: true, canAccessContent: true },
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getEnrollmentStatus = async (req, res) => {
  try {
    const courseId = req.params.id;
    if (!isValidCourseId(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const courseExists = await Course.exists({ _id: courseId });
    if (!courseExists) return res.status(404).json({ message: 'Course not found' });

    const { user, isEnrolled } = await getStudentEnrollment(req.userId, courseId);
    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({ courseId, isEnrolled });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.enrollInCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    if (!isValidCourseId(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findById(courseId).select('_id title');
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $addToSet: { enrolledCourses: course._id } },
      { new: true }
    ).select('_id enrolledCourses');

    if (!user) return res.status(404).json({ message: 'User not found' });

    res.json({
      message: 'Course enrollment successful',
      courseId: String(course._id),
      courseTitle: course.title,
      isEnrolled: true,
      enrolledCoursesCount: Array.isArray(user.enrolledCourses) ? user.enrolledCourses.length : 0,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.completeCourse = async (req, res) => {
  try {
    const courseId = req.params.id;
    if (!isValidCourseId(courseId)) {
      return res.status(400).json({ message: 'Invalid course ID' });
    }

    const course = await Course.findById(courseId).select('_id title');
    if (!course) return res.status(404).json({ message: 'Course not found' });

    const user = await User.findById(req.userId).select('_id name email enrolledCourses completedCourses');
    if (!user) return res.status(404).json({ message: 'User not found' });

    const isEnrolled = Array.isArray(user.enrolledCourses)
      ? user.enrolledCourses.some((enrolledId) => String(enrolledId) === String(course._id))
      : false;
    if (!isEnrolled) {
      return res.status(400).json({ message: 'Enroll in this course before marking it as completed' });
    }

    const existing = findCompletedEntry(user.completedCourses, course._id);
    if (existing) {
      const issued = await ensureCompletionCertificate(user, course, existing.completedAt || new Date());
      return res.json({
        message: issued.created
          ? 'Course was already completed. Missing certificate has now been issued.'
          : 'Course is already marked as completed',
        courseId: String(course._id),
        courseTitle: course.title,
        completedAt: existing.completedAt || null,
        certificateIssued: issued.created,
        certificate: {
          certificateId: issued.certificate?.certificateId || null,
          verificationStatus: issued.certificate?.verificationStatus || 'verified',
          verifiedBy: issued.certificate?.verifiedBy || CERTIFICATE_VERIFIED_BY,
          verificationSignature: issued.certificate?.verificationSignature || CERTIFICATE_SIGNATURE,
          signerName: issued.certificate?.signerName || CERTIFICATE_SIGNER_NAME,
          signatureImageUrl: issued.certificate?.signatureImageUrl || CERTIFICATE_SIGNATURE_IMAGE_URL,
        },
      });
    }

    user.completedCourses.push({ course: course._id, completedAt: new Date() });
    await user.save();

    const added = findCompletedEntry(user.completedCourses, course._id);
    const issued = await ensureCompletionCertificate(user, course, added?.completedAt || new Date());
    return res.json({
      message: issued.created
        ? 'Course marked as completed and certificate issued'
        : 'Course marked as completed',
      courseId: String(course._id),
      courseTitle: course.title,
      completedAt: added?.completedAt || null,
      certificateIssued: issued.created,
      certificate: {
        certificateId: issued.certificate?.certificateId || null,
        verificationStatus: issued.certificate?.verificationStatus || 'verified',
        verifiedBy: issued.certificate?.verifiedBy || CERTIFICATE_VERIFIED_BY,
        verificationSignature: issued.certificate?.verificationSignature || CERTIFICATE_SIGNATURE,
        signerName: issued.certificate?.signerName || CERTIFICATE_SIGNER_NAME,
        signatureImageUrl: issued.certificate?.signatureImageUrl || CERTIFICATE_SIGNATURE_IMAGE_URL,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

exports.createCourse = async (req, res) => {
  try {
    const title = normalizeText(req.body?.title);
    if (!title) return res.status(400).json({ message: 'Title is required' });

    const payload = {
      title,
      description: normalizeText(req.body?.description),
      introduction: normalizeIntroduction(req.body?.introduction, title),
      content: normalizeTopics(req.body?.content),
      createdBy: req.adminId || undefined,
    };

    const course = await Course.create(payload);
    res.status(201).json(normalizeCourse(course));
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};
