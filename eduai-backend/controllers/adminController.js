const Admin = require('../models/Admin');
const User = require('../models/User');
const Course = require('../models/Course');
const Quiz = require('../models/Quiz');
const Certificate = require('../models/Certificate');
const { resolveProfileImageUrl } = require('../utils/userProfile');

function monthBuckets(months = 6) {
  const now = new Date();
  const buckets = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    buckets.push({
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
      label: date.toLocaleString('en-US', { month: 'short', year: 'numeric' }),
      value: 0,
    });
  }
  return buckets;
}

function fillMonthCounts(buckets, dateValue) {
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return;
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const bucket = buckets.find((item) => item.key === key);
  if (bucket) bucket.value += 1;
}

exports.getAdmins = async (req, res) => {
  try {
    const admins = await Admin.find().select('-password');
    res.json(admins);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim().toLowerCase();
    const sortBy = String(req.query.sortBy || 'createdAt').trim();
    const sortDir = String(req.query.sortDir || 'desc').toLowerCase() === 'asc' ? 1 : -1;
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 200);
    const skip = (page - 1) * limit;

    const query = {};
    if (q) {
      query.$or = [
        { name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
      ];
    }

    const mongoSort = {};
    if (sortBy === 'name') mongoSort.name = sortDir;
    else if (sortBy === 'email') mongoSort.email = sortDir;
    else mongoSort.createdAt = sortDir;

    const [total, rows] = await Promise.all([
      User.countDocuments(query),
      User.find(query)
        .select('_id name email profileImageUrl enrolledCourses completedCourses createdAt updatedAt')
        .sort(mongoSort)
        .skip(skip)
        .limit(limit),
    ]);

    const users = rows.map((user) => {
      const raw = typeof user?.toObject === 'function' ? user.toObject() : user;
      return {
        _id: raw._id,
        name: raw.name,
        email: raw.email,
        profileImageUrl: resolveProfileImageUrl(raw.profileImageUrl, raw.name, raw.email),
        enrolledCount: Array.isArray(raw.enrolledCourses) ? raw.enrolledCourses.length : 0,
        completedCount: Array.isArray(raw.completedCourses) ? raw.completedCourses.length : 0,
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      };
    });

    res.json({
      total,
      q,
      sortBy,
      sortDir: sortDir === 1 ? 'asc' : 'desc',
      page,
      limit,
      pages: Math.max(Math.ceil(total / limit), 1),
      count: users.length,
      users,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getInsights = async (req, res) => {
  try {
    const [totalMembers, totalCourses, totalQuizzes, totalCertificates, users, courses, recentCertificates] = await Promise.all([
      User.countDocuments(),
      Course.countDocuments(),
      Quiz.countDocuments(),
      Certificate.countDocuments(),
      User.find().select('_id name email enrolledCourses completedCourses updatedAt createdAt'),
      Course.find().select('_id title createdAt'),
      Certificate.find()
        .select('_id certificateId userName course issuedAt verificationStatus')
        .populate('course', 'title')
        .sort({ issuedAt: -1, createdAt: -1 })
        .limit(8),
    ]);

    let totalEnrollments = 0;
    let totalCompletions = 0;
    let activeMembersLast30Days = 0;
    const activeSince = Date.now() - 30 * 24 * 60 * 60 * 1000;

    const courseStats = new Map(
      courses.map((course) => [
        String(course._id),
        {
          courseId: String(course._id),
          title: course.title,
          enrollments: 0,
          completions: 0,
          createdAt: course.createdAt,
        },
      ])
    );

    const memberGrowth = monthBuckets(6);
    users.forEach((user) => {
      const enrolled = Array.isArray(user.enrolledCourses) ? user.enrolledCourses : [];
      const completed = Array.isArray(user.completedCourses) ? user.completedCourses : [];

      totalEnrollments += enrolled.length;
      totalCompletions += completed.length;

      if (user.updatedAt && new Date(user.updatedAt).getTime() >= activeSince) {
        activeMembersLast30Days += 1;
      }

      fillMonthCounts(memberGrowth, user.createdAt);

      enrolled.forEach((courseId) => {
        const key = String(courseId);
        const stat = courseStats.get(key);
        if (stat) stat.enrollments += 1;
      });

      completed.forEach((entry) => {
        const courseId = entry?.course;
        if (!courseId) return;
        const key = String(courseId);
        const stat = courseStats.get(key);
        if (stat) stat.completions += 1;
      });
    });

    const coursePerformance = Array.from(courseStats.values())
      .map((item) => ({
        ...item,
        completionRate: item.enrollments > 0
          ? Math.round((item.completions / item.enrollments) * 100)
          : 0,
      }))
      .sort((a, b) => {
        if (b.enrollments !== a.enrollments) return b.enrollments - a.enrollments;
        if (b.completions !== a.completions) return b.completions - a.completions;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

    const certificatesByMonth = monthBuckets(6);
    recentCertificates.forEach((cert) => fillMonthCounts(certificatesByMonth, cert.issuedAt));

    const avgCompletionRate = totalEnrollments > 0
      ? Math.round((totalCompletions / totalEnrollments) * 100)
      : 0;

    res.json({
      overview: {
        totalMembers,
        activeMembersLast30Days,
        totalCourses,
        totalQuizzes,
        totalCertificates,
        totalEnrollments,
        totalCompletions,
        avgCompletionRate,
      },
      coursePerformance: coursePerformance.slice(0, 8),
      memberGrowth: memberGrowth.map((bucket) => ({ label: bucket.label, value: bucket.value })),
      certificatesByMonth: certificatesByMonth.map((bucket) => ({ label: bucket.label, value: bucket.value })),
      recentCertificates: recentCertificates.map((cert) => ({
        _id: cert._id,
        certificateId: cert.certificateId,
        userName: cert.userName,
        courseTitle: cert.course?.title || 'Unknown Course',
        issuedAt: cert.issuedAt,
        verificationStatus: cert.verificationStatus || 'verified',
      })),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};
