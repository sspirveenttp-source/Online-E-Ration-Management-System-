import React, { useEffect, useState } from 'react';
import { Accessibility, ChevronDown, ChevronUp, LifeBuoy, Send } from 'lucide-react';
import type { ComplaintRecord } from '../../shared/types.ts';
import { useApp } from '../context/AppContext.tsx';

const FAQS = [
  {
    q: 'Is e-Ration India an official government portal?',
    a: 'No. e-Ration India is an independent proposed digital ration management platform created for technology demonstration and evaluation. It is not affiliated with or authorized by any government department.',
  },
  {
    q: 'Are real Aadhaar numbers or biometric fingerprints collected?',
    a: 'No. Identity verification uses simulated card scanning, Demo OTP codes shown inside the sandbox, and a placeholder biometric status toggle. Never upload real citizen identity documents.',
  },
  {
    q: 'How does the multi-state entitlement rule engine work?',
    a: 'States, districts, card categories, product quotas, and subsidies are stored as configurable records in the database. Tamil Nadu is configured as the pilot state alongside Maharashtra and Karnataka examples.',
  },
  {
    q: 'How can I verify a downloaded PDF receipt?',
    a: 'Every demonstration PDF receipt embeds a verification code and QR code linking to the Verify Receipt page, where anyone can inspect masked transaction summary details.',
  },
];

export const SupportPage: React.FC = () => {
  const { user, navigate, apiFetch, largeText, setLargeText, highContrast, setHighContrast } = useApp();
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [category, setCategory] = useState<ComplaintRecord['category']>('entitlement');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'beneficiary') return;
    apiFetch<{ complaints: ComplaintRecord[] }>('/api/beneficiary/complaints')
      .then((res) => setComplaints(res.complaints))
      .catch(() => {});
  }, [user, apiFetch]);

  const handleFileComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ complaint: ComplaintRecord }>('/api/beneficiary/complaints', {
        method: 'POST',
        body: JSON.stringify({ category, subject: subject.trim(), description: description.trim() }),
      });
      setComplaints((prev) => [res.complaint, ...prev]);
      setSubject('');
      setDescription('');
      setSuccess(`Grievance ticket ${res.complaint.ticketNumber} submitted.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit grievance.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-navy-950">Help, Support & Accessibility</h1>
        <p className="mt-1 text-sm text-slate-600">
          Frequently asked questions, demonstration grievance filing, ticket tracking, and display accessibility controls.
        </p>
      </div>

      {/* Accessibility & Contact Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Accessibility className="w-5 h-5 text-navy-900" />
            <h2 className="font-display text-base font-bold text-navy-950">Accessibility Assistance</h2>
          </div>
          <p className="text-xs text-slate-600">
            Adjust interface text scale and contrast to improve legibility across desktop and mobile devices.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setLargeText(!largeText)}
              className={`px-4 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                largeText ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-navy-900 border-slate-300'
              }`}
            >
              {largeText ? 'Large Text: Enabled' : 'Enable Large Text'}
            </button>
            <button
              type="button"
              onClick={() => setHighContrast(!highContrast)}
              className={`px-4 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                highContrast ? 'bg-navy-900 text-white border-navy-900' : 'bg-white text-navy-900 border-slate-300'
              }`}
            >
              {highContrast ? 'High Contrast: Enabled' : 'Enable High Contrast'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <LifeBuoy className="w-5 h-5 text-navy-900" />
            <h2 className="font-display text-base font-bold text-navy-950">Demonstration Support Desk</h2>
          </div>
          <p className="text-sm text-slate-600">
            For prototype feedback or state-rule configuration inquiries:
          </p>
          <div className="text-xs text-slate-700 space-y-1 font-mono">
            <p>Email: helpdesk@eration-demo.org</p>
            <p>Demo Helpline: 1800-000-0196 (Non-operational sample number)</p>
            <p>Hours: Mon–Sat, 09:00–18:00 IST</p>
          </div>
        </div>
      </div>

      {/* FAQs */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-navy-950">Frequently Asked Questions</h2>
        <div className="divide-y divide-slate-200">
          {FAQS.map((item, idx) => (
            <div key={item.q} className="py-3.5 first:pt-1 last:pb-1">
              <button
                type="button"
                aria-expanded={openFaq === idx}
                onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                className="w-full flex items-center justify-between gap-4 text-left text-sm font-semibold text-navy-950 cursor-pointer"
              >
                <span>{item.q}</span>
                {openFaq === idx ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
              </button>
              {openFaq === idx && <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.a}</p>}
            </div>
          ))}
        </div>
      </div>

      {/* Grievance Registration & Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-navy-950">Register Demonstration Complaint</h2>
          {!user || user.role !== 'beneficiary' ? (
            <div className="space-y-3">
              <p className="text-sm text-slate-600">Sign in as a beneficiary to submit and track grievance tickets.</p>
              <button
                type="button"
                onClick={() => navigate('login')}
                className="px-4 py-2.5 rounded-lg bg-navy-900 text-white text-xs font-semibold cursor-pointer"
              >
                Beneficiary Sign In
              </button>
            </div>
          ) : (
            <form onSubmit={handleFileComplaint} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">{error}</div>
              )}
              {success && (
                <div className="p-3 rounded-lg bg-civic-green-50 border border-civic-green-700/30 text-xs text-civic-green-700">
                  {success}
                </div>
              )}
              <div>
                <label htmlFor="complaint-category" className="block text-xs font-semibold text-slate-700 mb-1.5">Category</label>
                <select
                  id="complaint-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ComplaintRecord['category'])}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm bg-white"
                >
                  <option value="entitlement">Monthly Entitlement Discrepancy</option>
                  <option value="quality">Commodity Quality / Stock</option>
                  <option value="payment">Sandbox Payment Issue</option>
                  <option value="verification">Card Verification Help</option>
                  <option value="portal">Portal Accessibility / Feedback</option>
                </select>
              </div>
              <div>
                <label htmlFor="complaint-subject" className="block text-xs font-semibold text-slate-700 mb-1.5">Subject</label>
                <input
                  id="complaint-subject"
                  type="text"
                  required
                  minLength={4}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of the issue"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <div>
                <label htmlFor="complaint-description" className="block text-xs font-semibold text-slate-700 mb-1.5">Description</label>
                <textarea
                  id="complaint-description"
                  rows={4}
                  required
                  minLength={10}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the issue (no real Aadhaar or sensitive data)"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Submitting...' : 'Submit Ticket'}</span>
              </button>
            </form>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-lg font-bold text-navy-950">Your Complaint Tracking</h2>
          </div>
          {complaints.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              {user?.role === 'beneficiary' ? 'No complaints submitted yet.' : 'Sign in to view your submitted tickets.'}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {complaints.map((c) => (
                <div key={c.id} className="p-5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-navy-900">{c.ticketNumber}</span>
                    <span className="text-xs font-semibold capitalize text-navy-900">
                      {c.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-navy-950">{c.subject}</p>
                  <p className="text-xs text-slate-600">{c.description}</p>
                  {c.resolutionNotes && (
                    <p className="text-xs text-civic-green-700 pt-1">
                      Resolution Note: {c.resolutionNotes}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
