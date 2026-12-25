interface ResumeSectionProps {
  title: string;
  children: React.ReactNode;
}

/** Renders one titled part of the finished resume. */
export function ResumeSection({ title, children }: ResumeSectionProps) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-foreground text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
