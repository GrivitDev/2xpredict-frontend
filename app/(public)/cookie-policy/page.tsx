import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'How 2xPredict uses cookies and similar browser technologies.',
};

const sections = [
  {
    title: 'What are cookies and similar technologies?',
    body: 'Cookies and similar browser technologies are small pieces of information that a website can store or access through your browser. 2xPredict may use these technologies to support essential site functions and understand how the Platform is used.',
  },
  {
    title: 'How we use them',
    body: 'We may use cookies and similar technologies to keep you signed in, protect account functions, remember preferences, support site operation and understand usage and performance. The specific technologies used may vary as Platform features change.',
  },
  {
    title: 'Cookie preference',
    body: 'The cookie notice on 2xPredict lets you record whether you accept or reject the notice. Your choice is stored in your browser so the notice can remember your selection. Clearing your browser storage may cause the notice to appear again.',
  },
  {
    title: 'Managing your settings',
    body: 'You can manage or clear cookies and browser storage through your browser settings. Blocking essential technologies may affect sign-in, account security or other Platform features.',
  },
  {
    title: 'More information',
    body: 'For details about the information we collect and how we use, protect and share it, read our Privacy Policy.',
  },
];

export default function CookiePolicyPage() {
  return (
    <main className="mx-auto w-full max-w-4xl px-3 py-8 sm:px-5">
      <article className="rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
          2xPredict
        </p>
        <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
          Cookie Policy
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          This page explains how 2xPredict uses cookies and similar browser
          technologies when you visit or use the Platform.
        </p>

        <div className="mt-7 space-y-6">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-base font-semibold">{section.title}</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                {section.body}
              </p>
            </section>
          ))}
        </div>

        <div className="mt-8 border-t border-border/70 pt-5">
          <Link
            href="/privacy-policy"
            className="text-sm font-semibold text-primary underline-offset-4 hover:underline"
          >
            Read our Privacy Policy
          </Link>
        </div>
      </article>
    </main>
  );
}
