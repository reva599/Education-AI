import React from 'react';
import { formatDate } from '../utils/helpers';

export default function StudentProgress({ items = [] }) {
  return (
    <div className="student-progress">
      <h2 className="section-title">Student Progress and Performance</h2>
      {items.length === 0 ? (
        <p>No student data available.</p>
      ) : (
        <div className="table-wrap">
          <table className="progress-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Course</th>
                <th>Progress</th>
                <th>Last Active</th>
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.course}</td>
                  <td>{s.progress}%</td>
                  <td>{formatDate(s.lastActive)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
