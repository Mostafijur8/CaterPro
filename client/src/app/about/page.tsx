export default function AboutPage() {
  return (
    <main className="bg-gray-50 px-5 py-16">
      <div className="mx-auto max-w-5xl">
        <section className="rounded-3xl bg-gradient-to-r from-orange-600 to-orange-500 p-8 text-white sm:p-12">
          <p className="text-sm font-semibold text-orange-100">About CaterPro</p>
          <h1 className="mt-2 text-4xl font-bold">Catering made simple</h1>
          <p className="mt-4 max-w-2xl leading-7 text-orange-50">CaterPro connects customers with trusted catering businesses for weddings, corporate events, birthdays, outdoor celebrations, and family gatherings.</p>
        </section>
        <section className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ['Discover', 'Compare verified catering packages and menus.'],
            ['Book', 'Submit event details and track booking progress.'],
            ['Celebrate', 'Confirm the service and enjoy a reliable event experience.'],
          ].map(([title, text]) => <article key={title} className="rounded-2xl border border-gray-200 bg-white p-6"><h2 className="font-bold text-gray-900">{title}</h2><p className="mt-2 text-sm leading-6 text-gray-500">{text}</p></article>)}
        </section>
      </div>
    </main>
  );
}
