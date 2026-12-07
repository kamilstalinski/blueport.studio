// Re-mounts on every route change, so the CSS fade replays; CSS (not JS) so the page is visible without JavaScript.
// No manual scrollTo: Next scrolls to the top itself, and keeps #anchor targets (/cennik#price-table-title).
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="bp-page-in">{children}</div>;
}
