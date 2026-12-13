export function Footer({ refreshSeconds }: { refreshSeconds: number }) {
  return (
    <footer className="mx-auto mt-auto flex w-full max-w-[1280px] flex-col gap-2 border-t border-line px-4 py-6 text-[12px] leading-[1.45] font-medium text-ink-3 md:flex-row md:justify-between md:px-8">
      <p>
        Data from ESPN’s public, unofficial endpoints. Not affiliated with ESPN.
      </p>
      <p>Refreshes every {refreshSeconds} seconds while this tab is open.</p>
    </footer>
  );
}
