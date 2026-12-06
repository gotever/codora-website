import './SectionHeader.css'

interface SectionHeaderProps {
  id?: string
  title: string
  tagline?: string
}

export default function SectionHeader({ id, title, tagline }: SectionHeaderProps) {
  return (
    <div className="section-header">
      <h2 id={id} className="section-header__title">{title}</h2>
      {tagline && (
        <p className="section-header__tagline">{tagline}</p>
      )}
    </div>
  )
}
