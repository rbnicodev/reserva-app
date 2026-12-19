/** Círculo con la inicial y, debajo, el número de socio. */
export function Avatar({ nombre, numero, grande }: { nombre?: string; numero?: number; grande?: boolean }) {
  const iniciales = (nombre ?? '?').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-2xl bg-tinta-900 font-display font-semibold text-azafran-300
      ${grande ? 'size-16 text-[24px]' : 'size-11 text-[16px]'}`}>
      {iniciales}
      {numero != null && (
        <span className={`absolute -right-1.5 -bottom-1.5 min-w-6 rounded-full bg-azafran-400 px-1.5 text-center font-sans font-bold
          text-tinta-950 ring-2 ring-papel-50 tabular-nums ${grande ? 'text-[13px] leading-6' : 'text-[11px] leading-5'}`}>
          {numero}
        </span>
      )}
    </span>
  )
}
