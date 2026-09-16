export function LeaveWfhQuickActions({ onIntimate }: { onIntimate: () => void }) {
  return (
    <div className="flex justify-end">
      <button
        type="button"
        onClick={onIntimate}
        className="inline-flex h-7 items-center justify-center rounded-md px-2.5 text-[11px] font-semibold leading-none text-white transition active:scale-[0.97] bg-brand-500 hover:bg-brand-800"
      >
        Intimate Leave/WFH
      </button>
    </div>
  );
}
