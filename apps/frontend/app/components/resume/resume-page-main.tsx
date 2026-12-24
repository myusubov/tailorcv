type ResumePageMainProps = {
  children: React.ReactNode;
};

/** Wraps a resume screen in the shared centred column, so width and padding change in one place. */
export function ResumePageMain({ children }: ResumePageMainProps) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      {children}
    </main>
  );
}
