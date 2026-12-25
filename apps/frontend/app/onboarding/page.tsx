import { GitHubStep } from '../components/onboarding/github/github-step';

export default function OnboardingPage() {
  return (
    <main className="bg-background min-h-screen">
      <div className="mx-auto max-w-6xl">
        <GitHubStep />
      </div>
    </main>
  );
}
