import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6">
      <div className="text-center">
        <p className="text-gradient-brand text-8xl font-semibold tracking-tight">404</p>
        <h1 className="mt-3 text-xl font-medium text-fg">This page does not exist</h1>
        <p className="mt-2 text-subtle">Try one of the tools instead.</p>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton href="/" variant="secondary">Home</LinkButton>
          <LinkButton href="/tools" variant="primary">Browse tools</LinkButton>
        </div>
      </div>
    </div>
  );
}
