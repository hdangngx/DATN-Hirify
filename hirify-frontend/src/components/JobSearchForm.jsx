import { ArrowRight, MapPin, Search } from 'lucide-react'
import { useId } from 'react'

export default function JobSearchForm({ keyword, location, onKeywordChange, onLocationChange, onSubmit, label }) {
  const id = useId()

  return (
    <form className="market-search" role="search" aria-label="Tìm việc làm" onSubmit={onSubmit}>
      <label className="market-search-field" htmlFor={id + '-keyword'}>
        <Search size={19} aria-hidden="true" />
        <span>
          <span>Từ khóa</span>
          <input
            id={id + '-keyword'}
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="Vị trí, kỹ năng, công ty"
          />
        </span>
      </label>
      <label className="market-search-field" htmlFor={id + '-location'}>
        <MapPin size={19} aria-hidden="true" />
        <span>
          <span>Địa điểm</span>
          <input
            id={id + '-location'}
            value={location}
            onChange={(event) => onLocationChange(event.target.value)}
            placeholder="Ví dụ: Hà Nội"
          />
        </span>
      </label>
      <button type="submit" className="market-button market-button-primary">
        {label} <ArrowRight size={17} aria-hidden="true" />
      </button>
    </form>
  )
}
