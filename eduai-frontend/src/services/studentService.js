// Mock student progress service. Replace with real API calls when available.
const mockProgress = [
  { id: 's1', name: 'Alice Johnson', course: 'React Basics', progress: 85, lastActive: Date.now() - 86400000 },
  { id: 's2', name: 'Bob Smith', course: 'Node.js Fundamentals', progress: 62, lastActive: Date.now() - 3600000 },
  { id: 's3', name: 'Carla Gomez', course: 'Data Science 101', progress: 92, lastActive: Date.now() - 7200000 }
];

export async function fetchStudentProgress() {
  // simulate network
  return new Promise((resolve) => setTimeout(() => resolve(mockProgress), 200));
}

export default { fetchStudentProgress };
