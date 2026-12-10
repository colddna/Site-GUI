import type { NavCollection } from "@/lib/nav";
import styles from "./CollectionSelect.module.css";

interface CollectionSelectProps {
  collections: NavCollection[];
  value: string;
  onChange: (collectionId: string) => void;
}

/** Picks which content folder the sidebar lists. Only shown when there are several. */
export function CollectionSelect({ collections, value, onChange }: CollectionSelectProps) {
  return (
    <div className={styles.field}>
      <label htmlFor="collection-select" className={styles.label}>
        Collection
      </label>
      <select
        id="collection-select"
        className={styles.select}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {collections.map((c) => (
          <option key={c.id} value={c.id}>
            {c.title}
          </option>
        ))}
      </select>
    </div>
  );
}
