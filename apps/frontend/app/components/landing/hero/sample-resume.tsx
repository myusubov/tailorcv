import { CLOTH_PRINT } from '../landing-content';

/** Renders the cloth's text as real markup: read by screen readers, and shown when the 3D scene can't run. */
export function SampleResume({ isVisible }: { isVisible: boolean }) {
  const { name, contact, headline, summary, skills, project } = CLOTH_PRINT;

  return (
    <div
      className={
        isVisible
          ? 'bg-landing-sheet text-landing-ink p-7 text-[0.8125rem] leading-normal shadow-2xl'
          : 'sr-only'
      }
    >
      <p className="text-xl font-bold">{name}</p>
      <p>{contact}</p>
      <p className="mt-3 text-base font-semibold">{headline}</p>
      <p>{summary}</p>
      <p className="mt-3 font-bold">Skills</p>
      <ul>
        {skills.map(({ group, items }) => (
          <li key={group}>
            {group}: {items}
          </li>
        ))}
      </ul>
      <p className="mt-3 font-bold">Projects</p>
      <p>
        {project.name}, {project.tech}
      </p>
      <ul className="list-disc pl-4">
        {project.bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
    </div>
  );
}
