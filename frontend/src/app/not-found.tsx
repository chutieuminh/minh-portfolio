import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container-editorial section-padding">
      <div className="mx-auto max-w-xl rounded-md border border-border-default bg-bg-secondary p-6 text-center sm:p-12">
        <p className="mono-label">404</p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-fg-primary">
          Page Not Found
        </h1>
        <p className="mt-3 text-sm text-fg-secondary">
          The page you requested does not exist or has not been published.
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex h-10 items-center rounded-sm bg-bg-inverse px-5 text-xs font-medium text-fg-inverse"
        >
          Return Home
        </Link>
      </div>
    </div>
  );
}
