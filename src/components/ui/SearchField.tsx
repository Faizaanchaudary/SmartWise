import { SearchIcon } from '@/components/icons'
import styles from './SearchField.module.css'

type SearchFieldProps = {
  placeholder?: string
  value?: string
  onChange?: (value: string) => void
  className?: string
}

export function SearchField({
  placeholder = 'Search..',
  value,
  onChange,
  className = '',
}: SearchFieldProps) {
  return (
    <label className={`${styles.field} ${className}`}>
      <SearchIcon className={styles.icon} />
      <input
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        aria-label={placeholder}
      />
    </label>
  )
}
