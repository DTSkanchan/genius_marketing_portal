// Internal Genius team supplies approved quotations and attributions before publication.
// A pending state is preferable to publishing an invented customer endorsement.
export const APPROVED_TEAM_STORIES: ReadonlyArray<{
  team: 'Business Development' | 'Operations';
  quote: string;
  name: string;
  role: string;
}> = [];

const teams = [
  { label: 'Business Development', pending: '[BD testimonial pending from Genius HRTech]' },
  { label: 'Operations', pending: '[Operations testimonial pending from Genius HRTech]' },
] as const;

export function HomeTestimonials() {
  return (
    <section aria-labelledby="team-stories-heading" className="py-24 bg-muted">
      <div className="container mx-auto px-4 md:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <div className="text-sm font-bold tracking-wider text-[var(--color-core-hr)] uppercase mb-4">Our Teams</div>
          <h2 id="team-stories-heading" className="font-display text-4xl md:text-5xl font-bold text-foreground">Perspectives from Business Development and Operations</h2>
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          {teams.map((team) => {
            const story = APPROVED_TEAM_STORIES.find((item) => item.team === team.label);
            return story ? (
              <figure key={team.label} className="bg-white rounded-3xl border border-border p-8 shadow-sm">
                <div className="text-sm font-bold uppercase text-primary mb-5">{story.team}</div>
                <blockquote className="text-xl text-foreground leading-relaxed mb-8">“{story.quote}”</blockquote>
                <figcaption className="font-semibold text-foreground">{story.name}<span className="block text-sm font-normal text-muted-foreground">{story.role}</span></figcaption>
              </figure>
            ) : (
              <div key={team.label} className="bg-white rounded-3xl border border-border p-8">
                <h3 className="font-display text-2xl font-bold text-foreground mb-3">{team.label}</h3>
                <p className="text-muted-foreground">{team.pending}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}