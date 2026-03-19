import './LandingPage.css';
import { Link } from 'react-router-dom';

const features = [
  {
    icon: 'PDF',
    title: 'PDF-Powered Questions',
    desc: 'Upload your notes, job descriptions, or study material and get tailored questions from your own content.',
  },
  {
    icon: 'AI',
    title: 'AI Evaluation',
    desc: 'Get instant scoring on correctness, completeness, and communication with a detailed model answer.',
  },
  {
    icon: 'AD',
    title: 'Adaptive Difficulty',
    desc: 'Choose Beginner, Intermediate, or Advanced to match your preparation level.',
  },
  {
    icon: 'TR',
    title: 'Progress Analytics',
    desc: 'Track your weak topics, average scores, and improvement over multiple sessions.',
  },
  {
    icon: 'FX',
    title: 'Instant Feedback',
    desc: 'No waiting. Receive AI-generated, context-grounded feedback in seconds.',
  },
  {
    icon: 'SEC',
    title: 'Private & Secure',
    desc: 'Your PDFs and session data are encrypted and never shared.',
  },
];

const steps = [
  { n: '01', title: 'Upload or Type', desc: 'Drop a PDF or type any topic you want to practice.' },
  { n: '02', title: 'Pick Difficulty', desc: 'Select Beginner, Intermediate, or Advanced.' },
  { n: '03', title: 'Answer Questions', desc: 'Type your answer in the timed interview session.' },
  { n: '04', title: 'Get Feedback', desc: 'See your score, breakdown, and model answer instantly.' },
];

export default function LandingPage() {
  return (
    <div className="landing">
      <section className="hero">
        <div className="container hero-content stagger">
          <div className="hero-badge">
            <span className="badge badge-blue">AI-Powered</span>
          </div>
          <h1>Ace Your Next Interview with <span className="gradient-text">AI-Powered</span> Practice</h1>
          <p className="hero-sub">
            Upload your notes or choose a topic. Get personalized interview questions, timed sessions,
            and instant AI feedback, all grounded in your own content.
          </p>
          <div className="hero-cta">
            <Link to="/upload" className="btn btn-primary btn-lg">
              Start Practicing
            </Link>
            <Link to="/ai-interview" className="btn btn-outline btn-lg">
              Try AI Interview
            </Link>
            <Link to="/dashboard" className="btn btn-outline btn-lg">
              View Dashboard
            </Link>
          </div>
          <div className="hero-stats">
            <div className="stat"><strong>3</strong><span>Difficulty Levels</span></div>
            <div className="stat-div" />
            <div className="stat"><strong>RAG</strong><span>Context-Grounded</span></div>
            <div className="stat-div" />
            <div className="stat"><strong>24/7</strong><span>Practice</span></div>
          </div>
        </div>
        <div className="hero-glow" />
      </section>

      <section className="section">
        <div className="container">
          <div className="section-header text-center">
            <span className="badge badge-purple mb-16">How It Works</span>
            <h2>From PDF to Interview-Ready in Minutes</h2>
          </div>
          <div className="steps-grid stagger">
            {steps.map((step) => (
              <div key={step.n} className="step-card card">
                <span className="step-num gradient-text">{step.n}</span>
                <h3>{step.title}</h3>
                <p>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container">
          <div className="section-header text-center">
            <span className="badge badge-green mb-16">Features</span>
            <h2>Everything You Need to Prepare</h2>
          </div>
          <div className="features-grid stagger">
            {features.map((feature) => (
              <div key={feature.title} className="feature-card card card-hover">
                <span className="feat-icon">{feature.icon}</span>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-banner card text-center">
            <span className="badge badge-purple mb-16">AI Interview</span>
            <h2>Practice with a Voice-Led AI Interviewer</h2>
            <p className="mt-8">
              Start a dedicated AI interview on a PDF or topic, hear the interviewer with Murf voice,
              and receive supportive feedback on grammatical and theoretical mistakes at the end.
            </p>
            <div className="flex justify-center mt-24">
              <Link to="/ai-interview" className="btn btn-primary btn-lg">Open AI Interview</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-banner card text-center">
            <span className="badge badge-green mb-16">Group Discussion</span>
            <h2>Practice together in shared discussion threads</h2>
            <p className="mt-8">
              Create a thread, share the invite link, and let multiple users participate in one
              structured discussion flow.
            </p>
            <div className="flex justify-center mt-24">
              <Link to="/group-discussion" className="btn btn-outline btn-lg">Open Group Discussion</Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-banner card text-center">
            <h2>Ready to level up your interview skills?</h2>
            <p className="mt-8">Start your first session in under 30 seconds. No signup required.</p>
            <div className="flex justify-center mt-24">
              <Link to="/upload" className="btn btn-primary btn-lg">Get Started Now</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
