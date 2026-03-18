import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { createCourse } from '../services/courseService';
import { normalizeErrors } from '../utils/validation';

const emptyTopic = (order = 1) => ({
  title: '',
  textContent: '',
  keyTakeawaysInput: '',
  codeLanguage: 'python',
  codeSnippet: '',
  codeExplanation: '',
  realWorldTitle: '',
  realWorldPeople: '',
  realWorldStory: '',
  realWorldImpact: '',
  difficulty: 'Easy',
  order,
});

const emptyIntro = () => ({
  technologyName: '',
  founderName: '',
  inventedYear: '',
  founderIntro: '',
  overview: '',
  bookUrl: '',
  founderPageUrl: '',
});

export default function AdminAddCourse() {
  const { token, userType } = useContext(AuthContext);
  const navigate = useNavigate();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [introduction, setIntroduction] = useState(emptyIntro());
  const [topics, setTopics] = useState([emptyTopic(1)]);
  const [formErrors, setFormErrors] = useState([]);
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    if (userType !== 'admin') navigate('/admin/login');
  }, [navigate, userType]);

  const updateIntro = (field, value) => {
    setIntroduction((prev) => ({ ...prev, [field]: value }));
  };

  const updateTopic = (index, field, value) => {
    const copy = [...topics];
    copy[index] = { ...copy[index], [field]: value };
    setTopics(copy);
  };

  const addTopic = () => {
    setTopics([...topics, emptyTopic(topics.length + 1)]);
  };

  const removeTopic = (index) => {
    const filtered = topics.filter((_, i) => i !== index).map((topic, i) => ({ ...topic, order: i + 1 }));
    setTopics(filtered.length ? filtered : [emptyTopic(1)]);
  };

  const submit = async (event) => {
    event.preventDefault();
    setStatusMessage('');
    setFormErrors([]);

    const preparedTopics = topics
      .map((topic, index) => ({
        title: topic.title.trim() || `Topic ${index + 1}`,
        textContent: topic.textContent.trim(),
        keyTakeaways: topic.keyTakeawaysInput
          .split(/\r?\n|,/)
          .map((item) => item.trim())
          .filter(Boolean),
        codeExample: {
          language: topic.codeLanguage.trim() || 'python',
          snippet: topic.codeSnippet.trim(),
          explanation: topic.codeExplanation.trim(),
        },
        realWorldExample: {
          title: topic.realWorldTitle.trim(),
          people: topic.realWorldPeople.trim(),
          story: topic.realWorldStory.trim(),
          impact: topic.realWorldImpact.trim(),
        },
        difficulty: topic.difficulty,
      }))
      .filter((topic) => topic.title || topic.textContent);

    const preparedIntro = {
      technologyName: introduction.technologyName.trim(),
      founderName: introduction.founderName.trim(),
      inventedYear: introduction.inventedYear ? Number(introduction.inventedYear) : undefined,
      founderIntro: introduction.founderIntro.trim(),
      overview: introduction.overview.trim(),
      bookUrl: introduction.bookUrl.trim(),
      founderPageUrl: introduction.founderPageUrl.trim(),
    };

    try {
      await createCourse({ title, description, introduction: preparedIntro, content: preparedTopics }, token);
      setTitle('');
      setDescription('');
      setIntroduction(emptyIntro());
      setTopics([emptyTopic(1)]);
      setStatusMessage('Informative course with full topics created successfully.');
    } catch (err) {
      setFormErrors(normalizeErrors(err));
    }
  };

  const titleError = formErrors.find((field) => field.field === 'title');
  const genericError = formErrors.find((field) => !field.field);

  return (
    <div className="page admin-add-course">
      <section className="surface-card">
        <p className="eyebrow">Admin Action</p>
        <h1>Add Full Informative Course</h1>
        <p className="form-note">Create complete technology courses with founder intro, all topics, code, and real-life examples.</p>

        <form onSubmit={submit}>
          <div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Course title"
              required
            />
            {titleError && <div className="field-error">{titleError.msg}</div>}
          </div>

          <div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Course description"
              rows={3}
            />
          </div>

          <div className="question-block">
            <h3>Founder Introduction</h3>
            <input value={introduction.technologyName} onChange={(e) => updateIntro('technologyName', e.target.value)} placeholder="Technology name" />
            <input value={introduction.founderName} onChange={(e) => updateIntro('founderName', e.target.value)} placeholder="Founder name" />
            <input value={introduction.inventedYear} onChange={(e) => updateIntro('inventedYear', e.target.value)} placeholder="Invented year" type="number" />
            <textarea value={introduction.founderIntro} onChange={(e) => updateIntro('founderIntro', e.target.value)} placeholder="Founder introduction" rows={2} />
            <textarea value={introduction.overview} onChange={(e) => updateIntro('overview', e.target.value)} placeholder="Technology overview" rows={2} />
            <input value={introduction.bookUrl} onChange={(e) => updateIntro('bookUrl', e.target.value)} placeholder="Reference book URL" type="url" />
            <input value={introduction.founderPageUrl} onChange={(e) => updateIntro('founderPageUrl', e.target.value)} placeholder="Founder page URL" type="url" />
          </div>

          {topics.map((topic, index) => (
            <div key={index} className="question-block">
              <div className="question-head">
                <h3>Topic {index + 1}</h3>
                <button type="button" className="btn btn-danger btn-small" onClick={() => removeTopic(index)}>
                  Remove
                </button>
              </div>

              <input value={topic.title} onChange={(e) => updateTopic(index, 'title', e.target.value)} placeholder="Topic title" />
              <textarea value={topic.textContent} onChange={(e) => updateTopic(index, 'textContent', e.target.value)} placeholder="Topic explanation" rows={3} />
              <textarea
                value={topic.keyTakeawaysInput}
                onChange={(e) => updateTopic(index, 'keyTakeawaysInput', e.target.value)}
                placeholder="Key takeaways (one per line or comma separated)"
                rows={2}
              />

              <select value={topic.difficulty} onChange={(e) => updateTopic(index, 'difficulty', e.target.value)}>
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>

              <input value={topic.codeLanguage} onChange={(e) => updateTopic(index, 'codeLanguage', e.target.value)} placeholder="Code language (python, sql, etc.)" />
              <textarea value={topic.codeSnippet} onChange={(e) => updateTopic(index, 'codeSnippet', e.target.value)} placeholder="Code snippet" rows={4} />
              <textarea value={topic.codeExplanation} onChange={(e) => updateTopic(index, 'codeExplanation', e.target.value)} placeholder="Code explanation" rows={2} />

              <input value={topic.realWorldTitle} onChange={(e) => updateTopic(index, 'realWorldTitle', e.target.value)} placeholder="Real-world example title" />
              <input value={topic.realWorldPeople} onChange={(e) => updateTopic(index, 'realWorldPeople', e.target.value)} placeholder="Real people involved" />
              <textarea value={topic.realWorldStory} onChange={(e) => updateTopic(index, 'realWorldStory', e.target.value)} placeholder="Real-life story" rows={2} />
              <textarea value={topic.realWorldImpact} onChange={(e) => updateTopic(index, 'realWorldImpact', e.target.value)} placeholder="Real-life impact" rows={2} />
            </div>
          ))}

          {genericError && <div className="field-error">{genericError.msg}</div>}
          {statusMessage && <div className="status-message">{statusMessage}</div>}

          <div className="admin-actions">
            <button type="button" className="btn btn-secondary" onClick={addTopic}>Add Topic</button>
            <button type="submit" className="btn btn-primary">Create Course</button>
          </div>
        </form>
      </section>
    </div>
  );
}
