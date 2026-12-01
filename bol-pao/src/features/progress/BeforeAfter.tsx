export interface BeforeAfterItem {
  readonly itemId: string;
  readonly label: string;
  readonly first: string;
  readonly latest: string;
}

export function BeforeAfter({ items }: { readonly items: readonly BeforeAfterItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-col gap-4">
      {items.map((i) => (
        <li key={i.itemId} className="rounded-3xl bg-white p-4">
          <p className="text-2xl font-bold">{i.label}</p>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <figure>
              <figcaption className="font-semibold">First try</figcaption>
              <audio controls preload="none" src={i.first} aria-label={`${i.label}, first try`} className="w-full" />
            </figure>
            <figure>
              <figcaption className="font-semibold">Latest</figcaption>
              <audio controls preload="none" src={i.latest} aria-label={`${i.label}, latest try`} className="w-full" />
            </figure>
          </div>
        </li>
      ))}
    </ul>
  );
}
