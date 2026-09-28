// Internal Genius team supplies approved quotations and attributions before publication.
// A pending state is preferable to publishing an invented customer endorsement.
export const APPROVED_TEAM_STORIES: ReadonlyArray<{
  team: 'Business Development' | 'Operations';
  quote: string;
  name: string;
  role: string;
}> = [];

export function HomeTestimonials() {
  return (
    <section aria-labelledby="team-stories-heading" className="py-24 bg-muted">
      <div className="container mx-auto px-4 md:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Our Teams</div>
          <h2 id="team-stories-heading" className="font-display text-4xl md:text-5xl font-bold text-foreground">Perspectives from Business Development and Operations</h2>
        </div>
        {APPROVED_TEAM_STORIES.length ? (
          <div className="grid md:grid-cols-2 gap-6">
            {APPROVED_TEAM_STORIES.map((story) => (
              <figure key={`${story.team}-${story.name}`} className="bg-white rounded-3xl border border-border p-8 shadow-sm">
                <div className="text-sm font-bold uppercase text-primary mb-5">{story.team}</div>
                <blockquote className="text-xl text-foreground leading-relaxed mb-8">“{story.quote}”</blockquote>
                <figcaption className="font-semibold text-foreground">{story.name}<span className="block text-sm font-normal text-muted-foreground">{story.role}</span></figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {(['Business Development', 'Operations'] as const).map((team) => (
              <div key={team} className="bg-white rounded-3xl border border-border p-8">
                <h3 className="font-display text-2xl font-bold text-foreground mb-3">{team}</h3>
                <p className="text-muted-foreground">Team stories will be shared here after internal review.</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}