import Link from "next/link";
import { CloudOffIcon, PlayIcon, RetryIcon, Spinner } from "./icons";
import { BUTTON_PRIMARY, BUTTON_SECONDARY, StatePanel } from "./StatePanel";

/** US-9 total failure: every feed failed and there's nothing cached to show. */
export function ErrorState({
  onRetry,
  retrying,
  demo,
}: {
  onRetry: () => void;
  retrying: boolean;
  demo: boolean;
}) {
  return (
    <StatePanel
      icon={<CloudOffIcon size={26} />}
      iconClassName="text-error"
      title={demo ? "Couldn’t load the demo" : "Couldn’t load live scores"}
      actions={
        <>
          <button
            type="button"
            onClick={onRetry}
            disabled={retrying}
            className={BUTTON_PRIMARY}
          >
            {retrying ? <Spinner size={16} /> : <RetryIcon size={16} />}
            {retrying ? "Retrying…" : "Retry"}
          </button>
          {!demo && (
            <Link href="/?demo=1" className={BUTTON_SECONDARY}>
              <PlayIcon size={16} />
              Try demo mode
            </Link>
          )}
        </>
      }
    >
      <p>
        {demo
          ? "The saved game night didn’t load. Try again in a moment."
          : "The score feeds didn’t respond. Check your connection, or replay a saved game night instead."}
      </p>
    </StatePanel>
  );
}
