import type { Metadata } from 'next';
import Hero from './components/Hero';
import HomeSections from './components/HomeSections';

export const metadata: Metadata = {
  title: 'CaterPro — Premium Catering & Event Services',
  description:
    'Discover trusted caterers, curated menus, and effortless booking for weddings, corporate events, and celebrations with CaterPro.',
};

export default function HomePage() {
  return (
    <main className="flex flex-1 flex-col">
      <Hero />
      <HomeSections />
    </main>
  );
}
