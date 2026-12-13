// Loading placeholders shaped like the real cards. Hidden from screen readers:
// the status line already says "Updating…".

const Bone = ({ className }: { className: string }) => (
  <span className={`nb-sk block rounded-sm ${className}`} />
);

function TeamBone({ hero }: { hero?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <span
        className={`nb-sk block flex-none rounded-full ${hero ? "size-11" : "size-[30px]"}`}
      />
      <Bone className={hero ? "h-6 w-1/2" : "h-5 w-2/5"} />
      <Bone className={`ml-auto ${hero ? "h-12 w-14" : "h-8 w-9"}`} />
    </span>
  );
}

export function SkeletonHero() {
  return (
    <div
      aria-hidden="true"
      className="grid grid-cols-1 gap-5 rounded-xl border border-line bg-surface-1 p-4 pt-6 md:grid-cols-2 md:gap-12 md:p-8"
    >
      <div className="flex flex-col gap-4">
        <span className="flex justify-between">
          <Bone className="h-5 w-2/5" />
          <Bone className="h-6 w-14" />
        </span>
        <Bone className="h-5 w-1/3" />
        <TeamBone hero />
        <TeamBone hero />
      </div>
      <div className="flex flex-col gap-4 border-t border-line pt-5 md:border-0 md:pt-0">
        <Bone className="h-[70px] w-1/2" />
        <Bone className="h-2 w-full" />
        <span className="flex flex-wrap gap-2">
          <Bone className="h-8 w-24 rounded-full" />
          <Bone className="h-8 w-28 rounded-full" />
          <Bone className="h-8 w-16 rounded-full" />
        </span>
      </div>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div
      aria-hidden="true"
      className="flex flex-col gap-3 rounded-lg border border-line bg-surface-1 p-4"
    >
      <span className="flex items-center gap-2">
        <Bone className="h-5 w-7" />
        <Bone className="h-5 w-11" />
        <Bone className="ml-auto h-5 w-20" />
      </span>
      <TeamBone />
      <TeamBone />
      <span className="flex items-center gap-3 border-t border-line pt-3">
        <span className="flex w-[76px] flex-col gap-1.5">
          <Bone className="h-7 w-11" />
          <Bone className="h-1.5 w-full" />
        </span>
        <span className="flex flex-1 flex-col gap-2">
          <Bone className="h-4 w-4/5" />
          <Bone className="h-3 w-1/2" />
        </span>
      </span>
    </div>
  );
}
