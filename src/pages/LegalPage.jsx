import { Link, useLocation } from 'react-router-dom';
import './LegalPage.css';

const CONTENT = {
  '/privacy': {
    badge: 'Privacy',
    title: 'Privacy Policy',
    intro: 'InterviewCoach stores only the information needed to support your practice sessions, authentication, and collaboration features.',
    sections: [
      {
        heading: 'What we store',
        body: 'We keep account details, practice history, discussion messages, and the metadata required to restore your progress and collaboration state.',
      },
      {
        heading: 'How it is used',
        body: 'Your data is used to generate questions, evaluate answers, personalize interview flows, and make dashboards and group discussions work correctly.',
      },
      {
        heading: 'Operational note',
        body: 'Local development may use mock services or local storage, while deployed environments should use secure production credentials and infrastructure.',
      },
    ],
  },
  '/terms': {
    badge: 'Terms',
    title: 'Terms of Use',
    intro: 'InterviewCoach is intended for interview practice, learning, and collaborative discussion. Use it responsibly and keep shared spaces constructive.',
    sections: [
      {
        heading: 'Acceptable use',
        body: 'Do not misuse the product, attempt to access other users’ data, or post abusive or misleading content in shared discussion threads.',
      },
      {
        heading: 'Accuracy expectations',
        body: 'AI-generated questions and evaluations are meant to support practice. They can help you prepare, but they are not a substitute for human review.',
      },
      {
        heading: 'Account responsibility',
        body: 'You are responsible for the activity that happens in your account or guest session, including discussion messages and uploaded content.',
      },
    ],
  },
};

export default function LegalPage() {
  const location = useLocation();
  const page = CONTENT[location.pathname] || CONTENT['/terms'];

  return (
    <div className="page">
      <div className="container legal-page animate-fadeInUp">
        <div className="card legal-hero">
          <span className="badge badge-blue mb-16">{page.badge}</span>
          <h1>{page.title}</h1>
          <p className="mt-8">{page.intro}</p>
        </div>

        <div className="legal-grid">
          {page.sections.map((section) => (
            <section key={section.heading} className="card legal-section">
              <h2>{section.heading}</h2>
              <p className="mt-12">{section.body}</p>
            </section>
          ))}
        </div>

        <div className="card legal-footer">
          <p>
            Questions about these policies can be resolved by reviewing your deployment configuration
            and the environment settings used for authentication, storage, and AI providers.
          </p>
          <div className="mt-24 legal-actions">
            <Link to="/login" className="btn btn-outline">Back to Sign In</Link>
            <Link to="/" className="btn btn-primary">Go Home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
